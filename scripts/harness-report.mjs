#!/usr/bin/env node
// Summarises .harness/tool-log.jsonl (written by .claude/hooks/log-tool.mjs) per story stage:
// tool calls, what was read and how much, product documents opened outside the stages that may
// read them, and token usage from the transcripts.   node scripts/harness-report.mjs [StoryId]
import { existsSync, readFileSync } from 'node:fs';

const LOG = '.harness/tool-log.jsonl';
const PRODUCT = /^docs\/(product|epics|adr)\/|^docs\/design\/README\.md$|\/decisions\.md$/;
const MAY_READ_PRODUCT = ['CONTEXT', 'BACKLOG_SYNC', 'EPIC_REVIEW'];
if (!existsSync(LOG)) {
  console.log(`${LOG} not found: no tool call was logged yet`);
  process.exit(0);
}
const lines = (path) =>
  readFileSync(path, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
const only = process.argv[2];
const records = lines(LOG).filter((record) => !only || record.story === only);
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

function tokens(path) {
  if (!path || !existsSync(path)) return null;
  const sum = { input: 0, cache_read: 0, cache_write: 0, output: 0, turns: 0 };
  for (const entry of lines(path)) {
    const usage = entry.message?.usage;
    if (!usage) continue;
    sum.input += usage.input_tokens ?? 0;
    sum.cache_read += usage.cache_read_input_tokens ?? 0;
    sum.cache_write += usage.cache_creation_input_tokens ?? 0;
    sum.output += usage.output_tokens ?? 0;
    sum.turns += 1;
  }
  return sum;
}

const groups = new Map();
for (const record of records) {
  const key = `${record.story ?? '—'} · ${record.stage ?? 'no stage'} · ${record.agent ? `agent ${String(record.agent).slice(0, 8)}` : 'main session'}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(record);
}

for (const [key, items] of groups) {
  const calls = items.filter((item) => item.event === 'PostToolUse');
  const byTool = {};
  for (const call of calls) byTool[call.tool] = (byTool[call.tool] ?? 0) + 1;
  const reads = calls.filter((call) => call.tool === 'Read' && call.path);
  const perFile = {};
  for (const read of reads) {
    perFile[read.path] ??= { times: 0, bytes: 0 };
    perFile[read.path].times += 1;
    perFile[read.path].bytes += read.out_bytes;
  }
  const viaShell = [...new Set(calls.flatMap((call) => call.files ?? []))];
  const stage = items[0].stage;
  const stray = [...Object.keys(perFile), ...viaShell].filter(
    (path) => PRODUCT.test(path) && !MAY_READ_PRODUCT.includes(stage) && stage !== 'CLARIFICATION',
  );
  console.log(`\n== ${key}`);
  console.log(`   ${items[0].ts} → ${items.at(-1).ts}`);
  console.log(
    `   calls: ${calls.length}  ${Object.entries(byTool)
      .map(([tool, count]) => `${tool} ${count}`)
      .join(', ')}`,
  );
  console.log(
    `   read: ${Object.keys(perFile).length} files, ${kb(reads.reduce((total, read) => total + read.out_bytes, 0))}; all tool output ${kb(calls.reduce((total, call) => total + call.out_bytes, 0))}`,
  );
  for (const [path, stat] of Object.entries(perFile)
    .sort((a, b) => b[1].bytes - a[1].bytes)
    .slice(0, 8))
    console.log(`     ${kb(stat.bytes).padStart(7)}  ×${stat.times}  ${path}`);
  if (viaShell.length)
    console.log(
      `   read through the shell (cat, sed, head, tail; names as typed): ${viaShell.length} files — ${viaShell.join(', ')}`,
    );
  const repeated = Object.entries(perFile).filter(([, stat]) => stat.times > 1).length;
  if (repeated) console.log(`   read more than once: ${repeated} files`);
  if (stray.length)
    console.log(`   !! product documents opened outside CONTEXT: ${stray.join(', ')}`);
  for (const path of new Set(items.map((item) => item.transcript).filter(Boolean))) {
    const usage = tokens(path);
    if (usage)
      console.log(
        `   tokens (${path.split('/').pop()}): ${usage.turns} turns, input ${usage.input} + cache write ${usage.cache_write} + cache read ${usage.cache_read}, output ${usage.output}`,
      );
  }
}
