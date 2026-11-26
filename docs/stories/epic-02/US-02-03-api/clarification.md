---
artifact_type: clarification
story: US-02-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T19:55:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
---

# US-02-03-api — Clarification

## Questions

### Q1 [authz] — Where the shared load-then-check helper lives, and its form

- **Status:** answered
- **Question:** ADR-011 requires "one shared application helper used by every module's use cases"; `apps/api/AGENTS.md` says `common/` is not a place for shared business logic. Where does it live: (a) `workspaces/contracts/`, next to `CallerWorkspace`, or (b) `src/common/` as a pure technical function?
- **Why it matters:** The plan's file list, the import direction for later modules, who maps the two errors to HTTP and where the `warn` is written.
- **Recommended:** (a). The helper takes the loaded owner `workspaceId` (or `null` for no row) and the caller's `workspaceId`; it throws a not-found error carrying the resource type (→ `404 <resource>_not_found`) or a forbidden error (→ `403 forbidden`), both exported from `workspaces/contracts`. The `projects` presentation maps both with `ApiErrorException`; the error filter stays module-free.
- **Answer:** "workspaces/contracts (Recommended)"
- **Decision:** Helper and its two errors in `workspaces/contracts/`; each module maps them to `404 <resource>_not_found` / `403 forbidden` (D-02-16).

### Q2 [nfr] — The 403 warn line: where, message and fields

- **Status:** answered
- **Question:** ADR-011 asks for one `warn` "with `userId` and the resource type and ID"; ADR-007 says a new field name is added by the story that needs it. Which message and fields, and who writes it?
- **Why it matters:** The AC-3 log test asserts exact fields; a new field name is a promotion to pattern 06; logging per controller could drift between modules.
- **Recommended:** Written once by the helper (Q1): message `workspace resource access refused`, fields `{ userId, resourceType: 'project', resourceId }`. `resourceType` and `resourceId` are added to the allowlist in pattern 06 at acceptance. Not logged: either Workspace ID, the Project name or description; `404` is not logged.
- **Answer:** "Як рекомендовано (Recommended)"
- **Decision:** The helper writes one `warn` `workspace resource access refused` with `{ userId, resourceType: 'project', resourceId }`; no Workspace IDs, name or description; `404` not logged; `resourceType`/`resourceId` join the pattern 06 allowlist at acceptance (D-02-16).

### Q3 [validation] — Path parameter rule for a non-UUID ID

- **Status:** answered
- **Question:** ADR-005 says IDs are validated with `IsUUID`; which versions and what error shape?
- **Why it matters:** The e2e vectors for AC-4 and the precedent for every `:id` route.
- **Recommended:** A path DTO `{ id }` with `@IsUUID()` at its default (`'all'`): `400 validation_failed`, `fieldErrors.id: ['is_uuid']`. Any version and uppercase are accepted; a well-formed UUID that matches no row is `404 project_not_found`. Not `ParseUUIDPipe`.
- **Answer:** "Так (Recommended)"
- **Decision:** Path DTO `{ id }` with `@IsUUID()` (default `all`): non-UUID → `400 validation_failed`, `fieldErrors.id: ["is_uuid"]`; any version and uppercase accepted; well-formed but unknown → `404 project_not_found`.

### Q4 [response] — Endpoint path and operationId

- **Status:** answered
- **Question:** Epic §8 proposes `GET /api/v1/projects/:id`; §13.3 leaves names open.
- **Why it matters:** The generated client name the web story (US-02-03-web) calls.
- **Recommended:** `GET /api/v1/projects/:id`, `operationId: 'getProject'`, `200` `ProjectResponseDto`, errors `400`, `401`, `403`, `404` each with `ApiErrorBody` and its codes in the description.
- **Answer:** "Так (Recommended)"
- **Decision:** `GET /api/v1/projects/:id`, `operationId: getProject`, `200 ProjectResponseDto`; `400`/`401`/`403`/`404` documented with `ApiErrorBody` and their codes.

## Decisions

- D-02-16 (Q1): load-then-check helper in `workspaces/contracts/` — recorded in the epic's decisions.md.
- D-02-16 (Q2): the helper writes the `403` warn line (`userId`, `resourceType`, `resourceId`) — recorded in the epic's decisions.md.
- C1 (Q3): `@IsUUID()` default on a path DTO → `400 is_uuid`.
- C2 (Q4): `GET /api/v1/projects/:id`, `getProject`.

## Assumptions

## Out of scope

- Goals of the Project (D-02-01, EPIC-03).
- A `projects` contract method for other modules (R8; EPIC-03).
- Foreign-Workspace tests for Edit, Archive, Restore (US-02-04-api, US-02-05-api).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/projects/:id`, `operationId: getProject`, `SessionGuard` (`401` before validation, R4); `200` with the D-02-10 shape incl. `status` and `version`; Archived readable (R1, R2).
- Path DTO `{ id }` with `@IsUUID()` → `400 validation_failed`, `fieldErrors.id: ["is_uuid"]` (C1).
- Use case in a short `UnitOfWork.run` with `CallerWorkspace.of` (R5, R6); load by ID without a Workspace or archive filter; then the helper.
- Helper in `workspaces/contracts/` (D-02-16): inputs, the two exported errors, the `warn` line; unit tests for no row / other Workspace / same Workspace.
- `projects` presentation maps the errors to `404 project_not_found` and `403 forbidden` (body `{ code }` only); filter unchanged.
- Logging: exact message and fields; assert the Project name and both Workspace IDs are absent; `404` not logged (R9).
- AC-5: no `DELETE` route (`404 route_not_found`) and no delete operation in OpenAPI (R7).
- OpenAPI regenerated; client consistent.
- Promote at acceptance (R12): ADR-011 helper and resolution as a topic section; `resourceType`, `resourceId` in the pattern 06 allowlist.

## Story changes

- AC-3 changed to: Given a Project of another Workspace, then the answer is `403 forbidden` with nothing about the Project, and one `warn` log `workspace resource access refused` records `userId`, `resourceType: project` and `resourceId`, and no Workspace ID, name or description. _(PRJ-AC-036, NFR-002, ADR-011, ADR-007, D-02-16)_
- AC-4 changed to: Given an ID that is not a UUID, then the answer is `400 validation_failed` with `fieldErrors.id: ["is_uuid"]`; given no valid session, `401` (also for a non-UUID ID). _(ADR-005, PRJ-AC-035)_
- Notes: replace "it adds the shared load-then-check helper of ADR-011 (`404`, then `403`)" with "it adds the shared load-then-check helper of ADR-011 (`404`, then `403`) in `workspaces/contracts/` (D-02-16)"; replace "Endpoint shape at SPECIFICATION (epic §13.3, proposed `GET /api/v1/projects/:id`)." with "Endpoint `GET /api/v1/projects/:id`, `operationId: getProject`."
- `epic_refs` add `D-02-16`.
