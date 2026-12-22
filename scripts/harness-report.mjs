#!/usr/bin/env node
// Summarises .harness/tool-log.jsonl (written by .claude/hooks/log-tool.mjs) per story stage:
// tool calls, what was read and how much, product documents opened outside the stages that may
// read them, and token usage from the transcripts, then the cost of each story by stage and model.
//
//   node scripts/harness-report.mjs [StoryId]      every group, then the totals
//   node scripts/harness-report.mjs --totals       the totals only, every story
//
// Without a StoryId it ends with what the reviews and gates decided per epic (history.jsonl) and
// the fix commits marked `Defect: escaped` (AGENTS.md §8).
//
// Tokens: one API message is written to a transcript once per content block, each line with the
// same usage, so usage is counted once per message id. A subagent's tokens come from its own
// transcript (<session>/subagents/agent-<id>.jsonl); the main session's are split between stages
// by time. Dollars are API-equivalent at the list prices below: they compare stages and stories,
// they are not what a subscription is charged, and they say nothing about its quota.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const LOG = '.harness/tool-log.jsonl';
const HISTORY = 'docs/workflow/history.jsonl';
const PRODUCT = /^docs\/(product|epics|adr)\/|^docs\/design\/README\.md$|\/decisions\.md$/;
const MAY_READ_PRODUCT = ['CONTEXT', 'BACKLOG_SYNC', 'EPIC_REVIEW'];
// USD per million tokens: input, 5-minute cache write, 1-hour cache write, cache read, output.
// Source: platform.claude.com/docs/en/about-claude/pricing, read 2026-12-22. A row is one model
// version: versions of a family differ in price, so a version without a row is reported in
// tokens only and named under the totals. Add its row from the pricing page.
export const PRICES = [
  [/(fable|mythos)-5-2/, { input: 8, write: 10, write_1h: 16, read: 0.2, output: 40 }],
  [/opus-5-6/, { input: 4, write: 5, write_1h: 8, read: 0.2, output: 20 }],
  [/opus-5-5/, { input: 4, write: 5, write_1h: 8, read: 0.2, output: 20 }],
  [/sonnet-5-6/, { input: 2, write: 2.5, write_1h: 4, read: 0.1, output: 10 }],
  [/sonnet-5-5/, { input: 2, write: 2.5, write_1h: 4, read: 0.1, output: 10 }],
  [/haiku-5-5/, { input: 0.1, write: 0.125, write_1h: 0.2, read: 0.01, output: 0.5 }],
];
// Haiku 5.5 is priced by the prompt length of each request: five times the row above past this.
const HAIKU_LONG = { prompt: 100_000, times: 5 };
const FIELDS = ['input', 'write', 'write_1h', 'read', 'output', 'requests'];

const lines = (path) =>
  readFileSync(path, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return []; // the last line of an interrupted session
      }
    });
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;
const millions = (count) => `${(count / 1e6).toFixed(2)}M`;
const dollars = (amount) => (amount == null ? 'n/a' : `$${amount.toFixed(2)}`);

/** The API messages of a transcript, each once: null when the file is missing. */
export function messagesOf(path) {
  if (!path || !existsSync(path)) return null;
  const byId = new Map();
  for (const entry of lines(path)) {
    const message = entry.message;
    const usage = message?.usage;
    if (entry.type !== 'assistant' || !usage || message.model === '<synthetic>') continue;
    const write = usage.cache_creation_input_tokens ?? 0;
    const write1h = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
    const id = message.id ?? entry.uuid;
    const seen = {
      id,
      at: Date.parse(entry.timestamp),
      model: message.model ?? 'unknown',
      input: usage.input_tokens ?? 0,
      write: write - write1h,
      write_1h: write1h,
      read: usage.cache_read_input_tokens ?? 0,
      output: usage.output_tokens ?? 0,
      requests: 1,
    };
    // A streamed message repeats per content block; the last line has the final output count.
    if (!byId.has(id) || seen.output >= byId.get(id).output) byId.set(id, seen);
  }
  return [...byId.values()];
}

export function costOf(model, usage) {
  const price = PRICES.find(([pattern]) => pattern.test(model))?.[1];
  if (!price) return null;
  const tokens = ['input', 'write', 'write_1h', 'read', 'output'];
  const prompt = usage.input + usage.write + usage.write_1h + usage.read;
  const times = /haiku-5-5/.test(model) && prompt > HAIKU_LONG.prompt ? HAIKU_LONG.times : 1;
  return (tokens.reduce((sum, field) => sum + usage[field] * price[field], 0) * times) / 1e6;
}

