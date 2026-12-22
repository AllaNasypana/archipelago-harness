---
artifact_type: review
story: US-06-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T20:14:58Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
---

# US-06-31-web — Review

## Verdict

PASS — the eight assertions wait for the hold change, the test still fails when the hold is never
released, and 400 of 400 runs under load passed in this review.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from cache (tests among them; web build executed); web 741 files / 13839 tests, api 166 / 3745; lint 3 warnings, none in the story's file |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `node scripts/pattern-check.mjs 9eb48b2` | 0 | nothing found |
| Load command of `plan.md` → Checks, new version, 400 runs, 32 parallel | n/a | 400 passed, 0 failed at line 1335, 0 other |
| Hold-release test alone with the AC-1 local change, applied in memory by a config outside the repository | n/a | 1 failed, 83 skipped; fails at line 1335 only (expected false, received true) |
| `git diff --exit-code -- apps/web/src/hooks apps/web/src/lib` | 0 | no diff |

Read from the artifacts, not repeated here: the old version's counts of AC-3 and the ten full runs of AC-4.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | hold-release test, line 1335; negative case re-run here | yes; fails on the release only when it never comes |
| AC-2 | 19 `isHeld()` assertions compared with `tests.md` → AC-2 record and spec → Assertions: 8 changed, 1 already waited, 10 stay; no title, case or expected value changed | yes |
| AC-3 | load repeat: old 322 of 400 failed at line 1335 (`tests.md`); new 0 of 400 (`tests.md` and here) | yes |
| AC-4 | 10 forced full runs in a row, exit 0, 13839 web tests each (`implementation.md`) | yes, as recorded |

Test repairs: none claimed. The test file's SHA-256 equals `tests.md`. Code diff: 8 lines of one
file. In the hold-release, Create → Cancel and click-opened tests, the "true" assertion still
precedes each waited release, so those waits prove a change (spec → "Order that must stay").

## Findings

None.

## Promote

None.

## For the human

- In the diff, look at the eight `await waitFor(…)` lines; no product code changed, so the
  US-06-30-ops results stay valid.
- AC-4 ran with the owner's `turbo run dev` also running (`implementation.md` → Deviations). It adds
  load, so it does not weaken the result.
- Follow-up, not this story: `weekly-plan-edit.spec.tsx` (same folder) reads the hold synchronously
  after an action or a re-render at lines 209, 245, 275, 308 and 481. F10 names no failure there and
  none was probed here.
- Story commit trailers: `Story: US-06-09-web` and `Defect: escaped`, no `Missed-by`.
