#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Matrix4, Quaternion, Vector3 } from 'three';

const DEFAULT_OUT_DIR = 'public/mr-packages';
const DEFAULT_RADIUS = 8;
const DEFAULT_LIMIT = 8;
const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

const parseArgs = () => {
  const args = process.argv.slice(2);
  const options = {
    outDir: DEFAULT_OUT_DIR,
    radius: DEFAULT_RADIUS,
    limit: DEFAULT_LIMIT,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--source') options.source = args[++i];
    else if (arg === '--task-id') options.taskId = args[++i];
    else if (arg === '--out-dir') options.outDir = args[++i];
    else if (arg === '--radius') options.radius = Number(args[++i]);
    else if (arg === '--limit') options.limit = Number(args[++i]);
    else if (arg === '--help') options.help = true;
  }

  return options;
};

const printUsage = () => {
  console.log(`
用法:
  node scripts/build_mr_task_package.mjs --source <原始GLB路径> --task-id <任务ID>

输出:
  public/mr-packages/task_<任务ID>/target_<guid>.glb
  public/mr-packages/task_<任务ID>/context.glb
  public/mr-packages/task_<任务ID>/full_floor.glb

说明:
  - GLB 节点需要带 extras.UniqueId 或 extras.uniqueId。
  - 支持 Draco 压缩 GLB；脚本按 glTF 结构裁剪，不需要解码几何。
  - 脚本会从 bim_data.bim_inspection_task 读取目标构件。
  - 上下文按目标 bbox 半径邻近选择，缺 bbox 时退化为同楼层前 N 个。
  - 脚本会把目标构件 model_url 写入 bim_data.bim_element_property。
`);
};

const sqlString = (value) => `'${String(value).replace(/'/g, "''")}'`;

const runMysql = (sql) => {
  return execFileSync('mysql', ['-uroot', '-B', '-e', sql], {
    encoding: 'utf8',
    maxBuffer: 200 * 1024 * 1024,
  }).trim();
};

const parseTsv = (output) => {
  if (!output) return [];
  const lines = output.split('\n').filter(Boolean);
  const headers = lines.shift().split('\t');
  return lines.map((line) => {
    const values = line.split('\t');
    return Object.fromEntries(headers.map((header, index) => [header, values[index] === 'NULL' ? '' : values[index]]));
  });
};

const fetchTaskTargetGuid = (taskId) => {
  const rows = parseTsv(runMysql(`
    SELECT target_guids
    FROM bim_data.bim_inspection_task
    WHERE task_id = ${Number(taskId)}
    LIMIT 1;
  `));
  if (!rows[0]) throw new Error(`任务不存在: ${taskId}`);
  const parsed = JSON.parse(rows[0].target_guids);
  if (!Array.isArray(parsed) || !parsed[0]) throw new Error(`任务 ${taskId} 没有绑定目标构件`);
  return String(parsed[0]);
};

const fetchElement = (guid) => {
  const rows = parseTsv(runMysql(`
    SELECT
      unique_id,
      category,
      level,
      room,
      bbox_min_x,
      bbox_min_y,
      bbox_min_z,
      bbox_max_x,
      bbox_max_y,
      bbox_max_z
    FROM bim_data.bim_element_property
    WHERE unique_id = ${sqlString(guid)}
    LIMIT 1;
  `));
  return rows[0] || null;
};

const hasBbox = (row) => {
  return row
    && row.bbox_min_x !== '' && row.bbox_min_y !== '' && row.bbox_min_z !== ''
    && row.bbox_max_x !== '' && row.bbox_max_y !== '' && row.bbox_max_z !== '';
};

const toNumber = (value) => Number(value || 0);

