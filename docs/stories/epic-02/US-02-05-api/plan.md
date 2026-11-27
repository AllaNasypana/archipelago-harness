---
artifact_type: implementation_plan
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T20:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec-review.md, version: 1 }
---

# US-02-05-api — Plan

## Approach

Mirror `UpdateProject`: two use cases in one `UnitOfWork.run` (load, `assertWorkspaceResource`, one conditional write, re-read on zero rows). The port gets `archive` and `restore`, each an `updateMany` guarded by `archivedAt` (null / not null) that bumps `version`. A zero-row write returns `null` and the use case returns the re-read Project, so repeats and the concurrent-opposite race are a plain `200` (C3, ADR-016 §4). The controller adds two `POST` routes that reuse the `get` error mapping. `Clock` is wired into `ProjectsModule` as identity does. No schema change. This adds no new layer or abstraction.

## Changes

| #   | File (create / modify)                                                               | What and why                                                                                                                                                                                                                                                                                                  | AC            |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `apps/api/src/modules/projects/application/project-repository.ts` (modify)           | Add `abstract archive(id: string, archivedAt: Date, tx: TransactionContext): Promise<ProjectView \| null>` and `abstract restore(id: string, tx: TransactionContext): Promise<ProjectView \| null>`; `null` = no row matched (Persistence)                                                                    | AC-1, 2, 3    |
| 2   | `apps/api/src/modules/projects/application/archive-project.ts` (create)              | `class ArchiveProject(unitOfWork, callerWorkspace, projects, clock)`; `execute(command: { userId: string; projectId: string }): Promise<ProjectView>`. Domain rules: load + assert, `archive(id, clock.now(), tx)`, `??` re-read `findById(...).project`                                                      | AC-1, 3, 5    |
| 3   | `apps/api/src/modules/projects/application/restore-project.ts` (create)              | `class RestoreProject(unitOfWork, callerWorkspace, projects)`; same `execute` signature; `restore(id, tx)`, same fallback                                                                                                                                                                                     | AC-2, 3, 5    |
| 4   | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.ts` (modify) | Implement `archive`/`restore` per spec Persistence. Extract the `select` literal shared by `findById`/`create`/`update` into one const only if the new methods would add a fourth copy (they would: extract it, used by `update` and the two new reads)                                                       | AC-1, 2, 3    |
| 5   | `apps/api/src/modules/projects/projects.module.ts` (modify)                          | Add `{ provide: Clock, useClass: SystemClock }`, `provide(ArchiveProject, [UnitOfWork, CallerWorkspace, ProjectRepository, Clock])`, `provide(RestoreProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`                                                                                              | AC-1, 2       |
| 6   | `apps/api/src/modules/projects/presentation/projects.controller.ts` (modify)         | Inject both use cases; `archive(principal, params: ProjectIdParamDto): Promise<ProjectResponseDto>` at `POST :id/archive`, `restore(...)` at `POST :id/restore`; `@HttpCode(200)`, operationIds `archiveProject`/`restoreProject`, 200/400/401/403/404 docs, no 409; map the two workspace errors as in `get` | AC-1, 2, 3, 5 |
| 7   | `packages/api-client` (regenerate)                                                   | Regenerate from OpenAPI (api-patterns §7); never hand-edit                                                                                                                                                                                                                                                    | AC-1, 2       |
| 8   | `apps/api/test/support/projects-test-module.ts` (modify)                             | `compileProjectsTestModule(options: { clock?: FakeClock } = {})`; expose `archiveProject`, `restoreProject` (clock defaults to `new FakeClock()`). No module override (F4); `e2e-app.ts` already takes `clock`                                                                                                | AC-1, 2       |

## Impact

- Adding abstract methods breaks the fake repositories in `update-project.spec.ts`, `get-project.spec.ts`, `list-projects.spec.ts`, `create-project.spec.ts` (typecheck): TEST_FIRST adds the two methods to each fake (a throwing stub is enough).
- `update`, `create`, `findById`, `list` behavior is unchanged; the select extraction must not change any query.
- OpenAPI gains two operations; the drift test and `packages/api-client` change. The web story US-02-05-web consumes them.
- Matrix must not claim the deferred Goal/Contribution/history parts of PRJ-AC-025/028/032/034 (spec-review F2): "no other row changes" means the Projects of the same and of another Workspace (`projectRowsOf`, F3) plus, on a repeat, the target row.

## Migration

None (R12). No Prisma schema or migration change.

## Decisions

- No library, pattern or ADR is introduced. Conditional `updateMany` follows ADR-012/016 §4 and unit-of-work §1; `Clock` follows ADR-006.
- Zero-row writes never throw and never retry (C3); no `409` and no new error class (R1).
- The select extraction (row 4) is local to the repository file; no shared module.

## AC → test matrix

| AC     | Test level  | Test file                                                                                    | Cases (incl. boundaries)                                                                                                                                                                                                  |
| ------ | ----------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | unit        | `apps/api/src/modules/projects/application/archive-project.spec.ts`                          | Active → returns written view, `clock.now()` passed; repository `null` → re-read view                                                                                                                                     |
| 2      | unit        | `apps/api/src/modules/projects/application/restore-project.spec.ts`                          | Archived → returns written view; repository `null` → re-read view                                                                                                                                                         |
| 3      | unit        | both spec files above                                                                        | repeat (null write, re-read already target) → current view, no throw; C3 race (re-read shows the opposite state) → that view, no retry                                                                                    |
| 5      | unit        | both spec files above                                                                        | unknown ID → `WorkspaceResourceNotFoundError`; other Workspace → `WorkspaceAccessDeniedError`; no write called in either                                                                                                  |
| 1-3    | integration | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.archive.int-spec.ts` | archive: status, `version`+1, exact `archived_at`, other Projects (same/other Workspace) untouched; restore: `archived_at` NULL, `version`+1; repeat archive/restore → `null`, row incl. `version`/`updated_at` unchanged |
| 1-3, 5 | integration | `apps/api/src/modules/projects/application/archive-project.int-spec.ts`                      | use cases against real DB through `compileProjectsTestModule`: archive then restore round trip; repeat unchanged; other Workspace → refusal, row unchanged                                                                |
| 1      | e2e         | `apps/api/test/projects-archive.e2e-spec.ts`                                                 | 200 + body (`status: archived`, `version`+1, FakeClock `archived_at` in DB), other rows unchanged, body ignored, OpenAPI description of `archiveProject`                                                                  |
| 2      | e2e         | `apps/api/test/projects-restore.e2e-spec.ts`                                                 | 200 + `status: active`, `archived_at` NULL; PATCH with returned `version` → 200 (R7); other rows unchanged                                                                                                                |
| 3      | e2e         | both e2e files                                                                               | repeat archive / restore → 200, row unchanged (`version`, `archived_at`, `updated_at`)                                                                                                                                    |
| 4      | e2e         | `apps/api/test/projects-archive.e2e-spec.ts`                                                 | archive `Health`, then create ` health` → 409 `project_name_taken` + `fieldErrors.name`; rename another to `HEALTH` → same (via the Archive endpoint, not raw seed)                                                       |
| 5      | e2e         | both e2e files                                                                               | no session → 401; other Workspace → 403 `forbidden`, row unchanged; unknown UUID → 404 `project_not_found`; malformed ID → 400 `validation_failed`                                                                        |
| 1, 2   | e2e         | `apps/api/test/openapi.e2e-spec.ts` (modify)                                                 | both operationIds present, 200 `ProjectResponseDto`, no 409 documented; drift test with regenerated client                                                                                                                |

## Checks

- `pnpm --filter @archipelago/api prisma:generate`, `lint`, `typecheck`, `test`
- `pnpm --filter @archipelago/api test:int` (new repository and use case int-specs)
- `pnpm --filter @archipelago/api test:e2e` (new e2e specs, OpenAPI drift)
- `pnpm --filter @archipelago/api-client typecheck` and `pnpm build` after regenerate; `pnpm format:check`
