---
artifact_type: context
story: US-03-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-02T21:06:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: f7a2f45b7440 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: e29255cee646 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: e29255cee646 }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
---

# US-03-01-api — Context

## Story in one line

Create the `goals` module with its table and one endpoint that creates an Active, unarchived, 0%
Goal (Name, optional Description, Priority, optional Deadline, `version` 1) under an Active
Project of the caller's Workspace, with the name unique per Project by the ADR-015 key, and add
the first `projects` contract method that `goals` uses to resolve and check the parent Project.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-007 (cont., D29) — referenced by BR-008

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

#### BR-009

> Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals;

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal Fields

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |
> | Name | Required; trim leading/trailing whitespace; 2–100 characters after trim. |
> | Description | Optional; maximum 1,000 characters. |
> | Priority | Required: P1, P2 or P3; **no preselected default** in Create Goal. |
> | Deadline | Optional calendar date; past, present and future dates allowed. |
> | Status | `Active` or `Completed`. |
> | Archived | Independent archive flag, separate from status. |
> | Progress | Percentage 0–100; initially 0%. |

#### §2.1 Name uniqueness

> **Name uniqueness:** A Goal's normalized name must be unique **within its Project**, ignoring case and leading/trailing whitespace; names of Archived Goals remain reserved (D10). Identical names in different Projects are allowed. The server must enforce this under concurrent requests, not only through frontend validation. The stored form and the comparison key are those of Project names (BRD BR-007, D29; ADR-015): repeated inner spaces stored as one; case, Unicode composition and apostrophe variant ignored; unique index `(project_id, name_key)`; a duplicate is `409 goal_name_taken`.

#### §2.2 item 1

> 1. New Goals are `Active`, not archived, with 0% progress.

#### §2.4 Project Inheritance

> - A Goal cannot be created under an archived Project.

#### §3 Navigation — IDs

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### GOAL-AC-01

> - **GOAL-AC-01:** Authorized users can create a Goal in an eligible Active Project within their Workspace.

#### GOAL-AC-02

> - **GOAL-AC-02:** Name is required and trimmed; normalized length is 2–100 characters.

#### GOAL-AC-03

> - **GOAL-AC-03:** Goal Name is unique per Project, ignoring case and leading/trailing whitespace, including under concurrent requests.

#### GOAL-AC-04

> - **GOAL-AC-04:** Description is optional and limited to 1,000 characters.

#### GOAL-AC-05

> - **GOAL-AC-05:** Priority must be explicitly selected from P1, P2, P3; no default selection is made on Create.

#### GOAL-AC-06

> - **GOAL-AC-06:** Deadline is optional and accepts past, current and future dates.

#### GOAL-AC-07

> - **GOAL-AC-07:** New Goal is Active, unarchived, with 0% progress.

#### GOAL-AC-09

> - **GOAL-AC-09:** Project is immutable after Goal creation.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### GOAL-AC-40

> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.

#### GOAL-AC-41

> - **GOAL-AC-41:** Duplicate submissions and concurrent name collisions do not create duplicate Goals.

#### GOAL-AC-44

> - **GOAL-AC-44:** Invalid `projectId` in Create URL never bypasses Project eligibility or Workspace authorization.

#### §7 Architecture — persistence

> - **PostgreSQL/Prisma:** persistence and concurrency-safe Goal name uniqueness scoped to Project.

#### §7 Architecture — lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

#### §7 Architecture — conventions

> Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

#### §7 Architecture — engineering choices

> This document intentionally does **not** prescribe endpoint names, database indexes, domain event names or the exact internal Progress Event implementation; those are engineering design decisions unless separately approved.

### docs/stories/epic-03/decisions.md

#### D-03-05 — lifecycle history starts later

> the Goal lifecycle history starts recording with US-03-07-api (Archive, Restore) and US-03-08-api (Complete, Reopen);

### docs/stories/epic-02/decisions.md

#### D-02-02 — the `projects` contract method

> They read the Project's state through the `projects` contract (ADR-011 references); the first EPIC-03 story adds that contract method. EPIC-02 publishes none (no consumer yet).

#### D-02-06 — Priority representation

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response, OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter. Ascending order by the stored value is P1 → P3. The web uses the API values as-is and maps them only to labels.

#### D-02-07 — Project Description normalization (subject of D-03-06)

> - **Decision:** Description is trimmed at both ends only (no NFC, no inner collapse; line breaks and inner text kept as typed). Empty or whitespace-only after trim, `null` and absent are all stored as `NULL`. The ≤1,000 bound (PRJ-BR-010) is counted in UTF-16 units on the trimmed text. Responses carry `description: string | null`.

