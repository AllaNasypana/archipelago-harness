---
artifact_type: test_report
story: US-06-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T20:02:29Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
---

# US-06-31-web — Tests

The deliverable is test code, so TEST_FIRST made the whole edit (plan → Changes #1): eight
assertions now use `await waitFor(…)`, one line each, same expected value. Line numbers are unchanged.

Test file: `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx`. "Hold-release test": "holds it after the first edit and releases it when
the edit is undone (AC-2)".

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | test file | hold-release test | component, update |
| AC-1 | test file | hold-release test, run alone with a local change (not committed) | component, run once |
| AC-2 | test file | the tests of the "waits" rows below | component, update |
| AC-3 | test file | hold-release test, 400 runs, 32 parallel processes | repeat by command |
| AC-4 | whole repository | `pnpm turbo run test --force --continue`, 10 runs in a row | **not run here**: IMPLEMENTATION runs it |

## Stubs

None.

## Red run

Old version (file at 9eb48b2), the plan's load command (Checks) from `apps/web`, one test per
process, 400 runs, 32 parallel, on 18 cores with `turbo run dev` also running:

| Version | Passed | Failed at line 1335 | Other | Total |
| --- | --- | --- | --- | --- |
| old | 78 | 322 | 0 | 400 |
| new | 400 | 0 | 0 | 400 |

- Hold-release test, old version: fails at line 1335, `isHeld()` expected false, received true.
- AC-1 negative (new version): in `apps/web/src/hooks/use-reread-hold.ts` the effect was changed to set
  the hold only when `isActive`, with no cleanup. The test run alone: 1 failed, 83 skipped, at line
  1335 (expected false, received true); lines 1329 and 1332 passed. The file was written back, and
  `git diff --exit-code -- apps/web/src/hooks apps/web/src/lib` exits 0.

## Green on entry

A test-only story: the product behaves correctly, so after the edit every case is green by design; the
red evidence is the old version under load above.

- Whole file, once: 84 passed of 84.
- New version under the same load and number of runs: 400 passed, 0 failures (table above).

## AC-2 record

Every `isHeld()` assertion of the test file (19), reasons per spec → Design → Assertions.

| Line | Expects | Result | Reason |
| --- | --- | --- | --- |
| 152 | false | stays | first render, no action |
| 203 | false | stays | first render, no action |
| 206 | true | waits | change: Create; effect of `useRereadHold` |
| 209 | false | waits | change: Cancel; `leave()` is awaited, then the effect |
| 278 | true | stays | still set: Confirm stored |
| 295 | false | waits | change on unmount: cleanup of `useRereadHold` |
| 358 | true | stays | still set: Confirm failed |
| 385 | true | stays | still set: Confirm refused, new Goals rendered |
| 589 | false | stays | first render, no action |
| 818 | false | stays | never set: Cancel of an untouched page-opened draft |
| 859 | true | waits | change: Carry Forward Last Plan; effect of `useRereadHold` |
| 1329 | false | stays | first render, no action |
| 1332 | true | waits | change: first edit; two owners (leave guard, block) set it in effects |
| 1335 | false | waits | change: edit undone; both owners release it, the guard after `popstate` and a macrotask |
| 1345 | true | already waits | change: Confirm |
| 1352 | false | stays | never set: first Cancel of an untouched page-opened draft |
| 1355 | true | waits | change: Carry Forward Last Plan |
| 1357 | false | waits | change: second Cancel |
| 1362 | true | stays | still set: Start from Empty Plan on a click-opened draft |

"stays" for a still-set or never-set hold: a wait passes on its first look and would hide a later wrong
change. No case removed or skipped, no expected value or title changed (`git diff --numstat`: 8 / 8).

## Checks

| Command | Result |
| --- | --- |
| `pnpm exec prettier --check <test file>` | passes |
| `pnpm --filter @archipelago/web lint` | exit 0; 3 warnings, all in other files |
| `node scripts/pattern-check.mjs --gate` | nothing found |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | `8a680eeddfc60e943d5eac5d3348c301a02e6699b65631a6dae5e3e39034ddd9` |
