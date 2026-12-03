---
artifact_type: implementation_plan
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T12:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec-review.md, version: 1 }
---

# US-03-02-api — Plan

## Approach

Mirror `GetProject` (US-02-03) in `goals`. A new `GetGoal` use case runs one short `UnitOfWork.run`: resolve the caller Workspace, load the Goal by ID, `assertWorkspaceResource` (load-then-check, ADR-011), then read the Project summary through a new non-locking `ProjectReferences.summaryOf`. `GoalRepository.findById` reuses the raw-SQL projection and `toGoalView` of `create`. The controller adds `GET /goals/:id` with a `GoalDetailsResponseDto` that extends the base DTO. No schema change, no outbox, no new library. Delete is met by adding no handler (the existing fallback answers `route_not_found`).

## Changes

| #   | File (create / modify)                                         | What and why                                                                                                                                                                                                                                                                                                                                                                                   | AC      |
| --- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | `workspaces/application/workspace-resource-access.ts` (modify) | `WorkspaceResourceType = 'project' \| 'goal'` (pattern 08). Contract re-export is unchanged.                                                                                                                                                                                                                                                                                                   | AC-4    |
| 2   | `projects/application/project-references.ts` (modify)          | Add `summaryOf(ref: { projectId: string; caller: { userId: string; workspaceId: string } }, tx): Promise<{ id: string; name: string; archived: boolean }>`. Uses `ProjectRepository.findById`; `null` → plain `Error` (invariant breach, `500`, decided here); then `assertWorkspaceResource({ resourceType: 'project', ... })` (spec-review F1); `archived = status === 'archived'`; no lock. | AC-1, 3 |
| 3   | `goals/application/goal-repository.ts` (modify)                | Add `GoalDetailsView = GoalView & { project: { id: string; name: string; archived: boolean } }` and port `abstract findById(id: string, tx): Promise<{ workspaceId: string; goal: GoalView } \| null>`.                                                                                                                                                                                        | AC-1-4  |
| 4   | `goals/application/get-goal.ts` (create)                       | `class GetGoal { execute(command: { userId: string; goalId: string }): Promise<GoalDetailsView> }`; steps as spec "Domain rules". Ctor `(UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences)`. Doc comment cites FR-016, BR-010.                                                                                                                                                   | AC-1-4  |
| 5   | `goals/infrastructure/prisma-goal-repository.ts` (modify)      | Implement `findById` with `$queryRaw<(GoalRow & { workspace_id: string })[]>`: same projection as `create` plus `workspace_id::text`; no Workspace or archive filter; empty → `null`; reuse `toGoalView`.                                                                                                                                                                                      | AC-1-3  |
| 6   | `goals/presentation/goal-id.param.dto.ts` (create)             | `GoalIdParamDto { id: string }`, `@ApiProperty({ format: 'uuid' })`, `@IsUUID()` (as `ProjectIdParamDto`).                                                                                                                                                                                                                                                                                     | AC-4    |
| 7   | `goals/presentation/goal.response.dto.ts` (modify)             | Comment only: `GoalResponseDto` is the base shape of Create (D-03-15); details shape in the new DTO (spec-review F2). Add `GoalProjectDto { id (uuid); name; archived }` and `GoalDetailsResponseDto extends GoalResponseDto { project: GoalProjectDto }` with `static from(view: GoalDetailsView)` copying fields explicitly.                                                                 | AC-1, 3 |
| 8   | `goals/presentation/goals.controller.ts` (modify)              | Inject `GetGoal`; `@Get(':id')`, `@UseGuards(SessionGuard)`, `@ApiBearerAuth`, `operationId: 'getGoal'`, `@ApiOkResponse({ type: GoalDetailsResponseDto })`, `ApiErrorBody` on 400/401/403/404; `get(@CurrentPrincipal(), @Param() { id }: GoalIdParamDto)`. Map `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`. No DELETE/PUT/PATCH. | AC-1-5  |
| 9   | `goals/goals.module.ts` (modify)                               | `provide(GetGoal, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences])`.                                                                                                                                                                                                                                                                                                          | AC-1    |
| 10  | `packages/api-client` (regenerate)                             | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited.                                                                                                                                                                                                                                                                                                                          | AC-1, 5 |

