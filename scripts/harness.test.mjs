// node --test scripts/*.test.mjs
// The state machine of scripts/harness.mjs, driven through its command line in a throwaway Git
// repository: the real stage-map.yaml and artifact-paths.yaml, a made-up epic. Nothing here reads
// or writes the workflow state of the repository the tests run in.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const SCRIPTS = import.meta.dirname;
const HARNESS = join(SCRIPTS, 'harness.mjs');
const STORY = 'US-99-01-web';
const FOLDER = `docs/stories/epic-99/${STORY}`;
const STATE = 'docs/workflow/workflow-state.yaml';
const HISTORY = 'docs/workflow/history.jsonl';
const ENV = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !/^(GIT_|HARNESS_)/.test(name)),
);

const put = (dir, path, text) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};
const text = (dir, path) => readFileSync(join(dir, path), 'utf8');
const git = (dir, ...args) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], {
    cwd: dir,
    env: ENV,
    encoding: 'utf8',
  });

/** Runs one harness command: its JSON, with `exit` when it did not end with 0. */
function harness(dir, args, env = {}) {
  const done = spawnSync(process.execPath, [HARNESS, ...args], {
    cwd: dir,
    env: { ...ENV, ...env },
    encoding: 'utf8',
  });
  if (done.status === 70) return { exit: 70 };
  return { ...JSON.parse(done.stdout), ...(done.status ? { exit: done.status } : {}) };
}
const events = (dir) =>
  text(dir, HISTORY)
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
const stageOf = (dir) => /^current_stage: (\S+)/m.exec(text(dir, STATE))[1];
const statusOf = (dir) => /^status: (\S+)/m.exec(text(dir, STATE))[1];
const files = (dir) => text(dir, STATE) + text(dir, HISTORY);

const storyFile = (id) =>
  `---\nartifact_type: story\nstory: ${id}\nlayer: web\nversion: 1\nstatus: APPROVED\n---\n# ${id}\n`;

/** A repository with one epic in delivery and two READY web stories. */
function repository() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'harness-')));
  for (const name of ['stage-map.yaml', 'artifact-paths.yaml'])
    cpSync(join(SCRIPTS, '../docs/workflow', name), join(dir, 'docs/workflow', name), {
      recursive: true,
    });
  cpSync(join(SCRIPTS, 'pattern-check.mjs'), join(dir, 'scripts/pattern-check.mjs'), {
    recursive: true,
  });
  put(dir, '.prettierrc.json', '{ "printWidth": 100 }');
  put(dir, '.gitignore', 'node_modules/\n.harness/\n');
  put(dir, 'AGENTS.md', '# Rules\n');
  put(
    dir,
    'docs/stories/epic-99/backlog.md',
    [
      '---\nartifact_type: backlog\nversion: 1\nstatus: APPROVED\n---',
      '| ID | Layer | Title | Depends on | Risk | Status |',
      '| --- | --- | --- | --- | --- | --- |',
      `| [${STORY}](${STORY}/story.md) | web | One | — | normal | READY |`,
      '| [US-99-02-web](US-99-02-web/story.md) | web | Two | — | normal | READY |',
      '',
    ].join('\n'),
  );
  put(dir, 'docs/stories/epic-99/decisions.md', '---\nversion: 1\n---\n');
  put(dir, `${FOLDER}/story.md`, storyFile(STORY));
  put(dir, 'docs/stories/epic-99/US-99-02-web/story.md', storyFile('US-99-02-web'));
  put(
    dir,
    STATE,
    [
      'version: 2',
      'epic:',
      '  id: EPIC-99',
      '  status: IN_DELIVERY',
      '  backlog: docs/stories/epic-99/backlog.md',
      '  branch: main',
      'story: null',
      'status: IDLE',
      'current_stage: null',
      'previous_stage: null',
      'attempt: 1',
      'last_result: null',
      'pending_human_gate: null',
      'blocking_issues: []',
      'non_blocking_findings: 0',
      '',
    ].join('\n'),
  );
  put(
    dir,
    HISTORY,
    `${JSON.stringify({ epic: 'EPIC-99', story: null, verdict: 'EPIC_ACTIVATED' })}\n`,
  );
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'fixture');
  return dir;
}

