---
artifact_type: implementation_report
story: US-06-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-15T21:34:48Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T21:19:31Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-15T21:31:39Z, from: HUMAN_ACCEPTANCE, comment: 'F5 (b)' }
---

# US-06-07-api — Implementation

## Changes

Paths under `apps/api/src/modules/` unless stated.

| File | Change | AC |
| --- | --- | --- |
| `focus/domain/plan-change.ts` | `planChangeOf`, `positionsAfter` (stubs replaced) | 1,2,3,5 |
| `focus/application/save-plan-changes.ts` | `SavePlanChanges.execute`: spec steps 1-8, one `UnitOfWork.run` | 1-7 |
| `focus/infrastructure/prisma-weekly-plan-repository.ts` | `lockForSave` (`FOR UPDATE`, no UPDATE), `addVersion` (`updateMany` conditional write), `reorder` (one `INSERT ... ON CONFLICT DO UPDATE ... WHERE DISTINCT`) | 1,2,4 |
| `focus/presentation/confirm-weekly-plan.request.dto.ts` | `goals` moved to exported `WeeklyPlanGoalsRequestDto`; confirm extends it, keeps `version` 0 | 6 |
| `focus/presentation/save-weekly-plan.request.dto.ts` | `SaveWeeklyPlanRequestDto` (`version` 1…2147483647) | 6 |
| `focus/presentation/focus.controller.ts` | `PUT plans/:week` `saveWeeklyPlan`, `toApiError` reused | 1-7 |
| `focus/focus.module.ts` | `provide(SavePlanChanges, ...)` | - |
| `focus/domain/errors.ts`, `goals/application/goal-references.ts` | comment only (`StalePlanWriteError`, `lockForPlan`) | - |
| `packages/api-client` | regenerated (`openapi:generate`): `put` operation, request/response types | contract |

`weekly-plan-repository.ts` already held the abstract methods from TEST_FIRST.

## Deviations from the plan

None. `addVersion` uses the plan's `updateMany` form (Decisions). No migration.

## Green run

After the round-3 edits (exit 0 each):

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4 tasks successful, lint 0
  warnings, 151 files / 3503 tests passed.
- `pnpm --filter @archipelago/api test:int`: 93 files, 939 passed (incl. 47 story int/race tests).
- `pnpm --filter @archipelago/api test:e2e`: 51 files, 1226 passed.
- `node scripts/pattern-check.mjs --gate` and `--width`: nothing found; `prettier --write` on the
  two changed files: unchanged.
- `git diff --stat packages/api-client`: only the `put` operation, its schemas and the DTO order.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `test/focus-plan-save.e2e-spec.ts` | `LATER` `2026-03-19T09:30:00.456Z` -> `2026-03-18T12:05:00.456Z` | `clock.set(LATER)` moved the Clock 21 h past the access token of the user signed in at `START`, so three cases got `401` before the route ran. Only the instant changed (still after `START`, still asserted as `confirmedAt`); no expectation, status or case changed. |

## Notes for review

- Order-only save checks `version` under `FOR UPDATE` without incrementing it: the accepted D-06-16 exception; its pattern 01 line is for HUMAN_ACCEPTANCE.
- `lockForSave` calls `findCurrent` in the same `tx` under the plan lock; a plan row with no Current version (an invariant breach) throws a plain `Error` (`500 internal_error`, logged), as does a missing Current after the write (F5 (b)).
- Retained-Goal filter: refusals of IDs in `locked.current.goals` are dropped after `lockForPlan` (C1); new/re-added Goals are listed by request index.
- `reorder` passes `order` and positions as `uuid[]` / `int[]` arrays to `unnest`; equal rows are not written, so an unchanged save bumps no revision (AC-3, tested by revision equality).

## Feedback addressed

HUMAN_ACCEPTANCE comment "F5 (b)" on REVIEW v2:

| Finding | Change |
| --- | --- |
| F5 (b) | `prisma-weekly-plan-repository.ts` `lockForSave`: `if (!current) return null` → `throw new Error('focus: locked plan has no Current version')`; `save-plan-changes.ts`: `if (!stored) throw new StalePlanWriteError()` → `throw new Error('focus: saved plan has no Current version')`. Both reach the filter as `500 internal_error`, logged once. `null` from `lockForSave` now means only "no plan" (port doc unchanged, already says so). No test covered either branch; no test changed. |
| F3, F4 | Not in the comment; no change |
