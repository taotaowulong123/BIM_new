#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DEFAULT_SOURCE = 'public/NewProject1.4.glb';
const DEFAULT_COUNT = 10;
const OUT_DIR = 'experiments/mr_task_package';

const PATTERNS = [
  { type: 'wall', label: '墙', re: /墙/ },
  { type: 'floor', label: '楼板/地坪', re: /楼板|地坪|板/ },
  { type: 'beam', label: '梁', re: /梁|^[0-9]{2,4}[xX][0-9]{2,4}/ },
  { type: 'column', label: '柱', re: /柱|YBZ|GBZ|KZ|构造柱/ },
  { type: 'window_related', label: '窗相关构件', re: /窗/ },
  { type: 'surface', label: '表面构件', re: /表面/ },
  { type: 'roof', label: '屋面/屋顶', re: /屋面|屋顶|瓦/ },
  { type: 'stair_or_road', label: '楼梯/道路', re: /楼梯|道路/ },
  { type: 'dense_area', label: '高密度区域构件', re: /墙|楼板|地坪|^[0-9]{2,4}[xX][0-9]{2,4}|YBZ|GBZ|KZ/ },
  { type: 'sparse_area', label: '低密度区域构件', re: /墙|楼板|地坪|^[0-9]{2,4}[xX][0-9]{2,4}|YBZ|GBZ|KZ|表面/ },
];

const parseArgs = () => {
  const args = process.argv.slice(2);
  const options = { source: DEFAULT_SOURCE, count: DEFAULT_COUNT };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--source') options.source = args[++i];
    else if (args[i] === '--count') options.count = Number(args[++i]);
    else if (args[i] === '--help') options.help = true;
  }
  return options;
};

const usage = () => {
  console.log(`
用法:
  node scripts/run_mr_package_experiment.mjs --source public/NewProject1.4.glb --count 10

输出:
  experiments/mr_task_package/summary.csv
  experiments/mr_task_package/summary.md
`);
};

const sqlString = (value) => `'${String(value).replace(/'/g, "''")}'`;

const runMysql = (sql) => execFileSync('mysql', ['-uroot', '-B', '-e', sql], {
  encoding: 'utf8',
  maxBuffer: 200 * 1024 * 1024,
}).trim();

const parseTsv = (output) => {
  if (!output) return [];
  const lines = output.split('\n').filter(Boolean);
  const headers = lines.shift().split('\t');
  return lines.map((line) => {
    const values = line.split('\t');
    return Object.fromEntries(headers.map((header, index) => [header, values[index] === 'NULL' ? '' : values[index]]));
  });
};

const readGlbJson = (glbPath) => {
  const buffer = fs.readFileSync(glbPath);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error(`不是合法 GLB: ${glbPath}`);
  const jsonLength = buffer.readUInt32LE(12);
  return JSON.parse(buffer.slice(20, 20 + jsonLength).toString('utf8').replace(/\0+|\s+$/g, ''));
};

const uniqueIdOf = (node) => node?.extras?.UniqueId || node?.extras?.uniqueId || node?.extras?.unique_id;

const extractMeshElements = (gltf) => {
  const elements = [];
  const seen = new Set();
  for (const node of gltf.nodes || []) {
    const guid = uniqueIdOf(node);
    if (!guid || seen.has(guid) || typeof node.mesh !== 'number') continue;
    seen.add(guid);
    elements.push({ guid, name: node.name || '', mesh: node.mesh });
  }
  return elements;
};

const fetchDbRows = () => {
  const rows = parseTsv(runMysql(`
    SELECT unique_id, name, category
    FROM bim_data.bim_element_property
    WHERE unique_id IS NOT NULL AND unique_id <> '';
  `));
  return new Map(rows.map((row) => [row.unique_id, row]));
};

const chooseSamples = (elements, dbRows, count) => {
  const dbMatched = elements
    .filter((item) => dbRows.has(item.guid))
    .map((item) => ({
      ...item,
      dbName: dbRows.get(item.guid)?.name || '',
      category: dbRows.get(item.guid)?.category || '',
    }));

  const selected = [];
  const used = new Set();

  for (const pattern of PATTERNS) {
    const candidates = dbMatched.filter((item) => pattern.re.test(`${item.name} ${item.dbName} ${item.category}`));
    if (!candidates.length) continue;
    const index = pattern.type === 'sparse_area'
      ? Math.max(0, candidates.length - 1)
      : Math.floor(candidates.length / 2);
    const item = candidates[index];
    if (used.has(item.guid)) continue;
    selected.push({ ...item, targetType: pattern.label, targetTypeCode: pattern.type });
    used.add(item.guid);
    if (selected.length >= count) break;
  }

  for (const item of dbMatched) {
    if (selected.length >= count) break;
    if (used.has(item.guid)) continue;
    selected.push({ ...item, targetType: '补充样本', targetTypeCode: 'fallback' });
    used.add(item.guid);
  }

  return selected.slice(0, count);
};

const createTask = (sample, index) => {
  const title = `MR实验-${String(index + 1).padStart(2, '0')}-${sample.targetType}-${sample.name || sample.dbName || sample.guid}`;
  const rows = parseTsv(runMysql(`
    INSERT INTO bim_data.bim_inspection_task
      (title, target_guids, inspect_types, assignee, device_type, source, task_status, created_by, remark)
    VALUES
      (
        ${sqlString(title)},
        CAST(${sqlString(JSON.stringify([sample.guid]))} AS JSON),
        CAST(${sqlString(JSON.stringify(['MR任务包轻量化']))} AS JSON),
        'experiment',
        'web',
        'experiment',
        'dispatched',
        'batch-script',
        ${sqlString(`source=NewProject1.4.glb; targetType=${sample.targetType}`)}
      );
    SELECT LAST_INSERT_ID() AS task_id;
  `));
  return rows[0].task_id;
};