#### D-02-08 — Control characters in stored names

> - **Decision:** After ADR-015 normalization (whitespace matched by `\s` becomes a space), a stored name that still contains a `\p{Cc}` character (e.g. NUL, DEL, U+0085) is rejected with `400 validation_failed`, code `control_characters` on `name` — the Full Name precedent. The rule belongs to the stored-name rule, so Goal names (EPIC-03) follow it, and its cases are in the shared stored-name reject vectors.

#### D-02-09 — Vectors carry the stored form

> Accept entries of a normalizing rule's vector set may carry an optional `stored` field, the expected stored string; the api and the web tests both assert it. Used by `storedNameVectors` (BR-007 D29 / ADR-015; named for the rule, Goal names reuse it)

#### D-02-10 — Project response shape (precedent)

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version, createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header); a duplicate is `409 project_name_taken` with `fieldErrors.name`.

#### D-02-12 — Control characters in Description (subject of D-03-06)

> - **Decision:** After the D-02-07 trim, a Description that contains a `\p{Cc}` character other than tab (U+0009), line feed (U+000A) or carriage return (U+000D) — e.g. NUL, DEL, U+0085 — is rejected with `400 validation_failed`, code `control_characters` on `description` (the code of D-02-08). Nothing is stripped.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location, shape, ownership

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }` — values and a one-line reason only; no error messages or codes (those differ per side). An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma: `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

#### Decision — wire form

> - On the wire and in logs an ID is the canonical lowercase hyphenated string.

#### Consequences — UUID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`).

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens, email addresses, names, email bodies, Reflection text, request bodies.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL` with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress Event, a plan version, a Reflection), not only the root of an aggregate. A child's `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by Workspace start with `workspace_id`.

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column and read

> - **Column.** A resource the user edits and that an epic protects against stale writes has `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, the Weekly Plan of a week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and progress.
> - **Read.** Every response DTO of such a resource includes `version`.

#### Decision — uniqueness races

> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index decides, and the loser gets the resource's `409 …_name_taken` code.

### docs/adr/ADR-015-unique-name-comparison.md

#### Decision — stored name

> The name is normalized once, at the server boundary, before validation, and stored in that form:
>
> 1. Unicode normalization **NFC**.
> 2. Every run of whitespace is replaced by one space (U+0020), then the ends are trimmed — so `Health  Plan` is stored as `Health Plan`. _(detail)_ Whitespace is what JavaScript `\s` matches; tabs and line breaks therefore become a space.
> 3. The length rule of the epic (2–100) is checked on the result, in UTF-16 units like every other length bound (api-patterns §7).
>
> Nothing else is changed: letter case, punctuation and the apostrophe the user typed are kept.

#### Decision — comparison key

> 1. `toLowerCase()` — locale-independent, the same function as for the email (D-01-15).

#### Decision — comparison key, apostrophes

> are replaced by **U+0027** ('), so `Здоров'я`, `Здоров’я` and `Здоровʼя` are one name.

#### Decision — key never returned

> The key is never shown and never returned by the API.

#### Decision — database

> - `projects.name_key` with a unique index on `(workspace_id, name_key)`; `goals.name_key` with a unique index on `(project_id, name_key)`. The index covers archived rows (D10). The key column is written by the application in the same statement as the name.
> - The use case does not check-then-insert: it writes, and a unique violation on that index is the domain error `409 project_name_taken` / `409 goal_name_taken` (ADR-008) with `fieldErrors.name`. This is what makes the rule hold under concurrency (PRJ-AC-038, GOAL-AC-41).

#### Decision — one function pair

> - One pure function pair (`normalizeName`, `nameKey`) in `apps/api/src/common/`, used by both modules; neither module has its own variant.

#### Decision — shared vectors

> - Shared vectors (ADR-004) cover the stored name and its length: inner whitespace, tabs, NFC and decomposed forms, Cyrillic, boundaries 2 and 100 after normalization.

### docs/adr/ADR-016-idempotent-mutations.md

#### §2 Creates with a natural key

> A repeated Project or Goal create is `409 …_name_taken` (ADR-015); the client re-reads the list.

## Existing code

`goals` may import only `common/` and other modules' `contracts/` (root §3.6, api AGENTS Backend
rules). Items marked **not importable** live in another module's `domain/` or `presentation/`.

