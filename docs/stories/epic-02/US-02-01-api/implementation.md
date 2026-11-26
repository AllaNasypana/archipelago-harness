---
artifact_type: implementation_report
story: US-02-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T13:28:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-01-api/tests.md, version: 1 }
---

# US-02-01-api — Implementation

`S/` = `apps/api/src/`, `P/` = `apps/api/prisma/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `S/common/name.ts` | stub bodies: `normalizeName`, `nameKey` (ADR-015) | 2, 4 |
| `S/modules/workspaces/application/caller-workspace.ts` | `of` resolves via the port; `null` → `MembershipMissingError` | 1 |
| `S/modules/workspaces/{application/workspace-repository.ts, infrastructure/prisma-workspace-repository.ts}` | `findWorkspaceIdOf` via `membership.findUnique` (stub marker removed) | 1 |
| `S/modules/workspaces/{contracts/index.ts, workspaces.module.ts}` | export and provide `CallerWorkspace` | 1 |
| `S/modules/projects/application/create-project.ts` | one `UnitOfWork.run`: workspace → `nameKey` → insert | 1, 4 |
| `S/modules/projects/infrastructure/priority-column.ts` | P1..P3 ↔ 1..3, unknown throws (D-02-06) | 1 |
| `S/modules/projects/infrastructure/prisma-project-repository.ts` | insert + view; P2002 on `name_key` / `projects_workspace_id_name_key_key` → `ProjectNameTakenError` | 1, 4 |
| `S/modules/projects/presentation/project-field.validators.ts` (new) | `NoControlCharactersExceptTabAndLineBreaks` (D-02-12) | 7 |
| `S/modules/projects/presentation/create-project.request.dto.ts` | `@Transform` + class-validator rules, Swagger | 2, 3, 6, 7 |
| `S/modules/projects/presentation/project.response.dto.ts` (new) | `ProjectResponseDto.from` (D-02-10) | 1 |
| `S/modules/projects/presentation/projects.controller.ts` (new) | `POST /projects`, `ProjectNameTakenError` → 409 `fieldErrors.name`; no log call | 1, 4, 5 |
| `S/modules/projects/projects.module.ts` (new), `S/app.module.ts` | wiring; registered in `AppModule` | 1 |
| `P/schema.prisma`, `P/migrations/20261126132636_add_projects/migration.sql` | `Project` model, unique index, FK `Restrict`, hand-added `projects_priority_check` | 1, 3, 4 |
| `packages/api-client/{openapi.json,src/generated/*}` | regenerated (`openapi:generate`) | 1 |

Stubs of `tests.md` are all replaced; no `STUB` marker is left in `src/`.

## Deviations from the plan

- `updated_at` is `@default(now()) @updatedAt`, so the column has `DEFAULT CURRENT_TIMESTAMP` as spec "Persistence" says (C1). Plain `@updatedAt` gave no DB default and the repository int-spec's raw `CHECK` inserts hit `NOT NULL` first. Caught after the first migration was generated; I dropped my new empty `app.projects` and its `_prisma_migrations` row in the dev and test databases, deleted that migration directory and generated the final one. Nothing else was touched.
- `CreateProject` and the module import `CallerWorkspace` through `workspaces/contracts` (plan row 9 did not say which path).

## Green run

- `pnpm --filter @archipelago/api test`: exit 0, 71 files, 1311 passed.
- `test:int`: exit 0, 30 files, 308 passed. `test:e2e`: exit 0, 20 files, 338 passed (incl. `openapi.e2e-spec.ts`, no drift).
- `openapi:generate` rerun leaves no further diff.
- Root `pnpm lint`, `typecheck`, `test` (api 1311, web 2481 passed), `format:check`: exit 0. `pnpm build` not run.
- `projects` imports only `identity/contracts` and `workspaces/contracts` (+ `identity.module`/`workspaces.module` in `projects.module.ts`, the same wiring pattern `RegistrationModule` uses).

## Test repairs

None. Test file hashes of `tests.md` are unchanged.

## Notes for review

- `P2003` assertion for an unknown Workspace passed as written.
- `ProjectResponseDto.from` copies the view with `Object.assign`; `createdAt` is serialized by Nest as ISO (ADR-006).
- Migration was applied to dev and test DBs; the repaired history (above) is local only.
- Existing `Workspace.projects` back-relation is schema-only; no code reads it.
