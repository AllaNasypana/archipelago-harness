---
artifact_type: specification
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:50:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/clarification.md, version: 1 }
---

# US-02-05-api — Archive and restore a Project

## Summary

The `projects` module gets two payload-free state transitions, Archive (Active → Archived) and Restore (Archived → Active). Each is one conditional write on the Project's own row that bumps `version`. A transition whose target state is already reached is a `200` no-op (ADR-016 §4). The web story US-02-05-web consumes the two new OpenAPI operations.

## Acceptance criteria

- **AC-1** Given my Active Project, when I `POST /api/v1/projects/:id/archive`, then `200` with the Project (D-02-10) with `status: "archived"` and `version` + 1; `archived_at` equals the `Clock` instant; no row other than this Project's changes. _(PRJ-AC-022, PRJ-AC-025, PRJ-AC-028, PRJ-AC-034, PRJ-BR-006, PRJ-BR-013, PRJ-BR-020, FR-015, C1, C2, D-02-04)_
- **AC-2** Given my Archived Project, when I `POST …/restore`, then `200` with the Project with `status: "active"` and `version` + 1; `archived_at` is `NULL`; no other row changes; a following `PATCH` with the returned `version` succeeds. _(PRJ-AC-030, PRJ-AC-031, PRJ-AC-032, PRJ-AC-033, PRJ-BR-018, BR-009, C1, R7)_
- **AC-3** Given a Project already in the target state, when archive or restore is repeated, then `200` with the current Project; the row (incl. `version`, `archived_at`, `updated_at`) is unchanged. If a concurrent opposite transition commits between the zero-row write and the re-read, the answer is still `200` with the re-read Project: no retry, no new code. _(NFR-003, D30, ADR-016 §4 and §6, epic §13.4, C3)_
- **AC-4** Given an Archived Project named `Health`, when another Project is created with the name `  health ` or renamed to `HEALTH`, then `409 project_name_taken` with `fieldErrors.name`. _(PRJ-BR-009, BR-007, D10, ADR-015, epic §11 QA)_
- **AC-5** Given a Project of another Workspace, then `403 forbidden`; an unknown ID, `404 project_not_found`; a malformed ID, `400 validation_failed`; no valid session, `401`. In every case the row is unchanged. _(PRJ-AC-035, PRJ-AC-036, NFR-002, ADR-011, D-02-16)_

## Out of scope

- Goal, Contribution, Progress and Weekly Focus effects of Archive/Restore, and the proofs that they keep their data: later epics (D-02-02, D-02-03, D-02-04; PRJ-BR-014/017/019, PRJ-AC-026/027/037, PRJ-AC-041, epic §13.7).
- A `projects` contract for other modules (D-02-02, R10).
- FR-015 confirmation dialog, toast and PRJ-AC-030/031 UI parts: US-02-05-web.
- Delete (PRJ-BR-006); an archive history or `archived_at` in responses (D-02-10).
- PRJ-BR-015 (archived is read-only) and `project_archived` on PATCH: already delivered by US-02-04-api; only the PATCH-after-Restore proof is added here.
- No schema or migration change (R12).

## Design — api

### Endpoints

| Method + path (`/api/v1`)       | operationId      | Auth                  | Success |
| ------------------------------- | ---------------- | --------------------- | ------- |
| `POST /projects/:id/archive`    | `archiveProject` | `SessionGuard` (JSON) | `200`   |
| `POST /projects/:id/restore`    | `restoreProject` | `SessionGuard`        | `200`   |

Both use `@HttpCode(200)`, `@ApiBearerAuth()`, tag `projects`, responses `200 ProjectResponseDto`, `400`, `401` (same description as the other routes), `403`, `404` (`project_not_found`). No `409` is documented (R1).

### Request DTO

- Path param `ProjectIdParamDto` (existing, `@IsUUID`). No body DTO; a sent body is ignored (C1).

### Response DTO

- `ProjectResponseDto.from(view)` unchanged: `{ id, name, description, priority, status, version, createdAt }` (D-02-10).

### Errors

| Status | Code                 | When                                                          |
| ------ | -------------------- | ------------------------------------------------------------- |
| 400    | `validation_failed`  | `:id` is not a UUID                                           |
| 401    | `session_invalid` / `session_expired` | missing or bad session (guard)               |
| 403    | `forbidden`          | Project of another Workspace                                  |
| 404    | `project_not_found`  | no row                                                        |

No new error class or code. Controller maps `WorkspaceResourceNotFoundError` and `WorkspaceAccessDeniedError` as in `get` (ADR-008, ADR-011).

### Authorization

- Session guard, then in the Unit of Work: `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` (resource type `project`; the helper logs the one `warn` on refusal), then the write. Order: 401 → 400 → 404/403 (R5).

### Domain rules

- Two states from `archived_at` (null = Active). Archive starts from Active, Restore from Archived; each is idempotent at its target (BR-009, NFR-003 D30). Owner: `projects` module.
- Use cases `ArchiveProject` and `RestoreProject` (`application/`), `execute({ userId, projectId }): Promise<ProjectView>`, one `UnitOfWork.run`: load-then-check as in `UpdateProject`; call the repository write; on `null` return `findById(...).project` (re-read in the same `tx`); otherwise return the written view. Zero rows never throws (C3). `ArchiveProject` additionally takes `Clock` and passes `clock.now()`.
- No outbox event, no other module touched (R13, ADR-016 §4).

### Persistence

- No Prisma change. `ProjectRepository` gets two methods, both returning `ProjectView | null` (`null` = no row matched):
  - `archive(id, archivedAt: Date, tx)`: `updateMany({ where: { id, archivedAt: null }, data: { archivedAt, version: { increment: 1 } } })`.
  - `restore(id, tx)`: `updateMany({ where: { id, archivedAt: { not: null } }, data: { archivedAt: null, version: { increment: 1 } } })`.
  - Both: `count === 0` → `null`; else read the row (`findUniqueOrThrow`, same select as `update`) via `toProjectView`. Extract the shared select/read only if it removes duplication in `update`.
- `ProjectsModule`: add `{ provide: Clock, useClass: SystemClock }` (as identity does) and `provide(ArchiveProject, [UnitOfWork, CallerWorkspace, ProjectRepository, Clock])`, `provide(RestoreProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`; test module support gets a `FakeClock` override.
- OpenAPI: regenerate `packages/api-client` and keep the drift test green (api-patterns §7).

### Side effects

- None.

### Shared vectors

- None: no request field, so no web-mirrored rule.

## Open points

- Planning: check whether `compileProjectsTestModule` already accepts a `clock` option as `compileOutboxTestModule` does; if not, add it in `test/support`.
- Tests (for the plan's matrix): use-case unit tests with a fake repository (first transition, repeat, C3 branch, 404/403); int test on `PrismaProjectRepository` (state, `version`, exact `archived_at`, only this row changed, repeat unchanged); e2e per route (200, repeat 200, 401, 403 with row unchanged, 404, 400, OpenAPI description), AC-4 via the Archive endpoint on create and rename, PATCH after Restore. The rename-to-archived-name case exists in `projects-update.e2e-spec.ts` with a raw-seeded row (R9).
