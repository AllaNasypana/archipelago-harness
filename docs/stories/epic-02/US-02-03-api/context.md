---
artifact_type: context
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:43:51Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 87e5bbca0aca }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 87e5bbca0aca }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
---

# US-02-03-api — Context

## Story in one line

A signed-in user reads one Project of their own Workspace by its UUID (Active or Archived, in the
D-02-10 shape, without Goals); the story adds the project-wide ADR-011 load-then-check helper
(`404 project_not_found`, then `403 forbidden` with one `warn` log) that every later read or write
of a Workspace resource by ID reuses, and keeps the public API free of any Delete operation.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-002 — Workspace isolation

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### BR-009 — Project lifecycle

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### §3.2 — Out of scope

> - Deleting Projects or Goals; moving a Goal between Projects; moving a Contribution to another Goal — S2 §1; S3 §1.2; S4 §1.

#### FR-012 — Create Project (the `/projects/[id]` landing this read serves)

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

FR-012 and FR-013 (cited by the story) define Create and List; neither states the read by ID. The
read is bound by the epic ACs below, not by an FR. This is not a conflict.

#### §4 — Actors (User)

> | User (Workspace Owner) | Registered individual; owns exactly one personal Workspace via an internal OWNER Membership | Plan weeks, log time, track progress, reflect | Full access to own Workspace data only; no access to any other Workspace (S1 REG-03; S2 PRJ-AC-036) |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-005

> | PRJ-BR-005 | Project Details shows Project information and associated Goals, without an additional Activity tab. |

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### §3 — Operation matrix (rows that bind the read)

> | View Project and Goals | Allowed | Allowed (read-only) |

> | Delete | Not supported | Not supported |

#### §4 — `[id]`