/** Writes the output of the current stage as its Skill would. */
function produce(dir, { version = 1, verdict = 'PASS', body = '' } = {}) {
  const { stage, skill, outputs } = harness(dir, ['resolve']);
  const extra = {
    CONTEXT: 'rules:\n  - { path: AGENTS.md }\n',
    CLARIFICATION: 'interview: done\n',
    SPEC_REVIEW: `verdict: ${verdict}\n`,
    REVIEW: `verdict: ${verdict}\n`,
  };
  put(
    dir,
    outputs[0].path,
    `---\nartifact_type: ${outputs[0].key}\nstory: ${STORY}\nlayer: web\nversion: ${version}\nstatus: DRAFT\nproduced_by: ${skill}\ninputs: []\n${extra[stage] ?? ''}---\n# ${stage}\n${body}`,
  );
  return outputs[0].path;
}

/** One stage as the orchestrator runs it: begin, the Skill's output, record. */
function run(dir, { verdict = 'PASS', flags = [], ...output } = {}) {
  const { run: id } = harness(dir, ['begin']);
  produce(dir, { verdict, ...output });
  return harness(dir, ['record', 'stage', '--run', id, '--verdict', verdict, ...flags]);
}

/** A started story taken to `stage`, every gate on the way approved. */
function storyAt(stage) {
  const dir = repository();
  harness(dir, ['start', STORY]);
  for (let step = 0; stageOf(dir) !== stage && step < 20; step += 1)
    if (stageOf(dir).startsWith('HUMAN_')) harness(dir, ['record', 'approve']);
    else {
      const result = run(dir);
      assert.equal(result.recorded, 'PASS', JSON.stringify(result));
    }
  assert.equal(stageOf(dir), stage);
  return dir;
}

test('a story runs from start to the spec gate, one event per stage, each with its run', () => {
  const dir = storyAt('HUMAN_SPEC_APPROVAL');
  assert.equal(statusOf(dir), 'WAITING_FOR_HUMAN');
  const stages = events(dir).filter((event) => event.story === STORY && event.from_stage);
  assert.deepEqual(
    stages.map((event) => [event.from_stage, event.verdict]),
    [
      ['CONTEXT', 'PASS'],
      ['CLARIFICATION', 'PASS'],
      ['SPECIFICATION', 'PASS'],
      ['SPEC_REVIEW', 'PASS'],
    ],
  );
  assert.equal(new Set(stages.map((event) => event.run)).size, 4);
});

test('a refused record writes nothing', () => {
  const dir = storyAt('SPECIFICATION');
  const before = files(dir);
  const { run: id } = harness(dir, ['begin']);
  const result = harness(dir, ['record', 'stage', '--run', id, '--verdict', 'DONE']);
  assert.equal(result.exit, 1);
  assert.match(result.refused, /--verdict/);
  assert.equal(files(dir), before);
});

test('the same record sent twice is refused the second time', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  const record = ['record', 'stage', '--run', id, '--verdict', 'PASS'];
  assert.equal(harness(dir, record).to, 'SPEC_REVIEW');
  const before = files(dir);
  const again = harness(dir, record);
  assert.match(again.refused, /already recorded/);
  assert.equal(files(dir), before);
  assert.equal(stageOf(dir), 'SPEC_REVIEW');
});

test('a result of an earlier attempt or of an unknown run is refused', () => {
  const dir = storyAt('SPECIFICATION');
  const first = harness(dir, ['begin']).run;
  const second = harness(dir, ['begin']).run;
  produce(dir);
  const before = files(dir);
  for (const stale of [first, 'feedface']) {
    const result = harness(dir, ['record', 'stage', '--run', stale, '--verdict', 'PASS']);
    assert.match(result.refused, /not the open run of SPECIFICATION/);
  }
  assert.equal(files(dir), before);
  assert.equal(
    harness(dir, ['record', 'stage', '--run', second, '--verdict', 'PASS']).recorded,
    'PASS',
  );
});

test('a result that arrives after the story left its stage is refused', () => {
  const dir = storyAt('SPEC_REVIEW');
  const late = harness(dir, ['begin']).run;
  produce(dir);
  harness(dir, ['record', 'stage', '--run', late, '--verdict', 'PASS']);
  harness(dir, ['record', 'reject', 'SPECIFICATION', '--comment', 'change AC-2']);
  harness(dir, ['begin']);
  const result = harness(dir, ['record', 'stage', '--run', late, '--verdict', 'PASS']);
  assert.match(result.refused, /already recorded/);
  assert.equal(stageOf(dir), 'SPECIFICATION');
});

