#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DEFAULT_SUMMARY = 'experiments/mr_task_package/summary.csv';

const parseArgs = () => {
  const args = process.argv.slice(2);
  const options = { summary: DEFAULT_SUMMARY };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--summary') options.summary = args[++i];
    else if (args[i] === '--help') options.help = true;
  }
  return options;
};

const usage = () => {
  console.log(`
用法:
  node scripts/export_mr_package_metrics.mjs --summary experiments/mr_task_package/summary.csv

说明:
  前端点击“实测Web指标”后，指标会写入 bim_task_package_metrics。
  本脚本读取每个任务 full_floor/task_local 最新指标，并回填 summary_with_metrics.csv / summary_with_metrics.md。
`);
};

const runMysql = (sql) => execFileSync('mysql', ['-uroot', '-B', '-e', sql], {
  encoding: 'utf8',
  maxBuffer: 100 * 1024 * 1024,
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

const parseCsvLine = (line) => {
  const values = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && quoted && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
};

const readCsv = (filePath) => {
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  const headers = parseCsvLine(lines.shift());
  return lines.map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] || '']));
  });
};

const csvEscape = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const writeCsv = (filePath, rows) => {
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ].join('\n');
  fs.writeFileSync(filePath, csv + '\n');
};

const fetchLatestMetrics = (taskIds) => {
  if (!taskIds.length) return new Map();
  const rows = parseTsv(runMysql(`
    SELECT
      m.task_id,
      m.package_type,
      m.download_time,
      m.load_time,
      m.memory_usage,
      m.fps
    FROM bim_data.bim_task_package_metrics m
    INNER JOIN (
      SELECT task_id, package_type, MAX(metric_id) AS metric_id
      FROM bim_data.bim_task_package_metrics
      WHERE task_id IN (${taskIds.map(Number).join(',')})
      GROUP BY task_id, package_type
    ) latest ON latest.metric_id = m.metric_id;
  `));

  const result = new Map();
  for (const row of rows) {
    const key = `${row.task_id}:${row.package_type}`;
    result.set(key, row);
  }
  return result;
};

const formatNumber = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const number = Number(value);
  return Number.isFinite(number) ? String(Math.round(number * 10) / 10) : '';
};

const formatBytes = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  if (number < 1024 * 1024) return `${(number / 1024).toFixed(1)} KB`;
  return `${(number / 1024 / 1024).toFixed(2)} MB`;
};

const formatMs = (value) => value ? `${value} ms` : '';

const writeMarkdown = (filePath, rows) => {
  const lines = [
    '# MR Task Package Experiment Summary With Web Metrics',
    '',
    '| Task ID | Target Type | Target Name | Full Package | Local Package | Size Reduction | Full Download | Local Download | Full Load | Local Load | Full Memory | Local Memory | Full FPS | Local FPS | Context Count |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const row of rows) {
    lines.push(`| ${row['Task ID']} | ${row['Target Type']} | ${row['Target Name']} | ${formatBytes(row['Full Package Size'])} | ${formatBytes(row['Local Package Size'])} | ${row['Size Reduction']} | ${formatMs(row['Full Download Time'])} | ${formatMs(row['Local Download Time'])} | ${formatMs(row['Full Load Time'])} | ${formatMs(row['Local Load Time'])} | ${formatBytes(row['Full Memory'])} | ${formatBytes(row['Local Memory'])} | ${row['Full FPS']} | ${row['Local FPS']} | ${row['Context Component Count']} |`);
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n');
};

const main = () => {
  const options = parseArgs();
  if (options.help) {
    usage();
    return;
  }
  if (!fs.existsSync(options.summary)) throw new Error(`汇总表不存在: ${options.summary}`);

  const rows = readCsv(options.summary);
  const taskIds = rows.map((row) => row['Task ID']).filter(Boolean);
  const metrics = fetchLatestMetrics(taskIds);

  for (const row of rows) {
    const taskId = row['Task ID'];
    const full = metrics.get(`${taskId}:full_floor`);
    const local = metrics.get(`${taskId}:task_local`);
    if (full) {
      row['Full Download Time'] = formatNumber(full.download_time);
      row['Full Load Time'] = formatNumber(full.load_time);
      row['Full Memory'] = formatNumber(full.memory_usage);
      row['Full FPS'] = formatNumber(full.fps);
    }
    if (local) {
      row['Local Download Time'] = formatNumber(local.download_time);
      row['Local Load Time'] = formatNumber(local.load_time);
      row['Local Memory'] = formatNumber(local.memory_usage);
      row['Local FPS'] = formatNumber(local.fps);
    }
  }

  const dir = path.dirname(options.summary);
  const csvPath = path.join(dir, 'summary_with_metrics.csv');
  const mdPath = path.join(dir, 'summary_with_metrics.md');
  writeCsv(csvPath, rows);
  writeMarkdown(mdPath, rows);
  console.log(`已导出: ${csvPath}`);
  console.log(`已导出: ${mdPath}`);
};

main();
