---
artifact_type: implementation_report
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:25:56Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-29-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-29-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | Made at TEST_FIRST (plan → Changes #1); not edited here, SHA-256 equals the one in `tests.md` | AC-1, AC-2, AC-3 |

This stage changed no repository file except this report. No production code, OpenAPI, client,
Vitest config or package script changed; `git diff 238699c --stat -- apps/` lists only the spec file.

## Deviations from the plan

None beyond the one the plan itself states (`-- --reporter=verbose` added to the AC-1 command). The
same report-only flag was also added to the AC-3 command.

## Green run

### AC-1: four uncached full runs

`pnpm turbo run test --force --continue -- --reporter=verbose`, four times in a row from the root,
each exit 0, `Cached: 0 cached, 4 total`. Limit in force: 5000 ms (Vitest default); threshold 2500 ms.

| Run | 5-Goal case | Limit | api `Tests` (166 files) | Cases of the file passed | Timeouts | web `Tests` |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 69 ms | 5000 ms | 3745 passed | 24 of 24 | none | 13839 passed |
| 2 | 70 ms | 5000 ms | 3745 passed | 24 of 24 | none | 13839 passed |
| 3 | 85 ms | 5000 ms | 3745 passed | 24 of 24 | none | 13839 passed |
| 4 | 137 ms | 5000 ms | 3745 passed | 24 of 24 | none | 13839 passed |

The F10 web failure did not occur in these runs. Red run before the change: `tests.md` → Red run.

### AC-3: temporary break

In `expected-attention.ts`, a temporary line returned `[21, 19, 20, 20, 20]` for five Goals of
weight 10. `pnpm --filter @archipelago/api exec vitest run
src/modules/focus/domain/expected-attention.spec.ts --reporter=verbose`: exit 1, 2 failed, 22 passed.

- 5-Goal sweep: failed after 39 ms on `expect(broken).toBeUndefined()`, printing five P3/P3 Goals and
  that result; no timeout.
- Equal-Goals case of size 5: failed too, as the plan expects.

The line was then removed by editing the file back; `git diff --
apps/api/src/modules/focus/domain/expected-attention.ts` is empty. The AC-1 runs came after.

### Package checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4 of 4 tasks successful; tests 166
  files, 3745 passed.
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines to fix.
- `test:int` and `test:e2e` not run: the only change is a database-free unit test file, which neither
  suite includes; no module code, contract or helper changed.

## Test repairs

None.

## Notes for review

- AC-2: compare the sweep's boolean with the property check by check (plan → Checks).
- The equal-Goals case of size 5 took 1180 ms, 1093 ms, 1173 ms, 1199 ms in runs 1 to 4 (story Notes: about
  0.35 s alone). It is now the slowest case of the file, under half its limit, and is left as the
  story says.
- CI timing on another machine was not observed; the margin under the limit covers it.
- Commit trailers: `Story: US-06-05-api`, `Defect: escaped`; no `Missed-by`.
