// node --test scripts/*.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { agentTranscript, costOf, messagesOf, usageRows } from './harness-report.mjs';

const dir = mkdtempSync(join(tmpdir(), 'harness-report-'));
const usage = (output, extra = {}) => ({
  input_tokens: 2,
  cache_creation_input_tokens: 1000,
  cache_read_input_tokens: 5000,
  output_tokens: output,
  ...extra,
});
const assistant = (id, model, usageOf, timestamp = '2026-12-01T10:00:00.000Z') =>
  JSON.stringify({ type: 'assistant', timestamp, message: { id, model, usage: usageOf } });
const transcript = (name, entries) => {
  const path = join(dir, name);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, entries.join('\n'));
  return path;
};

test('a message written once per content block is counted once', () => {
  const path = transcript('blocks.jsonl', [
    assistant('msg_1', 'claude-sonnet-5-5', usage(10)),
    assistant('msg_1', 'claude-sonnet-5-5', usage(40)),
    assistant('msg_1', 'claude-sonnet-5-5', usage(40)),
    assistant('msg_2', 'claude-sonnet-5-5', usage(7)),
  ]);
  const messages = messagesOf(path);
  assert.equal(messages.length, 2);
  assert.deepEqual(
    messages.map((message) => message.output),
    [40, 7],
  );
  assert.equal(messages[0].read, 5000);
});

test('synthetic messages, user lines and a cut last line are skipped', () => {
  const path = transcript('interrupted.jsonl', [
    JSON.stringify({ type: 'user', message: { content: 'Stage: REVIEW' } }),
    assistant('local-1', '<synthetic>', usage(0)),
    assistant('msg_1', 'claude-opus-5-5', usage(5)),
    '{"type":"assistant","message":{"id":"msg_2","usage":{"output_to',
  ]);
  assert.deepEqual(
    messagesOf(path).map((message) => message.model),
    ['claude-opus-5-5'],
  );
});

test('a missing transcript is null, not zero', () => {
  assert.equal(messagesOf(join(dir, 'absent.jsonl')), null);
  assert.equal(messagesOf(undefined), null);
});

test('one-hour cache writes are priced apart from five-minute ones', () => {
  const path = transcript('cache.jsonl', [
    assistant(
      'msg_1',
      'claude-opus-5-5',
      usage(0, { cache_creation: { ephemeral_1h_input_tokens: 600 } }),
    ),
  ]);
  const [message] = messagesOf(path);
  assert.equal(message.write, 400);
  assert.equal(message.write_1h, 600);
  // 2 input at $4, 400 at $5, 600 at $8, 5000 read at $0.20, per million.
  assert.equal(costOf('claude-opus-5-5', message), (2 * 4 + 400 * 5 + 600 * 8 + 5000 * 0.2) / 1e6);
});

test('a model without a price has no cost', () => {
  assert.equal(
    costOf('some-new-model', { input: 1, write: 1, write_1h: 0, read: 1, output: 1 }),
    null,
  );
});

test("a subagent's tool calls resolve to its own transcript", () => {
  const main = '/p/session-1.jsonl';
  const calls = [{ agent: 'abc123', transcript: main }];
  assert.equal(agentTranscript(calls), '/p/session-1/subagents/agent-abc123.jsonl');
  const stop = { agent: 'abc123', transcript: '/p/session-1/subagents/agent-abc123.jsonl' };
  assert.equal(agentTranscript([...calls, stop]), stop.transcript);
});

test('usage is attributed to subagent runs and to main-session stages, repeats marked', () => {
  const main = transcript('s1.jsonl', [
    assistant('m1', 'claude-fable-5-2', usage(1), '2026-12-01T10:00:30.000Z'),
    assistant('m2', 'claude-fable-5-2', usage(1), '2026-12-01T10:20:30.000Z'),
    assistant('m2', 'claude-fable-5-2', usage(1), '2026-12-01T10:20:30.000Z'),
  ]);
  transcript('s1/subagents/agent-first.jsonl', [assistant('a1', 'claude-opus-5-5', usage(3))]);
  transcript('s1/subagents/agent-second.jsonl', [assistant('b1', 'claude-opus-5-5', usage(4))]);
  const record = (ts, stage, agent, event = 'PostToolUse') => ({
    ts,
    event,
    session: 's1',
    agent,
    stage,
    story: 'US-01-01-api',
    transcript: main,
  });
  const { rows, missing } = usageRows([
    record('2026-12-01T10:00:00.000Z', 'SPEC_REVIEW', null),
    record('2026-12-01T10:01:00.000Z', 'SPEC_REVIEW', 'first'),
    record('2026-12-01T10:20:00.000Z', 'SPECIFICATION', null),
    record('2026-12-01T10:30:00.000Z', 'SPEC_REVIEW', 'second'),
    record('2026-12-01T10:31:00.000Z', 'SPEC_REVIEW', 'gone'),
    record('2026-12-01T10:32:00.000Z', 'SPEC_REVIEW', 'helper', 'SubagentStop'),
  ]);
  const agents = rows.filter((row) => row.agent);
  assert.deepEqual(
    agents.map((row) => [row.agent, row.repeat, row.usage.output]),
    [
      ['first', false, 3],
      ['second', true, 4],
    ],
  );
  const mainRows = rows.filter((row) => row.who === 'main session');
  assert.deepEqual(
    mainRows.map((row) => [row.stage, row.usage.requests]),
    [
      ['SPEC_REVIEW', 1],
      ['SPECIFICATION', 1],
    ],
  );
  // The agent that made a tool call and left no transcript is reported; the helper is not.
  assert.equal(missing.length, 1);
  assert.match(missing[0], /agent-gone\.jsonl$/);
});

test('epic stages without a story are never repeats', () => {
  const main = transcript('s2.jsonl', []);
  transcript('s2/subagents/agent-e1.jsonl', [assistant('e1', 'claude-opus-5-5', usage(1))]);
  transcript('s2/subagents/agent-e2.jsonl', [assistant('e2', 'claude-opus-5-5', usage(1))]);
  const record = (ts, agent) => ({
    ts,
    event: 'PostToolUse',
    agent,
    stage: 'BACKLOG_SYNC',
    story: null,
    transcript: main,
  });
  const { rows } = usageRows([
    record('2026-12-01T10:00:00.000Z', 'e1'),
    record('2026-12-02T10:00:00.000Z', 'e2'),
  ]);
  assert.deepEqual(
    rows.map((row) => row.repeat),
    [false, false],
  );
});

test('an unavailable main transcript is reported and its stages are left out', () => {
  const record = { ts: '2026-12-01T10:00:00.000Z', event: 'PostToolUse', agent: null };
  const { rows, missing } = usageRows([
    { ...record, stage: 'REVIEW', story: 'US-01-01-api', transcript: join(dir, 'gone.jsonl') },
  ]);
  assert.deepEqual(rows, []);
  assert.deepEqual(missing, [join(dir, 'gone.jsonl')]);
});
