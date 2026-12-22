---
artifact_type: implementation_report
story: US-06-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T21:20:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-04-api — Implementation

## Changes

Paths under `apps/api/` unless noted.

| File                                                  | Change                                                                                                                                    | AC         |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `src/modules/focus/domain/planning-range.ts`          | `planningRefusalOf` filled (null when `isPlannable`, else past or beyond)                                                                 | AC-2, 3    |
| `src/modules/focus/domain/errors.ts`                  | stubs kept as final (`WeekInPastError`, `WeekBeyondPlanningRangeError`, `PlanGoalsNotEligibleError`)                                      | AC-1..3    |
| `src/modules/goals/application/goal-references.ts`    | private `refusalOf` shared by `lock()` and `lockForPlan`; `lockForPlan` keeps the locks and order, returns a map of refused Goals; docs   | AC-1, 5    |
| `src/modules/goals/contracts/index.ts`                | `GoalRefusal` exported (from the stub)                                                                                                    | AC-1       |
| `src/modules/focus/application/confirm-first-plan.ts` | `positionOf` → range refusal before `assertOpen`; `lockForPlan` map → `PlanGoalsNotEligibleError` with request indexes                    | AC-1..4, 6 |
| `src/modules/focus/focus.module.ts`                   | `WeekCalendar`, `PlanningRange` wired into `ConfirmFirstPlan`                                                                             | AC-2, 3    |
| `src/modules/focus/presentation/focus.controller.ts`  | `toApiError`: `422` x2, `409 week_finalized`, `409` Goal code + `fieldErrors`; `@ApiUnprocessableEntityResponse`, `409` and D40 docs       | AC-1..4, 6 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate`                                                                                             | contract   |

## Deviations from the plan

None. One fixture repair, see Test repairs.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 4 tasks, 0 lint warnings; unit 3329 passed.
- `pnpm --filter @archipelago/api test:int`: 880 passed.
- `pnpm --filter @archipelago/api test:e2e`: 1174 passed (after regenerating the client; the drift check failed before).
- `pnpm build`: exit 0. `pnpm format:check`: clean. `node scripts/pattern-check.mjs --gate` and `--width`: nothing found.
- Test file hashes of `tests.md` unchanged.

## Test repairs

| Test file                              | What changed                                                                                                                         | Why it is technical |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| `test/support/weekly-plan-fixtures.ts` | `seedGoals` names its Project `Health`, then `Health 1`, ... when the Workspace already has Projects (name and `nameKey` suffix)     | Setup: tests that call `seedGoals` several times in one Workspace hit `projects_workspace_id_name_key_key`; the first call still gives `Health`, no expectation changed |

## Notes for review

- `WeekFinalizedError` was an unmapped `500`; now `409 week_finalized` (spec Mapping).
- Archived-Project state in `lockForPlan` comes from `lockOfChild`'s locked row, Goal state from `findForShare`, so the decision is on locked rows (R4). Goals of one Project share one lock.
- Option (a) of spec Open points kept: `GoalIneligibility` (focus) and `GoalRefusal` (goals) are separate types.
- Deferred manual checks: none in `tests.md`.