> `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments.

#### UF-02 step 4

> 4. Open a Project at `/projects/[id]`; show its details and all associated Goals with their own statuses.

#### UF-05 step 1

> 1. Open Archived filter or direct authorized `/projects/[id]` URL.

#### PRJ-AC-013

> - **PRJ-AC-013:** Project Details displays Project information and associated Goals, without an Activity tab or fabricated aggregate progress.

#### PRJ-AC-014

> - **PRJ-AC-014:** An authorized user can view Archived Project Details read-only.

#### PRJ-AC-035

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-AC-039

> - **PRJ-AC-039:** Delete Project is unavailable in MVP UI and public API.

#### §8 — Proposed API capability (Get)

> | Get Project Details | `GET /api/v1/projects/:id` | Includes or separately fetches associated Goals |

> These paths are **proposals**, not approved implementation contracts. The public Next.js routes in Section 4 are approved. NestJS authorization must not trust client-provided Workspace IDs without server-side verification.

#### §8 — Conventions of the epic

> - This is the first epic with Workspace-owned data. The project-wide conventions it needs are: Workspace resolution and `403` for another Workspace's Project (ADR-011), the stale-write `version` and `409 stale_write` (ADR-012), the list envelope (ADR-013) and the name comparison key (ADR-015) — all Accepted. Goals, Contributions and Weekly Focus reuse them.

#### §9 — IDOR

> - Prevent insecure direct object reference (IDOR) access to Projects and Goals across Workspaces.

> - Provide safe, non-sensitive API errors and log operational failures without exposing session tokens or secrets.

#### §11 — QA scenario

> | Access another Workspace's Project ID | Denied |

#### §12 — Definition of Done

> - No Project Delete action or endpoint is exposed.

> - OpenAPI contracts and generated clients are updated after endpoint approval.

#### §13.3 — Open implementation decision

> 3. Exact NestJS REST endpoints, request/response DTOs, pagination and filter parameter names.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — A single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and the codes cannot differ between modules. A write uses the same load-then-check inside its transaction before it changes anything.

#### Decision — References in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

#### Decision — Logging

> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource type and ID (ADR-007); it is a signal of a bug or of probing.

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

#### Consequences — helper

> - A `403` confirms that an ID exists. IDs are UUIDv7 (ADR-005), not enumerable, so the exposure is small; it is accepted with this decision. If the owner later prefers `404`, only the shared helper changes.

> - EPIC-02's first api story adds the `workspaces` contract method and the helper; later modules reuse both. api-patterns §4 drops "workspace scoping" and gains a section at that story's acceptance.

> - Roles inside a Workspace (post-MVP) add a permission check next to the ownership check, in the same helper.

### docs/adr/ADR-008-api-error-format.md

#### Decision — body

> No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its meaning.

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — Mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

#### Consequences — tests

> - e2e tests assert status and `code` (and `fieldErrors` keys), never message text.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire format

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as opaque; no ordering or time semantics are promised.

#### Consequences — UUID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-007-logging-format.md

#### Decision — Message

> - **Message:** a short constant description (`outbox event delivery failed`), never interpolated with data. Data goes in fields.

#### Decision — Allowed fields

> - **Allowed fields:** `level`, `timestamp` (ADR-006 format), `context` (class or module), `message`, and an allowlist of non-sensitive identifiers and facts: entity IDs (`userId`, `workspaceId`, `eventId`, ADR-005), `requestId`, `eventType`, `attempt`, `durationMs`, `status`, and an error class / code. A new field name is added to the allowlist by the story that needs it, in api-patterns.

#### Decision — Never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens, email addresses, names, email bodies, Reflection text, request bodies.

#### Decision — Levels and capture test

> - **Levels:** `error` (needs attention: a terminal failure), `warn` (recovered or retried failure), `log` (lifecycle events), `debug` / `verbose` off in production.

> - Each story that logs sensitive-adjacent data has a test that captures the output and asserts the forbidden values do not appear.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — Instants (`createdAt` on the wire)

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

### docs/stories/epic-02/decisions.md

#### D-02-01 — no Goal data from the api

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data. EPIC-03 replaces both with real data.

#### D-02-02 — no `projects` contract in EPIC-02

> They read the Project's state through the `projects` contract (ADR-011 references); the first EPIC-03 story adds that contract method. EPIC-02 publishes none (no consumer yet).

#### D-02-06 — Priority representation

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response, OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter.

#### D-02-10 — Project response shape

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header); a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and restore endpoints return the same shape.

#### D-02-11 — helper placement

> - **Decision:** US-02-01-api adds only the `workspaces` contract method that returns the caller's Workspace for a `userId` inside the caller's transaction. The load-then-check helper (`403` for another Workspace's Project, ADR-011 Consequences) is added by US-02-03-api together with its first use case, a read by ID.

## Existing code

| What                                                                                                                                                        | Where                                                                                                     | Use                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectsController` (`GET /projects` `listProjects`, `POST /projects` `createProject`), `SessionGuard`, `@CurrentPrincipal()`                              | `apps/api/src/modules/projects/presentation/projects.controller.ts`                                       | add the read route here; same guard, `@ApiBearerAuth()`, `@ApiUnauthorizedResponse` text and `ApiErrorBody` pattern                                                         |
| `ProjectResponseDto.from(view)` — the D-02-10 shape                                                                                                         | `.../projects/presentation/project.response.dto.ts`                                                       | reuse as the `200` body; do not add fields                                                                                                                                  |
| `ProjectRepository` port (`create`, `list`), `ProjectView` (no `workspaceId`)                                                                               | `.../projects/application/project-repository.ts`                                                          | add a load by ID; the owner `workspaceId` is needed for the check but must not reach `ProjectView` or the response                                                          |
| `PrismaProjectRepository`, row mapping, priority column mapping                                                                                             | `.../projects/infrastructure/prisma-project-repository.ts`, `prisma-project-row.ts`, `priority-column.ts` | reuse the row → `ProjectView` mapping (`status` from `archived_at`, priority `1..3` → `P1..P3`)                                                                             |
| `ListProjects` use case — short `UnitOfWork.run`, `CallerWorkspace.of(userId, tx)`                                                                          | `.../projects/application/list-projects.ts`                                                               | model for the read use case (pattern 01: reads go through a short `UnitOfWork.run`; pattern 08: `CallerWorkspace`)                                                          |
| `CallerWorkspace.of`, `MembershipMissingError` (→ `500`)                                                                                                    | `apps/api/src/modules/workspaces/contracts/index.ts`, `application/caller-workspace.ts`                   | the ADR-011 resolution contract (US-02-01-api); the helper is the second half of ADR-011                                                                                    |
| `ProjectsModule` providers via `provide(UseCase, [deps])`                                                                                                   | `.../projects/projects.module.ts`, `src/common/provide.ts`                                                | register the new use case the same way                                                                                                                                      |
| `ProjectNameTakenError` — the module's only domain error                                                                                                    | `.../projects/domain/errors.ts`                                                                           | `project_not_found` (and the `403`) are new                                                                                                                                 |
| `ApiErrorException(status, code, fieldErrors?, headers?)`, `ApiErrorBody`, `ApiExceptionFilter`                                                             | `apps/api/src/common/api-error.ts`, `api-exception.filter.ts`                                             | map to `403 forbidden` / `404 project_not_found`; filter knows no module and does not log 4xx (pattern 07)                                                                  |
| `createValidationPipe()` (explicit options, snake_case codes)                                                                                               | `apps/api/src/common/validation-pipe.ts`                                                                  | a path-parameter DTO with `IsUUID` gives `400 validation_failed` + `fieldErrors.id: ['is_uuid']`; nothing in `src` uses `IsUUID`/`ParseUUIDPipe` yet                        |
| `JsonLogger`; log calls are `logger.warn('<constant>', { …ids })` in presentation/application                                                               | `src/infrastructure/logging/json-logger.ts`; e.g. `identity/presentation/auth.controller.ts`              | the `403` warn follows this form (pattern 06)                                                                                                                               |
| e2e app with `JsonLogger` installed; `captureLogs()`; `project-fixtures.ts`, `projects-test-module.ts`, identity fixtures                                   | `apps/api/test/support/e2e-app.ts`, `log-capture.ts`, `project-fixtures.ts`                               | `createE2eApp` already calls `.setLogger(new JsonLogger())`, so `warn` lines are capturable in e2e; two users = two Workspaces                                              |
| `test/openapi.e2e-spec.ts` (drift check), `projects-list.e2e-spec.ts` (other-Workspace list test, AC-4)                                                     | `apps/api/test/`                                                                                          | AC-5: assert the `/api/v1/projects/{id}` path has no `delete` (and no other Project path has one); ADR-011's "lists … empty result" half is already covered by US-02-02-api |
| `Project` Prisma model (`id`, `workspace_id`, `name`, `name_key`, `description`, `priority smallint`, `version`, `archived_at`, `created_at`, `updated_at`) | `apps/api/prisma/schema.prisma`                                                                           | no schema change needed for a read by primary key                                                                                                                           |
| Generated client                                                                                                                                            | `packages/api-client/openapi.json`, `src/generated` via `pnpm --filter @archipelago/api openapi:generate` | the new operation is committed with the regenerated client (pattern 07)                                                                                                     |

