// node --test scripts/*.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  agentTranscript,
  costOf,
  escapedFixes,
  messagesOf,
  qualityOf,
  usageRows,
} from './harness-report.mjs';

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

test('a model or a model version without a price row has no cost', () => {
  const tokens = { input: 1e6, write: 0, write_1h: 0, read: 0, output: 0 };
  for (const model of ['some-new-model', 'claude-opus-5', 'claude-fable-5-1', 'claude-sonnet-6'])
    assert.equal(costOf(model, tokens), null, model);
  assert.equal(costOf('claude-opus-5-5-20261101', tokens), 4);
  assert.equal(costOf('claude-opus-5-6', tokens), 4);
  assert.equal(costOf('claude-sonnet-5-6', tokens), 2);
  assert.equal(costOf('claude-mythos-5-2', tokens), 8);
});

test('Haiku 5.5 costs five times as much for a request with a prompt over 100,000 tokens', () => {
  const request = (read) => ({ input: 0, write: 0, write_1h: 0, read, output: 1e6 });
  assert.equal(costOf('claude-haiku-5-5', request(100_000)), 0.5 + 0.001);
  assert.equal(costOf('claude-haiku-5-5', request(200_000)), 2.5 + 0.01);
});

test('a message that two transcripts hold is counted once', () => {
  const main = transcript('s3.jsonl', [
    assistant('shared', 'claude-opus-5-5', usage(5), '2026-12-01T10:00:30.000Z'),
    assistant('own', 'claude-opus-5-5', usage(2), '2026-12-01T10:00:40.000Z'),
  ]);
  transcript('s3/subagents/agent-copy.jsonl', [
    assistant('shared', 'claude-opus-5-5', usage(5)),
    assistant('sub', 'claude-opus-5-5', usage(3)),
  ]);
  const record = (agent) => ({
    ts: '2026-12-01T10:00:00.000Z',
    event: 'PostToolUse',
    session: 's3',
    agent,
    stage: 'REVIEW',
    story: 'US-01-01-api',
    transcript: main,
  });
  const { rows } = usageRows([record(null), record('copy')]);
  assert.deepEqual(
    rows.map((row) => [row.who.split(' ')[0], row.usage.requests, row.usage.output]),
    [
      ['agent', 2, 8],
      ['main', 1, 2],
    ],
  );
});

test('a run after one whose transcript is gone is still a repeat', () => {
  const main = transcript('s4.jsonl', [assistant('m', 'claude-fable-5-2', usage(1))]);
  transcript('s4/subagents/agent-kept.jsonl', [assistant('k', 'claude-opus-5-5', usage(3))]);
  const record = (ts, agent) => ({
    ts,
    event: 'PostToolUse',
    session: 's4',
    agent,
    stage: 'REVIEW',
    story: 'US-01-01-api',
    transcript: main,
  });
  const { rows, missing } = usageRows([
    record('2026-12-01T10:01:00.000Z', 'lost'),
    record('2026-12-01T10:30:00.000Z', 'kept'),
  ]);
  assert.equal(rows.find((row) => row.agent === 'kept').repeat, true);
  assert.equal(missing.length, 1);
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

test('first reviews, test gaps, gate decisions and size REWORK are counted per epic', () => {
  const event = (story, from_stage, verdict, extra = {}) => ({
    epic: 'EPIC-06',
    story,
    from_stage,
    verdict,
    ...extra,
  });
  const facts = qualityOf([
    event('US-06-01-api', 'SPEC_REVIEW', 'CHANGES_REQUIRED', { loop_back_key: 'changes_required' }),
    event('US-06-01-api', 'SPEC_REVIEW', 'PASS'),
    event('US-06-02-api', 'SPEC_REVIEW', 'PASS'),
    event('US-06-01-api', 'HUMAN_SPEC_APPROVAL', 'HUMAN_APPROVED'),
    event('US-06-01-api', 'REVIEW', 'CHANGES_REQUIRED', { loop_back_key: 'test_gap' }),
    event('US-06-01-api', 'IMPLEMENTATION', 'REWORK', {
      issues: ['implementation.md is 9000 bytes, the limit is 8000: shorten it'],
    }),
    event('US-06-01-api', 'HUMAN_ACCEPTANCE', 'HUMAN_REJECTED'),
    { epic: null, story: null, from_stage: null, verdict: 'EPIC_ACTIVATED' },
  ]).get('EPIC-06');
  assert.deepEqual(facts.first.SPEC_REVIEW, { passed: 1, rejected: 1 });
  assert.deepEqual(facts.first.REVIEW, { passed: 0, rejected: 1 });
  assert.equal(facts.testGap, 1);
  assert.deepEqual(facts.gates.HUMAN_SPEC_APPROVAL, { approved: 1, rejected: 0 });
  assert.deepEqual(facts.gates.HUMAN_ACCEPTANCE, { approved: 0, rejected: 1 });
  assert.deepEqual([facts.rework, facts.sizeRework], [1, 1]);
});

test('only commits with the trailer Defect: escaped count, with several stories and stages', () => {
  const commit = (...fields) => fields.join('\x1f');
  const fixes = escapedFixes(
    [
      commit(
        'aaa1111',
        'fix(web): keep the poll from extending a session',
        'US-05-16-web',
        'escaped',
        '',
      ),
      commit(
        'bbb2222',
        'fix(api): refuse a stale plan',
        'US-06-07-api,US-06-02-api',
        'escaped',
        'REVIEW,TEST_FIRST',
      ),
      commit('ccc3333', 'fix(web): wrap a long value', '', '', ''),
      commit('ddd4444', 'feat(api): a new rule (US-06-22-api)', 'US-06-22-api', '', ''),
      '',
    ].join('\x1e\n'),
  );
  assert.deepEqual(fixes, [
    {
      hash: 'aaa1111',
      subject: 'fix(web): keep the poll from extending a session',
      stories: ['US-05-16-web'],
      missedBy: ['unknown'],
    },
    {
      hash: 'bbb2222',
      subject: 'fix(api): refuse a stale plan',
      stories: ['US-06-07-api', 'US-06-02-api'],
      missedBy: ['REVIEW', 'TEST_FIRST'],
    },
  ]);
});
