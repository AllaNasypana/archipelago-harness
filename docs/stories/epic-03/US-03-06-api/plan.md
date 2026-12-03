---
artifact_type: implementation_plan
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T18:35:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec-review.md, version: 1 }
---

# US-03-06-api — Implementation plan

Paths are under `apps/api/src/modules/` unless stated.

## Approach

`PATCH /goals/:id` is the `UpdateProject` template plus one `FOR SHARE` read of the Goal's Project. `UpdateGoal` loads the Goal, checks the Workspace (`assertWorkspaceResource`), locks the Project through a new `ProjectReferences` method, refuses on the Project's then the Goal's archived state, and runs one conditional raw `UPDATE`. Zero rows means a re-read: archived wins, else `stale_write`. The adapter follows `PrismaGoalRepository.create` (raw SQL, `deadline` as string, unique index → `GoalNameTakenError`). The DTO reuses the four field decorators of `CreateGoalRequestDto` by `PickType`. No schema change, library or vector set. Review notes: F1 the use case computes `nameKey` and the port takes it; F2 the "not archived" guard sits in the `UPDATE` (pattern 01), the re-read picks the code, so the spec's open point is closed; F3 see row 2.

## Changes

| #   | File                                                      | What and why                                                                                                                                                                                                                                                                                                                                                                                | AC       |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | `goals/domain/errors.ts` (modify)                         | Add `GoalArchivedError`, `GoalStaleWriteError` (empty `Error` subclasses).                                                                                                                                                                                                                                                                                                                  | 4, 7     |
| 2   | `projects/application/project-references.ts` (modify)     | Add `lockOfChild(ref: { projectId; caller }, tx): Promise<{ archived: boolean }>`: `projects.findForShare`; missing Project is an invariant breach, plain `Error` (`500`, as `summaryOf`, F3); foreign → `403` via `assertWorkspaceResource`. `lockForNewChild` unchanged.                                                                                                                  | 4, 5     |
| 3   | `goals/application/goal-repository.ts` (modify)           | Add `UpdateGoalFields { id; version; name; nameKey; description: string \| null; priority: Priority; deadline: string \| null }` and `abstract update(fields, tx): Promise<GoalView \| null>`: `null` when no row matches id + version + not archived; rejects `GoalNameTakenError` on `(projectId, nameKey)`.                                                                              | 1, 3, 7  |
| 4   | `goals/application/update-goal.ts` (create)               | `UpdateGoal(unitOfWork, callerWorkspace, goals, projectReferences)`; `execute(command: { userId; goalId; name; description: string \| null; priority: Priority; deadline: string \| null; version: number }): Promise<GoalDetailsView>`. Order = spec "Use case" 1–5; on `null` re-read: archived → `GoalArchivedError`, else `GoalStaleWriteError`; then `summaryOf` (same tx).            | 1–7      |
| 5   | `goals/infrastructure/prisma-goal-repository.ts` (modify) | `update`: one raw `UPDATE app.goals SET name, name_key, description, priority, deadline::date, updated_at = now(), version = version + 1 WHERE id AND version AND archived_at IS NULL RETURNING` the `GoalRow` columns (`toGoalView`); `[]` → `null`; `isGoalNameConflict` → `GoalNameTakenError`. Status, progress, archive flag, project are never in the `SET`.                          | 1, 3, 7  |
| 6   | `goals/presentation/update-goal.request.dto.ts` (create)  | `UpdateGoalRequestDto extends PickType(CreateGoalRequestDto, ['name','description','priority','deadline'])` (from `@nestjs/swagger`: carries validators, `@Transform`, OpenAPI) plus `version` (`@IsInt @Min(1) @Max(2147483647)`, as `UpdateProjectRequestDto`). If `PickType` drops a transform the DTO spec fails; fall back to a shared field base class, never a copy.                 | 2, 3     |
| 7   | `goals/presentation/goals.controller.ts` (modify)         | Inject `UpdateGoal`; `@Patch(':id')`, `SessionGuard`, `operationId: updateGoal`, `200` `GoalDetailsResponseDto`, `ApiErrorBody` for 400/401/403/404/409. Maps: not found → `404 goal_not_found`; denied → `403 forbidden`; project → `409 project_archived`; `GoalArchivedError` → `409 goal_archived`; stale → `409 stale_write`; name taken → `409 goal_name_taken` + `fieldErrors.name`. | 1–7      |
| 8   | `goals/goals.module.ts` (modify)                          | `provide(UpdateGoal, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences])`.                                                                                                                                                                                                                                                                                                    | 1        |
| 9   | `packages/api-client` (regenerate)                        | `pnpm --filter @archipelago/api openapi:generate`; adds `updateGoal`. Never hand-edited.                                                                                                                                                                                                                                                                                                    | contract |

