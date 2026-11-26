---
artifact_type: specification
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:55:54Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/clarification.md, version: 1 }
risk: high
---

# US-02-03-api — Get a Project by ID

## Summary

A signed-in user reads one Project of their own Workspace by its UUID, Active or Archived, in the
D-02-10 shape without Goals. The story adds the project-wide ADR-011 load-then-check helper in
`workspaces/contracts/` (D-02-16): no row → not found, another Workspace's row → forbidden with one
`warn` line. Edit, Archive/Restore and every later module reuse it. The public API keeps no Delete.

## Acceptance criteria

- **AC-1** Given my Active or Archived Project, when I `GET /api/v1/projects/:id`, then the answer
  is `200` with `{ id, name, description, priority, status, version, createdAt }` of that Project
  (`status: "archived"` for an Archived one); no `nameKey`, `workspaceId` or Goal data. An
  uppercase form of its ID returns the same body with the stored lowercase `id`. _(PRJ-AC-013,
  PRJ-AC-014, D-02-10, D-02-06, D-02-01, ADR-012, ADR-006, C1)_
- **AC-2** Given a well-formed UUID of any version (incl. nil) that matches no Project, then the
  answer is `404` with body exactly `{ code: "project_not_found" }`, and nothing is logged.
  _(ADR-011, ADR-008, D-02-16, C1)_