test('a result of another story is refused', () => {
  const dir = storyAt('CONTEXT');
  const other = harness(dir, ['begin']).run;
  const parked = JSON.stringify({ story: null, current_stage: null, status: 'IDLE' });
  harness(dir, ['record', 'marker', '--verdict', 'PARKED', '--patch', parked]);
  harness(dir, ['start', 'US-99-02-web', '--out-of-order', 'the owner said so']);
  const result = harness(dir, ['record', 'stage', '--run', other, '--verdict', 'PASS']);
  assert.match(result.refused, /not the open run of CONTEXT/);
  assert.equal(events(dir).at(-1).verdict, 'ACTIVATED');
});

test('a stage that ran without begin cannot pass; held, it runs again', () => {
  const dir = storyAt('SPECIFICATION');
  produce(dir);
  const before = files(dir);
  const pass = harness(dir, ['record', 'stage', '--verdict', 'PASS']);
  assert.match(pass.refused, /no run is open for SPECIFICATION/);
  assert.equal(files(dir), before);
  const held = ['record', 'stage', '--verdict', 'BLOCKED', '--issue', 'ran without begin'];
  assert.equal(harness(dir, held).status, 'BLOCKED');
  harness(dir, ['record', 'continue']);
  assert.equal(harness(dir, ['resolve']).reuse, false);
});

test('an open run must be named', () => {
  const dir = storyAt('SPECIFICATION');
  harness(dir, ['begin']);
  produce(dir);
  for (const verdict of ['PASS', 'BLOCKED']) {
    const result = harness(dir, ['record', 'stage', '--verdict', verdict, '--issue', 'x']);
    assert.match(result.refused, /name the run/);
  }
});

test('a file changed outside the write paths blocks the stage until the human accepts it', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  put(dir, '.claude/settings.json', '{}');
  const result = harness(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS']);
  assert.equal(result.recorded, 'BLOCKED');
  assert.match(
    result.blocking_issues[0],
    /outside the stage's write paths: \.claude\/settings\.json/,
  );
  const blocked = files(dir);
  const early = harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']);
  assert.match(early.refused, /record continue/);
  assert.equal(files(dir), blocked);
  harness(dir, ['record', 'continue']);
  assert.equal(harness(dir, ['resolve']).reuse, true);
  assert.equal(harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']).to, 'SPEC_REVIEW');
});

test('a commit made during a stage blocks it', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  git(dir, 'add', produce(dir));
  git(dir, 'commit', '-q', '-m', 'a stage must not do this');
  const result = harness(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS']);
  assert.equal(result.recorded, 'BLOCKED');
  assert.match(result.blocking_issues.join(' '), /HEAD moved from \w{12} to \w{12}/);
});

test('reusing the output of a run that was never recorded still checks its write paths', () => {
  const dir = storyAt('SPECIFICATION');
  harness(dir, ['begin']);
  produce(dir);
  put(dir, 'scripts/stray.mjs', '');
  const result = harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']);
  assert.equal(result.recorded, 'BLOCKED');
  assert.equal(result.path_check, 'done');
});

for (const point of ['journal', 'history-half', 'history', 'state'])
  test(`a record interrupted at "${point}" is finished once by the next command`, () => {
    const dir = storyAt('SPECIFICATION');
    const { run: id } = harness(dir, ['begin']);
    produce(dir);
    const record = ['record', 'stage', '--run', id, '--verdict', 'PASS'];
    assert.equal(harness(dir, record, { HARNESS_CRASH_AT: point }).exit, 70);
    const next = harness(dir, ['resolve']);
    assert.match(next.recovered, /finished the transition/);
    assert.equal(next.stage, 'SPEC_REVIEW');
    assert.equal(events(dir).filter((event) => event.run === id).length, 1);
    assert.match(harness(dir, record).refused, /already recorded/);
    assert.equal(harness(dir, ['resolve']).recovered, undefined);
  });

test('an approval interrupted between its two events closes the story once', () => {
  const dir = storyAt('HUMAN_ACCEPTANCE');
  assert.equal(harness(dir, ['record', 'approve'], { HARNESS_CRASH_AT: 'history-half' }).exit, 70);
  const next = harness(dir, ['resolve']);
  assert.equal(next.status, 'IDLE');
  assert.deepEqual(
    events(dir)
      .slice(-2)
      .map((event) => event.verdict),
    ['HUMAN_APPROVED', 'DONE'],
  );
  assert.match(harness(dir, ['record', 'approve']).refused, /not a pending human gate/);
});

test('an interrupted transition is not finished over a history that changed since', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  harness(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS'], {
    HARNESS_CRASH_AT: 'journal',
  });
  appendFileSync(join(dir, HISTORY), '{"verdict":"BY_HAND"}\n');
  const before = files(dir);
  const result = harness(dir, ['resolve']);
  assert.equal(result.exit, 1);
  assert.match(result.refused, /cannot be finished/);
  assert.equal(files(dir), before);
});