No `dependency_spec` (story `depends_on: null`).

## Answered by the repository

| #   | Question                                                         | Answer                                                                                                                                                                                                        | Source                                       |
| --- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| R1  | Response shape and status?                                       | `200` with the D-02-10 shape (`id`, stored `name`, `description` or `null`, `priority` `P1..P3`, `status` `active`/`archived`, `version`, `createdAt` ISO UTC); no `name_key`, no `workspaceId`, no Goal data | D-02-10, D-02-06, D-02-01, ADR-012, ADR-006  |
| R2  | Is an Archived Project readable?                                 | Yes, with `status: "archived"`; the load must not filter on `archived_at`                                                                                                                                     | PRJ-AC-014, §3 matrix, UF-05                 |
| R3  | Order of the checks?                                             | Load by ID; no row → `404 project_not_found`; row of another Workspace → `403 forbidden` with body `{ code }` only; else return                                                                               | ADR-011 single resource, ADR-008             |
| R4  | No session and a non-UUID ID together?                           | `401` — Nest guards run before pipes; `401 session_expired` past a lifetime limit, `session_invalid` otherwise                                                                                                | pattern 08, PRJ-AC-035                       |
| R5  | Which Workspace is "mine"?                                       | `CallerWorkspace.of(principal.userId, tx)` inside the read's Unit of Work; no Workspace ID from the request                                                                                                   | ADR-011 Resolution, pattern 08               |
| R6  | Does the read need a transaction?                                | A short `UnitOfWork.run` like `ListProjects`; no lock                                                                                                                                                         | pattern 01                                   |
| R7  | What does `DELETE /api/v1/projects/:id` answer?                  | No such route: framework `404 route_not_found`; OpenAPI has no `delete` operation under any Project path                                                                                                      | PRJ-AC-039, PRJ-BR-006, pattern 07, §12 DoD  |
| R8  | Does this story publish a `projects` contract for other modules? | No — the helper is used by the Project use case; EPIC-03 adds the `projects` contract method                                                                                                                  | D-02-02, D-02-11                             |
| R9  | Can e2e capture the `warn` line?                                 | Yes: `createE2eApp` installs `JsonLogger`; use `captureLogs()` after compile                                                                                                                                  | `test/support/e2e-app.ts`, pattern 03        |
| R10 | Which UUIDs does `IsUUID()` accept by default?                   | Installed `class-validator` 0.15.1 / `validator` 13.15.35: default `'all'` = versions 1–8, nil and max, case-insensitive                                                                                      | `node_modules/validator/lib/isUUID.js`       |
| R11 | Which ADR-011 tests are due here?                                | Read as a user of another Workspace → `403` (e2e or int). Mutations of a foreign Project are tested by US-02-04/05-api; the empty list by US-02-02-api                                                        | ADR-011 Tests                                |
| R12 | Promotion due at this story's acceptance?                        | api-patterns §4 "Workspace scoping" row → a topic section (resolution already in pattern 08, plus the helper); any new log field names added to the allowlist in pattern 06                                   | ADR-011 Consequences, ADR-007 Allowed fields |

## Questions for the human