const contextPriority = (target, row) => {
  if (!hasBbox(target) || !hasBbox(row)) return 0;
  const ax = (toNumber(target.bbox_min_x) + toNumber(target.bbox_max_x)) / 2;
  const ay = (toNumber(target.bbox_min_y) + toNumber(target.bbox_max_y)) / 2;
  const az = (toNumber(target.bbox_min_z) + toNumber(target.bbox_max_z)) / 2;
  const bx = (toNumber(row.bbox_min_x) + toNumber(row.bbox_max_x)) / 2;
  const by = (toNumber(row.bbox_min_y) + toNumber(row.bbox_max_y)) / 2;
  const bz = (toNumber(row.bbox_min_z) + toNumber(row.bbox_max_z)) / 2;
  const distance = Math.hypot(ax - bx, ay - by, az - bz);
  const category = String(row.category || '').toLowerCase();
  let score = distance;
  if (
    category.includes('wall') || category.includes('floor') || category.includes('door')
    || category.includes('pipe') || category.includes('设备') || category.includes('墙')
    || category.includes('楼板') || category.includes('门') || category.includes('管')
  ) score -= 100;
  if (category.includes('furniture') || category.includes('家具') || category.includes('装饰')) score += 100;
  return score;
};

const fetchContextGuids = (target, targetGuid, radius, limit) => {
  if (hasBbox(target)) {
    const cx = (toNumber(target.bbox_min_x) + toNumber(target.bbox_max_x)) / 2;
    const cy = (toNumber(target.bbox_min_y) + toNumber(target.bbox_max_y)) / 2;
    const cz = (toNumber(target.bbox_min_z) + toNumber(target.bbox_max_z)) / 2;
    const levelClause = target.level ? `AND level = ${sqlString(target.level)}` : '';
    const rows = parseTsv(runMysql(`
      SELECT
        unique_id,
        category,
        level,
        room,
        bbox_min_x,
        bbox_min_y,
        bbox_min_z,
        bbox_max_x,
        bbox_max_y,
        bbox_max_z
      FROM bim_data.bim_element_property
      WHERE unique_id <> ${sqlString(targetGuid)}
        ${levelClause}
        AND bbox_min_x IS NOT NULL
        AND bbox_max_x >= ${cx - radius}
        AND bbox_min_x <= ${cx + radius}
        AND bbox_max_y >= ${cy - radius}
        AND bbox_min_y <= ${cy + radius}
        AND bbox_max_z >= ${cz - radius}
        AND bbox_min_z <= ${cz + radius};
    `));
    return rows
      .sort((a, b) => contextPriority(target, a) - contextPriority(target, b))
      .slice(0, limit)
      .map((row) => row.unique_id);
  }

  const where = target?.level ? `AND level = ${sqlString(target.level)}` : '';
  const rows = parseTsv(runMysql(`
    SELECT unique_id
    FROM bim_data.bim_element_property
    WHERE unique_id <> ${sqlString(targetGuid)}
      ${where}
    ORDER BY id ASC
    LIMIT ${Number(limit)};
  `));
  return rows.map((row) => row.unique_id);
};

const readGlb = (glbPath) => {
  const buffer = fs.readFileSync(glbPath);
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== GLB_MAGIC) {
    throw new Error(`不是合法 GLB: ${glbPath}`);
  }

  let offset = 12;
  let json = null;
  let bin = Buffer.alloc(0);
  while (offset + 8 <= buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.readUInt32LE(offset + 4);
    const chunk = buffer.slice(offset + 8, offset + 8 + chunkLength);
    if (chunkType === JSON_CHUNK) {
      json = JSON.parse(chunk.toString('utf8').replace(/\0+|\s+$/g, ''));
    } else if (chunkType === BIN_CHUNK) {
      bin = chunk;
    }
    offset += 8 + chunkLength;
  }

  if (!json) throw new Error(`GLB 缺少 JSON chunk: ${glbPath}`);
  return { json, bin };
};

const pad4 = (value) => (4 - (value % 4)) % 4;
const uniqueIdOf = (node) => node?.extras?.UniqueId || node?.extras?.uniqueId || node?.extras?.unique_id;

