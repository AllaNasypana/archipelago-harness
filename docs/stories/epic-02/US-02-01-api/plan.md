---
artifact_type: implementation_plan
story: US-02-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T13:13:12Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec-review.md, version: 2 }
---

# US-02-01-api — Plan

## Approach

New `projects` module, use case `CreateProject`: one `UnitOfWork.run` resolves the Workspace via a new `workspaces` contract (ADR-011), computes `nameKey`, inserts; the unique index alone decides duplicates (ADR-015). The DTO normalizes in `@Transform`, then validates. Priority: domain string union, `smallint` in the adapter (D-02-06). No workflow: only `projects` writes.

## Changes

Paths are under `apps/api/src/` unless stated otherwise.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `common/name.ts` (create) | `normalizeName(value: string): string`, `nameKey(stored: string): string`, as in spec "Domain rules" (ADR-015) | 2, 4 |
| 2 | `modules/workspaces/application/workspace-repository.ts` (modify) | Port: `findWorkspaceIdOf(userId: string, tx): Promise<string \| null>` | 1 |
| 3 | `modules/workspaces/application/caller-workspace.ts` (create) | `CallerWorkspace.of(userId: string, tx): Promise<{ workspaceId: string }>`; `null` → throws `MembershipMissingError extends Error` (same file) → `500` (R8) | 1 |
| 4 | `modules/workspaces/infrastructure/prisma-workspace-repository.ts` (modify) | `findWorkspaceIdOf`: `membership.findUnique` by `userId` | 1 |
| 5 | `modules/workspaces/contracts/index.ts`, `workspaces.module.ts` (modify) | Re-export `CallerWorkspace`, add `provide(CallerWorkspace, [WorkspaceRepository])`, export it from the module | 1 |
| 6 | `modules/projects/domain/priority.ts` (create) | `PRIORITIES = ['P1','P2','P3'] as const`; `type Priority` | 1, 3 |
| 7 | `modules/projects/domain/errors.ts` (create) | `ProjectNameTakenError extends Error` | 4 |
| 8 | `modules/projects/application/project-repository.ts` (create) | `create(project: NewProject, tx): Promise<ProjectView>`; `NewProject = { workspaceId, name, nameKey, description: string \| null, priority }`. `ProjectView = { id, name, description, priority, status: 'active' \| 'archived', version, createdAt: Date }` (D-02-10) | 1, 4 |
| 9 | `modules/projects/application/create-project.ts` (create) | `CreateProject(unitOfWork, callerWorkspace, projects).execute({ userId, name, description: string \| null, priority }): Promise<ProjectView>`. Steps in one `run`: `of` → `nameKey` → `create` | 1, 4 |
| 10 | `apps/api/prisma/schema.prisma` (modify) | Model `Project` / `projects`, columns per spec "Persistence"; `@@unique([workspaceId, nameKey], map: "projects_workspace_id_name_key_key")`; FK `Restrict`; `Workspace.projects Project[]` (schema-only, §6) | 1, 4 |
| 11 | `apps/api/prisma/migrations/<ts>_add_projects/migration.sql` (create) | hand-added `projects_priority_check CHECK ("priority" BETWEEN 1 AND 3)` | 1, 3 |
| 12 | `modules/projects/infrastructure/priority-column.ts` (create) | `priorityToColumn(p: Priority): number` and `priorityFromColumn(n: number): Priority`; an unknown int throws | 1 |
| 13 | `modules/projects/infrastructure/prisma-project-repository.ts` (create) | `create`: insert with `select`; `archivedAt` → `status`; P2002 on `name_key` / `projects_workspace_id_name_key_key` → `ProjectNameTakenError`, else rethrow (detector copied from `isEmailNormalizedConflict`) | 4 |
| 14 | `modules/projects/presentation/project-field.validators.ts` (create) | `NoControlCharactersExceptTabAndLineBreaks()`: `registerDecorator` named `controlCharacters` (code `control_characters`); `\p{Cc}` except U+0009/000A/000D (D-02-12) | 7 |
| 15 | `modules/projects/presentation/create-project.request.dto.ts` (create) | spec "Request DTO"; `name` uses `NoControlCharacters` from `identity/contracts` | 2, 3, 6, 7 |
| 16 | `modules/projects/presentation/project.response.dto.ts` (create) | spec "Response DTO"; `static from(view: ProjectView)` | 1 |
| 17 | `modules/projects/presentation/projects.controller.ts` (create) | `POST /projects`, as in spec "Endpoint". Passes `principal.userId` and `body.description ?? null`. Maps `ProjectNameTakenError` → `ApiErrorException(409, 'project_name_taken', { name: ['project_name_taken'] })`. No log call | 1, 4, 5 |
| 18 | `modules/projects/projects.module.ts` (create), `app.module.ts` (modify) | Imports Database, Identity, Workspaces modules; `ProjectRepository` → `PrismaProjectRepository`; `provide(CreateProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`; registered in `AppModule` | 1 |
| 19 | `apps/api/test/support/identity-fixtures.ts` (modify, TEST_FIRST) | `cleanIdentity()`: delete `app.projects` of the workspace ids before deleting workspaces, guarded by `tableExists('projects')` | all |
| 20 | `apps/api/test/support/project-fixtures.ts` (create, TEST_FIRST) | `projectRowsOf(workspaceId)`, `workspaceIdOf(userId)` | 1–7 |
| 21 | `packages/shared/src/validation-vectors/stored-name.ts`, `description.ts` (create, TEST_FIRST); `index.ts` (modify) | `NormalizedVectorSet = { accept: { value, note, stored: string \| null }[]; reject: Vector[] }` in `stored-name.ts`, imported by `description.ts`; sets per spec "Shared vectors", rule IDs in headers; re-exported | 2, 3, 7 |
| 22 | `packages/api-client/{openapi.json,src/generated}` | Regenerate (`openapi:generate`) | 1 |