test('a torn history line stops every command with its line number, and nothing is dropped', () => {
  const dir = storyAt('SPECIFICATION');
  appendFileSync(join(dir, HISTORY), '{"timestamp":"2026-12-20T15:00:00Z","epi');
  const before = files(dir);
  for (const command of [['resolve'], ['begin'], ['record', 'continue']]) {
    const result = harness(dir, command);
    assert.equal(result.exit, 1);
    assert.match(result.refused, /history\.jsonl line \d+ is not a whole JSON record/);
  }
  assert.equal(files(dir), before);
});

test('a loop-back re-enters the stage, and a revision must raise its version', () => {
  const dir = storyAt('SPEC_REVIEW');
  const back = run(dir, {
    verdict: 'CHANGES_REQUIRED',
    flags: ['--key', 'changes_required', '--issue', 'F1: AC-2'],
  });
  assert.equal(back.to, 'SPECIFICATION');
  const reentry = harness(dir, ['resolve']).reentry;
  assert.deepEqual(
    [reentry.from, reentry.key, reentry.blocking_issues],
    ['SPEC_REVIEW', 'changes_required', ['F1: AC-2']],
  );
  assert.equal(run(dir, { version: 1 }).recorded, 'REWORK');
  assert.equal(run(dir, { version: 2 }).to, 'SPEC_REVIEW');
});

test('a stage that was sent back is not passed by reusing its old output', () => {
  const dir = storyAt('SPEC_REVIEW');
  run(dir, { verdict: 'CHANGES_REQUIRED', flags: ['--key', 'changes_required', '--issue', 'F1'] });
  const before = files(dir);
  const result = harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']);
  assert.match(result.refused, /resolve/);
  assert.equal(files(dir), before);
});

test('the third loop-back into one stage stops until the human says to continue', () => {
  const dir = storyAt('SPEC_REVIEW');
  const sendBack = (version) =>
    run(dir, {
      verdict: 'CHANGES_REQUIRED',
      version,
      flags: ['--key', 'changes_required', '--issue', 'F1'],
    });
  for (const version of [1, 2]) {
    assert.equal(sendBack(version).status, 'IN_PROGRESS');
    assert.equal(run(dir, { version: version + 1 }).to, 'SPEC_REVIEW');
  }
  const third = sendBack(3);
  assert.deepEqual([third.to, third.status, third.attempt], ['SPECIFICATION', 'BLOCKED', 4]);
  assert.match(third.blocking_issues[0], /attempt limit reached at SPECIFICATION/);
  assert.equal(harness(dir, ['record', 'continue']).recorded, 'CONTINUED');
  assert.equal(run(dir, { version: 4 }).to, 'SPEC_REVIEW');
});

test('an unknown loop-back key holds the stage instead of routing it', () => {
  const dir = storyAt('SPEC_REVIEW');
  const result = run(dir, { verdict: 'CHANGES_REQUIRED', flags: ['--key', 'elsewhere'] });
  assert.deepEqual([result.recorded, result.to], ['BLOCKED', 'SPEC_REVIEW']);
});

test('only a human command passes a gate', () => {
  const dir = storyAt('HUMAN_SPEC_APPROVAL');
  const before = files(dir);
  assert.match(harness(dir, ['begin']).refused, /not a stage a Skill runs/);
  assert.match(
    harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']).refused,
    /not a stage a Skill runs/,
  );
  assert.match(harness(dir, ['record', 'reject']).refused, /needs --comment/);
  assert.match(
    harness(dir, ['record', 'reject', 'REVIEW', '--comment', 'x']).refused,
    /not a reject target/,
  );
  assert.equal(files(dir), before);
  assert.equal(harness(dir, ['record', 'approve']).to, 'PLANNING');
  assert.match(text(dir, `${FOLDER}/spec.md`), /^status: APPROVED$/m);
  assert.match(harness(dir, ['record', 'approve']).refused, /not a pending human gate/);
});