const nodeLocalMatrix = (node) => {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) {
    return new Matrix4().fromArray(node.matrix);
  }
  const translation = new Vector3(...(node.translation || [0, 0, 0]));
  const rotation = new Quaternion(...(node.rotation || [0, 0, 0, 1]));
  const scale = new Vector3(...(node.scale || [1, 1, 1]));
  return new Matrix4().compose(translation, rotation, scale);
};

const buildWorldMatrices = (gltf) => {
  const nodes = gltf.nodes || [];
  const childSet = new Set();
  for (const node of nodes) {
    for (const child of node.children || []) childSet.add(child);
  }
  const roots = nodes.map((_, index) => index).filter((index) => !childSet.has(index));
  const worldMatrices = new Map();

  const visit = (index, parentMatrix) => {
    const local = nodeLocalMatrix(nodes[index]);
    const world = parentMatrix ? parentMatrix.clone().multiply(local) : local;
    worldMatrices.set(index, world);
    for (const child of nodes[index].children || []) visit(child, world);
  };

  for (const root of roots) visit(root, null);
  return worldMatrices;
};

const collectSubtree = (gltf, rootIndex, selected) => {
  if (selected.has(rootIndex)) return;
  selected.add(rootIndex);
  for (const child of gltf.nodes?.[rootIndex]?.children || []) {
    collectSubtree(gltf, child, selected);
  }
};

const findSelectedNodeRoots = (gltf, guids) => {
  const wanted = new Set(guids);
  const nodes = gltf.nodes || [];
  const selected = [];
  for (let index = 0; index < nodes.length; index += 1) {
    if (wanted.has(uniqueIdOf(nodes[index]))) selected.push(index);
  }

  const selectedSet = new Set(selected);
  return selected.filter((index) => {
    let isChildOfSelected = false;
    const walk = (parentIndex) => {
      for (const child of nodes[parentIndex]?.children || []) {
        if (child === index) {
          isChildOfSelected = true;
          return;
        }
        walk(child);
      }
    };
    for (const otherIndex of selectedSet) {
      if (otherIndex !== index) walk(otherIndex);
      if (isChildOfSelected) break;
    }
    return !isChildOfSelected;
  });
};

const extractModelGuids = (gltf) => {
  const ids = new Set();
  for (const node of gltf.nodes || []) {
    const id = uniqueIdOf(node);
    if (id) ids.add(id);
  }
  return ids;
};

const transformBounds = (min, max, matrix) => {
  const corners = [
    [min[0], min[1], min[2]],
    [min[0], min[1], max[2]],
    [min[0], max[1], min[2]],
    [min[0], max[1], max[2]],
    [max[0], min[1], min[2]],
    [max[0], min[1], max[2]],
    [max[0], max[1], min[2]],
    [max[0], max[1], max[2]],
  ].map((point) => new Vector3(...point).applyMatrix4(matrix));

  return corners.reduce((bounds, point) => ({
    min: [
      Math.min(bounds.min[0], point.x),
      Math.min(bounds.min[1], point.y),
      Math.min(bounds.min[2], point.z),
    ],
    max: [
      Math.max(bounds.max[0], point.x),
      Math.max(bounds.max[1], point.y),
      Math.max(bounds.max[2], point.z),
    ],
  }), {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  });
};

const mergeBounds = (a, b) => {
  if (!a) return b;
  if (!b) return a;
  return {
    min: [
      Math.min(a.min[0], b.min[0]),
      Math.min(a.min[1], b.min[1]),
      Math.min(a.min[2], b.min[2]),
    ],
    max: [
      Math.max(a.max[0], b.max[0]),
      Math.max(a.max[1], b.max[1]),
      Math.max(a.max[2], b.max[2]),
    ],
  };
};

const nodeBounds = (gltf, nodeIndex, worldMatrices) => {
  const node = gltf.nodes?.[nodeIndex];
  const mesh = gltf.meshes?.[node?.mesh];
  if (!mesh) return null;
  let bounds = null;
  for (const primitive of mesh.primitives || []) {
    const accessor = gltf.accessors?.[primitive.attributes?.POSITION];
    if (!accessor?.min || !accessor?.max) continue;
    bounds = mergeBounds(bounds, transformBounds(accessor.min, accessor.max, worldMatrices.get(nodeIndex)));
  }
  return bounds;
};

