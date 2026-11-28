---
artifact_type: implementation_plan
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T11:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/spec-review.md, version: 1 }
---

# US-02-04-api — Plan

## Approach

One use case `UpdateProject` in `projects`, modelled on `GetProject` (UoW, `CallerWorkspace`,
`findById`, `assertWorkspaceResource`), then one conditional write on the repository port. The
adapter calls Prisma `updateMany({ where: { id, version, archivedAt: null }, data: { …, version:
{ increment: 1 } } })` in the caller's `tx` (ADR-012; `@updatedAt` is set), then `findUnique` in
the same `tx` for the view; count 0 → `null`. On `null` the use case re-reads: Archived →
`ProjectArchivedError`, else `ProjectStaleWriteError` (D-02-17). The Name is never pre-checked:
P2002 maps through the existing `isNameKeyConflict` (ADR-015). The request DTO extends
`CreateProjectRequestDto` (rules shared) and adds `version`. No schema change.

## Changes

| #   | File (all under `apps/api/` unless noted)                                   | What and why                                                                                                                                                                                                                                                                                                                                                                                                                   | AC         |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | `src/modules/projects/domain/errors.ts` (modify)                            | add `ProjectArchivedError`, `ProjectStaleWriteError` (`extends Error`, no HTTP types)                                                                                                                                                                                                                                                                                                                                          | AC-3, 4    |
| 2   | `src/modules/projects/application/project-repository.ts` (modify)           | add `ProjectChange { id; version; name; nameKey; description: string \| null; priority: Priority }` and abstract `update(change: ProjectChange, tx: TransactionContext): Promise<ProjectView \| null>`                                                                                                                                                                                                                         | AC-1…4     |
| 3   | `src/modules/projects/application/update-project.ts` (create)               | `UpdateProject(UnitOfWork, CallerWorkspace, ProjectRepository)`; `execute(command: { userId; projectId; name; description: string \| null; priority; version }): Promise<ProjectView>`; spec "Use case" steps 1–3; `nameKey(name)` from `common/name.ts`                                                                                                                                                                       | AC-1…5     |
| 4   | `src/modules/projects/infrastructure/prisma-project-repository.ts` (modify) | implement `update`: `priorityToColumn`, `isNameKeyConflict` → `ProjectNameTakenError`, rethrow others, `toProjectView`                                                                                                                                                                                                                                                                                                         | AC-1…4     |
| 5   | `src/modules/projects/presentation/update-project.request.dto.ts` (create)  | `UpdateProjectRequestDto extends CreateProjectRequestDto`; `version!: number` (`@IsInt @Min(1) @Max(2147483647)`, `@ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })`)                                                                                                                                                                                                                                        | AC-2, 3    |
| 6   | `src/modules/projects/presentation/projects.controller.ts` (modify)         | inject `UpdateProject`; `@Patch(':id') update(principal, @Param() ProjectIdParamDto, @Body() UpdateProjectRequestDto): Promise<ProjectResponseDto>`; `operationId: 'updateProject'`, `SessionGuard`, `ApiErrorBody` responses 400/401/403/404/409; map 404/403 as `get`, `ProjectNameTakenError` as `create`, `ProjectArchivedError` → `409 project_archived`, `ProjectStaleWriteError` → `409 stale_write` (no `fieldErrors`) | AC-1…5     |
| 7   | `src/modules/projects/projects.module.ts` (modify)                          | `provide(UpdateProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`                                                                                                                                                                                                                                                                                                                                                     | AC-1       |
| 8   | `packages/api-client` (regenerate)                                          | `pnpm --filter @archipelago/api openapi:generate`; commit; never hand-edit                                                                                                                                                                                                                                                                                                                                                     | contract   |
| 9   | `test/support/project-fixtures.ts` (modify, TEST_FIRST)                     | add `projectRowOf(id): Promise<ProjectRow \| null>` (raw `SELECT *`) to assert rows stay untouched                                                                                                                                                                                                                                                                                                                             | AC-1, 3, 4 |

## Impact

- The new abstract `update` breaks the fakes extending `ProjectRepository` in
  `create-project.spec.ts`, `get-project.spec.ts`, `list-projects.spec.ts`: TEST_FIRST adds a
  rejecting `update` stub; their cases do not change.
- `ProjectsController` gains a constructor parameter; Create, Get, List and their OpenAPI
  operations stay as they are; `openapi.e2e-spec.ts` stays green.
- `ProjectStaleWriteError` stays in `projects/domain` (spec Open point; no second module needs it).
- At HUMAN_ACCEPTANCE, not now: promote the conditional write, `stale_write`, archived re-read and
  the `version` bound to a `patterns/` topic; drop the ADR-012 row of api-patterns §4.

## Migration

None: `version`, `archived_at`, `updated_at`, `name_key` and the unique index exist.

## Decisions

