#!/usr/bin/env node
// Deterministic half of the delivery harness: everything story-orchestrator used to
// work out by reading files. It executes docs/workflow/stage-map.yaml and is the only
// writer of workflow-state.yaml and history.jsonl. Reference: docs/workflow/state-schema.md.
//
//   node scripts/harness.mjs resolve            what runs next, with what (read-only, JSON)
//   node scripts/harness.mjs begin              snapshot the working tree before a stage; prints `run`
//   node scripts/harness.mjs verify             check the current stage's outputs (read-only)
//   node scripts/harness.mjs record stage --run R --verdict PASS|CHANGES_REQUIRED|BLOCKED|NEEDS_HUMAN
//        [--key K] [--issue "..."]... [--findings N] [--model M] [--note "..."]
//        [--allow-path P]...
//   node scripts/harness.mjs record stage --verdict PASS --reuse
//   node scripts/harness.mjs record approve [--comment "..."] [--by "..."]
//   node scripts/harness.mjs record reject [TARGET] --comment "..." [--by "..."]
//   node scripts/harness.mjs record stale | continue [--answer "<the human's words>"]
//   node scripts/harness.mjs record marker --verdict V [--from S] [--to S] [--note "..."] [--patch JSON]
//   node scripts/harness.mjs start <StoryId> [--out-of-order "<human confirmation>"]

import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parse, stringify } from 'yaml';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).replace(/\n$/, '');
const ROOT = git('rev-parse', '--show-toplevel');
const at = (p) => join(ROOT, p);
const read = (p) => readFileSync(at(p), 'utf8');
const exists = (p) => existsSync(at(p));
const WF = 'docs/workflow';
const STATE = `${WF}/workflow-state.yaml`;
const HISTORY = `${WF}/history.jsonl`;
// The harness's own working files, Git-ignored. Not under node_modules: a reinstall or a cache
// cleanup must not lose an open run or an unfinished transition.
const DIR = '.harness';
const SNAPSHOT = `${DIR}/snapshot.json`;
const JOURNAL = `${DIR}/transition.json`;
const LOCK = `${DIR}/lock`;
const STATE_HEADER =
  '# Execution state of the delivery workflow. Schema: docs/workflow/state-schema.md\n' +
  '# Writer: scripts/harness.mjs ONLY (called by story-orchestrator). Never edit by hand.\n';
const MARKERS = [
  'EPIC_ACTIVATED',
  'BACKLOG_AMEND',
  'EPIC_REVIEW_STARTED',
  'PARKED',
  'DROPPED',
  'EPIC_RESTARTED',
];
const RESETS = [
  'ACTIVATED',
  'HUMAN_APPROVED',
  'HUMAN_REJECTED',
  'BACKLOG_APPROVED',
  'CONTINUED',
  'EPIC_ACTIVATED',
  'BACKLOG_AMEND',
  'EPIC_REVIEW_STARTED',
];
const SECRET = /-----BEGIN|eyJ[\w-]{20,}\.[\w-]{10,}|(password|secret)\s*[:=]\s*\S{8,}/i;

class Refusal extends Error {}
const refuse = (message) => {
  throw new Refusal(message);
};
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

// --- files -------------------------------------------------------------------
const map = parse(read(`${WF}/stage-map.yaml`));
const registry = parse(read(`${WF}/artifact-paths.yaml`));
const loadState = () => parse(read(STATE));
// A line that is not a whole record is never dropped: the event it held may be a transition.
const loadHistory = () =>
  exists(HISTORY)
    ? read(HISTORY)
        .split('\n')
        .flatMap((line, index) => {
          if (!line.trim()) return [];
          try {
            return [JSON.parse(line)];
          } catch {
            return refuse(
              `${HISTORY} line ${index + 1} is not a whole JSON record (an interrupted write or a hand edit). Nothing was changed: restore the line (\`git diff -- ${HISTORY}\`), then run the command again`,
            );
          }
        })
    : [];