const add = (sum, usage) => {
  for (const field of FIELDS) sum[field] = (sum[field] ?? 0) + usage[field];
  return sum;
};

/** A subagent's own transcript: the hook gives a tool call the main session's path. */
export function agentTranscript(records) {
  const own = records.find((record) => record.transcript?.includes('/subagents/agent-'));
  if (own) return own.transcript;
  const main = records.find((record) => record.transcript)?.transcript;
  return main && `${main.replace(/\.jsonl$/, '')}/subagents/agent-${records[0].agent}.jsonl`;
}

/**
 * Usage rows { story, stage, who, model, repeat, usage, cost } from the tool log: one per subagent
 * run and model, and one per main-session stage and model. `repeat` marks a run of a stage the story
 * already ran, also when that run left no transcript. A message that two transcripts hold is
 * counted in the first. `missing` lists the transcripts that were not found.
 */
export function usageRows(records, read = messagesOf) {
  const rows = [];
  const missing = [];
  const counted = new Set();
  const push = (key, messages) => {
    const byModel = {};
    for (const message of messages) {
      if (counted.has(message.id)) continue;
      if (message.id) counted.add(message.id);
      const sum = (byModel[message.model] ??= { usage: {}, cost: 0 });
      add(sum.usage, message);
      // Priced per request: a price can depend on the request's prompt length.
      const cost = costOf(message.model, message);
      sum.cost = cost == null || sum.cost == null ? null : sum.cost + cost;
    }
    for (const [model, { usage, cost }] of Object.entries(byModel))
      rows.push({ ...key, model, usage, cost });
  };

  const agents = Map.groupBy(
    records.filter((record) => record.agent),
    (record) => record.agent,
  );
  const ran = new Set();
  for (const [agent, items] of [...agents].sort(([, a], [, b]) => a[0].ts.localeCompare(b[0].ts))) {
    const call = items.find((item) => item.event === 'PostToolUse') ?? items[0];
    const path = agentTranscript(items);
    const messages = read(path);
    const run = `${call.story} ${call.stage}`;
    if (!messages) {
      // An id with no tool call is not a run (the hook also sees stops of helpers).
      if (items.some((item) => item.event === 'PostToolUse')) {
        missing.push(path);
        if (call.story && call.stage) ran.add(run);
      }
      continue;
    }
    const key = { story: call.story, stage: call.stage, who: `agent ${agent.slice(0, 8)}` };
    push({ ...key, agent, repeat: ran.has(run) }, messages);
    // Epic stages have no story: one epic's BACKLOG_SYNC is not a repeat of another's.
    if (call.story && call.stage) ran.add(run);
  }

  const sessions = Map.groupBy(
    records.filter((record) => !record.agent && record.transcript),
    (record) => record.transcript,
  );
  for (const [path, items] of sessions) {
    const messages = read(path);
    if (!messages) {
      missing.push(path);
      continue;
    }
    const marks = items.map((item) => ({ at: Date.parse(item.ts), item }));
    const byStage = Map.groupBy(messages, (message) => {
      const mark = marks.findLast(({ at }) => at <= message.at) ?? marks[0];
      return `${mark.item.story ?? ''}\n${mark.item.stage ?? ''}`;
    });
    for (const [stageKey, stageMessages] of byStage) {
      const [story, stage] = stageKey.split('\n');
      const key = { story: story || null, stage: stage || null, who: 'main session' };
      push({ ...key, session: path, repeat: false }, stageMessages);
    }
  }
  return { rows, missing };
}

/**
 * What the reviews and gates decided, per epic, from history.jsonl: the first SPEC_REVIEW and the
 * first REVIEW of each story, later test_gap loop-backs, human decisions per gate, REWORK.
 */
export function qualityOf(events) {
  const epics = new Map();
  const firstSeen = new Set();
  for (const event of events) {
    if (!event.epic) continue;
    if (!epics.has(event.epic))
      epics.set(event.epic, { first: {}, gates: {}, testGap: 0, rework: 0, sizeRework: 0 });
    const epic = epics.get(event.epic);
    const stage = event.from_stage;
    const reviewed = ['PASS', 'CHANGES_REQUIRED'].includes(event.verdict);
    if (event.story && reviewed && ['SPEC_REVIEW', 'REVIEW'].includes(stage)) {
      const once = `${event.story} ${stage}`;
      if (!firstSeen.has(once)) {
        firstSeen.add(once);
        const count = (epic.first[stage] ??= { passed: 0, rejected: 0 });
        count[event.verdict === 'PASS' ? 'passed' : 'rejected'] += 1;
      }
    }
    if (event.verdict === 'CHANGES_REQUIRED' && event.loop_back_key === 'test_gap')
      epic.testGap += 1;
    if (['HUMAN_APPROVED', 'HUMAN_REJECTED'].includes(event.verdict)) {
      const count = (epic.gates[stage] ??= { approved: 0, rejected: 0 });
      count[event.verdict === 'HUMAN_APPROVED' ? 'approved' : 'rejected'] += 1;
    }
    if (event.verdict === 'REWORK') {
      epic.rework += 1;
      if ((event.issues ?? []).some((issue) => /bytes, the limit is/.test(issue)))
        epic.sizeRework += 1;
    }
  }
  return epics;
}