- `goals` skeleton (only `.gitkeep` in the five layer dirs) — `apps/api/src/modules/goals/`: Fill it; add `GoalsModule` to `src/app.module.ts`
- `projects/contracts/` (only `.gitkeep`) — `apps/api/src/modules/projects/contracts/`: Home of the new contract method (D-02-02); export from an `index.ts` like `workspaces/contracts`
- `ProjectRepository.findById(id, tx)` → `{ workspaceId, project } | null` — `projects/application/project-repository.ts`, Prisma adapter: By ID, no Workspace/archive filter: basis for the contract method; concurrency of the read is Q2
- `CallerWorkspace.of(userId, tx)`, `assertWorkspaceResource`, errors — `workspaces/contracts/index.ts`: Resolve Workspace; check the referenced Project with `resourceType: 'project'` (already a member; no new member needed)
- `normalizeName`, `nameKey` — `apps/api/src/common/name.ts`: Reuse (ADR-015); never a goals variant
- `MinUtf16Length`, `MaxUtf16Length` — `apps/api/src/common/utf16-length.ts`: Name 2–100, Description ≤1,000 (pattern 07)
- `NoControlCharacters` — `identity/contracts`: Name rule D-02-08 — the projects DTO already imports it from there
- `NoControlCharactersExceptTabAndLineBreaks` — `projects/presentation/project-field.validators.ts` — **not importable**: Needed if D-03-06 (a): move to `common/` (now two uses, api AGENTS `common/` rule) or a goals copy — a plan decision
- `trimToNull` (private const) — `projects/presentation/create-project.request.dto.ts` — **not importable**: Same as above
- `PRIORITIES`, `Priority` — `projects/domain/priority.ts` — **not importable**: Goal Priority has the same values (D-02-06): move to `common/` or a goals copy — a plan decision
- `priority-column.ts` (P1↔1 mapping) — `projects/infrastructure/` — **not importable**: Same mapping needed in the goals adapter
- `ApiErrorException`, `ApiErrorBody` — `apps/api/src/common/api-error.ts`: Map domain errors in `goals/presentation/`
- P2002 → `ProjectNameTakenError` (constraint in `meta.driverAdapterError.cause.constraint`) — `projects/infrastructure/prisma-project-repository.ts`: Same technique for `goal_name_taken` (pattern 06)
- `ProjectsController` create (`@Post()`, 201, 409 with `fieldErrors.name`) — `projects/presentation/projects.controller.ts`: Shape precedent for the Goal create endpoint and its OpenAPI decorators
- `Project` model (`version`, `archivedAt`, `nameKey`, `@@unique([workspaceId, nameKey])`) — `apps/api/prisma/schema.prisma`: Precedent for `Goal`; FK `goals.project_id → projects.id` is a cross-module FK allowed by pattern 06 (schema-only back-relation)
- `storedNameVectors`, `descriptionVectors` (with `stored`) — `packages/shared/src/validation-vectors/`: Name reuses `storedNameVectors`; Description per D-03-06
- `test/projects-create.e2e-spec.ts`, `create-project.int-spec.ts` — `apps/api/test/`, `projects/application/`: Test precedent: e2e status/code, int concurrency of the unique name, cross-Workspace `403`
- OpenAPI drift test — `apps/api/test/openapi.e2e-spec.ts`: The new endpoint regenerates `packages/api-client` (pattern 07)

## Answered by the repository

