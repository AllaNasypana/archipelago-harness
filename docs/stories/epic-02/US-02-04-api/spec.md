---
artifact_type: specification
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T10:50:05Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/clarification.md, version: 1 }
---

# US-02-04-api — Edit a Project

## Summary

A signed-in user edits the Name, Description and Priority of an Active Project of their own
Workspace with `PATCH /api/v1/projects/:id`. The body is the full set of fields plus the `version`
the client read; the write is conditional on that `version` (ADR-012), so a stale edit is
`409 stale_write` and an edit of an Archived Project is `409 project_archived`. Only the Project's
own row changes (D-02-03, D-02-04).

## Acceptance criteria

- **AC-1** Given my Active Project and its current `version`, when I send `name`, `priority`,
  `version` and optionally `description` with any of them changed, then `200` returns the stored
  values with the same `id` and `createdAt` and `version` + 1. An edit whose values equal the
  stored ones also succeeds and increments `version`. Only the Project row changes.
  _(FR-014, PRJ-AC-016, PRJ-AC-018, PRJ-BR-007, PRJ-BR-019, PRJ-AC-021, PRJ-AC-041, D-02-03,
  D-02-04, ADR-012, C1, C3)_
- **AC-2** Given an edit, then the Create field rules apply: stored-name normalization (ADR-015),
  2–100, control characters (D-02-08), Description ≤ 1,000 trimmed and `NULL` when blank
  (D-02-07, D-02-12), Priority `P1|P2|P3` (D-02-06); a violation is `400 validation_failed` with
  the same `fieldErrors` as Create. A Name whose key belongs to another Project of the Workspace
  (Archived included, also under concurrent requests) is `409 project_name_taken` with
  `fieldErrors.name`; renaming to the Project's own key (case or apostrophe) succeeds. Unknown
  body keys (`workspaceId`, `id`, `status`) are `400 whitelist_validation`.
  _(PRJ-AC-017, PRJ-AC-038, PRJ-BR-008…011, BR-007, ADR-015, NFR-003)_
- **AC-3** Given a `version` that is not current, then `409 stale_write` (no `fieldErrors`) and
  nothing changes, also when the Name would be taken. A `version` that is absent, not an integer or
  outside 1…2147483647 is `400 validation_failed` (`fieldErrors.version`: `is_int`, `min`, `max`).
  _(NFR-003, PRJ-AC-040, ADR-012, ADR-016 §1, C4)_
- **AC-4** Given an Archived Project, when I send an edit with any `version`, then
  `409 project_archived` (no `fieldErrors`) wins over `stale_write` and nothing changes, whatever
  the client showed. _(FR-014, BR-009, PRJ-AC-020, PRJ-AC-037, PRJ-BR-015, UF-03 step 6, D-02-02,
  D-02-17, ADR-016 §4)_
- **AC-5** Given a Project of another Workspace `403 forbidden`, for an unknown ID
  `404 project_not_found`, a malformed `:id` `400 validation_failed` (`fieldErrors.id`:
  `is_uuid`), no valid session `401`; nothing changes. _(NFR-002, PRJ-AC-035, PRJ-AC-036, ADR-011,
  ADR-005, ADR-011 Tests)_

## Out of scope

- Priority history, recommendations, Weekly Plan versions (PRJ-BR-019; EPIC-06; D-02-03, D-02-04).
- Archive and Restore (US-02-05-api); the edit form (US-02-04-web).
- A `projects` module contract for other modules (R13, EPIC-03); no schema change, no migration.
- An outbox event or email (none needed).

## Design — api

### Endpoints

| Method / path                | Auth           | Success | operationId     |
| ---------------------------- | -------------- | ------- | --------------- |
| `PATCH /api/v1/projects/:id` | `SessionGuard` | `200`   | `updateProject` |

