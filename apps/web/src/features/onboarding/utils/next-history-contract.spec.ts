// @vitest-environment node
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/**
 * markEntryForReload relies on two behaviours of the installed Next.js (Decisions D1 of the plan):
 * a state with `_N` reaches the native replaceState untouched, and a traversal to an entry
 * without `__NA` reloads the page. This spec fails on an upgrade that changes either.
 */
const source = readFileSync(
  createRequire(import.meta.url).resolve('next/dist/client/components/app-router.js'),
  'utf8',
);

describe('Next.js history contract (US-06-14-web AC-3, AC-4)', () => {
  it('passes a replaceState state with _N to the native call without copying the tree (AC-3)', () => {
    const patch =
      /window\.history\.replaceState = function replaceState\(data, _unused, url\) \{([\s\S]*?)\n\s{8}\};/.exec(
        source,
      )?.[1];

    expect(patch).toMatch(
      /if \(data\?\.__NA \|\| data\?\._N\) \{\s*return originalReplaceState\(data, _unused, url\);/,
    );
  });

  it('reloads on a traversal to an entry whose state has no __NA (AC-4)', () => {
    const handler = /function handlePopState\(state\) \{([\s\S]*?)\n\}/.exec(source)?.[1];

    expect(handler).toMatch(/if \(!state\.__NA\) \{\s*window\.location\.reload\(\);\s*return;/);
  });
});