// One commit per record: hash, subject, then the Story, Defect and Missed-by trailers.
const FIX_LOG =
  '--format=%h%x1f%s%x1f%(trailers:key=Story,valueonly,separator=%x2C)%x1f%(trailers:key=Defect,valueonly,separator=%x2C)%x1f%(trailers:key=Missed-by,valueonly,separator=%x2C)%x1e';

/**
 * Commits that fix a defect found after a story was accepted (AGENTS.md §8): only those with the
 * trailer `Defect: escaped`. A proxy: it counts fix commits, not defects.
 */
export function escapedFixes(log) {
  const list = (value) =>
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  return log
    .split('\x1e')
    .map((record) => record.trim().split('\x1f'))
    .filter((fields) => list(fields[3]).includes('escaped'))
    .map(([hash, subject, stories, , missedBy]) => ({
      hash,
      subject,
      stories: list(stories),
      missedBy: list(missedBy).length ? list(missedBy) : ['unknown'],
    }));
}

function printQuality() {
  if (!existsSync(HISTORY)) return;
  console.log('\n== Reviews and gates per epic (history.jsonl)');
  const share = (count) =>
    count ? `${count.rejected} of ${count.rejected + (count.passed ?? count.approved)}` : '—';
  for (const [epic, facts] of [...qualityOf(lines(HISTORY))].sort())
    console.log(
      `   ${epic}: first SPEC_REVIEW rejected ${share(facts.first.SPEC_REVIEW)}, first REVIEW rejected ${share(facts.first.REVIEW)}; test_gap loop-backs ${facts.testGap}; human rejections: spec ${share(facts.gates.HUMAN_SPEC_APPROVAL)}, plan ${share(facts.gates.HUMAN_PLAN_APPROVAL)}, acceptance ${share(facts.gates.HUMAN_ACCEPTANCE)}; REWORK ${facts.rework} (${facts.sizeRework} for size)`,
    );
}