- **AC-3** Given a Project of another Workspace, then the answer is `403` with body exactly
  `{ code: "forbidden" }`, and exactly one `warn` line with message
  `workspace resource access refused` and fields `userId` (the caller), `resourceType: "project"`,
  `resourceId` (the Project's lowercase ID); the captured output contains neither Workspace ID, nor
  the Project's name or description. _(PRJ-AC-036, NFR-002, ADR-011, ADR-007, D-02-16)_
- **AC-4** Given a signed-in user and an ID that is not a UUID (`not-a-uuid`, a UUID missing one
  character, a UUID with a non-hex character), then the answer is `400 validation_failed` with
  `fieldErrors` exactly `{ id: ["is_uuid"] }`. _(ADR-005, C1)_
- **AC-5** Given no valid session, then the answer is `401` (`session_invalid`, or
  `session_expired` past a lifetime limit) for a valid and for a non-UUID ID alike; no validation
  error is returned. _(PRJ-AC-035, pattern 08)_
- **AC-6** Given the running API and the OpenAPI document, then `DELETE /api/v1/projects/:id`
  answers `404 route_not_found`, no Project path in OpenAPI has a `delete` operation, and the
  document has `getProject` with `200 ProjectResponseDto` and `400`/`401`/`403`/`404` referencing
  `ApiErrorBody`; `test/openapi.e2e-spec.ts` reports no drift with the committed client.
  _(PRJ-AC-039, PRJ-BR-006, ADR-008 OpenAPI, epic §12, C2)_

## Out of scope

| Source quote                                                      | Reason                                                                                        |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| PRJ-AC-013 / PRJ-AC-014 / PRJ-BR-005 / UF-02 — "associated Goals" | Goals come with EPIC-03 (D-02-01); the read returns no Goal data                              |
| BR-009, PRJ-BR-015 — Archived read-only, restore before editing   | This story only reads; the write refusals are US-02-04-api / US-02-05-api                     |
| FR-012 — landing on `/projects/[id]`                              | The page is US-02-03-web; this story serves its data                                          |
| FR-013 — List                                                     | Delivered by US-02-02-api                                                                     |
| ADR-011 References in a request                                   | First reference is a `projectId` in a Goal (EPIC-03), via a `projects` contract (D-02-02, R8) |
| ADR-011 Tests — mutate as another Workspace; list empty           | Mutations: US-02-04/05-api; empty list: US-02-02-api (R11)                                    |
| ADR-011 Consequences — roles inside a Workspace                   | Post-MVP; they extend the same helper                                                         |
| ADR-012 — stale write `409`                                       | Only the `version` in the read (met, AC-1); writes are US-02-04-api                           |

Met: NFR-002, §4 Actors, §3 operation matrix (View allowed for Active and Archived; Delete not
supported), §4 `[id]` UUID, UF-05 step 1, PRJ-AC-035/036/039, §8 Get capability and authorization
note, §8 conventions, §9 IDOR and safe errors, §11 QA scenario, §12 DoD (no Delete; OpenAPI and
client regenerated), §13.3 (endpoint and DTO named here), ADR-005, ADR-006, ADR-007, ADR-008,
ADR-011 Resolution / single resource / Logging / Tests (read half), D-02-11.

## Design — api

### Endpoints

| Method | Path                   | operationId  | Auth                                       | Success                    |
| ------ | ---------------------- | ------------ | ------------------------------------------ | -------------------------- |
| GET    | `/api/v1/projects/:id` | `getProject` | `SessionGuard`, `@ApiBearerAuth()` (p. 08) | `200` `ProjectResponseDto` |

In `ProjectsController` (`projects/presentation/projects.controller.ts`). No other route is added.
Guards run before pipes, so `401` wins over `400` (AC-5, R4).

### Request DTO

`ProjectIdParamDto` in `projects/presentation/project-id.param.dto.ts`, bound with `@Param()`:

| Field | Type   | Rule                                                                       |
| ----- | ------ | -------------------------------------------------------------------------- |
| `id`  | string | `@IsUUID()` default (`all`: v1–v8, nil, max; case-insensitive) → `is_uuid` |

- No trim or case transform: the column is `uuid`, so PostgreSQL compares case-insensitively and
  returns the stored lowercase value. Not `ParseUUIDPipe` (its error bypasses `fieldErrors`, C1).
- `@IsUUID` before the adapter is what keeps a malformed value away from Prisma (a non-UUID on a
  `uuid` column would be a P2023 → `500`).
- `@ApiProperty({ format: 'uuid' })` so OpenAPI documents the path parameter.

### Response DTO

`ProjectResponseDto.from(view)` unchanged (D-02-10). No new field.

### Errors

| Status | Code                                  | When                                                                   |
| ------ | ------------------------------------- | ---------------------------------------------------------------------- |
| 400    | `validation_failed`, `fieldErrors.id` | `id` is not a UUID (AC-4)                                              |
| 401    | `session_invalid` / `session_expired` | no valid session (AC-5); existing guard                                |
| 403    | `forbidden`                           | the row belongs to another Workspace (AC-3); body `{ code }` only      |
| 404    | `project_not_found`                   | no row with this ID (AC-2)                                             |
| 404    | `route_not_found`                     | `DELETE /api/v1/projects/:id` and any other unregistered method (AC-6) |
| 500    | `internal_error`                      | `MembershipMissingError` (existing, pattern 08)                        |

- The controller maps `WorkspaceResourceNotFoundError` → `ApiErrorException(404, 'project_not_found')`
  and `WorkspaceAccessDeniedError` → `ApiErrorException(403, 'forbidden')`, like
  `ProjectNameTakenError`. `ApiExceptionFilter` is unchanged and logs no 4xx (pattern 07).
- OpenAPI: `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` (existing text), `@ApiForbiddenResponse`
  (description `forbidden`: another Workspace's Project, ADR-011), `@ApiNotFoundResponse`
  (description `project_not_found`), each `type: ApiErrorBody` (ADR-008).

### Authorization

| Step | What                                                                                                 |
| ---- | ---------------------------------------------------------------------------------------------------- |
| 1    | `SessionGuard` authenticates; principal from `@CurrentPrincipal()`                                   |
| 2    | `CallerWorkspace.of(principal.userId, tx)` — the only source of the caller's Workspace (ADR-011, R5) |
| 3    | Load the row by `id` only — no Workspace filter, no archive filter (R2, R3)                          |
| 4    | `assertWorkspaceResource(...)`: no row → not found; owner ≠ caller → warn + forbidden; else continue |

An outsider gets `403` (ADR-011; the ID-existence exposure is accepted there). No Workspace ID is
read from the request.

### Shared helper — `workspaces` module (D-02-16)

Body in `workspaces/application/workspace-resource-access.ts`, re-exported from
`workspaces/contracts/index.ts` (as `CallerWorkspace` is). A plain function: no provider, no
`WorkspacesModule` export change.

| Export                           | Form                                                                                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WorkspaceResourceType`          | `'project'` — closed union; later modules add their member                                                                                                            |
| `assertWorkspaceResource`        | `(check: { resourceType: WorkspaceResourceType; resource: { id: string; ownerWorkspaceId: string } \| null; caller: { userId: string; workspaceId: string } }): void` |
| `WorkspaceResourceNotFoundError` | `extends Error`, readonly `resourceType: WorkspaceResourceType`                                                                                                       |
| `WorkspaceAccessDeniedError`     | `extends Error`, no data                                                                                                                                              |

`resource` is `null` when no row exists; `caller.workspaceId` comes from `CallerWorkspace.of`.
Rules:

1. `resource === null` (no row) → throw `WorkspaceResourceNotFoundError(resourceType)`; no
   log (AC-2).
2. `resource.ownerWorkspaceId !== caller.workspaceId` → one `warn`
   `workspace resource access refused` with `{ userId, resourceType, resourceId }`, then throw
   `WorkspaceAccessDeniedError` (AC-3).
3. Otherwise return.

- `resourceId` is `resource.id`, the **loaded row's** ID (canonical lowercase, ADR-005), not the raw path value.
- Logger: `new Logger('WorkspaceResourceAccess')` from `@nestjs/common` in `application/` —
  precedent `identity/application/user-registered.handler.ts`. Never logged: either Workspace ID,
  any name or description (ADR-007).
- No database access; its only side effect is the one `warn`. Unit-tested with the three cases
  (no row / other Workspace / same Workspace), the warn captured by a spy on `Logger.prototype.warn`
  (or `Logger.overrideLogger` with a capture) and asserted present or absent.

### Domain rules — `projects` module

| Rule                                                         | Where                                       |
| ------------------------------------------------------------ | ------------------------------------------- |
| Read allowed for Active and Archived (§3 matrix, PRJ-AC-014) | `GetProject` — no status check              |
| Load-then-check order `404` → `403` (ADR-011)                | `GetProject` calls the shared helper        |
| No Delete (PRJ-BR-006, PRJ-AC-039)                           | no route, no use case, no repository method |

`GetProject` in `projects/application/get-project.ts`:
`execute(command: { userId: string; projectId: string }): Promise<ProjectView>`, inside one short
`UnitOfWork.run` (pattern 01, R6, no lock): `CallerWorkspace.of` → `projects.findById` →
`assertWorkspaceResource` → return the `ProjectView`. Registered in `ProjectsModule` with
`provide(GetProject, [UnitOfWork, CallerWorkspace, ProjectRepository])`.

### Persistence

| Item                      | Change                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectRepository` port  | add `findById(id: string, tx): Promise<{ workspaceId: string; project: ProjectView } \| null>` — owner kept beside, never inside, `ProjectView` |
| `PrismaProjectRepository` | `findUnique({ where: { id } })`; reuse the existing row → `ProjectView` mapping (status from `archived_at`, priority `1..3` → `P1..P3`)         |
| Schema / migration        | none; `projects.id` is the `uuid` primary key                                                                                                   |

### Side effects

None: a read, no outbox event, no email.

### Shared vectors

None: no web form mirrors a path ID (the web page takes it from the URL), so no ADR-004 set.

### Tests (levels per pattern 03)

| Level | File (indicative)                                          | Covers                                                                                           |
| ----- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| unit  | `workspaces/application/workspace-resource-access.spec.ts` | helper's three cases, warn fields and absence of Workspace IDs, no warn on not found             |
| unit  | `projects/application/get-project.spec.ts`                 | order of calls with fakes; returns the view; rethrows the helper's errors                        |
| unit  | `projects/presentation/project-id.param.dto.spec.ts`       | AC-4 vectors and accepted forms (v4, v7, nil, uppercase)                                         |
| int   | `prisma-project-repository.int-spec.ts` (extend)           | `findById`: Active, Archived, unknown ID → `null`, owner `workspaceId` returned, uppercase ID    |
| int   | `get-project.int-spec.ts`                                  | two real Workspaces: own → view, foreign → `WorkspaceAccessDeniedError` (ADR-011 Tests, root §6) |
| e2e   | `test/projects-get.e2e-spec.ts`                            | AC-1 … AC-5 over HTTP with `captureLogs()` (R9); AC-6 `DELETE` → `route_not_found`               |
| e2e   | `test/openapi.e2e-spec.ts` (extend)                        | AC-6: no `delete` on any Project path; `getProject` with its responses; drift check              |

## Open points

- Regenerate the contract with `pnpm --filter @archipelago/api openapi:generate` and commit
  `packages/api-client/openapi.json` and `src/generated` (pattern 07).
- Promote at `HUMAN_ACCEPTANCE` (R12, ADR-011 Consequences): api-patterns §4 "Workspace scoping"
  row → a topic section (resolution, already in pattern 08, plus this helper and its error
  mapping); `resourceType` and `resourceId` added to the pattern 06 allowlist.
- `WorkspaceResourceType` lists names of other modules' resources inside `workspaces`; it is a
  closed set of string literals, not a dependency on those modules.