test('a gate does not open on a review that did not pass', () => {
  const dir = storyAt('HUMAN_SPEC_APPROVAL');
  put(
    dir,
    `${FOLDER}/spec-review.md`,
    text(dir, `${FOLDER}/spec-review.md`).replace('verdict: PASS', 'verdict: CHANGES_REQUIRED'),
  );
  assert.match(
    harness(dir, ['record', 'approve']).refused,
    /has verdict CHANGES_REQUIRED, not PASS/,
  );
});

test('record && resolve: two documents when the record is written, one when it is refused', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  const chain = (verdict) =>
    spawnSync(
      'sh',
      [
        '-c',
        `node "$0" record stage --run ${id} --verdict ${verdict} && node "$0" resolve`,
        HARNESS,
      ],
      { cwd: dir, env: ENV, encoding: 'utf8' },
    );
  const refused = chain('DONE');
  assert.equal(refused.status, 1);
  assert.deepEqual(Object.keys(JSON.parse(refused.stdout)), ['refused']);
  const written = chain('PASS');
  assert.equal(written.status, 0);
  const [record, resolve] = written.stdout.split(/^(?=\{$)/m).map((part) => JSON.parse(part));
  assert.deepEqual([record.recorded, resolve.stage], ['PASS', 'SPEC_REVIEW']);
});

test('IMPLEMENTATION is sent back for a file-role line, unless the report names its exception', () => {
  const dir = storyAt('IMPLEMENTATION');
  const hook = 'apps/web/src/features/plans/hooks/use-plan.ts';
  put(dir, hook, 'export type PlanArgs = { id: string };\nexport function usePlan() {}\n');
  const sent = run(dir);
  assert.equal(sent.recorded, 'REWORK');
  assert.match(
    harness(dir, ['resolve']).reentry.blocking_issues[0],
    /use-plan\.ts:1 {2}§8 {2}type `PlanArgs` belongs in types\.ts/,
  );
  const kept = run(dir, {
    body: '\n## Notes for review\n\n- `use-plan.ts` §8: the exception the topic states\n',
  });
  assert.equal(kept.to, 'REVIEW');
});

/** The same command started `count` times at once: each one's JSON. */
const together = (dir, args, count = 2, env = {}) =>
  Promise.all(
    Array.from(
      { length: count },
      () =>
        new Promise((done) => {
          const child = spawn(process.execPath, [HARNESS, ...args], {
            cwd: dir,
            env: { ...ENV, ...env },
          });
          let out = '';
          child.stdout.on('data', (chunk) => (out += chunk));
          child.on('close', () => done(JSON.parse(out)));
        }),
    ),
  );

test('an unfinished transition is kept outside node_modules', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  harness(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS'], {
    HARNESS_CRASH_AT: 'history',
  });
  assert.ok(existsSync(join(dir, '.harness/transition.json')));
  assert.ok(!existsSync(join(dir, 'node_modules')));
  assert.equal(git(dir, 'status', '--porcelain', '--', '.harness'), '');
});

test('a lost journal is detected: no command runs until history and state agree', () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  const record = ['record', 'stage', '--run', id, '--verdict', 'PASS'];
  harness(dir, record, { HARNESS_CRASH_AT: 'history' });
  rmSync(join(dir, '.harness/transition.json'));
  const before = files(dir);
  for (const command of [['resolve'], record, ['record', 'continue']]) {
    const result = harness(dir, command);
    assert.equal(result.exit, 1);
    assert.match(result.refused, /written after \d+ history events .* holds \d+.*the last 1 line/);
  }
  assert.equal(files(dir), before);
  // The owner drops the event whose state was never written: the transition has not happened.
  const kept = text(dir, HISTORY).trimEnd().split('\n').slice(0, -1);
  put(dir, HISTORY, `${kept.join('\n')}\n`);
  assert.equal(harness(dir, ['resolve']).stage, 'SPECIFICATION');
  assert.equal(harness(dir, record).to, 'SPEC_REVIEW');
});

test('a history that lost events is refused too', () => {
  const dir = storyAt('SPECIFICATION');
  const kept = text(dir, HISTORY).trimEnd().split('\n').slice(0, -1);
  put(dir, HISTORY, `${kept.join('\n')}\n`);
  assert.match(harness(dir, ['resolve']).refused, /1 event\(s\) are missing/);
});

