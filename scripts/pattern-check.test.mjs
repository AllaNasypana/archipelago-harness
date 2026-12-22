// node --test scripts/*.test.mjs
// The §8 file-role checks of scripts/pattern-check.mjs, run with --all in a throwaway Git
// repository.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const CHECK = join(import.meta.dirname, 'pattern-check.mjs');
const ENV = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/.test(name)));

/** The findings of `pattern-check --all` on a repository holding these apps/web/src files. */
function findings(files) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'pattern-check-')));
  for (const [path, text] of Object.entries({ '.prettierrc.json': '{}', ...files })) {
    const target = join(dir, path.startsWith('.') ? path : `apps/web/src/${path}`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  execFileSync('git', ['init', '-q'], { cwd: dir, env: ENV });
  execFileSync('git', ['add', '-A'], { cwd: dir, env: ENV });
  const { stdout } = spawnSync(process.execPath, [CHECK, '--all'], {
    cwd: dir,
    env: ENV,
    encoding: 'utf8',
  });
  return stdout.split('\n').filter((line) => / {2}§\d/.test(line));
}

test('a component in its folder index.tsx is named by the folder', () => {
  assert.deepEqual(
    findings({
      'features/goals/components/goal-card/index.tsx': 'export function GoalCard() {}\n',
    }),
    [],
  );
});

test('a second function in a component index.tsx is reported', () => {
  const [line, ...rest] = findings({
    'features/goals/components/goal-card/index.tsx':
      'export function GoalCard() {}\nfunction helper() {}\n',
  });
  assert.match(line, /goal-card\/index\.tsx:2 {2}§8 .*move `helper`/);
  assert.deepEqual(rest, []);
});

test('another feature is imported through its index, server.ts or client.ts', () => {
  const lines = findings({
    'features/onboarding/components/step/index.tsx': [
      "import { A } from '@/features/goals';",
      "import { B } from '@/features/goals/server';",
      "import { C } from '@/features/goals/client';",
      "import { D } from '@/features/goals/components/goal-card';",
      'export function Step() {}',
      '',
    ].join('\n'),
  });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /step\/index\.tsx:4 {2}§8 {2}import past the index of features\/goals/);
});