function printEscaped() {
  let log;
  try {
    log = execFileSync('git', ['log', FIX_LOG], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return; // not a Git checkout
  }
  const fixes = escapedFixes(log);
  console.log(
    `\n== Fixes after acceptance (commits with the trailer "Defect: escaped"; a proxy, not a defect count): ${fixes.length}`,
  );
  for (const fix of fixes)
    console.log(
      `   ${fix.hash} ${fix.stories.join(', ') || 'no Story trailer'} — missed by ${fix.missedBy.join(', ')} — ${fix.subject}`,
    );
}

const tokensLine = (usage, cost) =>
  `${usage.requests} requests, cache write ${millions(usage.write + usage.write_1h)}, cache read ${millions(usage.read)}, input ${millions(usage.input)}, output ${millions(usage.output)}, ${dollars(cost)}`;

function printGroups(records, rows) {
  const groupKey = (item) =>
    `${item.story ?? '—'} · ${item.stage ?? 'no stage'} · ${item.agent ? `agent ${String(item.agent).slice(0, 8)}` : 'main session'}`;
  for (const [key, items] of Map.groupBy(records, groupKey)) {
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
      (path) =>
        PRODUCT.test(path) && !MAY_READ_PRODUCT.includes(stage) && stage !== 'CLARIFICATION',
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
    const own = rows.filter(
      (row) =>
        (row.story ?? null) === (items[0].story ?? null) &&
        (row.stage ?? null) === (items[0].stage ?? null) &&
        (items[0].agent ? row.agent === items[0].agent : row.who === 'main session'),
    );
    for (const row of own)
      console.log(
        `   tokens (${row.model}${row.repeat ? ', repeat run' : ''}): ${tokensLine(row.usage, row.cost)}`,
      );
  }
}

function printTotals(rows, missing) {
  const accepted = existsSync(HISTORY)
    ? new Set(
        lines(HISTORY)
          .filter((event) => event.verdict === 'DONE' && event.story)
          .map((event) => event.story),
      )
    : new Set();
  const total = (items) => ({
    usage: items.reduce((sum, row) => add(sum, row.usage), {}),
    // A model without a price leaves the sum unknown, never understated.
    cost: items.some((row) => row.cost == null)
      ? null
      : items.reduce((sum, row) => sum + row.cost, 0),
    runs: new Set(items.map((row) => row.agent ?? row.session)).size,
  });
  const table = (items, keyOf) =>
    [...Map.groupBy(items, keyOf)]
      .map(([key, group]) => [key, total(group)])
      .sort(([, a], [, b]) => (b.cost ?? 0) - (a.cost ?? 0));

  console.log('\n== Totals (API-equivalent list prices; not subscription quota)');
  console.log(
    '   Subagent tokens are exact per run. Main-session tokens are split between stories and stages by\n' +
      '   the time of the nearest earlier tool call: approximate. Stories older than the tool log are absent.',
  );
  const stories = Map.groupBy(
    rows.filter((row) => row.story),
    (row) => row.story,
  );
  for (const [story, items] of stories) {
    const sum = total(items);
    const repeat = total(items.filter((row) => row.repeat));
    const main = total(items.filter((row) => row.who === 'main session'));
    console.log(
      `\n${story}${accepted.has(story) ? ' (accepted)' : ''}: ${tokensLine(sum.usage, sum.cost)}`,
    );
    console.log(
      `   repeat runs ${dollars(repeat.cost)} in ${repeat.runs} runs; main session ${dollars(main.cost)}`,
    );
    if (stories.size > 1) continue;
    for (const [key, group] of table(items, (row) =>
      [row.stage ?? 'no stage', row.who === 'main session' ? 'main' : 'agent', row.model].join(
        ' · ',
      ),
    ))
      console.log(
        `   ${key.padEnd(44)} ${String(group.runs).padStart(2)} runs  ${tokensLine(group.usage, group.cost)}`,
      );
  }
  if (stories.size > 1) {
    const done = [...stories].filter(([story]) => accepted.has(story));
    const costs = done
      .map(([, items]) => total(items).cost)
      .filter((cost) => cost != null)
      .sort((a, b) => a - b);
    const at = (share) => dollars(costs[Math.floor((costs.length - 1) * share)]);
    console.log(
      `\nAccepted stories: ${costs.length}; cost per story median ${at(0.5)}, p75 ${at(0.75)}, p90 ${at(0.9)}`,
    );
    for (const [title, keyOf] of [
      ['By stage and model (subagents)', (row) => `${row.stage ?? 'no stage'} · ${row.model}`],
      ['First run and repeat run (subagents)', (row) => (row.repeat ? 'repeat' : 'first')],
    ]) {
      console.log(`\n${title}`);
      for (const [key, group] of table(
        rows.filter((row) => row.agent),
        keyOf,
      ))
        console.log(
          `   ${key.padEnd(36)} ${String(group.runs).padStart(4)} runs  ${tokensLine(group.usage, group.cost)}`,
        );
    }
    console.log('\nMain session by model');
    for (const [key, group] of table(
      rows.filter((row) => row.who === 'main session'),
      (row) => `${row.story ? 'with a story' : 'no active story'} · ${row.model}`,
    ))
      console.log(`   ${key.padEnd(36)} ${tokensLine(group.usage, group.cost)}`);
  }
  const unpriced = [...new Set(rows.filter((row) => row.cost == null).map((row) => row.model))];
  if (unpriced.length)
    console.log(
      `\n!! no price row for ${unpriced.join(', ')}: sums that include it show n/a, tokens are counted`,
    );
  if (missing.length)
    console.log(
      `\n!! ${missing.length} transcripts not found, their tokens are not counted: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ', …' : ''}`,
    );
}

function main() {
  if (!existsSync(LOG)) {
    console.log(`${LOG} not found: no tool call was logged yet`);
    return;
  }
  const args = process.argv.slice(2);
  const only = args.find((arg) => !arg.startsWith('--'));
  const all = lines(LOG);
  // Usage is worked out on the whole log, then narrowed: a story's second REVIEW is a repeat
  // whichever story is asked for, and a session's later messages belong to its later stories.
  const usage = usageRows(all);
  const rows = usage.rows.filter((row) => !only || row.story === only);
  const missing = only ? [] : usage.missing;
  if (!args.includes('--totals'))
    printGroups(
      all.filter((record) => !only || record.story === only),
      rows,
    );
  printTotals(rows, missing);
  if (only) return;
  printQuality();
  printEscaped();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
