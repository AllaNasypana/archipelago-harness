---
artifact_type: implementation_report
story: US-04-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T22:10:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/tests.md, version: 2 }
feedback:
  - { at: 2026-12-08T21:00:00Z, from: TEST_FIRST, key: test_gap }
---

# US-04-03-api - Implementation

Result: `PASS`. All production code is in place; the `test_gap` expectation was corrected by TEST_FIRST v2.

## Changes

Paths under `apps/api/src/modules/`.

| File | Change | AC |
| --- | --- | --- |
| `weeks/domain/week.ts` | `dayBoundsOf` filled (`PlainDate` to zoned start of day and next day, `plainDateOf` validation) | AC-6 |
| `weeks/application/week-calendar.ts` | `dayBounds` = `weekOf` zone + `dayBoundsOf` | AC-6 |
| `goals/domain/goal-activity.ts` | `wasEligibleDuring`: replay from `createdAt`, positive-length overlap with `[max(from, createdAt), to)` | AC-2, AC-3 |
| `goals/application/goal-references.ts` | `lockForNew` / `lockForExisting` over one private `lock` (steps 1-6, Project then Goal share lock) | AC-1..5 |
| `goals/infrastructure/prisma-goal-repository.ts` | `findForShare` (`FOR SHARE`), `transitionsOf` (ordered `occurred_at, created_at, id`), bound parameters | AC-2, AC-5 |
| `goals/goals.module.ts` | provide and export `GoalReferences` | AC-5 |

Already final from TEST_FIRST: errors, contract index, port, `DayBounds`. No schema, migration or endpoint.

## Deviations from the plan

None.

## Green run

All from `apps/api`:

- `pnpm exec tsc --noEmit`: exit 0. `pnpm lint`: exit 0, clean.
- `pnpm exec vitest run` (unit): 111 files, 2379 tests passed.
- `pnpm test:int`: 61 files, 601 tests passed (includes `goal-references` int, race and adapter specs).
- `prettier --check` on `src/modules/goals`, `src/modules/weeks`, `test/support`: clean.
- Not run: e2e (no endpoint).

## Feedback addressed

| Finding | Change |
| --- | --- |
| `test_gap`: gap `it.each` expected `2026-03-05` to resolve | Fixed in the test by TEST_FIRST v2; no production change needed, the implementation already replayed per AC-2. Both rows now pass. |

## Test repairs

None.

## Notes for review

- `lock` re-reads the Goal `FOR SHARE` after the Project lock; a vanished Goal is a plain `Error` (invariant).
- `dayBounds` is called only when `date !== null`; the history is read only when `day.end > createdAt`.
- Pattern self-check: domain files import no framework; `temporal-polyfill` only in `weeks/domain`.