const centerOf = (bounds) => [
  (bounds.min[0] + bounds.max[0]) / 2,
  (bounds.min[1] + bounds.max[1]) / 2,
  (bounds.min[2] + bounds.max[2]) / 2,
];

const pickModelContextGuids = (gltf, targetGuid, limit) => {
  const worldMatrices = buildWorldMatrices(gltf);
  const elements = [];
  for (let index = 0; index < (gltf.nodes || []).length; index += 1) {
    const guid = uniqueIdOf(gltf.nodes[index]);
    if (!guid) continue;
    const bounds = nodeBounds(gltf, index, worldMatrices);
    if (!bounds) continue;
    elements.push({ guid, index, bounds });
  }

  const target = elements.find((item) => item.guid === targetGuid);
  if (!target) return [];
  const targetCenter = centerOf(target.bounds);
  return elements
    .filter((item) => item.guid !== targetGuid)
    .map((item) => {
      const center = centerOf(item.bounds);
      return {
        guid: item.guid,
        distance: Math.hypot(center[0] - targetCenter[0], center[1] - targetCenter[1], center[2] - targetCenter[2]),
      };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map((item) => item.guid);
};

const cloneJson = (value) => JSON.parse(JSON.stringify(value));
const add = (set, value) => {
  if (value !== undefined && value !== null && value >= 0) set.add(value);
};

const collectTextureFromInfo = (info, textureSet) => {
  if (info && typeof info.index === 'number') textureSet.add(info.index);
};

const collectMaterialTextures = (material, textureSet) => {
  if (!material) return;
  const pbr = material.pbrMetallicRoughness || {};
  collectTextureFromInfo(pbr.baseColorTexture, textureSet);
  collectTextureFromInfo(pbr.metallicRoughnessTexture, textureSet);
  collectTextureFromInfo(material.normalTexture, textureSet);
  collectTextureFromInfo(material.occlusionTexture, textureSet);
  collectTextureFromInfo(material.emissiveTexture, textureSet);

  const extensions = material.extensions || {};
  for (const extension of Object.values(extensions)) {
    if (!extension || typeof extension !== 'object') continue;
    for (const value of Object.values(extension)) {
      if (value && typeof value === 'object' && typeof value.index === 'number') {
        textureSet.add(value.index);
      }
    }
  }
};

const collectDependencies = (gltf, selectedNodes) => {
  const nodeSet = new Set();
  const meshSet = new Set();
  const accessorSet = new Set();
  const bufferViewSet = new Set();
  const materialSet = new Set();
  const textureSet = new Set();
  const imageSet = new Set();
  const samplerSet = new Set();

  for (const root of selectedNodes) collectSubtree(gltf, root, nodeSet);
  for (const nodeIndex of nodeSet) add(meshSet, gltf.nodes?.[nodeIndex]?.mesh);

  for (const meshIndex of meshSet) {
    const mesh = gltf.meshes?.[meshIndex];
    for (const primitive of mesh?.primitives || []) {
      add(accessorSet, primitive.indices);
      add(materialSet, primitive.material);
      for (const accessorIndex of Object.values(primitive.attributes || {})) add(accessorSet, accessorIndex);
      for (const target of primitive.targets || []) {
        for (const accessorIndex of Object.values(target || {})) add(accessorSet, accessorIndex);
      }
      add(bufferViewSet, primitive.extensions?.KHR_draco_mesh_compression?.bufferView);
    }
  }

  for (const accessorIndex of accessorSet) {
    const accessor = gltf.accessors?.[accessorIndex];
    add(bufferViewSet, accessor?.bufferView);
    add(bufferViewSet, accessor?.sparse?.indices?.bufferView);
    add(bufferViewSet, accessor?.sparse?.values?.bufferView);
  }

  for (const materialIndex of materialSet) {
    collectMaterialTextures(gltf.materials?.[materialIndex], textureSet);
  }

  for (const textureIndex of textureSet) {
    const texture = gltf.textures?.[textureIndex];
    add(imageSet, texture?.source);
    add(samplerSet, texture?.sampler);
  }

  for (const imageIndex of imageSet) {
    add(bufferViewSet, gltf.images?.[imageIndex]?.bufferView);
  }

  return { nodeSet, meshSet, accessorSet, bufferViewSet, materialSet, textureSet, imageSet, samplerSet };
};

const copySelected = (source, selectedSet, remapItem) => {
  const map = new Map();
  const output = [];
  for (const oldIndex of [...selectedSet].sort((a, b) => a - b)) {
    map.set(oldIndex, output.length);
    output.push(cloneJson(source[oldIndex]));
  }
  if (remapItem) output.forEach((item, newIndex) => remapItem(item, [...map.keys()][newIndex], map));
  return { output, map };
};

const remapTextureInfo = (info, textureMap) => {
  if (info && typeof info.index === 'number') info.index = textureMap.get(info.index);
};

const remapMaterialTextures = (material, textureMap) => {
  if (!material) return;
  const pbr = material.pbrMetallicRoughness || {};
  remapTextureInfo(pbr.baseColorTexture, textureMap);
  remapTextureInfo(pbr.metallicRoughnessTexture, textureMap);
  remapTextureInfo(material.normalTexture, textureMap);
  remapTextureInfo(material.occlusionTexture, textureMap);
  remapTextureInfo(material.emissiveTexture, textureMap);

  const extensions = material.extensions || {};
  for (const extension of Object.values(extensions)) {
    if (!extension || typeof extension !== 'object') continue;
    for (const value of Object.values(extension)) {
      if (value && typeof value === 'object' && typeof value.index === 'number') {
        value.index = textureMap.get(value.index);
      }
    }
  }
};

const remapPrimitiveAccessors = (primitive, accessorMap, materialMap, bufferViewMap) => {
  if (typeof primitive.indices === 'number') primitive.indices = accessorMap.get(primitive.indices);
  if (typeof primitive.material === 'number') primitive.material = materialMap.get(primitive.material);
  for (const key of Object.keys(primitive.attributes || {})) {
    primitive.attributes[key] = accessorMap.get(primitive.attributes[key]);
  }
  for (const target of primitive.targets || []) {
    for (const key of Object.keys(target || {})) {
      target[key] = accessorMap.get(target[key]);
    }
  }
  const draco = primitive.extensions?.KHR_draco_mesh_compression;
  if (draco && typeof draco.bufferView === 'number') draco.bufferView = bufferViewMap.get(draco.bufferView);
};

const compactBin = (sourceGltf, sourceBin, bufferViewSet) => {
  const oldToNew = new Map();
  const bufferViews = [];
  const chunks = [];
  let offset = 0;

  for (const oldIndex of [...bufferViewSet].sort((a, b) => a - b)) {
    const view = cloneJson(sourceGltf.bufferViews[oldIndex]);
    const start = view.byteOffset || 0;
    const length = view.byteLength || 0;
    const padding = pad4(offset);
    if (padding) {
      chunks.push(Buffer.alloc(padding));
      offset += padding;
    }
    view.buffer = 0;
    view.byteOffset = offset;
    oldToNew.set(oldIndex, bufferViews.length);
    bufferViews.push(view);
    chunks.push(sourceBin.slice(start, start + length));
    offset += length;
  }

  const finalPadding = pad4(offset);
  if (finalPadding) chunks.push(Buffer.alloc(finalPadding));
  return { bufferViews, bufferViewMap: oldToNew, bin: Buffer.concat(chunks) };
};

const createSubsetGlb = (sourceGltf, sourceBin, rootNodeIndexes) => {
  if (rootNodeIndexes.length === 0) return null;

  const worldMatrices = buildWorldMatrices(sourceGltf);
  const deps = collectDependencies(sourceGltf, rootNodeIndexes);
  const { bufferViews, bufferViewMap, bin } = compactBin(sourceGltf, sourceBin, deps.bufferViewSet);
  const accessors = copySelected(sourceGltf.accessors || [], deps.accessorSet, (accessor) => {
    if (typeof accessor.bufferView === 'number') accessor.bufferView = bufferViewMap.get(accessor.bufferView);
    if (typeof accessor.sparse?.indices?.bufferView === 'number') {
      accessor.sparse.indices.bufferView = bufferViewMap.get(accessor.sparse.indices.bufferView);
    }
    if (typeof accessor.sparse?.values?.bufferView === 'number') {
      accessor.sparse.values.bufferView = bufferViewMap.get(accessor.sparse.values.bufferView);
    }
  });
  const samplers = copySelected(sourceGltf.samplers || [], deps.samplerSet);
  const images = copySelected(sourceGltf.images || [], deps.imageSet, (image) => {
    if (typeof image.bufferView === 'number') image.bufferView = bufferViewMap.get(image.bufferView);
  });
  const textures = copySelected(sourceGltf.textures || [], deps.textureSet, (texture) => {
    if (typeof texture.source === 'number') texture.source = images.map.get(texture.source);
    if (typeof texture.sampler === 'number') texture.sampler = samplers.map.get(texture.sampler);
  });
  const materials = copySelected(sourceGltf.materials || [], deps.materialSet, (material) => {
    remapMaterialTextures(material, textures.map);
  });
  const meshes = copySelected(sourceGltf.meshes || [], deps.meshSet, (mesh) => {
    for (const primitive of mesh.primitives || []) {
      remapPrimitiveAccessors(primitive, accessors.map, materials.map, bufferViewMap);
    }
  });
  const nodes = copySelected(sourceGltf.nodes || [], deps.nodeSet, (node, oldIndex, nodeMap) => {
    if (typeof node.mesh === 'number') node.mesh = meshes.map.get(node.mesh);
    if (Array.isArray(node.children)) node.children = node.children.map((child) => nodeMap.get(child)).filter((child) => child !== undefined);
    if (rootNodeIndexes.includes(oldIndex)) {
      delete node.translation;
      delete node.rotation;
      delete node.scale;
      node.matrix = worldMatrices.get(oldIndex).toArray().map((value) => Number(value.toFixed(8)));
    }
  });

  const rootNodes = rootNodeIndexes.map((oldIndex) => nodes.map.get(oldIndex)).filter((index) => index !== undefined);
  const gltf = {
    asset: sourceGltf.asset || { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: rootNodes }],
    nodes: nodes.output,
    meshes: meshes.output,
    accessors: accessors.output,
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  };

  for (const key of ['extensionsUsed', 'extensionsRequired']) {
    if (sourceGltf[key]) gltf[key] = cloneJson(sourceGltf[key]);
  }
  if (materials.output.length) gltf.materials = materials.output;
  if (textures.output.length) gltf.textures = textures.output;
  if (images.output.length) gltf.images = images.output;
  if (samplers.output.length) gltf.samplers = samplers.output;

  return { gltf, bin };
};

const writeGlb = (subset, outPath) => {
  const jsonBufferRaw = Buffer.from(JSON.stringify(subset.gltf));
  const jsonPadding = pad4(jsonBufferRaw.length);
  const jsonBuffer = Buffer.concat([jsonBufferRaw, Buffer.alloc(jsonPadding, 0x20)]);
  const bin = subset.bin;
  const totalLength = 12 + 8 + jsonBuffer.length + 8 + bin.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(GLB_MAGIC, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
  jsonHeader.writeUInt32LE(JSON_CHUNK, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(bin.length, 0);
  binHeader.writeUInt32LE(BIN_CHUNK, 4);

  fs.writeFileSync(outPath, Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, bin]));
};

const safeName = (value) => String(value).replace(/[^A-Za-z0-9_.-]/g, '_');

const updateTargetModelUrl = (targetGuid, modelUrl) => {
  runMysql(`
    UPDATE bim_data.bim_element_property
    SET model_url = ${sqlString(modelUrl)}
    WHERE unique_id = ${sqlString(targetGuid)};
  `);
};

const fileSize = (filePath) => fs.statSync(filePath).size;

const main = async () => {
  const options = parseArgs();
  if (options.help || !options.source || !options.taskId) {
    printUsage();
    process.exit(options.help ? 0 : 1);
  }

  const sourcePath = path.resolve(options.source);
  if (!fs.existsSync(sourcePath)) throw new Error(`原始GLB不存在: ${sourcePath}`);

  const targetGuid = fetchTaskTargetGuid(options.taskId);
  const target = fetchElement(targetGuid);
  if (!target) throw new Error(`数据库中没有目标构件: ${targetGuid}`);

  const contextCandidates = fetchContextGuids(
    target,
    targetGuid,
    Number(options.radius),
    Math.max(Number(options.limit) * 50, Number(options.limit)),
  );
  const taskDir = path.resolve(options.outDir, `task_${options.taskId}`);
  fs.mkdirSync(taskDir, { recursive: true });

  console.log(`加载原始 GLB: ${sourcePath}`);
  const { json, bin } = readGlb(sourcePath);
  const modelGuids = extractModelGuids(json);
  let contextGuids = contextCandidates
    .filter((guid) => modelGuids.has(guid))
    .slice(0, Number(options.limit));
  if (contextGuids.length < Number(options.limit)) {
    const modelNearest = pickModelContextGuids(json, targetGuid, Number(options.limit));
    for (const guid of modelNearest) {
      if (!contextGuids.includes(guid)) contextGuids.push(guid);
      if (contextGuids.length >= Number(options.limit)) break;
    }
  }

  const targetRoots = findSelectedNodeRoots(json, [targetGuid]);
  if (targetRoots.length === 0) {
    throw new Error(`GLB 中没有找到目标 UniqueId: ${targetGuid}`);
  }
  const contextRoots = findSelectedNodeRoots(json, contextGuids);

  const targetFile = `target_${safeName(targetGuid)}.glb`;
  const targetOut = path.join(taskDir, targetFile);
  const contextOut = path.join(taskDir, 'context.glb');
  const fullFloorOut = path.join(taskDir, 'full_floor.glb');

  writeGlb(createSubsetGlb(json, bin, targetRoots), targetOut);
  const contextSubset = createSubsetGlb(json, bin, contextRoots);
  if (contextSubset) {
    writeGlb(contextSubset, contextOut);
  } else {
    writeGlb(createSubsetGlb(json, bin, targetRoots), contextOut);
  }
  if (fs.existsSync(fullFloorOut)) fs.unlinkSync(fullFloorOut);
  try {
    fs.linkSync(sourcePath, fullFloorOut);
  } catch {
    fs.copyFileSync(sourcePath, fullFloorOut);
  }

  const targetUrl = `/mr-packages/task_${options.taskId}/${targetFile}`;
  updateTargetModelUrl(targetGuid, targetUrl);

  console.log('========================================');
  console.log('MR 任务包生成完成');
  console.log('========================================');
  console.log(`任务ID          : ${options.taskId}`);
  console.log(`目标构件        : ${targetGuid}`);
  console.log(`目标节点数      : ${targetRoots.length}`);
  console.log(`上下文GUID数    : ${contextGuids.length}`);
  console.log(`上下文命中节点数: ${contextRoots.length}`);
  console.log(`目标GLB         : ${path.relative(process.cwd(), targetOut)} (${fileSize(targetOut)} bytes)`);
  console.log(`上下文GLB       : ${path.relative(process.cwd(), contextOut)} (${fileSize(contextOut)} bytes)`);
  console.log(`整层GLB         : ${path.relative(process.cwd(), fullFloorOut)} (${fileSize(fullFloorOut)} bytes)`);
  console.log(`数据库model_url : ${targetUrl}`);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