// A bare commit pin made of digits and one `e` (700953901e46) is a number to YAML: quote it first.
const quoteCommits = (yaml) =>
  yaml.replace(/(\b(?:reviewed_)?commit:[ \t]*)([0-9a-f]{7,40})(?=[ \t]*(?:[,}#]|$))/gm, "$1'$2'");

function frontMatter(path) {
  if (!exists(path)) return null;
  const match = /^---\n([\s\S]*?)\n---\n/.exec(read(path));
  return match ? (parse(quoteCommits(match[1])) ?? {}) : {};
}

function setFrontMatter(path, key, value) {
  const text = read(path);
  const end = text.indexOf('\n---\n', 4);
  const head = text.slice(0, end);
  const line = new RegExp(`^${key}:.*$`, 'm');
  const next = line.test(head)
    ? head.replace(line, `${key}: ${value}`)
    : `${head}\n${key}: ${value}`;
  writeFileSync(at(path), next + text.slice(end));
}

const hashOf = (path) =>
  exists(path) && statSync(at(path)).isFile()
    ? createHash('sha256')
        .update(readFileSync(at(path)))
        .digest('hex')
    : 'deleted';

// A whole file or none: written beside the snapshot, then renamed into place.
function writeWhole(path, text) {
  mkdirSync(at(DIR), { recursive: true });
  const draft = at(`${DIR}/${basename(path)}.tmp`);
  writeFileSync(draft, text);
  renameSync(draft, at(path));
}
const historySize = () => (exists(HISTORY) ? statSync(at(HISTORY)).size : 0);
// Test seam: stop at a persistence boundary, as a killed process would.
const crashAt = (point) => {
  if (process.env.HARNESS_CRASH_AT === point) process.exit(70);
};

// A transition is its events and the state after them. The journal holds both before either
// file is touched, so a command interrupted here is finished by the next one (`recover`): the
// state is never ahead of the history or behind it, and the same event is never written twice.
function finish(journal) {
  const events = Buffer.from(journal.events);
  const written = historySize() - journal.size;
  if (process.env.HARNESS_CRASH_AT === 'history-half') {
    appendFileSync(at(HISTORY), events.subarray(0, events.length >> 1));
    process.exit(70);
  }
  if (written < events.length) appendFileSync(at(HISTORY), events.subarray(written));
  crashAt('history');
  writeWhole(STATE, journal.state);
  crashAt('state');
  rmSync(at(JOURNAL));
}

// One command at a time: two processes must not interleave a transition or its recovery. The
// lock is created exclusively and names its process. A lock whose process is gone is removed
// only under a second exclusive file, so two commands cannot each judge it stale and one remove
// the lock the other has just taken. A process id that the system gave to another program reads
// as running: the command then refuses and says what to delete, which is the safe side.
const RECLAIM = `${LOCK}.reclaim`;
const lockToken = `${process.pid} ${now()}`;
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function createOnce(path) {
  try {
    writeFileSync(at(path), lockToken, { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return false;
  }
}
const holderOf = (path) => {
  try {
    return read(path);
  } catch {
    return '';
  }
};
function isRunning(holder) {
  const pid = Number(holder.split(' ')[0]);
  if (!pid) return true; // being written: not ours to judge
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}
function reclaim() {
  if (!createOnce(RECLAIM)) return;
  try {
    // Read again: the lock seen as stale may already be another command's fresh one.
    if (isRunning(holderOf(LOCK))) return;
    pause(Number(process.env.HARNESS_RECLAIM_PAUSE ?? 0)); // test seam: widens the window
    rmSync(at(LOCK), { force: true });
  } finally {
    rmSync(at(RECLAIM), { force: true });
  }
}
function lock() {
  mkdirSync(at(DIR), { recursive: true });
  const until = Date.now() + Number(process.env.HARNESS_LOCK_WAIT ?? 10_000);
  while (!createOnce(LOCK)) {
    const holder = holderOf(LOCK);
    if (Date.now() > until)
      refuse(
        `another harness command is running (it holds ${LOCK}; process and start: ${holder || 'unknown'}): nothing was written. Run the command again when it has ended. If no harness command is running (${'`'}ps -p <process>${'`'} shows none, or another program), the owner deletes ${LOCK} and ${RECLAIM}`,
      );
    if (holder && !isRunning(holder)) reclaim();
    pause(25);
  }
  // Only our own lock: never one that another command took after ours was removed.
  process.on('exit', () => {
    if (holderOf(LOCK) === lockToken) rmSync(at(LOCK), { force: true });
  });
}

// The state says how many events the history held when it was written. A difference means a
// transition was interrupted and its journal is gone, or one file was changed without the other:
// nothing can be recorded on top of that, and only the owner can say which file is right.
function mustAgree(state, history) {
  const [written, held] = [state.history_events, history.length];
  if (written == null || written === held) return;
  const repair =
    held > written
      ? `the last ${held - written} line(s) of ${HISTORY} are a transition whose state was not written; without them the workflow is back before it`
      : `${written - held} event(s) are missing from ${HISTORY}`;
  refuse(
    `${STATE} was written after ${written} history events and ${HISTORY} holds ${held}: an interrupted transition lost its journal (${JOURNAL}), or one of the two files was edited or restored alone. Nothing was changed, and this needs the owner: ${repair}. ${'`'}git diff -- ${WF}${'`'} shows both files`,
  );
}

// Finishes the transition an interrupted command left in the journal. Runs before every command.
function recover() {
  if (!exists(JOURNAL)) return null;
  const journal = JSON.parse(read(JOURNAL));
  const events = Buffer.from(journal.events);
  const written = historySize() - journal.size;
  const tail = written > 0 ? readFileSync(at(HISTORY)).subarray(journal.size) : Buffer.alloc(0);
  if (written < 0 || written > events.length || !tail.equals(events.subarray(0, tail.length)))
    refuse(
      `an interrupted transition cannot be finished: ${HISTORY} is not what it left (${journal.size} bytes plus the start of its events). Nothing was changed: compare \`git diff -- ${HISTORY}\` with ${JOURNAL}, repair the file or delete the journal, then run the command again`,
    );
  finish(journal);
  return 'finished the transition an interrupted command left half-written';
}

// The harness's own writes are not a stage's writes: keep them out of the next comparison.
function saveState(state) {
  state.updated_at = now();
  state.history_events = loadHistory().length + pending.length;
  const journal = {
    size: historySize(),
    events: pending.map((event) => `${JSON.stringify(event)}\n`).join(''),
    state: STATE_HEADER + stringify(state, { lineWidth: 0 }),
  };
  pending.length = 0;
  writeWhole(JOURNAL, JSON.stringify(journal));
  crashAt('journal');
  finish(journal);
  if (!exists(SNAPSHOT)) return;
  const snapshot = JSON.parse(read(SNAPSHOT));
  for (const path of [STATE, HISTORY, state.epic?.backlog].filter(Boolean))
    snapshot.files[path] = hashOf(path);
  writeFileSync(at(SNAPSHOT), JSON.stringify(snapshot));
}

function clean(text, max = 600) {
  if (text == null) return null;
  const value = String(text).trim();
  if (SECRET.test(value)) refuse('the text looks like it contains a secret; rephrase it');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

// Events of the transition in progress: written with the state, by `saveState`.
const pending = [];
function appendEvent(state, event, noteMax = 600) {
  const full = {
    timestamp: now(),
    epic: state.epic?.id ?? null,
    story: state.story?.id ?? null,
    from_stage: null,
    to_stage: null,
    skill: null,
    model: null,
    verdict: null,
    artifacts: [],
    attempt: state.attempt ?? 1,
    note: null,
    ...event,
  };
  full.note = clean(full.note, noteMax);
  pending.push(full);
  return full;
}

// --- paths ---------------------------------------------------------------------
function expand(pattern) {
  if (!pattern.includes('*')) return [pattern];
  const dir = dirname(pattern);
  const name = new RegExp(
    `^${pattern
      .slice(dir.length + 1)
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')}$`,
  );
  return exists(dir)
    ? readdirSync(at(dir))
        .filter((file) => name.test(file))
        .sort()
        .map((file) => `${dir}/${file}`)
    : [];
}

const matches = (pattern, path) =>
  new RegExp(
    `^${pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\*/g, '\u0000')
      .replace(/\*/g, '[^/]*')
      .replace(/\u0000/g, '.*')}$`,
  ).test(path);

const storyMayWrite = (layer, path) =>
  !map.write_paths.never.some((pattern) => matches(pattern, path)) &&
  (map.write_paths.layer[layer] ?? []).some((pattern) => matches(pattern, path));

const epicNumber = (state) => state.epic?.id?.replace('EPIC-', '') ?? null;
const storyEpic = (storyId) => storyId.split('-')[1];

function artifactPath(key, state, storyId = state.story?.id) {
  const pattern = registry.artifacts[key]?.pattern;
  if (!pattern) return null;
  if (pattern.includes('{story_id}')) {
    if (!storyId) return pattern.replace('{epic}', '*').replace('{story_id}', '*');
    return pattern.replace('{epic}', storyEpic(storyId)).replace('{story_id}', storyId);
  }
  return pattern.replace('{epic}', epicNumber(state));
}

// The paths one input or output key stands for.
function resolveKey(key, state) {
  const docs = registry.project_documents;
  const layer = state.story?.layer;
  if (key === 'rules') {
    const context = frontMatter(artifactPath('context', state));
    return (context?.rules ?? []).map((rule) => rule.path);
  }
  if (key === 'dependency_spec') {
    const dependsOn = state.story?.depends_on;
    return dependsOn ? [artifactPath('specification', state, dependsOn)] : [];
  }
  if (key === 'layer_rules') {
    const lists = layer ? [docs.layer_rules[layer]] : Object.values(docs.layer_rules);
    return [...new Set(lists.flat())];
  }
  if (key === 'design_index' && layer && layer !== 'web') return [];
  if (key === 'deferred_checks') return deferredChecks(state);
  if (key === 'epic') return expand(docs.epic.replace('{epic}', epicNumber(state)));
  if (key in docs) return expand(docs[key]);
  const path = artifactPath(key, state);
  return path ? [path] : [];
}

// A stage (or a gate) the story's track leaves out: `skip_when_track` in stage-map.yaml.
const skipsTrack = (def, state) =>
  Boolean(state.story?.track && def?.skip_when_track?.includes(state.story.track));
// The artifacts nobody writes on this story's track: they are no stage's input.
const skippedKeys = (state) =>
  map.story_stage_order
    .map((id) => map.story_stages[id])
    .filter((def) => skipsTrack(def, state))
    .flatMap((def) => def.outputs ?? []);

// --- backlog and decisions -----------------------------------------------------
function backlogTable(path) {
  const lines = read(path).split('\n');
  const head = lines.findIndex(
    (line) => /^\|\s*ID\s*\|/.test(line) && /\|\s*Status\s*\|/.test(line),
  );
  if (head < 0) refuse(`${path}: no story table with ID and Status columns`);
  const cells = (line) => line.split('|').slice(1, -1);
  const columns = cells(lines[head]).map((cell) => cell.trim());
  const rows = [];
  for (let index = head + 2; index < lines.length && lines[index].startsWith('|'); index += 1) {
    const raw = cells(lines[index]);
    const id = /US-\d\d-\d\d-[a-z]+/.exec(raw[0])?.[0];
    if (id) rows.push({ id, index, raw, get: (name) => raw[columns.indexOf(name)]?.trim() });
  }
  return { lines, columns, rows };
}

function setBacklogCell(path, storyId, column, value) {
  const table = backlogTable(path);
  const row = table.rows.find((item) => item.id === storyId);
  const position = table.columns.indexOf(column);
  if (!row || position < 0) refuse(`${path}: no row ${storyId} or column ${column}`);
  const width = Math.max(row.raw[position].length - 2, value.length);
  row.raw[position] = ` ${value.padEnd(width)} `;
  table.lines[row.index] = `|${row.raw.join('|')}|`;
  writeFileSync(at(path), table.lines.join('\n'));
}

function storyStatus(storyId, state) {
  const backlogs = [state.epic?.backlog, ...expand('docs/stories/epic-*/backlog.md')].filter(
    (path) => path && exists(path),
  );
  for (const path of backlogs) {
    const row = backlogTable(path).rows.find((item) => item.id === storyId);
    if (row) return row.get('Status');
  }
  return null;
}

// The tests.md of every DONE api or web story of the epic that left a manual check for the epic's
// verification pass: an input of that pass's CONTEXT (a `track: manual` story), of no other story.
const MANUAL_SECTION = /^#{2,3} (?:Deferred manual|Manual) checks?\b(?![^\n]*\n+None\b)/m;
function deferredChecks(state) {
  if (state.story?.track !== 'manual' || !state.epic?.backlog) return [];
  return backlogTable(state.epic.backlog)
    .rows.filter((row) => row.get('Status') === 'DONE' && !row.id.endsWith('-ops'))
    .map((row) => artifactPath('test_report', state, row.id))
    .filter((path) => exists(path) && MANUAL_SECTION.test(read(path)));
}

function openDecisions(state) {
  const path = artifactPath('epic_decisions', state);
  if (!state.story || !exists(path)) return [];
  return read(path)
    .split(/\n(?=### )/)
    .filter(
      (block) =>
        /\*\*Status:\*\*\s*OPEN/.test(block) &&
        new RegExp(`\\*\\*Affects:\\*\\*.*${state.story.id}`).test(block),
    )
    .map((block) => /^### (\S+)/.exec(block)?.[1] ?? 'decision');
}

// --- staleness -------------------------------------------------------------------
const lastCommit = (path) => git('log', '-1', '--format=%h', '--abbrev=12', '--', path);
// A pin is current when it is the file's last commit, or any commit the file has not changed since.
function unchangedSince(path, commit) {
  if (lastCommit(path) === commit) return true;
  try {
    execFileSync('git', ['diff', '--quiet', commit, 'HEAD', '--', path], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
const squash = (text) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/ ?\| ?/g, '|')
    .trim();

// Every block quote under `### <path>` in the Sources section must still be in that file.
function brokenQuotes(path) {
  const section = /\n## Sources\n([\s\S]*?)(?=\n## |$)/.exec(read(path))?.[1] ?? '';
  const broken = [];
  const sources = {};
  let file = null;
  let label = null;
  let quote = [];
  const flush = () => {
    if (!quote.length) return;
    if (!file || !exists(file)) broken.push(`${label ?? file ?? 'quote'}: source file missing`);
    else {
      sources[file] ??= squash(read(file));
      if (!sources[file].includes(squash(quote.join('\n'))))
        broken.push(`${file} → ${label ?? 'quote'} changed`);
    }
    quote = [];
  };
  for (const line of `${section}\n`.split('\n')) {
    if (line.startsWith('>')) quote.push(line.replace(/^>\s?/, ''));
    else {
      flush();
      if (line.startsWith('### ')) file = line.slice(4).replace(/`/g, '').trim();
      else if (line.startsWith('#### ')) label = line.slice(5).trim();
    }
  }
  return broken;
}

// Why an artifact no longer matches what it was written from; [] when current. `quotes: false`
// leaves out the quotes of a context packet, which `verify` reports on their own.
function staleReasons(path, { quotes = true } = {}) {
  const data = frontMatter(path);
  if (!data) return [];
  const reasons = [];
  for (const input of [...(data.inputs ?? []), ...(data.rules ?? [])]) {
    if (!exists(input.path)) reasons.push(`${input.path} is missing`);
    else if (input.version != null) {
      const current = frontMatter(input.path)?.version;
      if (current > input.version)
        reasons.push(`${input.path} is v${current}, read at v${input.version}`);
    } else if (input.commit && !unchangedSince(input.path, String(input.commit)))
      reasons.push(`${input.path} changed since ${input.commit}`);
  }
  if (quotes && data.artifact_type === 'context') reasons.push(...brokenQuotes(path));
  if (
    data.reviewed_commit &&
    git('rev-parse', '--short=12', 'HEAD') !== String(data.reviewed_commit)
  )
    reasons.push(`HEAD moved since the review of ${data.reviewed_commit}`);
  return reasons;
}

// A review whose commit is behind HEAD only by files no check runs on (documents, the harness):
// the next review re-reads those files and keeps the recorded check results.
const NO_CHECK_PATHS = /^(docs\/|\.claude\/|scripts\/)|\.md$/;
function reviewDelta(path) {
  const data = frontMatter(path);
  const since = data?.reviewed_commit && String(data.reviewed_commit);
  if (!since || data.verdict !== 'PASS') return null;
  let files;
  try {
    git('merge-base', '--is-ancestor', since, 'HEAD');
    files = git('diff', '--name-only', `${since}..HEAD`).split('\n').filter(Boolean);
  } catch {
    return null;
  }
  if (!files.length || !files.every((file) => NO_CHECK_PATHS.test(file))) return null;
  return { since, files };
}

// The earliest stage before the current one whose own output is stale.
function staleRoute(state) {
  const stage = state.current_stage;
  if (state.story) {
    const order = map.story_stage_order;
    for (const id of order.slice(0, order.indexOf(stage))) {
      const key = map.story_stages[id].outputs?.[0];
      const path = key && artifactPath(key, state);
      if (!path || !exists(path)) continue;
      const reasons = staleReasons(path);
      if (reasons.length) return { stage: id, artifact: path, reasons };
    }
  } else if (stage === 'HUMAN_BACKLOG_APPROVAL') {
    const path = artifactPath('backlog', state);
    const reasons = exists(path) ? staleReasons(path) : [];
    if (reasons.length) return { stage: 'BACKLOG_SYNC', artifact: path, reasons };
  } else if (stage === 'HUMAN_EPIC_ACCEPTANCE') {
    const path = artifactPath('epic_review', state);
    const reasons = exists(path) ? staleReasons(path) : [];
    if (reasons.length) return { stage: 'EPIC_REVIEW', artifact: path, reasons };
  }
  return null;
}

// --- stage facts -----------------------------------------------------------------
const stageDef = (id) => map.epic_stages[id] ?? map.story_stages[id] ?? null;
const skillOf = (def, state) => def.skill ?? def.skill_by_layer?.[state.story?.layer] ?? null;
const scopeEvents = (history, state) =>
  history.filter(
    (event) => event.epic === state.epic?.id && event.story === (state.story?.id ?? null),
  );

function attemptFor(stage, history, state, extra = 0) {
  const events = scopeEvents(history, state);
  const reset = events.findLastIndex((event) => RESETS.includes(event.verdict));
  const entries = events
    .slice(reset + 1)
    .filter(
      (event) => event.to_stage === stage && ['CHANGES_REQUIRED', 'REWORK'].includes(event.verdict),
    ).length;
  return entries + extra + 1;
}

// The loop-back or rejection the current stage still has to answer, if any.
function reentry(state, history, def) {
  const events = scopeEvents(history, state);
  const answered = events.at(-1);
  if (answered?.verdict === 'CONTINUED' && answered.answer) {
    const asked = events.findLast(
      (event) =>
        ['NEEDS_HUMAN', 'BLOCKED'].includes(event.verdict) &&
        event.from_stage === state.current_stage,
    );
    return {
      at: answered.timestamp,
      from: state.current_stage,
      verdict: 'HUMAN_INPUT',
      key: null,
      artifacts: asked?.artifacts ?? [],
      blocking_issues: asked?.issues ?? [],
      comment: answered.answer,
    };
  }
  const last = events.findLast(
    (event) =>
      event.to_stage === state.current_stage &&
      !['BLOCKED', 'CONTINUED', 'NEEDS_HUMAN'].includes(event.verdict),
  );
  if (!last || !['CHANGES_REQUIRED', 'HUMAN_REJECTED', 'REWORK'].includes(last.verdict))
    return null;
  const own = frontMatter(artifactPath(def.outputs[0], state));
  const acted = (own?.feedback ?? []).some((entry) => String(entry.at) === last.timestamp);
  if (acted && (def.type !== 'interactive_skill' || own.interview === 'done')) return null;
  return {
    at: last.timestamp,
    from: last.from_stage,
    verdict: last.verdict,
    key: last.loop_back_key ?? null,
    artifacts: last.artifacts ?? [],
    blocking_issues: last.issues ?? [],
    comment: last.verdict === 'HUMAN_REJECTED' ? last.note : null,
  };
}

// A block the Skill raised itself (a question, a failed environment), cleared by the human without
// an answer: the stage runs again. A block the harness put on a `PASS` (a stray path the human
// accepted) keeps the output, which is then reused.
function skillBlocked(state, history) {
  const [held, cleared] = scopeEvents(history, state).slice(-2);
  return (
    cleared?.verdict === 'CONTINUED' &&
    !cleared.answer &&
    held?.verdict === 'BLOCKED' &&
    held.from_stage === state.current_stage &&
    Boolean(held.envelope_verdict) &&
    held.envelope_verdict !== 'PASS'
  );
}

// What a stage reads. `inputs` are read in full; `reference` paths are opened by section when the
// work needs them, so a file listed there is taken out of `rules`. A `fallback` input that does
// not exist is replaced by the keys it stands for; one whose quotes changed is named in `notes`.
function stageInputs(def, state) {
  const skipped = skippedKeys(state);
  const notes = [];
  const keys = def.inputs
    .filter((key) => !skipped.includes(key))
    .flatMap((key) => {
      const instead = def.fallback?.[key];
      if (!instead) return [key];
      const path = artifactPath(key, state);
      if (!exists(path)) {
        notes.push(
          `${path} does not exist: the stage reads ${instead.join(', ')} whole; a backlog amend writes it`,
        );
        return instead;
      }
      const changed = brokenQuotes(path);
      if (changed.length)
        notes.push(
          `${path} quotes passages that changed in their source (${changed.slice(0, 5).join('; ')}): read those in the source, by ID; a backlog amend rebuilds the packet`,
        );
      return [key];
    });
  const inputs = Object.fromEntries(keys.map((key) => [key, resolveKey(key, state)]));
  const reference = {};
  for (const key of (def.reference ?? []).filter((item) => !keys.includes(item))) {
    let paths = resolveKey(key, state);
    // The module map is a reference only for a story whose rules list it (api, web).
    if (key === 'module_map') paths = paths.filter((path) => inputs.rules?.includes(path));
    if (paths.length) reference[key] = paths;
  }
  const aside = Object.values(reference).flat();
  if (inputs.rules) inputs.rules = inputs.rules.filter((path) => !aside.includes(path));
  return { inputs, reference, notes };
}

function problems(state, def, inputs) {
  const found = [];
  const stage = state.current_stage;
  if (state.story && state.epic?.status !== 'IN_DELIVERY')
    found.push(`state: an active story needs the epic IN_DELIVERY, it is ${state.epic?.status}`);
  if (state.epic?.branch && git('branch', '--show-current') !== state.epic.branch)
    found.push(`git: the current branch is not ${state.epic.branch}`);
  for (const [key, paths] of Object.entries(inputs)) {
    for (const path of paths) {
      if (!exists(path)) found.push(`input ${key}: ${path} is missing`);
      else if (!path.startsWith('docs/stories/')) {
        // Only what gets pinned by commit must be committed: rule files, and a backlog's sources.
        // A rule file the active story may write (a pattern topic it revises) is its own change:
        // `start` refuses a dirty apps/ or packages/, so an uncommitted edit there is the story's.
        const pinned =
          (!state.story || ['rules', 'agents_rules', 'layer_rules'].includes(key)) &&
          !(state.story && storyMayWrite(state.story.layer, path));
        if (pinned && git('status', '--porcelain', '--', path)) found.push(`commit ${path} first`);
      } else if (
        frontMatter(path)?.status === 'APPROVED' &&
        /\b(TODO|TBD|FIXME)\b|\?\?\?/.test(read(path))
      )
        found.push(`${path} is APPROVED but still has TODO/TBD/FIXME/???`);
    }
    if (key === 'dependency_spec' && paths[0] && frontMatter(paths[0])?.status !== 'APPROVED')
      found.push(`dependency spec ${paths[0]} is not APPROVED`);
  }
  if (state.story) {
    const dependsOn = state.story.depends_on;
    if (dependsOn && storyStatus(dependsOn, state) !== 'DONE')
      found.push(`${dependsOn} (depends_on) is not DONE`);
    if (!['CONTEXT', 'CLARIFICATION'].includes(stage))
      for (const id of openDecisions(state))
        found.push(`${id} is OPEN and affects ${state.story.id}: resolve it at CLARIFICATION`);
  }
  if (def.inputs.includes('rules') && inputs.rules.length === 0)
    found.push('context.md lists no `rules`');
  return found;
}

function outputsOf(def, state) {
  return (def.outputs ?? []).map((key) => ({
    key,
    path: artifactPath(key, state),
    limit: map.limits?.[key] ?? null,
  }));
}

function gateFacts(state, def) {
  const required = def.required_artifacts.map((key) => {
    const path = artifactPath(key, state);
    const data = frontMatter(path);
    return {
      type: key,
      path,
      version: data?.version ?? null,
      status: data?.status ?? null,
      verdict: data?.verdict ?? null,
      exists: Boolean(data),
    };
  });
  return {
    required_artifacts: required,
    also_review: (def.also_review ?? []).map((key) => artifactPath(key, state)),
    on_approve: def.on_approve,
    on_reject: def.on_reject,
    reject_targets: def.reject_targets ?? [],
  };
}

function resolve() {
  const state = loadState();
  const history = loadHistory();
  const stage = state.current_stage;
  const base = {
    status: state.status,
    epic: state.epic && { id: state.epic.id, status: state.epic.status, branch: state.epic.branch },
    story: state.story,
    stage,
    attempt: state.attempt,
    blocking_issues: state.blocking_issues ?? [],
  };
  if (!stage) {
    const backlog = state.epic?.backlog;
    const rows = backlog && exists(backlog) ? backlogTable(backlog).rows : [];
    return {
      ...base,
      stories: rows.map((row) => ({
        id: row.id,
        status: row.get('Status'),
        risk: row.get('Risk'),
        depends_on: row.get('Depends on'),
      })),
    };
  }
  const def = stageDef(stage);
  if (!def) return { ...base, problems: [`state: ${stage} is not in stage-map.yaml`] };
  const route = staleRoute(state);
  if (def.type === 'human_gate')
    return {
      ...base,
      type: def.type,
      stale_route: route,
      gate: gateFacts(state, def),
      pending: state.pending_human_gate,
    };
  const { inputs, reference, notes } = stageInputs(def, state);
  const outputs = outputsOf(def, state);
  const again = reentry(state, history, def);
  const primary = outputs[0].path;
  const own = frontMatter(primary);
  const stale = own ? staleReasons(primary) : [];
  const current =
    !again &&
    !skillBlocked(state, history) &&
    outputs.every((output) => output.path.includes('*') || exists(output.path)) &&
    stale.length === 0 &&
    (def.type !== 'interactive_skill' || (own.interview === 'done' && own.status === 'APPROVED'));
  const model =
    def.type === 'interactive_skill'
      ? map.models.interactive
      : !['REWORK', 'HUMAN_INPUT'].includes(again?.verdict) && (again || state.attempt >= 2)
        ? map.models.escalate_to
        : (state.story?.risk === 'high' && def.model_high_risk) ||
          def.model_by_layer?.[state.story?.layer] ||
          def.model;
  return {
    ...base,
    type: def.type,
    skill: skillOf(def, state),
    fresh_context: def.fresh_context ?? false,
    model,
    inputs,
    reference,
    notes,
    outputs,
    checks: def.checks ? [...def.checks.all, ...(def.checks[state.story?.layer] ?? [])] : undefined,
    reentry: again,
    rerun: !again && stale.length ? { artifact: primary, reasons: stale } : undefined,
    delta: stage === 'EPIC_REVIEW' ? reviewDelta(primary) : undefined,
    reuse: current && (own.verdict ?? 'PASS') === 'PASS',
    stale_route: route,
    problems: problems(state, def, inputs),
  };
}

// --- snapshot and verification -----------------------------------------------------
function dirtyFiles() {
  const files = {};
  const lines = execFileSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
  for (const line of lines.split('\n').filter(Boolean)) {
    const path = line.slice(3).split(' -> ').pop().replace(/^"|"$/g, '');
    files[path] = hashOf(path);
  }
  return files;
}

// Opens a run of the current stage: the tree and HEAD as they are before the Skill works, under
// a `run` id that the stage's `record` must name.
function begin() {
  const state = loadState();
  const def = stageDef(state.current_stage);
  if (!def || !['automated_skill', 'interactive_skill'].includes(def.type))
    refuse(`${state.current_stage ?? 'no stage'} is not a stage a Skill runs`);
  const own = frontMatter(outputsOf(def, state)[0].path);
  // A run that was opened and never recorded (an interrupted Skill) may have written files: the
  // new run is compared with the tree as it was before that one.
  const before = openRun(state, loadHistory());
  const snapshot = {
    run: randomBytes(4).toString('hex'),
    stage: state.current_stage,
    story: state.story?.id ?? null,
    head: before?.head ?? git('rev-parse', 'HEAD'),
    version: before ? before.version : (own?.version ?? null),
    files: before?.files ?? dirtyFiles(),
  };
  writeWhole(SNAPSHOT, JSON.stringify(snapshot));
  return {
    run: snapshot.run,
    snapshot: snapshot.stage,
    dirty_files: Object.keys(snapshot.files).length,
    ...(before ? { continues: before.run } : {}),
  };
}

// The run `begin` opened for the current stage and no event has recorded yet, or null.
function openRun(state, history) {
  if (!exists(SNAPSHOT)) return null;
  const snapshot = JSON.parse(read(SNAPSHOT));
  const isCurrent =
    snapshot.run &&
    snapshot.stage === state.current_stage &&
    snapshot.story === (state.story?.id ?? null) &&
    !history.some((event) => event.run === snapshot.run);
  return isCurrent ? snapshot : null;
}

// The run a `record stage` belongs to. A result of any other run — the same command sent twice,
// an earlier attempt, a stage the story has left — is refused: it must not move the workflow.
// Null (no path check) only for a reuse with nothing open and for a block raised before a run.
function runFor(state, history, options) {
  const open = openRun(state, history);
  if (options.reuse) return open;
  if (!options.run) {
    if (options.verdict === 'BLOCKED' && !open) return null;
    refuse(
      open
        ? 'name the run: --run <the `run` that `begin` printed for this stage>'
        : `no run is open for ${state.current_stage}: ` +
            '`begin` did not run before the Skill, so its write paths cannot be checked. Run ' +
            'the stage again from `resolve` (`begin` first), or hold it: ' +
            'record stage --verdict BLOCKED --issue "<why>"',
    );
  }
  const next = 'nothing was written; `resolve` says what is next';
  if (history.some((event) => event.run === options.run))
    refuse(`run ${options.run} is already recorded: ${next}`);
  if (open?.run !== options.run)
    refuse(
      `run ${options.run} is not the open run of ${state.current_stage} (another stage, story or attempt): ${next}`,
    );
  return open;
}

// What changed since `begin` outside the stage's write paths, and a HEAD that moved: a stage
// never commits, and a commit would take its files out of the comparison.
function strayPaths(state, def, allowed, snapshot) {
  const [from, to] = [snapshot.head, git('rev-parse', 'HEAD')].map((sha) => sha?.slice(0, 12));
  const moved =
    from && from !== to
      ? `HEAD moved from ${from} to ${to} during the stage: a stage never commits. Look at ${'`'}git log ${from}..HEAD${'`'}, then /so:next continue`
      : null;
  const after = dirtyFiles();
  const changed = [...new Set([...Object.keys(snapshot.files), ...Object.keys(after)])].filter(
    (path) => snapshot.files[path] !== after[path],
  );
  const own = outputsOf(def, state).map((output) => output.path);
  const layer = def.writes === 'layer' ? (map.write_paths.layer[state.story?.layer] ?? []) : [];
  const stray = changed.filter(
    (path) =>
      !allowed.some((pattern) => matches(pattern, path)) &&
      (map.write_paths.never.some((pattern) => matches(pattern, path)) ||
        ![...own, ...layer].some((pattern) => matches(pattern, path))),
  );
  return { stray, moved };
}

// Inputs of a story artifact that are the primary output of its own or a later stage. Such a pin makes
// the artifact stale as soon as that stage writes again: what sent the work back goes to `feedback`.
function laterInputs(state, def, data) {
  if (!state.story) return [];
  const order = map.story_stage_order;
  const from = order.findIndex((id) => map.story_stages[id] === def);
  if (from < 0) return [];
  const later = new Map();
  for (const id of order.slice(from)) {
    const key = map.story_stages[id].outputs?.[0];
    if (key) later.set(artifactPath(key, state), id);
  }
  return (data.inputs ?? []).filter((input) => later.has(input.path)).map((input) => input.path);
}

// Comment lines the story added past the print width (Prettier never rewraps a comment) and lint
// findings on the lines it added or changed (lint exits 0 with warnings). REVIEW blocks on one,
// so the stage that wrote it fixes it here, for one cheap run instead of a review loop.
//
// IMPLEMENTATION also gets the mechanical §8 and §9 lines of the web pattern topics. A topic may
// state an exception, which only a reviewer can judge: a line stays when `implementation.md` →
// Notes for review names its file, and REVIEW decides whether the exception holds.
function gateLines(state, def) {
  const report =
    def.outputs?.[0] === 'implementation_report' ? artifactPath(def.outputs[0], state) : null;
  const excused =
    (report &&
      exists(report) &&
      /\n## Notes for review\n([\s\S]*?)(?=\n## |$)/.exec(read(report))?.[1]) ||
    '';
  const mode = report ? [] : ['--gate'];
  let output = '';
  try {
    execFileSync(process.execPath, [at('scripts/pattern-check.mjs'), ...mode], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (error) {
    output = String(error.stdout ?? '');
  }
  const lines = output
    .split('\n')
    .filter(
      (line) =>
        /\s{2}(?:width|lint)\s{2}/.test(line) ||
        (/\s{2}§\d+\s{2}/.test(line) && !excused.includes(basename(line.split(':')[0]))),
    );
  return lines.length > 8
    ? [...lines.slice(0, 8), `…and ${lines.length - 8} more: node scripts/pattern-check.mjs`]
    : lines;
}

// The version the stage's own output had at `begin`, when that snapshot is of this stage.
// Checks the outputs of the current stage. `hard` problems block; `rework` problems (too
// long, a quote that is not in its source, an input from a later stage) send the artifact back
// to its owner. `run` is the open run whose snapshot the write paths are compared with; without
// one (a reuse, a block raised before a run) no stage ran, and `path_check` says so.
function verify(state, def, verdict, allowed = [], run = null, again = null) {
  const hard = [];
  const rework = [];
  const skill = skillOf(def, state);
  const outputs = outputsOf(def, state);
  outputs.forEach((output, index) => {
    if (output.path.includes('*')) return;
    if (!exists(output.path)) {
      if (verdict === 'PASS') hard.push(`output ${output.key} is missing: ${output.path}`);
      return;
    }
    const data = frontMatter(output.path);
    if (!Number.isInteger(data.version))
      hard.push(`${output.path}: front matter has no integer version`);
    if (data.artifact_type && data.artifact_type !== output.key)
      hard.push(`${output.path}: artifact_type is ${data.artifact_type}, expected ${output.key}`);
    if (data.story && state.story && data.story !== state.story.id)
      hard.push(`${output.path}: story is ${data.story}`);
    if (index === 0) {
      if (data.produced_by !== skill) hard.push(`${output.path}: produced_by is not ${skill}`);
      if (!['DRAFT', 'APPROVED'].includes(data.status))
        hard.push(`${output.path}: status must be DRAFT or APPROVED`);
      if ('verdict' in data && data.verdict !== verdict)
        hard.push(`${output.path}: verdict ${data.verdict} differs from the envelope's ${verdict}`);
    }
    if (data.artifact_type === 'context') {
      if (!data.rules?.some((rule) => rule.path === registry.project_documents.agents_rules))
        hard.push(`${output.path}: \`rules\` must list AGENTS.md`);
      rework.push(
        ...brokenQuotes(output.path).map(
          (reason) => `${output.path}: not a verbatim quote — ${reason}`,
        ),
      );
    }
    if (data.artifact_type === 'epic_context')
      rework.push(
        ...brokenQuotes(output.path).map(
          (reason) => `${output.path}: not a verbatim quote — ${reason}`,
        ),
      );
    if (index === 0 && verdict === 'PASS') {
      // Left stale, the next step would route straight back here, outside the attempt count.
      rework.push(
        ...staleReasons(output.path, { quotes: false }).map(
          (reason) =>
            `${output.path}: stale as written — ${reason}: correct the pin under \`inputs\` or \`rules\``,
        ),
      );
      const before = run?.version;
      if (
        ['CHANGES_REQUIRED', 'HUMAN_REJECTED'].includes(again?.verdict) &&
        Number.isInteger(before) &&
        !(data.version > before)
      )
        rework.push(
          `${output.path}: still v${data.version} after the re-entry from ${again.from}: a revision is \`version + 1\`, or the stages after it reuse their old output (stage-contract.md → Re-entry)`,
        );
    }
    if (index === 0)
      rework.push(
        ...laterInputs(state, def, data).map(
          (path) =>
            `${output.path}: \`inputs\` lists ${path}, written by this or a later stage: remove it, \`feedback\` records it (stage-contract.md → Front matter)`,
        ),
      );
    const size = statSync(at(output.path)).size;
    if (verdict === 'PASS' && output.limit && size > output.limit)
      rework.push(
        `${output.path} is ${size} bytes, the limit is ${output.limit}: shorten it (stage-contract.md → Size)`,
      );
  });
  if (verdict === 'PASS' && def.writes === 'layer') rework.push(...gateLines(state, def));
  if (run) {
    const paths = strayPaths(state, def, allowed, run);
    if (paths.stray.length)
      hard.push(`changed outside the stage's write paths: ${paths.stray.join(', ')}`);
    if (paths.moved) hard.push(paths.moved);
  }
  return { hard, rework, path_check: run ? 'done' : 'not run: no stage ran' };
}

// A stage that ran was given its inputs at their current versions, so a lower version left
// under `inputs` is a slip of the pen, not staleness: without this the next step would route
// back and run the whole stage again. Entries the stage did not list are not added.
function pinInputs(path) {
  const text = read(path);
  const end = text.indexOf('\n---\n', 4);
  let head = text.slice(0, end);
  const pinned = [];
  for (const input of frontMatter(path)?.inputs ?? []) {
    const current = frontMatter(input.path)?.version;
    if (!Number.isInteger(input.version) || !(current > input.version)) continue;
    const entry = new RegExp(
      `(path:\\s*${input.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[,\\n]\\s*version:\\s*)\\d+`,
    );
    if (!entry.test(head)) continue;
    head = head.replace(entry, `$1${current}`);
    pinned.push(`${input.path} v${input.version}→v${current}`);
  }
  if (pinned.length) writeFileSync(at(path), head + text.slice(end));
  return pinned;
}

// --- transitions ---------------------------------------------------------------------
function resetStory(state) {
  Object.assign(state, {
    story: null,
    current_stage: null,
    attempt: 1,
    last_result: null,
    pending_human_gate: null,
    blocking_issues: [],
    non_blocking_findings: 0,
    status: 'IDLE',
  });
}

// Moves into `stage`; skips a gate whose `required_when` does not hold.
function enter(state, stage, history) {
  let target = stage;
  while (target) {
    const def = stageDef(target);
    if (skipsTrack(def, state)) {
      const after = def.next ?? def.on_approve;
      history.push(
        appendEvent(state, {
          from_stage: target,
          to_stage: after,
          verdict: 'SKIPPED',
          note: `track ${state.story.track}`,
          attempt: 1,
        }),
      );
      target = after;
      continue;
    }
    if (def.type !== 'human_gate') break;
    if (def.required_when && state.story?.risk !== 'high') {
      history.push(
        appendEvent(state, {
          from_stage: target,
          to_stage: def.on_approve,
          verdict: 'SKIPPED',
          note: `${def.required_when}: no`,
          attempt: 1,
        }),
      );
      target = def.on_approve;
      continue;
    }
    const facts = gateFacts(state, def);
    state.pending_human_gate = {
      stage: target,
      status: 'PENDING',
      required_artifacts: facts.required_artifacts.map(({ type, path, version }) => ({
        type,
        path,
        version,
      })),
      automated_verdict: facts.required_artifacts.find((item) => item.verdict)?.verdict ?? null,
      requested_at: now(),
      decided_at: null,
      decided_by: null,
      comment: null,
    };
    state.status = 'WAITING_FOR_HUMAN';
    state.current_stage = target;
    return;
  }
  state.pending_human_gate = null;
  state.current_stage = target;
  state.status = target ? 'IN_PROGRESS' : 'IDLE';
  if (target === 'BACKLOG_SYNC') state.epic.status = 'BACKLOG';
}

function recordStage(options) {
  const state = loadState();
  const history = loadHistory();
  const stage = state.current_stage;
  const def = stageDef(stage);
  if (!def || !['automated_skill', 'interactive_skill'].includes(def.type))
    refuse(`${stage ?? 'no stage'} is not a stage a Skill runs`);
  let verdict = options.verdict;
  if (!['PASS', 'CHANGES_REQUIRED', 'BLOCKED', 'NEEDS_HUMAN'].includes(verdict))
    refuse('--verdict PASS|CHANGES_REQUIRED|BLOCKED|NEEDS_HUMAN');
  // A reuse records an output nobody has to write again. It is not a way past a block the human
  // has not cleared, or past a re-entry the stage still has to answer.
  if (options.reuse && state.status === 'BLOCKED')
    refuse(`${stage} is BLOCKED: \`record continue\` first, when the human has said to go on`);
  if (options.reuse && !resolve().reuse)
    refuse(`the output of ${stage} is not one to reuse: \`resolve\` says what is next`);
  const run = runFor(state, history, options);
  let issues = (options.issue ?? []).map((issue) => clean(issue, 300)).slice(0, 10);
  let key = options.key ?? null;
  // Before the checks: a version the script raises here is not a stale pin.
  const pinned =
    verdict === 'PASS' &&
    def.type === 'automated_skill' &&
    state.story &&
    !options.reuse &&
    exists(outputsOf(def, state)[0].path)
      ? pinInputs(outputsOf(def, state)[0].path)
      : [];
  const checked = verify(
    state,
    def,
    verdict,
    options['allow-path'] ?? [],
    run,
    options.reuse ? null : reentry(state, history, def),
  );
  if (verdict === 'CHANGES_REQUIRED' && !(key in (def.loop_back ?? {}))) {
    issues = [`unknown loop_back key "${key}" from ${skillOf(def, state)}`, ...issues];
    verdict = 'BLOCKED';
  }
  if (verdict === 'CHANGES_REQUIRED' && skipsTrack(stageDef(def.loop_back[key]), state)) {
    issues = [
      `loop_back key "${key}" leads to ${def.loop_back[key]}, which the ${state.story.track} track skips: the human decides (reject to a stage the track runs, or amend the backlog)`,
      ...issues,
    ];
    verdict = 'BLOCKED';
  }
  if (['BLOCKED', 'NEEDS_HUMAN'].includes(verdict) && !issues.length && !checked.hard.length)
    refuse(`${verdict} needs at least one --issue`);
  if (checked.hard.length) {
    issues = verdict === 'BLOCKED' ? [...issues, ...checked.hard] : checked.hard;
    verdict = 'BLOCKED';
  } else if (verdict === 'PASS' && checked.rework.length) {
    issues = checked.rework;
    verdict = 'REWORK';
    key = null;
  }

  const artifacts = outputsOf(def, state)
    .filter((output) => !output.path.includes('*') && exists(output.path))
    .map((output) => ({
      type: output.key,
      path: output.path,
      version: frontMatter(output.path).version ?? null,
    }));
  const to = {
    PASS: def.next,
    CHANGES_REQUIRED: def.loop_back?.[key],
    REWORK: stage,
    BLOCKED: stage,
    NEEDS_HUMAN: stage,
  }[verdict];
  const looping = ['CHANGES_REQUIRED', 'REWORK'].includes(verdict);
  const held = ['BLOCKED', 'NEEDS_HUMAN'].includes(verdict);
  const attempt = held ? state.attempt : attemptFor(to, history, state, looping ? 1 : 0);
  const event = appendEvent(state, {
    from_stage: stage,
    to_stage: to,
    skill: skillOf(def, state),
    model: options.model ?? (def.type === 'interactive_skill' ? map.models.interactive : null),
    verdict,
    artifacts: artifacts.map((artifact) => artifact.path),
    attempt: state.attempt,
    note: options.reuse
      ? 'reused the current output'
      : (options.note ?? (pinned.length ? `inputs pinned: ${pinned.join('; ')}` : null)),
    ...(looping || held ? { loop_back_key: key, issues } : {}),
    ...(held ? { envelope_verdict: options.verdict } : {}),
    ...(run ? { run: run.run } : {}),
  });
  history.push(event);

  state.previous_stage = stage;
  state.last_result = {
    stage,
    verdict,
    recorded_at: event.timestamp,
    artifacts,
    loop_back_key: key,
    blocking_issues: looping ? issues : [],
    comment: null,
  };
  state.non_blocking_findings = (state.non_blocking_findings ?? 0) + Number(options.findings ?? 0);
  state.blocking_issues = [];
  if (held) {
    // NEEDS_HUMAN is a wait, not a failure: the stage asked for something only a person has.
    state.status = verdict === 'BLOCKED' ? 'BLOCKED' : 'WAITING_FOR_HUMAN';
    state.blocking_issues = issues;
  } else {
    if (
      verdict === 'PASS' &&
      stage === 'SPECIFICATION' &&
      frontMatter(artifacts[0].path).risk === 'high' &&
      state.story.risk !== 'high'
    ) {
      state.story.risk = 'high';
      setBacklogCell(state.epic.backlog, state.story.id, 'Risk', 'high');
    }
    state.attempt = attempt;
    enter(state, to, history);
    if (looping && attempt > map.max_attempts) {
      state.status = 'BLOCKED';
      state.blocking_issues = [
        `attempt limit reached at ${to}: /so:next continue, raise the limit, or split the story`,
      ];
    }
  }
  saveState(state);
  return {
    recorded: verdict,
    from: stage,
    to: state.current_stage,
    status: state.status,
    attempt: state.attempt,
    blocking_issues: state.blocking_issues,
    path_check: checked.path_check,
    ...(pinned.length ? { inputs_pinned: pinned } : {}),
  };
}

function recordApprove(options) {
  const state = loadState();
  const history = loadHistory();
  const stage = state.current_stage;
  const def = stageDef(stage);
  if (def?.type !== 'human_gate' || state.pending_human_gate?.status !== 'PENDING')
    refuse('the current stage is not a pending human gate');
  if (staleRoute(state)) refuse('an artifact is stale: run /so:next, which routes back');
  const facts = gateFacts(state, def);
  for (const artifact of facts.required_artifacts) {
    if (!artifact.exists) refuse(`${artifact.path} is missing`);
    if (artifact.type === 'epic_review' && staleReasons(artifact.path).length)
      refuse(`${artifact.path}: ${staleReasons(artifact.path).join('; ')} — run /so:next`);
    if (artifact.verdict && artifact.verdict !== 'PASS')
      refuse(`${artifact.path} has verdict ${artifact.verdict}, not PASS`);
  }
  if (stage === 'HUMAN_BACKLOG_APPROVAL')
    for (const row of backlogTable(state.epic.backlog).rows)
      if (!exists(artifactPath('story', state, row.id))) refuse(`${row.id} has no story.md`);

  const comment = clean(options.comment);
  for (const artifact of facts.required_artifacts)
    if (artifact.status) setFrontMatter(artifact.path, 'status', 'APPROVED');
  const verdict =
    { HUMAN_BACKLOG_APPROVAL: 'BACKLOG_APPROVED', HUMAN_EPIC_ACCEPTANCE: 'EPIC_ACCEPTED' }[stage] ??
    'HUMAN_APPROVED';
  const event = appendEvent(state, {
    from_stage: stage,
    to_stage: def.on_approve,
    verdict,
    artifacts: facts.required_artifacts.map((item) => item.path),
    note: comment,
  });
  state.previous_stage = stage;
  state.last_result = {
    stage,
    verdict,
    recorded_at: event.timestamp,
    artifacts: state.pending_human_gate.required_artifacts,
    loop_back_key: null,
    blocking_issues: [],
    comment,
  };
  state.pending_human_gate = null;
  state.attempt = 1;
  const result = { recorded: verdict, from: stage };

  if (stage === 'HUMAN_BACKLOG_APPROVAL') {
    for (const row of backlogTable(state.epic.backlog).rows)
      if (row.get('Status') === 'PROPOSED')
        setBacklogCell(state.epic.backlog, row.id, 'Status', 'READY');
    Object.assign(state, { current_stage: null, status: 'IDLE' });
    state.epic.status = 'IN_DELIVERY';
    result.next_steps = [
      'mark "Drop on approval" stories DROPPED (epic-flow.md)',
      'recommend the first READY story',
    ];
  } else if (stage === 'HUMAN_EPIC_ACCEPTANCE') {
    appendEvent(state, { from_stage: stage, to_stage: null, verdict: 'EPIC_DONE' });
    Object.assign(state, { current_stage: null, status: 'IDLE' });
    state.epic.status = 'DONE';
    result.next_steps = [
      'accept commit, merge --no-ff into dev, push dev, delete the branch (epic-flow.md)',
    ];
  } else if (def.on_approve === 'DONE') {
    const story = state.story.id;
    for (const key of Object.keys(registry.artifacts)) {
      const path = artifactPath(key, state);
      if (path.includes(`/${story}/`) && exists(path) && frontMatter(path).status)
        setFrontMatter(path, 'status', 'APPROVED');
    }
    setBacklogCell(state.epic.backlog, story, 'Status', 'DONE');
    appendEvent(state, { from_stage: stage, to_stage: 'DONE', verdict: 'DONE' });
    resetStory(state);
    const open = backlogTable(state.epic.backlog).rows.filter(
      (row) => !['DONE', 'DROPPED'].includes(row.get('Status')),
    );
    result.story_done = story;
    result.epic_complete = open.length === 0;
    result.next_steps = [
      "apply the review's Promote items",
      'commit the story (human-gates.md)',
      result.epic_complete
        ? 'start the epic review (epic-flow.md)'
        : `next READY: ${open
            .filter((row) => row.get('Status') === 'READY')
            .map((row) => row.id)
            .join(', ')}`,
    ];
  } else enter(state, def.on_approve, history);
  saveState(state);
  return { ...result, to: state.current_stage, status: state.status };
}

function recordReject(options, target) {
  const state = loadState();
  const stage = state.current_stage;
  const def = stageDef(stage);
  if (def?.type !== 'human_gate') refuse('the current stage is not a human gate');
  const comment = clean(options.comment, 6000);
  if (!comment) refuse('a rejection needs --comment');
  if (target && !(def.reject_targets ?? []).includes(target))
    refuse(
      `${target} is not a reject target of ${stage}: ${(def.reject_targets ?? [def.on_reject]).join(', ')}`,
    );
  const to = target ?? def.on_reject;
  if (skipsTrack(stageDef(to), state))
    refuse(`${to} is not run on the ${state.story.track} track: name a stage it runs`);
  const event = appendEvent(
    state,
    {
      from_stage: stage,
      to_stage: to,
      verdict: 'HUMAN_REJECTED',
      artifacts: gateFacts(state, def).required_artifacts.map((item) => item.path),
      note: comment,
    },
    6000,
  );
  state.previous_stage = stage;
  state.last_result = {
    stage,
    verdict: 'HUMAN_REJECTED',
    recorded_at: event.timestamp,
    artifacts: [],
    loop_back_key: null,
    blocking_issues: [],
    comment,
  };
  state.attempt = 1;
  enter(state, to, []);
  saveState(state);
  return { recorded: 'HUMAN_REJECTED', from: stage, to, status: state.status };
}

function recordStale() {
  const state = loadState();
  const route = staleRoute(state);
  if (!route) return { recorded: null, note: 'nothing is stale' };
  const from = state.current_stage;
  appendEvent(state, {
    from_stage: from,
    to_stage: route.stage,
    verdict: 'STALE_INPUT',
    note: `${route.artifact}: ${route.reasons.join('; ')}`,
    attempt: 1,
  });
  Object.assign(state, { previous_stage: from, attempt: 1, blocking_issues: [] });
  enter(state, route.stage, []);
  saveState(state);
  return { recorded: 'STALE_INPUT', from, to: route.stage, reasons: route.reasons };
}

function recordContinue(options) {
  const state = loadState();
  const asked =
    state.status === 'WAITING_FOR_HUMAN' && state.last_result?.verdict === 'NEEDS_HUMAN';
  if (state.status !== 'BLOCKED' && !asked) refuse('nothing is blocked');
  const answer = clean(options.answer, 6000);
  if (asked && !answer) refuse('the stage asked the human: --answer "<their words>"');
  appendEvent(state, {
    from_stage: state.current_stage,
    to_stage: state.current_stage,
    verdict: 'CONTINUED',
    attempt: 1,
    ...(answer ? { answer } : {}),
  });
  Object.assign(state, { status: 'IN_PROGRESS', attempt: 1, blocking_issues: [] });
  saveState(state);
  return { recorded: 'CONTINUED', stage: state.current_stage };
}

// Rare lifecycle events (epic activation, amend, review start, park, drop): one validated
// event plus a shallow patch of the state, as the flow reference prescribes.
function recordMarker(options) {
  const state = loadState();
  if (!MARKERS.includes(options.verdict)) refuse(`--verdict must be one of ${MARKERS.join(', ')}`);
  const patch = options.patch ? JSON.parse(options.patch) : {};
  for (const [key, value] of Object.entries(patch))
    state[key] =
      value && typeof value === 'object' && !Array.isArray(value) && state[key]
        ? { ...state[key], ...value }
        : value;
  if (state.current_stage && !stageDef(state.current_stage))
    refuse(`${state.current_stage} is not in stage-map.yaml`);
  appendEvent(state, {
    from_stage: options.from ?? null,
    to_stage: options.to ?? state.current_stage,
    verdict: options.verdict,
    note: options.note ?? null,
  });
  saveState(state);
  return { recorded: options.verdict, stage: state.current_stage, status: state.status };
}

function start(storyId, options) {
  const state = loadState();
  if (state.epic?.status !== 'IN_DELIVERY') refuse('no epic is IN_DELIVERY');
  if (state.story) refuse(`${state.story.id} is active; never replace it`);
  if (git('branch', '--show-current') !== state.epic.branch)
    refuse(`switch to ${state.epic.branch} first`);
  if (git('status', '--porcelain', '--', 'apps', 'packages'))
    refuse('apps/ or packages/ has uncommitted changes: commit or stash them first');
  const table = backlogTable(state.epic.backlog);
  const row = table.rows.find((item) => item.id === storyId);
  if (!row || row.get('Status') !== 'READY')
    refuse(`${storyId} is not READY in ${state.epic.backlog}`);
  const path = artifactPath('story', state, storyId);
  const story = frontMatter(path);
  if (!story) refuse(`${path} is missing`);
  const dependsOn = story.depends_on ?? null;
  if (dependsOn && storyStatus(dependsOn, state) !== 'DONE')
    refuse(`deliver ${dependsOn} first: ${storyId} depends on it`);
  const earlier = table.rows
    .slice(0, table.rows.indexOf(row))
    .filter((item) => !['DONE', 'DROPPED'].includes(item.get('Status')));
  if (earlier.length && !options['out-of-order'])
    refuse(
      `earlier stories are not DONE: ${earlier.map((item) => item.id).join(', ')}; the human confirms with --out-of-order "<their words>"`,
    );
  if (story.track && !(map.story_rules.tracks ?? {})[story.track])
    refuse(`${path}: track ${story.track} is not in stage-map.yaml → story_rules.tracks`);
  const first = map.story_stage_order[0];
  Object.assign(state, {
    story: {
      id: storyId,
      layer: story.layer,
      ...(story.track ? { track: story.track } : {}),
      risk: row.get('Risk') === 'high' ? 'high' : 'normal',
      depends_on: dependsOn,
      path,
      base_commit: git('rev-parse', '--short', 'HEAD'),
      activated_at: now(),
    },
    current_stage: first,
    previous_stage: null,
    attempt: 1,
    status: 'IN_PROGRESS',
    last_result: null,
    pending_human_gate: null,
    blocking_issues: [],
    non_blocking_findings: 0,
  });
  setBacklogCell(state.epic.backlog, storyId, 'Status', 'ACTIVE');
  appendEvent(state, {
    to_stage: first,
    verdict: 'ACTIVATED',
    note: options['out-of-order'] ?? null,
  });
  saveState(state);
  return {
    activated: storyId,
    layer: story.layer,
    track: state.story.track ?? null,
    risk: state.story.risk,
    depends_on: dependsOn,
    stage: first,
    plan_approval: state.story.risk === 'high',
  };
}

// --- cli -------------------------------------------------------------------------
function parseArgs(args) {
  const options = { _: [] };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith('--')) options._.push(arg);
    else if (['issue', 'allow-path'].includes(arg.slice(2)))
      (options[arg.slice(2)] ??= []).push(args[++index]);
    else if (arg === '--reuse') options.reuse = true;
    else options[arg.slice(2)] = args[++index];
  }
  return options;
}

function main() {
  const [command, ...rest] = process.argv.slice(2);
  const options = parseArgs(rest);
  const [sub, target] = options._;
  lock();
  const recovered = recover();
  // Every command refuses a history it cannot read whole or that the state does not match.
  mustAgree(loadState(), loadHistory());
  const result = dispatch(command, sub, target, options);
  return recovered ? { recovered, ...result } : result;
}

function dispatch(command, sub, target, options) {
  if (command === 'resolve') return resolve();
  if (command === 'begin') return begin();
  if (command === 'verify') {
    const state = loadState();
    const run = openRun(state, loadHistory());
    return verify(state, stageDef(state.current_stage), options.verdict ?? 'PASS', [], run);
  }
  if (command === 'start') return start(sub, options);
  if (command === 'record') {
    if (sub === 'stage') return recordStage(options);
    if (sub === 'approve') return recordApprove(options);
    if (sub === 'reject') return recordReject(options, target);
    if (sub === 'stale') return recordStale();
    if (sub === 'continue') return recordContinue(options);
    if (sub === 'marker') return recordMarker(options);
  }
  return refuse(
    'usage: resolve | begin | verify | start <StoryId> | record stage|approve|reject|stale|continue|marker',
  );
}

try {
  console.log(JSON.stringify(main(), null, 1));
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  console.log(JSON.stringify({ refused: error.message }));
  process.exit(1);
}
