---
artifact_type: implementation_report
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:45:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/tests.md, version: 1 }
---

# US-03-06-api — Implementation

Paths under `apps/api/src/modules/` unless stated.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `goals/domain/errors.ts` | `GoalArchivedError`, `GoalStaleWriteError` (already final from TEST_FIRST) | 4, 7 |
| `projects/application/project-references.ts` | `lockOfChild` real: `findForShare`; missing -> plain `Error`; foreign -> 403 | 4, 5 |
| `goals/application/goal-repository.ts` | abstract `update(fields, tx)` | 1, 3, 7 |
| `goals/application/update-goal.ts` | stub replaced: load, workspace check, lock, project/goal archived, `update`, re-read on `null`, `summaryOf` | 1-7 |
| `goals/infrastructure/prisma-goal-repository.ts` | `update`: one raw `UPDATE ... WHERE id AND version AND archived_at IS NULL RETURNING`; name conflict -> `GoalNameTakenError` | 1, 3, 7 |
| `goals/presentation/update-goal.request.dto.ts` | `PickType(CreateGoalRequestDto, 4 fields)` + `version` | 2, 3 |
| `goals/presentation/goals.controller.ts` | `PATCH :id`, `operationId: updateGoal`, error mapping | 1-7 |
| `goals/goals.module.ts` | provide `UpdateGoal` | 1 |
| `packages/api-client` (`openapi.json`, `src/generated/*`) | regenerated with `openapi:generate`, not hand-edited | contract |
| `goals/application/{create,get,list}-goals.spec.ts` | `update` stub on the fakes (plan Impact) | n/a |

## Deviations from the plan

None. `PickType` kept every decorator and transform (DTO spec green), so no fallback base class.

## Green run

| Command | Result |
| ------- | ------ |
| `pnpm --filter @archipelago/api lint` / `typecheck` | exit 0 |
| `pnpm --filter @archipelago/api test` | 93 files, 1917 passed (red run: 137 failed) |
| `pnpm --filter @archipelago/api test:int` | 46 files, 467 passed |
| `pnpm --filter @archipelago/api test:e2e` | 583 passed, 1 failed: `auth-google-link` AC-7, 5000 ms timeout (mail flow, unrelated); the file rerun with `goals-update`: 46 passed |
| `openapi:generate` twice | `updateGoal` added; second run no drift |
| `pnpm format:check` | clean |

Not run: `pnpm build`, web checks (api-only story).

## Test repairs

| Test file | What changed | Why it is technical |
| --------- | ------------ | ------------------- |
| `goals/application/create-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts` | added `update()` rejecting `'unused'` to `FakeGoalRepository` | the new abstract method must exist for the fake to compile; no expectation touched (tests.md Stubs names it) |

## Notes for review

- `UpdateGoal` reads the Goal's archived flag after the Project lock; the guard in the `UPDATE` plus the re-read covers a concurrent Goal archive (D-03-25, plan F2).
- `lockOfChild` leaves `lockForNewChild` untouched; `module-map.md` line is promoted at acceptance.
- The one e2e timeout is a flaky 5 s mail-flow test under full-suite load; not in this story's files.