## Impact

- `WorkspaceRepository` gains a method; `as WorkspaceRepository` fakes in registration int-specs still compile (casts). `PersonalWorkspaces`, `registration`, `identity` unchanged.
- Without row 19, suites creating Projects fail cleanup (`RESTRICT` FK).
- OpenAPI: one path, two schemas added; existing operations unchanged.
- F5: a non-string collects several codes (`stopAtFirstError: false`); tests assert `fieldErrors.<field>` **contains** `is_string`; validators unchanged.

## Migration (`app`)

`prisma migrate dev --create-only --name add_projects`, append the `CHECK`, `prisma migrate dev` (`pnpm db:up`); `globalSetup` migrates the test DB. New empty table: no backfill, nothing destructive.

## Decisions

| Topic | Choice | Why |
| --- | --- | --- |
| Name `\p{Cc}` | Reuse `NoControlCharacters` from `identity/contracts` | Already published (`RegisterRequestDto`); `projects` imports `IdentityModule` anyway (§8). A move to `common/` waits for Goal names, the second use |
| Description Cc | Local decorator in `projects/presentation/` | One use, own allow-list (D-02-12); `stringRule` not exported |
| Workspace contract | New `CallerWorkspace.of`, not on `PersonalWorkspaces` | Spec asks a new contract; one job per class; US-02-03-api helper joins it (D-02-11) |
| Missing membership | `Error` subclass → `500` | R8 |
| Libraries | None | — |

## AC → test matrix

Paths under `apps/api/src/`; `test/` is `apps/api/test/`.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| 2, 4 | unit | `common/name.spec.ts` | `normalizeName`: NFC; tab/LF/NBSP/BOM → space; runs collapsed; trim; case, apostrophe, NEL kept. `nameKey`: case; `’` `ʼ` `‘` `` ` `` → `'`; ` health ` ≡ `Health` |
| 2 | unit | `packages/shared/src/validation-vectors/stored-name.ts` | the set (spec "Shared vectors") |
| 3, 7 | unit | `packages/shared/src/validation-vectors/description.ts` | the set (spec "Shared vectors") |
| 2, 3, 6, 7 | unit | `modules/projects/presentation/create-project.request.dto.spec.ts` | each accept → its `stored`; each reject fails on its field; `priority` missing/`"P4"`/`"p1"`/`1` → `is_in`; non-string → contains `is_string`; description null/absent → `null`; `workspaceId` → `whitelist_validation` |
| 1 | unit | `modules/projects/infrastructure/priority-column.spec.ts` | P1↔1, P2↔2, P3↔3; 0 and 4 throw |
| 1, 4 | unit | `modules/projects/application/create-project.spec.ts` | passes resolved `workspaceId` and `nameKey`; one `tx`; `ProjectNameTakenError`, `MembershipMissingError` rethrown unchanged |
| 1 | unit | `modules/workspaces/application/caller-workspace.spec.ts` | found; `null` → `MembershipMissingError` |
| 1 | int | `modules/workspaces/infrastructure/prisma-workspace-repository.int-spec.ts` | registered user → their Workspace; unknown user → `null` |
| 1, 4 | int | `modules/projects/infrastructure/prisma-project-repository.int-spec.ts` | row has `name_key`, `version` 1, `archived_at` null, priority 1–3; raw priority 0/4 → `CHECK` violation; same key same Workspace → `ProjectNameTakenError`, other Workspace → ok; unknown `workspaceId` (FK) rethrown |
| 4 | int | `modules/projects/application/create-project.int-spec.ts` | two parallel creates (`allSettled`) → one ok, one `ProjectNameTakenError`, one row; `Здоров'я` / `Здоров’я` / `Здоровʼя` → one row |
| 1–7 | e2e | `test/projects-create.e2e-spec.ts` | 201 shape (no `nameKey`/`workspaceId`), row in caller's Workspace, normalized name, `null` description; 400 per field (`toContain`); ` health ` after `Health` → 409 `fieldErrors.name`; same name, second user → 201; `workspaceId` → 400, no row; U+0000 description → 400 not 500; no/garbage bearer → 401, no row |
| 1 | e2e | `test/openapi.e2e-spec.ts` (existing) | no drift |

## Checks

- `pnpm --filter @archipelago/shared build`; its lint, typecheck, test.
- `prisma:generate` for `@archipelago/api` and `@archipelago/web`.
- `pnpm --filter @archipelago/api test:int`, then `test:e2e` (serially, `pnpm db:up`).
- `pnpm --filter @archipelago/api openapi:generate` leaves no diff.
- Root `pnpm lint`, `typecheck` (web vs regenerated client), `test`, `format:check`.
- No madge/dependency-cruiser script: REVIEW greps that `projects` imports only `identity/contracts` and `workspaces/contracts`.