| #   | Question                                              | Answer                                                                                                                                                                                                                                                                 | Source                                   |
| --- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| R1  | Priority on the wire and in the database?             | `"P1"\|"P2"\|"P3"`, `is_in`; stored `smallint` 1–3 with `CHECK`, mapped in the adapter                                                                                                                                                                                 | D-02-06 (Affects: EPIC-03 Goal priority) |
| R2  | Name normalization, bounds, control characters?       | `normalizeName` in `@Transform`, then `NoControlCharacters`, 2–100 UTF-16 units; vectors `storedNameVectors`                                                                                                                                                           | ADR-015, D-02-08, D-02-09, pattern 06/07 |
| R3  | Duplicate name: pre-check or index?                   | Insert `name` + `name_key`; P2002 on `(project_id, name_key)` → `409 goal_name_taken` + `fieldErrors.name`; archived Goals count; a repeat create is the same `409`; key equality (case, apostrophe variants, surrounding spaces) is tested in the api, not by vectors | ADR-015 Database, ADR-016 §2, D10        |
| R4  | Workspace of the new Goal?                            | From `CallerWorkspace.of(principal.userId, tx)`; the table carries `workspace_id` FK to `workspaces`                                                                                                                                                                   | ADR-011 Resolution, Ownership column     |
| R5  | A `workspaceId`, `status`, `progress` … in the body?  | The global pipe's `forbidNonWhitelisted` answers `400 validation_failed`; nothing is created. AC-5 "whatever the request contains" holds                                                                                                                               | pattern 07                               |
| R6  | `projectId` checks and codes?                         | Not a UUID → `400` (`IsUUID`); no row → `404 project_not_found`; another Workspace → `403 forbidden` with one `warn` from the helper; the contract is called with the caller's `workspaceId`                                                                           | ADR-005, ADR-011 References, pattern 08  |
| R7  | Composite FK `(project_id, workspace_id)`?            | No: ADR-011 requires it only inside one module, and it would need a unique on `projects(id, workspace_id)` — a change to an existing table the story excludes. The use case guarantees it                                                                              | ADR-011 Ownership column, story Notes    |
| R8  | `version` on the Goal?                                | Column `version integer NOT NULL DEFAULT 1`, returned in the response; one `version` for metadata, status, archive flag, progress                                                                                                                                      | ADR-012 Column, Read                     |
| R9  | Lifecycle history row at creation?                    | None: no transition exists; history starts with US-03-07-api. `created_at` (timestamptz) is kept, BR-014 needs Goal creation time later                                                                                                                                | D-03-05, epic §7, ADR-006                |
| R10 | Does a Deadline need "today" / the `weeks` module?    | No: past, today and future are all valid, so no comparison with today                                                                                                                                                                                                  | GOAL-AC-06, BR-008                       |
| R11 | Deadline storage and wire format?                     | PostgreSQL `date`, `YYYY-MM-DD` string in code and on the wire, never a `Date`                                                                                                                                                                                         | ADR-006 Calendar dates                   |
| R12 | `Location` header on `201`?                           | None (Project precedent)                                                                                                                                                                                                                                               | D-02-10                                  |
| R13 | Error body?                                           | `{ code, fieldErrors? }`, one `ApiError` OpenAPI schema with the codes the endpoint returns                                                                                                                                                                            | ADR-008, pattern 07                      |
| R14 | No session?                                           | `SessionGuard`: `401 session_invalid` / `session_expired`                                                                                                                                                                                                              | pattern 08                               |
| R15 | Cross-Workspace test?                                 | Int or e2e test: create with another Workspace's `projectId` → `403`, nothing created                                                                                                                                                                                  | ADR-011 Tests                            |
| R16 | Logging?                                              | Only the helper's `warn` on `403`; never names, descriptions or the body                                                                                                                                                                                               | ADR-007, pattern 08                      |
| R17 | Name length "after trim" (epic) vs stored form (BRD)? | Counted on the stored form (collapsed inner whitespace) — see Drift                                                                                                                                                                                                    | BR-008 → BR-007 D29                      |

## Questions for the human

### Q1 [validation] — blocking — Goal Description rule (D-03-06, OPEN)

- **Question:** BR-008 says only "Description ≤1,000". Does the Goal Description follow the
  Project rules D-02-07 (trim ends only, empty/blank/`null`/absent → `NULL`, ≤1,000 UTF-16 units
  after trim) and D-02-12 (`\p{Cc}` except tab, LF, CR → `control_characters`)?
- **Why it matters:** DTO transform and validators, the vector set (reuse `descriptionVectors`
  or a new set), and US-03-06-api / the two web stories.
- **Recommended:** (a) yes, the same rules and the shared `descriptionVectors` set; Goals and
  Projects behave alike, and the existing vectors already prove both sides.

### Q2 [concurrency] — blocking — Archive Project racing Create Goal

- **Question:** Under READ COMMITTED (pattern 01) the Goal insert's foreign key takes only a
  KEY SHARE lock on the Project row, and Archive Project's `UPDATE … SET archived_at` takes
  NO KEY UPDATE; they do not conflict. A create that read the Project as Active can therefore
  commit a Goal under a Project archived a moment earlier, which BR-009 ("blocks new Goals"),
  §2.4 and GOAL-AC-40 forbid. How is the race closed?
  - (a) The `projects` contract method reads the Project row `FOR SHARE` inside the Goal's
    Unit of Work; a concurrent Archive waits for the Goal to commit (and archives a Project that
    now has the Goal), or the create waits for the Archive and then sees it archived →
    `409 project_archived`.
  - (b) Accept the window (milliseconds, one user per Workspace) and document it.
