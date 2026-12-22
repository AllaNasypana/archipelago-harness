---
artifact_type: review
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:33:21Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-29-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-29-api — Review

## Verdict

PASS — the 5-Goal case takes about 50 ms of its 5000 ms limit in uncached full runs and still checks
every list; the known web failure F10 appeared in one of the reviewer's four runs.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; api 3745, web 13839 tests passed; api lint 0 warnings (3 web warnings, outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1068 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 58 files, 1381 passed |
| `pnpm turbo run test --force --continue -- --reporter=verbose`, 4 runs (plan → Checks) | 1, 0, 0, 0 | 0 cached in each; api 3745 passed in each. Run 1: 1 web test failed (F10, below); runs 2 to 4: web 13839 passed |
| `node scripts/pattern-check.mjs 238699c` | 0 | 0 lines to fix |
| `git diff 238699c --stat -- apps packages infra .github` | 0 | only `expected-attention.spec.ts`; SHA-256 equals `tests.md`, no test repair |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | The sweep, 5-Goal case, in uncached full runs. Reviewer: 48, 51, 48, 48 ms; `implementation.md`: 69, 70, 85, 137 ms. Limit 5000 ms, threshold 2500 ms; no timeout; api task passed in all | yes |
| AC-2 | The sweep, sizes 1–5. Compared with the old assertions check by check: length, sum 100, integer, `>= 1`, `>= floor(exact)`, `<= ceil(exact)` are all kept, with the same `exact`; `listsOf` is unchanged, so no list is left out | yes |
| AC-3 | The break recorded in `implementation.md`. Repeated by the reviewer on copies outside the repository: six wrong results for the last 5-Goal list (share, fraction, sum, length, `NaN`, zero) each fail the case on `expect(broken).toBeUndefined()` in 39 to 45 ms; the unbroken copy passes | yes |

## Findings

None.

## Promote

None.

## For the human

- **F10 is still open and can fail CI.** In run 1 of the reviewer's 4,
  `weekly-plan-create.spec.tsx:1335` ("holds it after the first edit and releases it when the edit is
  undone", US-06-09-web) failed: expected `false`, got `true`. It is a web test outside this story
  (story Notes: reported, not fixed), and the api task passed in that run. The
  US-06-27-ops review saw it in 2 of 7 runs and the epic review did not reproduce it, so it recurs:
  decide on a web story before the merge into `dev`.
- In the diff, look at the `holds` expression: it replaces the six `expect` calls. A failure now
  reports the first broken list and its result, not the name of the check that failed.
- The equal-Goals case of 5 Goals is now the slowest of the file: about 1.1 s of 5 s under full load.
  The story keeps it as it is.
- Timing on the CI machine was not observed; the margin covers it.
- The commit carries `Story: US-06-05-api` and `Defect: escaped`, without `Missed-by`.