## Impact

- `lockForNewChild`, `CreateGoal`, `ProjectRepository`, `GoalView` and `GoalDetailsResponseDto` are unchanged; Create tests stay green.
- Test fakes that implement `GoalRepository` (`create-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts`) may need an `update` stub; no behaviour change.
- OpenAPI gains one path; the client changes only by regeneration. US-03-06-web consumes it.
- The `module-map.md` line for `lockOfChild` is promoted at acceptance (spec Out of scope), not edited here.

## Migration

None. `app.goals` has `name_key`, `version`, `updated_at`, `archived_at` and the unique index `goals_project_id_name_key_key`. The raw `UPDATE` sets `updated_at` itself (`@updatedAt` is typed-client only).

## Decisions

- **Lock method (C1):** new sibling `lockOfChild`, `lockForNewChild` kept. Missing-Project behaviour differs (`500` vs `404`); a rename would touch Create and its tests; US-03-07/08 can reuse it.
- **Archive guard:** in the `UPDATE` (pattern 01, F2): closes the window between check and write.
- **DTO sharing:** `PickType`: no copied rule, Create untouched, no new dependency.
- **`nameKey`:** computed in the use case (F1), as `create-goal.ts` and `update-project.ts`.
- **Libraries / ADR:** none new; ADR-005, -008, -011, -012, -015, -016 and pattern 01 apply.

## AC → test matrix

| AC       | Level       | Test file                                                        | Cases                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------- | ----------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 4, 6  | unit        | `goals/application/update-goal.spec.ts`                          | Active and Completed edit return details + `project`; `nameKey`, `null` description/deadline reach the port; D-03-25 combinations (project+goal, project only, goal only, stale only, none) each with right and wrong `version`; concurrent archive (`null`, re-read archived) → goal archived; `null` and Goal gone → stale; 404 / 403 before lock and write                                            |
| 1, 3, 7  | integration | `goals/infrastructure/prisma-goal-repository.update.int-spec.ts` | `version` + 1 for equal values; `updated_at` moves; `deadline` string; `NULL` clearing; `projectId`, `status`, `progress`, `archived`, `createdAt` unchanged; own-name case/apostrophe change; duplicate in same Project → name taken; same name in other Project; archived Goal's name reserved; old `version` → `null`; archived row → `null`; other violation rethrown                                |
| 2, 3     | unit (DTO)  | `goals/presentation/update-goal.request.dto.spec.ts`             | iterates `storedNameVectors`, `descriptionVectors`, `deadlineVectors` (incl. `stored`); `priority` P1–P3, `P0`, absent; `version` absent, 0, 1, 2147483647, 2147483648, `1.5`, `"1"`; `projectId`, `status`, `progress`, `archived` → `whitelist_validation`; absent/`null` description and deadline accepted                                                                                            |
| 5        | integration | `goals/application/update-goal.archive-race.int-spec.ts`         | edit holds `FOR SHARE`: concurrent Archive Project waits, edit commits first; Archive committed first → `GoalProjectArchivedError`, Goal unchanged (precedent `create-goal.archive-race.int-spec.ts`, `pg_stat_activity` wait, no fixed sleep)                                                                                                                                                           |
| 4, 5     | unit        | `projects/application/project-references.spec.ts` (extend)       | `lockOfChild`: Active, archived; missing → plain `Error`; foreign → `WorkspaceAccessDeniedError`                                                                                                                                                                                                                                                                                                         |
| 1–7      | e2e         | `apps/api/test/goals-update.e2e-spec.ts`                         | 200 Active and Completed (unchanged fields, `version` + 1, no `name_key`); `null` and absent clear; 400 whitelist keys, vectors, `version`, non-UUID `:id`; 409 `goal_name_taken` + `fieldErrors.name`, `project_archived`, `goal_archived`, `stale_write` (no `fieldErrors`), combinations with wrong `version`; 403 other Workspace; 404; 401; repeated edit → `stale_write`; own-name case change 200 |
| contract | check       | `pnpm --filter @archipelago/api openapi:generate`                | `updateGoal` in `openapi.json` and the client; no drift on a second run                                                                                                                                                                                                                                                                                                                                  |

## Checks

- `pnpm --filter @archipelago/api test:int` and `test:e2e` (need `pnpm db:up`).
- `openapi:generate`, then no drift beyond the `updateGoal` addition.
- Baseline: `pnpm lint`, `typecheck`, `test`, `format:check`, `build`; `goals` imports `projects` only via `projects/contracts`.
