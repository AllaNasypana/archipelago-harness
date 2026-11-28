---
artifact_type: implementation_plan
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T20:01:10Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec-review.md, version: 1 }
---

# US-02-03-api — Implementation plan

## Approach

One new route `GET /api/v1/projects/:id` (`getProject`) in the existing `ProjectsController`, one
use case `GetProject` modelled on `ListProjects` (short `UnitOfWork.run`, `CallerWorkspace.of`),
and one new port method `ProjectRepository.findById` that loads by primary key only and returns
the owner `workspaceId` beside the existing `ProjectView`. The ADR-011 load-then-check rule is a
plain function `assertWorkspaceResource` with its two errors in `workspaces/application/`,
re-exported from `workspaces/contracts/` exactly as `CallerWorkspace` is (D-02-16, spec "Shared
helper"); it is the only writer of the `403` warn line. The `projects` presentation maps the two
errors with `ApiErrorException`, like `ProjectNameTakenError`; the filter, the response DTO, the
schema and the module graph stay as they are. This reuses every existing piece (row mapping,
guard, validation pipe, test fixtures) and adds no provider, layer or dependency.

## Changes

Order: `workspaces` application → contracts → `projects` application → infrastructure →
presentation → module → generated contract.

1. **create** `apps/api/src/modules/workspaces/application/workspace-resource-access.ts` — the
   ADR-011 helper (spec "Shared helper", rules 1–3). Exports:
   - `type WorkspaceResourceType = 'project'`
   - `class WorkspaceResourceNotFoundError extends Error` — `constructor(readonly resourceType: WorkspaceResourceType)`
   - `class WorkspaceAccessDeniedError extends Error` — no data
   - `function assertWorkspaceResource(check: { resourceType: WorkspaceResourceType; resource: { id: string; ownerWorkspaceId: string } | null; caller: { userId: string; workspaceId: string } }): void`
   - One module-scope `const logger = new Logger('WorkspaceResourceAccess')` (`@nestjs/common`),
     never one per call (spec-review F3); warn call form per pattern 06:
     `logger.warn('workspace resource access refused', { userId, resourceType, resourceId })`,
     `resourceId` = `resource.id`. No other field, no log on not-found. — AC-2, AC-3
2. **modify** `apps/api/src/modules/workspaces/contracts/index.ts` — re-export the four names of
   row 1. `WorkspacesModule` unchanged (no provider). — AC-2, AC-3
3. **modify** `apps/api/src/modules/projects/application/project-repository.ts` — add
   `abstract findById(id: string, tx: TransactionContext): Promise<{ workspaceId: string; project: ProjectView } | null>`
   with a one-line doc: by ID only, no Workspace or archive filter. `ProjectView` unchanged. — AC-1, AC-2
4. **create** `apps/api/src/modules/projects/application/get-project.ts` — `class GetProject`,
   constructor `(unitOfWork: UnitOfWork, callerWorkspace: CallerWorkspace, projects: ProjectRepository)`,
   `execute(command: { userId: string; projectId: string }): Promise<ProjectView>`. Inside one
   `unitOfWork.run`: `callerWorkspace.of(userId, tx)` → `projects.findById(projectId, tx)` →
   `assertWorkspaceResource` with `resourceType 'project'`, `resource` `null` when nothing was
   found, otherwise `{ id, ownerWorkspaceId }` from the found row, and `caller` the `userId` plus
   the resolved `workspaceId` → return the found `project`. No status check (spec "Domain rules"). Imports the helper and
   `CallerWorkspace` from `../../workspaces/contracts/index.js`. — AC-1, AC-2, AC-3
5. **modify** `apps/api/src/modules/projects/infrastructure/prisma-project-repository.ts` — implement
   `findById`: `prismaClientOf(tx).project.findUnique({ where: { id }, select })` with the same
   select as `create` plus `workspaceId`; `null` → `null`; else
   `{ workspaceId, project: toProjectView(rest) }`. The raw path value is passed unchanged (no
   lowercasing, spec-review F2). — AC-1, AC-2
6. **create** `apps/api/src/modules/projects/presentation/project-id.param.dto.ts` —
   `class ProjectIdParamDto { id!: string }` with `@IsUUID()` (default `all`, no options) and
   `@ApiProperty({ format: 'uuid' })`. No `@Transform`. — AC-4
7. **modify** `apps/api/src/modules/projects/presentation/projects.controller.ts` — inject
   `GetProject` as a third constructor argument; add
   `get(@CurrentPrincipal() principal, @Param() params: ProjectIdParamDto): Promise<ProjectResponseDto>`
   with `@Get(':id')`, `@UseGuards(SessionGuard)`, `@ApiBearerAuth()`,
   `@ApiOperation({ operationId: 'getProject' })`, `@ApiOkResponse({ type: ProjectResponseDto })`,
   `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` (existing text), `@ApiForbiddenResponse`
   and `@ApiNotFoundResponse` with the descriptions of spec "Errors", each `type: ApiErrorBody`.
   Catch maps `WorkspaceResourceNotFoundError` → `ApiErrorException(404, 'project_not_found')`,
   `WorkspaceAccessDeniedError` → `ApiErrorException(403, 'forbidden')`, rethrow anything else.
   `@Get(':id')` sits after `@Get()`; no other route. — AC-1 … AC-6
8. **modify** `apps/api/src/modules/projects/projects.module.ts` — add
   `provide(GetProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`. — AC-1
9. **regenerate** `packages/api-client/openapi.json` and `packages/api-client/src/generated/**`
   with `pnpm --filter @archipelago/api openapi:generate`; never hand-edited (pattern 07). — AC-6

Test-support files TEST_FIRST touches (layer api, `apps/api/test/support/`):

- **modify** `test/support/projects-test-module.ts` — add `getProject: GetProject` to
  `ProjectsTestApp`, wired like `listProjects`.
- `project-fixtures.ts` already has `insertProject({ id?, archived?, description? })` and
  `createUserWithWorkspace()`; no change expected.

## Impact

- `ProjectRepository` gains an abstract method, so the in-file fakes in
  `projects/application/create-project.spec.ts` and `list-projects.spec.ts` stop compiling until
  they get a `findById` stub (reject `'unused'`, like the existing unused stubs). TEST_FIRST adds
  the stubs; no assertion changes.
- `ProjectsController` constructor gains a parameter; Nest DI resolves it from the module, and no
  test constructs the controller by hand.
- `openapi.json` and the generated types gain `getProject`, the path `/api/v1/projects/{id}` and
  its `id` path parameter; `test/openapi.e2e-spec.ts` drift check fails until regenerated.
- Must not change: `GET /projects` and `POST /projects` behaviour and contract,
  `ProjectResponseDto` fields, `ApiExceptionFilter` (still no 4xx logging), `SessionGuard`
  ordering (guard before pipe gives `401` over `400`), `CallerWorkspace` and
  `MembershipMissingError` (→ `500`).
- `workspaces` → `projects`: none. The direction stays `projects` → `workspaces/contracts`
  (module map); `WorkspaceResourceType` is a string literal, not an import of `projects`.

## Migration

None. `projects.id` is the `uuid` primary key (`@db.Uuid`); a read by it needs no index or column.

## Decisions

- **No new library.** `IsUUID` (class-validator 0.15.1, already installed) and `Logger`
  (`@nestjs/common`) cover the story.
- **Path parameter as a DTO, not `ParseUUIDPipe`** — keeps the global pipe's
  `fieldErrors.id: ['is_uuid']` shape (spec "Request DTO", C1).
- **Helper as a plain function, not a provider** — one stateless rule with no dependency; no DI
  surface or `WorkspacesModule` export change (spec "Shared helper", D-02-16). The project-wide
  rule itself is ADR-011 (Accepted).
- **`findById` integration tests in a new file** `prisma-project-repository.find-by-id.int-spec.ts`,
  following the per-method precedent of `prisma-project-repository.list.int-spec.ts` (the spec's
  test list is indicative).
- **AC-5 tests `session_invalid` only** (spec-review F1): no token and a garbage bearer token, for
  a valid and a non-UUID ID. `session_expired` is existing guard behaviour already covered by
  `test/session-guard.e2e-spec.ts`; no expired-session row here.

## AC → test matrix

Paths below are under `apps/api/`; one list item per AC and file.

- **unit** `src/modules/workspaces/application/workspace-resource-access.spec.ts`
  - AC-2: null resource → `WorkspaceResourceNotFoundError` with `resourceType 'project'`; no warn
  - AC-3: other Workspace → `WorkspaceAccessDeniedError`; exactly one warn (spy on
    `Logger.prototype.warn`), message and fields exactly `{ userId, resourceType, resourceId }`,
    neither Workspace ID in the args; same Workspace → returns, no warn
- **unit** `src/modules/projects/application/get-project.spec.ts`
  - AC-1: returns the view (also an archived one); call order `uow.begin`, `findWorkspaceIdOf`,
    `findById`, `uow.commit`; one `tx` for both; Workspace from `userId` only
  - AC-2: `findById` → null → rejects `WorkspaceResourceNotFoundError`
  - AC-3: owner ≠ caller → rejects `WorkspaceAccessDeniedError`; `MembershipMissingError`
    rethrown, `findById` not called
- **unit** `src/modules/projects/presentation/project-id.param.dto.spec.ts`
  - AC-4: reject `not-a-uuid`, 35-char UUID, UUID with `g`, empty string → exactly
    `{ id: ['is_uuid'] }`; accept v4, v7, nil, uppercase v7; extra key → `whitelist_validation`
- **int** `src/modules/projects/infrastructure/prisma-project-repository.find-by-id.int-spec.ts`
  - AC-1: Active → view + owner `workspaceId`; Archived → `status 'archived'`; null description;
    unknown UUID → `null`; uppercase ID → found, `id` lowercase; another Workspace's row still
    found (no Workspace filter)
- **int** `src/modules/projects/application/get-project.int-spec.ts`
  - AC-3: two real Workspaces: own → view; foreign → `WorkspaceAccessDeniedError`; unknown →
    `WorkspaceResourceNotFoundError` (ADR-011 Tests)
- **e2e** `test/projects-get.e2e-spec.ts`
  - AC-1: own Active → `200` exact D-02-10 body (no `nameKey`, `workspaceId`, Goals); own
    Archived → `status 'archived'`; uppercase ID → same body, lowercase `id`; `createdAt` ISO `Z`
  - AC-2: unknown v4 and nil UUID → `404` body exactly `{ code: 'project_not_found' }`; no log
  - AC-3: other user's Project → `403` body exactly `{ code: 'forbidden' }`; exactly one `warn`
    entry with the message, `userId`, `resourceType 'project'`, `resourceId`; raw log has neither
    Workspace ID, nor the name or description
  - AC-4: signed in, `not-a-uuid` / 35-char / non-hex → `400 validation_failed`, `fieldErrors`
    exactly `{ id: ['is_uuid'] }`
  - AC-5: no token / garbage token × valid ID / `not-a-uuid` → `401 session_invalid`, no
    `fieldErrors`
  - AC-6: `DELETE /api/v1/projects/:id` on an own Project → `404 route_not_found`; still readable
- **e2e** `test/openapi.e2e-spec.ts` (extend)
  - AC-6: no `delete` under any `/api/v1/projects*` path; `getProject` with `200
ProjectResponseDto`, `400`/`401`/`403`/`404` → `ApiError`, required `id` path parameter,
    bearer security; drift check passes

Every e2e signs in with `uniqueClientIp()` and cleans with `cleanIdentity()` (pattern 03);
`captureLogs()` is started (or cleared) after sign-in, just before the GET, so the log assertions
see only that request; it is restored after each case.

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api`):

- `pnpm db:up`, then `pnpm --filter @archipelago/api test:int`, then
  `pnpm --filter @archipelago/api test:e2e` (one after the other).
- Re-running `pnpm --filter @archipelago/api openapi:generate` changes nothing: the output of
  `git diff -- packages/api-client` is identical before and after the run (the e2e drift test
  covers `openapi.json` only, not `src/generated`).
- `pnpm --filter @archipelago/api-client typecheck` after regeneration.
- `pnpm format:check`.

Promotion at `HUMAN_ACCEPTANCE`: spec "Open points" (not a plan step).