test('a command waits for a running one, then refuses; a lock left by a dead one is taken', () => {
  const dir = storyAt('SPECIFICATION');
  put(dir, '.harness/lock', String(process.pid));
  const before = files(dir);
  const busy = harness(dir, ['record', 'continue'], { HARNESS_LOCK_WAIT: '100' });
  assert.match(busy.refused, /another harness command is running/);
  assert.equal(files(dir), before);
  const dead = spawnSync(process.execPath, ['-e', '']).pid;
  put(dir, '.harness/lock', String(dead));
  assert.equal(harness(dir, ['resolve']).stage, 'SPECIFICATION');
  assert.ok(!existsSync(join(dir, '.harness/lock')));
});

test('two approvals sent at once pass the gate once', async () => {
  const dir = storyAt('HUMAN_SPEC_APPROVAL');
  const results = await together(dir, ['record', 'approve']);
  assert.equal(results.filter((result) => result.to === 'PLANNING').length, 1);
  assert.equal(
    results.filter((result) => /not a pending human gate/.test(result.refused)).length,
    1,
  );
  assert.equal(events(dir).filter((event) => event.verdict === 'HUMAN_APPROVED').length, 1);
  assert.equal(harness(dir, ['resolve']).stage, 'PLANNING');
});

test('the same record sent three times at once is written once', async () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  const results = await together(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS'], 3);
  assert.equal(results.filter((result) => result.recorded === 'PASS').length, 1);
  assert.equal(results.filter((result) => /already recorded/.test(result.refused)).length, 2);
  assert.equal(events(dir).filter((event) => event.run === id).length, 1);
});

test('two commands recover one interrupted transition once', async () => {
  const dir = storyAt('SPECIFICATION');
  const { run: id } = harness(dir, ['begin']);
  produce(dir);
  harness(dir, ['record', 'stage', '--run', id, '--verdict', 'PASS'], {
    HARNESS_CRASH_AT: 'history-half',
  });
  const results = await together(dir, ['resolve']);
  assert.equal(results.filter((result) => result.recovered).length, 1);
  assert.deepEqual(
    results.map((result) => result.stage),
    ['SPEC_REVIEW', 'SPEC_REVIEW'],
  );
  assert.equal(events(dir).filter((event) => event.run === id).length, 1);
});

test('a run started again after an interrupted one still answers for what that one wrote', () => {
  const dir = storyAt('SPECIFICATION');
  const first = harness(dir, ['begin']).run;
  put(dir, 'scripts/stray.mjs', '');
  const again = harness(dir, ['begin']);
  assert.equal(again.continues, first);
  produce(dir);
  const result = harness(dir, ['record', 'stage', '--run', again.run, '--verdict', 'PASS']);
  assert.equal(result.recorded, 'BLOCKED');
  assert.match(result.blocking_issues[0], /scripts\/stray\.mjs/);
});

test('after an interruption the finished output is recorded by reuse, with its paths checked', () => {
  const dir = storyAt('SPECIFICATION');
  harness(dir, ['begin']);
  produce(dir);
  assert.equal(harness(dir, ['resolve']).reuse, true);
  const result = harness(dir, ['record', 'stage', '--verdict', 'PASS', '--reuse']);
  assert.deepEqual([result.to, result.path_check], ['SPEC_REVIEW', 'done']);
  assert.ok(events(dir).at(-1).run);
});

test('commands that find the lock of a dead process together do not both take it', async () => {
  const dir = storyAt('HUMAN_SPEC_APPROVAL');
  put(dir, '.harness/lock', `${spawnSync(process.execPath, ['-e', '']).pid} 2026-12-20T10:00:00Z`);
  // Each one pauses between judging the lock stale and removing it: the window of the race.
  const results = await together(dir, ['record', 'approve'], 4, { HARNESS_RECLAIM_PAUSE: '150' });
  assert.equal(results.filter((result) => result.to === 'PLANNING').length, 1);
  assert.equal(events(dir).filter((event) => event.verdict === 'HUMAN_APPROVED').length, 1);
  assert.equal(harness(dir, ['resolve']).stage, 'PLANNING');
  assert.ok(!existsSync(join(dir, '.harness/lock.reclaim')));
});

test('a lock whose process id now belongs to a running program is not taken', () => {
  const dir = storyAt('SPECIFICATION');
  put(dir, '.harness/lock', `${process.pid} 2026-12-20T10:00:00Z`);
  const result = harness(dir, ['resolve'], { HARNESS_LOCK_WAIT: '100' });
  assert.match(result.refused, /the owner deletes \.harness\/lock/);
  assert.equal(text(dir, '.harness/lock'), `${process.pid} 2026-12-20T10:00:00Z`);
});