- **Why it matters:** the contract's signature and adapter query, and an int test that proves
  the order.
- **Recommended:** (a) — NFR-003 asks for integrity under concurrency; the lock is one clause
  and costs nothing at this scale.

### Q3 [errors] — blocking — Order of the refusals

- **Question:** A request can fail several ways at once. Proposed order: `400 validation_failed`
  (all field errors, `projectId` included) → `404 project_not_found` / `403 forbidden` →
  `409 project_archived` (no `fieldErrors`) → `409 goal_name_taken` (the insert). A taken name
  under an archived Project is therefore `project_archived`, and no insert is tried.
- **Why it matters:** fixes the e2e expectations and the use-case flow; the web maps
  `project_archived` to a form-level error and `goal_name_taken` to the Name field.
- **Recommended:** this order — the refusals of the parent come before any write (ADR-011 load
  then check), and the unique index decides only a write that may happen.

### Q4 [response] — blocking — The Goal response shape

- **Question:** D-02-10's `status: "active"|"archived"` does not fit a Goal, whose status and
  archive flag are independent (§2.1). Proposed shape, the one every later Goal endpoint returns:
  `{ id, projectId, name (stored), description: string | null, priority: "P1"|"P2"|"P3",
status: "active"|"completed", archived: boolean, progress: integer 0–100,
deadline: "YYYY-MM-DD" | null, version, createdAt }`; `name_key` never returned; no Project
  name or Project state (the read stories add what their screens need).
- **Why it matters:** OpenAPI, the generated client and every web story of the epic.
- **Recommended:** the shape above; `archived` as a boolean keeps the two dimensions apart, and
  `projectId` lets Create navigate and the Details read compose the parent.

### Q5 [data] — Columns for later states created now

- **Question:** Create the Goal table now with every column of §2.1: `status` (active/completed,
  default active), `archived_at timestamptz NULL` (as Projects), `progress smallint NOT NULL
DEFAULT 0 CHECK (0–100)`, `deadline date NULL`, `version`, `created_at`, `updated_at`?
- **Why it matters:** later stories (edit, archive, complete) then add no migration to this table.
- **Recommended:** yes — the story returns status, archive state and progress, so the columns
  exist from the start; the exact types are settled at SPECIFICATION.

### Q6 [validation] — Deadline format and bounds

- **Question:** The Deadline is "an optional calendar date" with no limit. Proposed: absent or
  `null` → no deadline; otherwise a string matching `YYYY-MM-DD` that is a real Gregorian date
  (`2026-02-30`, `2026-13-01`, `26-01-01`, `2026-1-1`, a time part, `""` → `400`
  `validation_failed` on `deadline`); no range bound beyond the 4-digit year `0001`–`9999`.
  Does the Deadline get a shared vector set (ADR-004), since the web mirrors it (GOAL-AC-11)?
- **Why it matters:** the DTO validator, a possible `deadlineVectors` set the web imports, and
  which inputs reach PostgreSQL `date`.
- **Recommended:** the rule above and a small `deadlineVectors` set (accept: past, today-like,
  far future, leap day `2028-02-29`; reject: `2027-02-29`, `2026-02-30`, `""`, wrong formats,
  `0000-01-01`) — the story leaves the vector decision to SPECIFICATION; answering here saves a
  round.

### Q7 [response] — Endpoint

- **Question:** `POST /api/v1/goals` with `projectId` in the body, or
  `POST /api/v1/projects/:projectId/goals`?
- **Why it matters:** the controller, OpenAPI path and the BFF route; `fieldErrors.projectId` on
  a non-UUID exists only with the body form (story AC-4).
- **Recommended:** `POST /api/v1/goals` with `projectId` in the body — the Goal is a top-level
  resource (`/goals/[id]`, §3), the Create form chooses the Project as a field (GF-01), and the
  `goals` module owns the route.

## Needs an ADR

None. The contract method in `projects/contracts/` and the `goals` module are named by the
module map and D-02-02; every convention the story touches has an Accepted ADR.

## Drift

`EPIC-03 §2.1 Name ("2–100 characters after trim")` and `GOAL-AC-02` vs `BR-008 → BR-007 (D29)`:
the BRD wins — the length is counted on the stored name (NFC, inner whitespace collapsed, ends
trimmed), and case, NFC and the apostrophe variant are ignored in the comparison (ADR-015).
Epic §2.1 Name uniqueness already states the same.

## Mockups (web)

Not applicable (api story).