- **Prisma `updateMany` + `findUnique`** over raw `UPDATE … RETURNING`: keeps `@updatedAt` and the
  P2002 shape `create` already maps (raw queries report it differently under `@prisma/adapter-pg`).
  Cost: one extra read on success.
- No new library or pattern; ADR-011, 012, 015 are Accepted. `409 project_archived`, not `422`
  (ADR-012, ADR-016 §4, AC-4).

## AC → test matrix

`version` vectors (F1; `stopAtFirstError: false`): absent, `null`, `"1"` → contains `is_int`;
`1.5` → `is_int`; `0`, `-1` → `min`; `2147483648` → `max`; `1`, `2147483647` accepted.
Concurrency cases (F2) rename two Projects of one Workspace to one free key.

| AC       | Level | Test file (under `apps/api/`)                                                      | Cases                                                                                                                                                                                                                                                                                                         |
| -------- | ----- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2,3   | unit  | `src/modules/projects/presentation/update-project.request.dto.spec.ts`             | `storedNameVectors` and `descriptionVectors` accept (assert `stored`) / reject; priority `P4`, absent; description absent, `null`, blank → `null`; `workspaceId`, `id`, `status` → `whitelist_validation`; the `version` vectors above                                                                        |
| AC-1…5   | unit  | `src/modules/projects/application/update-project.spec.ts`                          | fake ports: one UoW, order workspace → `findById` → `update`; writes `nameKey(name)`; returns view; unknown → not-found and no `update`; foreign → denied and no `update`; null + Archived → `ProjectArchivedError`; null + Active → `ProjectStaleWriteError`; `ProjectNameTakenError` propagates, no re-read |
| AC-1     | int   | `src/modules/projects/infrastructure/prisma-project-repository.update.int-spec.ts` | current version → +1, columns as sent, `name_key` written, `updated_at` advanced, `id`/`created_at`/`workspace_id`/`archived_at` kept; unchanged values → +1; priority mapping; description → `NULL`; other Projects' rows untouched (D-02-03, D-02-04)                                                       |
| AC-2     | int   | same file                                                                          | key of another Active / Archived Project → `ProjectNameTakenError`, row unchanged; own key with case or `’` change → success; concurrent rename to one free key → one success, loser `ProjectNameTakenError`, row unchanged; same Name in another Workspace → success                                         |
| AC-3,4   | int   | same file                                                                          | stale `version` (lower, higher) → `null`, row unchanged, also with a taken Name (R6); Archived row with current and stale `version` → `null`, unchanged                                                                                                                                                       |
| AC-3,4,5 | int   | `src/modules/projects/application/update-project.int-spec.ts`                      | concurrent edits with one `version` → one view, one `ProjectStaleWriteError`; Archived meanwhile with stale `version` → `ProjectArchivedError`; failed edit rolls back; foreign → denied and row unchanged; unknown → not-found                                                                               |
| AC-1     | e2e   | `test/projects-update.e2e-spec.ts`                                                 | `200` D-02-10 shape (`version`+1, same `id`/`createdAt`, stored name, `description: null`); `GET` agrees; unchanged save `200` +1; sibling rows equal (`projectRowOf`)                                                                                                                                        |
| AC-2     | e2e   | same file                                                                          | `400` fieldErrors: name `min_length`, `control_characters`, description `max_length`, priority `is_in`; `workspaceId` → `whitelist_validation`; Name of another Active / Archived Project → `409 project_name_taken` + `fieldErrors.name`; own-key rename `200`                                               |
| AC-3     | e2e   | same file                                                                          | stale → `409 stale_write`, no `fieldErrors`, row unchanged; replay of a successful edit → `stale_write` (ADR-016 §1); `version` `0`, `2147483648`, `"1"` → `400`                                                                                                                                              |
| AC-4     | e2e   | same file                                                                          | Archived, current and stale `version` → `409 project_archived`, no `fieldErrors`, row (incl. `updated_at`) unchanged                                                                                                                                                                                          |
| AC-5     | e2e   | same file                                                                          | other user's Project → `403 forbidden`, one warn log (`resourceType`, `resourceId`, no name), row unchanged (ADR-011 Tests); unknown UUID → `404 project_not_found`; `not-a-uuid` → `400` `fieldErrors.id: ['is_uuid']`; no session → `401`, also before `400` with an invalid body                           |
| contract | e2e   | `test/openapi.e2e-spec.ts` (existing)                                              | `updateProject` is in the document; extend only if it lists operations                                                                                                                                                                                                                                        |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`; `git status` shows only the `updateProject`
  additions in `packages/api-client`.
- `pnpm db:up`, then `pnpm --filter @archipelago/api test:int` and `test:e2e`.
- `pnpm --filter @archipelago/api lint typecheck test`; the api-client package typecheck/build.
- `update-project.ts` imports only `projects`, `common/` and `workspaces/contracts`.