const extractGuidsFromGlb = (glbPath) => {
  const gltf = readGlbJson(glbPath);
  const ids = new Set();
  for (const node of gltf.nodes || []) {
    const id = uniqueIdOf(node);
    if (id) ids.add(id);
  }
  for (const mesh of gltf.meshes || []) {
    const id = uniqueIdOf(mesh);
    if (id) ids.add(id);
  }
  return ids;
};

const bytes = (filePath) => fs.statSync(filePath).size;
const percentReduced = (full, local) => full ? Math.max(0, (1 - local / full) * 100) : 0;
const mb = (value) => value / 1024 / 1024;

const runPackager = (source, taskId) => {
  execFileSync('node', ['scripts/build_mr_task_package.mjs', '--source', source, '--task-id', String(taskId)], {
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: 200 * 1024 * 1024,
  });
};

const csvEscape = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const writeReports = (rows, source) => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const csvHeaders = [
    'Task ID',
    'Target Type',
    'Target Name',
    'Target GUID',
    'Full Package Size',
    'Target GLB Size',
    'Context GLB Size',
    'Local Package Size',
    'Size Reduction',
    'Context Component Count',
    'GUID Match Rate',
    'Full Download Time',
    'Local Download Time',
    'Full Load Time',
    'Local Load Time',
    'Full Memory',
    'Local Memory',
    'Full FPS',
    'Local FPS',
  ];
  const csv = [
    csvHeaders.join(','),
    ...rows.map((row) => csvHeaders.map((header) => csvEscape(row[header])).join(',')),
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'summary.csv'), csv + '\n');

  const mdRows = rows.map((row) => `| ${row['Task ID']} | ${row['Target Type']} | ${row['Target Name']} | ${mb(row['Full Package Size']).toFixed(2)} MB | ${(row['Local Package Size'] / 1024).toFixed(1)} KB | ${row['Size Reduction']} | ${row['Context Component Count']} | ${row['GUID Match Rate']} |`);
  const md = [
    '# MR Task Package Experiment Summary',
    '',
    `Source GLB: \`${source}\``,
    '',
    '| Task ID | Target Type | Target Name | Full Package | Local Package | Size Reduction | Context Count | GUID Match |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |',
    ...mdRows,
    '',
    'Web-measured download/load/memory/FPS columns are left blank until each task is measured from the task package dialog.',
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'summary.md'), md + '\n');
};

const main = () => {
  const options = parseArgs();
  if (options.help) {
    usage();
    return;
  }
  const source = path.resolve(options.source);
  if (!fs.existsSync(source)) throw new Error(`源 GLB 不存在: ${source}`);

  console.log(`读取模型: ${source}`);
  const gltf = readGlbJson(source);
  const elements = extractMeshElements(gltf);
  const dbRows = fetchDbRows();
  const samples = chooseSamples(elements, dbRows, Number(options.count));
  if (samples.length === 0) throw new Error('没有找到可用于实验的数据库匹配构件');

  console.log(`选中实验样本: ${samples.length}`);
  const rows = [];
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i];
    const taskId = createTask(sample, i);
    console.log(`[${i + 1}/${samples.length}] task_id=${taskId} ${sample.targetType} ${sample.name || sample.dbName}`);
    runPackager(options.source, taskId);

    const taskDir = path.join('public/mr-packages', `task_${taskId}`);
    const targetFile = fs.readdirSync(taskDir).find((name) => name.startsWith('target_') && name.endsWith('.glb'));
    const targetPath = path.join(taskDir, targetFile);
    const contextPath = path.join(taskDir, 'context.glb');
    const fullPath = path.join(taskDir, 'full_floor.glb');
    const targetSize = bytes(targetPath);
    const contextSize = bytes(contextPath);
    const fullSize = bytes(fullPath);
    const localSize = targetSize + contextSize;
    const contextIds = extractGuidsFromGlb(contextPath);
    const targetIds = extractGuidsFromGlb(targetPath);
    const packageIds = new Set([...contextIds, ...targetIds]);
    let matched = 0;
    for (const id of packageIds) if (dbRows.has(id)) matched += 1;
    const matchRate = packageIds.size ? (matched / packageIds.size * 100) : 0;

    rows.push({
      'Task ID': taskId,
      'Target Type': sample.targetType,
      'Target Name': sample.name || sample.dbName,
      'Target GUID': sample.guid,
      'Full Package Size': fullSize,
      'Target GLB Size': targetSize,
      'Context GLB Size': contextSize,
      'Local Package Size': localSize,
      'Size Reduction': `${percentReduced(fullSize, localSize).toFixed(2)}%`,
      'Context Component Count': contextIds.size,
      'GUID Match Rate': `${matchRate.toFixed(2)}%`,
      'Full Download Time': '',
      'Local Download Time': '',
      'Full Load Time': '',
      'Local Load Time': '',
      'Full Memory': '',
      'Local Memory': '',
      'Full FPS': '',
      'Local FPS': '',
    });
  }

  writeReports(rows, options.source);
  console.log(`实验汇总已生成: ${OUT_DIR}/summary.csv`);
  console.log(`实验汇总已生成: ${OUT_DIR}/summary.md`);
};

main();