### Q1 [authz] — Where the shared load-then-check helper lives, and its form — blocking

- **Question:** ADR-011 requires "one shared application helper used by every module's use cases";
  D-02-11 adds it here with one use case. `apps/api/AGENTS.md` says `common/` is "not a place for
  shared business logic" and that new shared abstractions need two concrete use cases, and ADR-011
  Consequences puts future role checks "in the same helper". Where does it live?
  - (a) `workspaces/contracts/` — an application service or pure function exported next to
    `CallerWorkspace` (e.g. `assertInWorkspace({ resourceType, resourceId, ownerWorkspaceId }, caller)`),
    throwing two errors also exported there; every module already depends on `workspaces`
    (module map).
  - (b) `src/common/` — a pure technical function with no module knowledge.
- **Why it matters:** the plan's file list, the import direction for `goals`, `contributions`…, who
  maps the two errors to HTTP (each module's presentation vs one generic mapping) and where the
  `warn` is written.
- **Recommended:** (a). Workspace ownership is the `workspaces` module's concern (it already
  publishes the resolution half), the roles extension lands there, and it avoids business logic
  in `common/`. The helper takes the loaded owner `workspaceId` (or `null` for no row) and the
  caller's `workspaceId`; it throws a not-found error carrying the resource type (→
  `404 <resource>_not_found`) or a forbidden error (→ `403 forbidden`). The `projects`
  presentation maps both with `ApiErrorException`, like `ProjectNameTakenError`; the filter stays
  module-free.

### Q2 [nfr] — The `403` warn line: where, message and fields — blocking

- **Question:** ADR-011 asks for one `warn` "with `userId` and the resource type and ID"; ADR-007
  lists entity IDs as allowed and says a new field name is added by the story that needs it.
  Which message and fields, and who writes it?
- **Why it matters:** the AC-3 log test asserts exact fields; a new field name is a promotion to
  pattern 06; logging in each module's controller could drift between modules.
- **Recommended:** written once by the helper (Q1), so every module logs alike: message
  `workspace resource access refused`, fields `{ userId, resourceType: 'project', resourceId }`.
  `resourceType` (closed, code-defined set) and `resourceId` (an entity ID, ADR-005) are added to
  the allowlist in pattern 06 at acceptance. Not logged: the owner's `workspaceId`, the caller's
  `workspaceId`, the Project name or description (ADR-007 "names"); the capture test asserts the
  name and the owner Workspace ID are absent. `404` is not logged (pattern 07: 4xx are not
  logged).

### Q3 [validation] — Path parameter rule for a non-UUID ID

- **Question:** ADR-005 says IDs are validated with `IsUUID`; which versions and what error shape?
- **Why it matters:** fixes the e2e vectors for AC-4 and sets the precedent for every `:id` route.
- **Recommended:** a path DTO `{ id }` with `@IsUUID()` at its default (`'all'`, R10) through the
  global pipe: `400 validation_failed`, `fieldErrors.id: ['is_uuid']`. Any version is accepted
  (IDs are opaque to clients, ADR-005), so a well-formed v4 or nil UUID that matches no row is
  `404 project_not_found`. Uppercase is accepted (`IsUUID` is case-insensitive and PostgreSQL
  `uuid` compares case-insensitively); the response always carries the stored lowercase `id`.
  Not `ParseUUIDPipe` (its error shape bypasses `fieldErrors`).

### Q4 [response] — Endpoint path and operationId

- **Question:** Epic §8 proposes `GET /api/v1/projects/:id`; §13.3 leaves names open.
- **Why it matters:** the generated client name the web story (US-02-03-web) calls.
- **Recommended:** `GET /api/v1/projects/:id`, `operationId: 'getProject'`, `200`
  `ProjectResponseDto`, errors `400`, `401`, `403`, `404` each with `ApiErrorBody` and its codes
  in the description (ADR-008 OpenAPI).

## Needs an ADR

None. Workspace scoping (ADR-011), IDs (ADR-005), errors (ADR-008), logging (ADR-007) and the
response `version` (ADR-012) are Accepted.

## Drift

- `ADR-011 Consequences` ("EPIC-02's first api story adds … the helper") vs `D-02-11` — the later
  owner decision moves the helper to this story; the ADR's rule is unchanged.
- `apps/api/docs/api-patterns.md` §4 still lists ADR-011 as "not implemented yet", while pattern
  08 already records `CallerWorkspace` (US-02-01-api). This story completes ADR-011; its
  acceptance is where the row becomes a topic section (R12).
- Story `brd_refs` FR-012, FR-013 describe Create and List; the read is bound by PRJ-AC-013/014/
  035/036/039 and NFR-002 (see Sources). The Goals part of PRJ-AC-013/014 moves to EPIC-03
  (D-02-01).