Test-support (TEST_FIRST, `apps/api/test/support/`): `goal-fixtures.ts` `insertGoal` gains optional `progress`, `status`, `description`, `deadline`; `goals-test-module.ts` exposes `getGoal: GetGoal`.

## Impact

- `lockForNewChild` and Create are untouched; `GoalResponseDto` keeps its shape (comment only).
- `summaryOf` takes `caller` (departs from the spec signature, F1): a future caller cannot read another Workspace's Project. A mismatch cannot occur through `GetGoal`; if it did, it surfaces as `403` with the existing warn.
- `FakeProjectRepository` in `project-references.spec.ts` already stubs `findById`; the test overrides it.
- Any other `GoalRepository` fake (create-goal.spec.ts) needs a `findById` stub.
- Module map line 32 is promoted at HUMAN_ACCEPTANCE, not here.

## Migration

None. No Prisma schema change.

## Decisions

- Typed contract error for a missing Project: not added. A plain `Error` → `500 internal_error` (spec Open points); a second error class has no second use.
- Cross-module read through `ProjectReferences` (root §3.6), not a join on `app.projects`.
- No new library or ADR.

## AC → test matrix

| AC   | Test level  | Test file                                                                      | Cases                                                                                                                                                                       |
| ---- | ----------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit        | `apps/api/src/modules/goals/application/get-goal.spec.ts`                      | found returns the view with `project`; Project summary asked for `goal.projectId` with the caller; one `UnitOfWork.run`                                                     |
| AC-1 | unit        | `apps/api/src/modules/projects/application/project-references.spec.ts`         | `summaryOf`: active Project → `archived: false`; archived → `true`; no `findForShare` call; missing → `Error`; other Workspace → `WorkspaceAccessDeniedError`               |
| AC-1 | e2e         | `apps/api/test/goals-get.e2e-spec.ts`                                          | 200 full D-03-15 body; `project.id = projectId`, `project.name` stored name; `deadline` `YYYY-MM-DD` or null; no `name_key`                                                 |
| AC-1 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.int-spec.ts` | `findById`: row with `workspaceId`; deadline string unchanged under non-UTC `TZ`; `null` for unknown ID                                                                     |
| AC-2 | e2e         | `apps/api/test/goals-get.e2e-spec.ts`                                          | Active seeded at `progress` 100 → `status: active`; Completed → `completed`                                                                                                 |
| AC-3 | e2e         | `apps/api/test/goals-get.e2e-spec.ts`                                          | Archived Goal → 200 `archived: true`; Goal under Archived Project → `archived: false`, `project.archived: true`                                                             |
| AC-3 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.int-spec.ts` | `findById`: archived flag from `archived_at`; `status` and `progress` as stored                                                                                             |
| AC-4 | unit        | `apps/api/src/modules/goals/application/get-goal.spec.ts`                      | unknown → `WorkspaceResourceNotFoundError('goal')`; other Workspace → `WorkspaceAccessDeniedError`; no Project read on either                                               |
| AC-4 | e2e         | `apps/api/test/goals-get.e2e-spec.ts`                                          | 403 other Workspace, no Goal data in body, one `warn` log (`userId`, `goal`, ID), Goal row unchanged; 404 `goal_not_found`; 400 `fieldErrors.id: ['is_uuid']`; 401 no token |
| AC-4 | unit        | `apps/api/src/modules/goals/presentation/goal-id.param.dto.spec.ts`            | UUID v4 ok; nil UUID ok; `''`, `abc`, 35-char string rejected                                                                                                               |
| AC-5 | e2e         | `apps/api/test/goals-get.e2e-spec.ts`                                          | `DELETE /goals/:id` → 404 `route_not_found`                                                                                                                                 |
| AC-5 | e2e         | `apps/api/test/openapi.e2e-spec.ts` (modify)                                   | `GET /api/v1/goals/{id}` is `getGoal`, tag `goals`, 200 `GoalDetailsResponseDto`, `ApiErrorBody` on 400/401/403/404; no `delete` under `/api/v1/goals`                      |

## Checks

- `pnpm --filter @archipelago/api test:int` and `test:e2e` (DB up via `pnpm db:up`).
- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client` shows only the `getGoal` additions.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
