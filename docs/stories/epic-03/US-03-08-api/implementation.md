---
artifact_type: implementation_report
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/tests.md, version: 1 }
---

# US-03-08-api: Implementation

## Changes

Paths under `apps/api/`.

| File                                                        | Change                                                                                                                                                  | AC      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `src/modules/goals/application/complete-goal.ts`            | stub replaced: check order project lock, archived Goal, progress < 100, guarded write; target-state repeat answered with no lock; `null` write re-read    | 1,2,5-7 |
| `src/modules/goals/application/reopen-goal.ts`              | same shape, target `active`, no progress check                                                                                                          | 3-7     |
| `src/modules/goals/infrastructure/prisma-goal-repository.ts` | stubs replaced; `transition` takes four kinds, one `UPDATE … RETURNING` with a per-kind SET and start-state guard; history insert unchanged             | 1,3,5,6 |
| `src/modules/goals/goals.module.ts`                         | providers `CompleteGoal`, `ReopenGoal`                                                                                                                  | 1,3     |
| `src/modules/goals/presentation/goals.controller.ts`        | `POST :id/complete`, `POST :id/reopen`; 404/403, `project_archived`, `goal_archived`, complete only `goal_progress_below_100` (all 409)                 | 1-4,7   |
| `packages/api-client/openapi.json`, `src/generated/*`       | regenerated (`openapi:generate`): two operations, two types                                                                                             | 1,3     |

`domain/errors.ts` and `goal-repository.ts` already had their final form from TEST_FIRST. No migration.

## Deviations from the plan

None. A failed first edit of the repository file duplicated code; it was rebuilt from the file itself and the diff against the base shows only the intended hunks.

## Green run

- `pnpm --filter @archipelago/api lint`, `typecheck`: exit 0.
- `pnpm --filter @archipelago/api test`: 97 files, 1982 passed.
- `pnpm --filter @archipelago/api test:int`: 53 files, 505 passed.
- `pnpm --filter @archipelago/api test:e2e`: 33 files, 644 passed (OpenAPI drift check green after regeneration).
- `pnpm format:check`, `pnpm --filter @archipelago/api build`: exit 0.

## Test repairs

None.

## Notes for review

- Post-`null` branch (spec step 6, F1): the re-read Goal in the target state is answered; at the start state it is judged again by `assertChangeable` (archived, progress) and otherwise answered `200` without retry.
- `assertChangeable` is a private method per use case; the project check stays before it (lock) so the order is project, archived, progress.
- Controller maps `GoalArchivedError` to `goal_archived` only in the two new handlers; Edit keeps its own mapping.
