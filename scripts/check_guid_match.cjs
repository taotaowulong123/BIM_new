#!/usr/bin/env node
/**
 * GUID 匹配率核对脚本
 *
 * 用途：扫描 GLB 模型文件提取所有构件的 UniqueId，与 bim_data 数据库做对比，
 *      计算匹配率。任何一边缺失都会列出来。
 *
 * 用法：
 *   node scripts/check_guid_match.js <glb_path> [<glb_path> ...]
 *
 * 示例：
 *   node scripts/check_guid_match.js public/建工培训楼.glb
 *   node scripts/check_guid_match.js public/*.glb
 *
 * 依赖：仅 Node.js 内置模块（fs / path / http / child_process）
 *      数据库 GUID 通过 mysql 命令行获取，需要本机能直接 `mysql -uroot` 连上 bim_data
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// -------- 1. GLB 解析：读 JSON chunk 提取所有 UniqueId --------
function extractUniqueIdsFromGlb(glbPath) {
  const buf = fs.readFileSync(glbPath);

  // GLB header: 12 字节
  //   magic   uint32 LE = 0x46546C67 ("glTF")
  //   version uint32 LE = 2
  //   length  uint32 LE = total file length
  if (buf.length < 12) throw new Error(`文件太小，不是合法 GLB：${glbPath}`);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546C67) throw new Error(`非 GLB 文件（magic 不对）：${glbPath}`);

  // 第一个 chunk：JSON
  //   chunkLength uint32 LE
  //   chunkType   uint32 LE = 0x4E4F534A ("JSON")
  //   chunkData   chunkLength 字节
  const chunkLength = buf.readUInt32LE(12);
  const chunkType   = buf.readUInt32LE(16);
  if (chunkType !== 0x4E4F534A) throw new Error(`第一个 chunk 不是 JSON：${glbPath}`);

  const jsonStr = buf.slice(20, 20 + chunkLength).toString('utf8').replace(/\0+$/, '');
  const gltf = JSON.parse(jsonStr);

  // UniqueId 在 nodes[i].extras.UniqueId（Revit2GLTF 导出约定）
  const ids = new Set();
  if (Array.isArray(gltf.nodes)) {
    for (const node of gltf.nodes) {
      const uid = node?.extras?.UniqueId;
      if (uid) ids.add(uid);
    }
  }
  // 兜底：也扫一下 meshes 的 extras
  if (Array.isArray(gltf.meshes)) {
    for (const mesh of gltf.meshes) {
      const uid = mesh?.extras?.UniqueId;
      if (uid) ids.add(uid);
    }
  }
  return ids;
}

// -------- 2. 数据库 GUID 集合 --------
function fetchDbUniqueIds() {
  const out = execSync(
    `mysql -uroot -N -B -e "SELECT unique_id FROM bim_data.bim_element_property WHERE unique_id IS NOT NULL AND unique_id <> '';"`,
    { encoding: 'utf8', maxBuffer: 200 * 1024 * 1024 }
  );
  return new Set(out.split('\n').map(s => s.trim()).filter(Boolean));
}

// -------- 3. 集合运算 --------
function diff(a, b) {
  const r = new Set();
  for (const x of a) if (!b.has(x)) r.add(x);
  return r;
}

// -------- 4. main --------
function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('用法: node scripts/check_guid_match.js <glb_path> [<glb_path> ...]');
    process.exit(1);
  }

  console.log('从数据库拉取 GUID ...');
  const dbIds = fetchDbUniqueIds();
  console.log(`  数据库 unique_id 数量: ${dbIds.size}`);
  console.log('');

  const allModelIds = new Set();
  for (const glbPath of args) {
    const abs = path.resolve(glbPath);
    if (!fs.existsSync(abs)) {
      console.warn(`  ⚠️  跳过（文件不存在）: ${glbPath}`);
      continue;
    }
    console.log(`解析: ${glbPath}`);
    try {
      const ids = extractUniqueIdsFromGlb(abs);
      console.log(`  UniqueId 数量: ${ids.size}`);
      for (const id of ids) allModelIds.add(id);
    } catch (e) {
      console.warn(`  ⚠️  解析失败: ${e.message}`);
    }
  }
  console.log('');

  const matched      = new Set([...allModelIds].filter(id => dbIds.has(id)));
  const modelOnly    = diff(allModelIds, dbIds); // 模型里有，数据库没有
  const dbOnly       = diff(dbIds, allModelIds); // 数据库里有，模型没有
  const rate         = allModelIds.size === 0 ? 0 : (matched.size / allModelIds.size * 100);

  console.log('========================================');
  console.log('             GUID 匹配率统计');
  console.log('========================================');
  console.log(`模型构件数       : ${allModelIds.size}`);
  console.log(`数据库构件数     : ${dbIds.size}`);
  console.log(`成功匹配         : ${matched.size}`);
  console.log(`模型缺数据库记录 : ${modelOnly.size}`);
  console.log(`数据库多余记录   : ${dbOnly.size}`);
  console.log(`匹配率           : ${rate.toFixed(2)}%`);
  console.log('========================================');

  if (modelOnly.size > 0) {
    console.log('');
    console.log(`模型里有但数据库没有的 UniqueId（最多列 10 条）:`);
    [...modelOnly].slice(0, 10).forEach(id => console.log('  -', id));
  }
  if (dbOnly.size > 0) {
    console.log('');
    console.log(`数据库里有但模型没有的 UniqueId（最多列 10 条）:`);
    [...dbOnly].slice(0, 10).forEach(id => console.log('  -', id));
  }
}

main();