Added to `ProjectsController` (`presentation/projects.controller.ts`) with `@ApiBearerAuth`,
`@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`, `@ApiForbiddenResponse`,
`@ApiNotFoundResponse`, `@ApiConflictResponse` (all `ApiErrorBody`; codes in the descriptions as on
`getProject` and `createProject`). `:id` uses `ProjectIdParamDto`. The OpenAPI document and
`packages/api-client` are regenerated (`openapi:generate`) and committed; `openapi.e2e-spec.ts`
stays green.

### Request DTO — `UpdateProjectRequestDto`

`extends CreateProjectRequestDto`: `name`, `description`, `priority` keep Create's validators and
`@Transform`s, so the rules are shared, not forked (PRJ-AC-017, C1). Adds:

| Field     | Type    | Rules                                                                                                                                                                                           |
| --------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version` | integer | required; `@IsInt()` → `is_int`, `@Min(1)` → `min`, `@Max(2147483647)` → `max`; JSON number only (no implicit conversion); `@ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })` |

`name`, `priority`, `version` required; `description` optional (absent, `null`, blank → `NULL`).
No new vector set: the Edit DTO test iterates `storedNameVectors` and `descriptionVectors`
(`@archipelago/shared/validation-vectors`, ADR-004, D-02-09) as Create's does; `version` is not
mirrored by a web rule beyond `int` and has no vector set.

### Response DTO

`ProjectResponseDto` (D-02-10): `id`, `name` (stored form), `description | null`, `priority`,
`status`, `version` (new value), `createdAt`. `name_key` never returned. No new type.

### Errors (ADR-008 format; none logged except the helper's `403` warn)

| Status | Code                                  | When                                                                                                      | `fieldErrors`                |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------- |
| 400    | `validation_failed`                   | body or `:id` fails validation, an unknown body key gives `whitelist_validation` on it (AC-2, AC-3, AC-5) | per field                    |
| 401    | `session_invalid` / `session_expired` | no valid session (`SessionGuard`)                                                                         | none                         |
| 403    | `forbidden`                           | Project of another Workspace (ADR-011 helper; warn log)                                                   | none                         |
| 404    | `project_not_found`                   | no Project with this ID                                                                                   | none                         |
| 409    | `project_name_taken`                  | unique violation on `(workspace_id, name_key)`                                                            | `name: [project_name_taken]` |
| 409    | `stale_write`                         | `version` not current, Project Active (ADR-012 Refusal)                                                   | none                         |
| 409    | `project_archived`                    | Project Archived, whatever `version` (D-02-17)                                                            | none                         |

Order: `SessionGuard` (401) → validation pipe (400) → handler. A request is refused at the first
failing step; `401` precedes `400` (api-patterns pattern 07).

### Authorization

Any signed-in user, only for Projects of the caller's Workspace: `CallerWorkspace.of(userId, tx)`
(no Workspace ID from the request) then `findById` then `assertWorkspaceResource({ resourceType:
'project', … })` — `404` for no row, `403` + warn for another Workspace's — inside the write's
Unit of Work and before any change (ADR-011). The controller maps `WorkspaceResourceNotFoundError`
→ `404 project_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`, as `getProject` does.

### Use case — `application/update-project.ts`, `UpdateProject`

`execute({ userId, projectId, name, description, priority, version }): Promise<ProjectView>`,
constructor `(UnitOfWork, CallerWorkspace, ProjectRepository)`; one `unitOfWork.run`:

1. `CallerWorkspace.of`, `projects.findById`, `assertWorkspaceResource` (above).
2. `projects.update({ id, version, name, nameKey: nameKey(name), description, priority }, tx)`. A
   view → return it.
3. `null` (zero rows) → `projects.findById` again in the same transaction: Archived →
   `ProjectArchivedError`; otherwise (and for a row that vanished, which cannot happen — no Delete,
   BR-009) `ProjectStaleWriteError`.

No pre-check of the Name or the status before the write: the conditional statement and the unique
index decide (ADR-012, ADR-015). When the `version` does not match, no row is written, so no unique
check runs and the stale/archived branch answers (R6). A thrown domain error rolls the transaction
back.

### Domain rules

Owned by module `projects`; no cross-module call, no workflow (module map).

| Rule                                                       | Where                                                                  |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| Only an Active Project is edited (BR-009, PRJ-BR-015)      | `archived_at IS NULL` in the conditional write; `ProjectArchivedError` |
| A stale write is refused (NFR-003, ADR-012)                | `version = $v` in the write; `ProjectStaleWriteError`                  |
| Unique name key per Workspace, Archived included (ADR-015) | unique index; `ProjectNameTakenError` (existing)                       |
| Archived wins over stale (D-02-17)                         | the re-read in step 3                                                  |

New in `domain/errors.ts` (as `ProjectNameTakenError`, no HTTP types): `ProjectArchivedError`,
`ProjectStaleWriteError`. Mapped in the controller with `ApiErrorException(409, 'project_archived')`
and `ApiErrorException(409, 'stale_write')` (no `fieldErrors`); `ProjectNameTakenError` as on Create.

### Persistence

No Prisma schema change and no migration: `projects.version`, `archived_at`, `updated_at`, `name`,
`name_key`, `description`, `priority` and the unique `projects_workspace_id_name_key_key` exist.

Port `ProjectRepository` gains:

`update(change: { id; version; name; nameKey; description: string | null; priority }, tx): Promise<ProjectView | null>`
— one conditional statement in `tx`: `UPDATE … SET name, name_key, description, priority,
updated_at, version = version + 1 WHERE id = $1 AND version = $2 AND archived_at IS NULL`
(ADR-012 Write); `name` and `name_key` are written in the same statement (ADR-015). Zero rows →
`null`; otherwise the updated row mapped with `toProjectView`. A unique violation on the name key
is mapped with the existing `isNameKeyConflict` → `ProjectNameTakenError`; any other error is
rethrown. `updated_at` must change (Prisma `updateMany`/`update` sets `@updatedAt`; a raw `UPDATE`
sets it explicitly), `priority` goes through `priorityToColumn`. The statement touches only
`app.projects`; no other table is read or written (D-02-03).

Verification at the adapter level (int tests, pattern 03): current version → new `version`, other
columns as sent, `updated_at` advanced; stale version → `null` and row unchanged; archived row with
the current and with a stale version → `null`; name key of another Project (also an Archived one)
→ `ProjectNameTakenError` and row unchanged; own key with changed case/apostrophe → success; two
concurrent edits to one free Name → exactly one succeeds; two concurrent edits with the same
`version` → one `200`, one `stale_write`.

### Side effects

None: no outbox event, no email (AGENTS.md §3.10 not triggered).

### Shared vectors

No new set. Name rule (PRJ-BR-008, PRJ-BR-009, D-02-08, D-02-09): `storedNameVectors`; Description
rule (PRJ-BR-010, D-02-07, D-02-12): `descriptionVectors`; both exist from US-02-01-api and the Edit
DTO test iterates every accept entry (asserting `stored`) and every reject entry. Priority and
`version` carry no vector set (closed enum; integer bound in the DTO test).

### Logging

No new log call. The `403` warn is written by `assertWorkspaceResource`
(`resourceType`, `resourceId`; pattern 06). Name, Description and request body are never logged
(AGENTS.md §7).

## Open points

- Where the project-wide `stale_write` error lives for later Goal/Plan edits is left to Goal
  stories; here it is `ProjectStaleWriteError` in `projects/domain` (module map: nothing shared in
  `common/` without need). Plan may decide otherwise if a second module needs it now (none does).
- The unchanged save increments `version` and `updated_at` (C3); the web may disable it in the UI.
- At HUMAN_ACCEPTANCE, promote to a topic section of `apps/api/docs/patterns/` and drop the ADR-012
  row from api-patterns §4: the conditional write, `stale_write`, the archived re-read and the
  `version` bound 1…2147483647 (clarification Q5; context R12).
- ADR-008 lists `422` for a business-rule refusal; ADR-012 and ADR-016 §4 name `409` for a
  transition not allowed from the current state, and AC-4 says `409` (context Drift): `409` here.
