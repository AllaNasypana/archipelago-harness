---
artifact_type: context
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T10:44:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: e29255cee646 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: e29255cee646 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: e29255cee646 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
---

# US-02-04-api — Context

## Story in one line

A signed-in user changes the Name, Description and Priority of an Active Project in their own
Workspace. The request carries the `version` the client read. Create's field rules and the
unique name key apply. The story adds the project-wide ADR-012 conditional write and its first
`409 stale_write`. An Archived Project is refused with a `409` of the Project's own code. A
foreign Project is `403` and an unknown one `404`, through the ADR-011 helper inside the write's
transaction. Only the Project's own record changes.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-014 — Edit Project

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### BR-007 — Project fields and uniqueness

> - **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

> - **Rule (cont.):** Names of archived Projects stay reserved.

#### BR-009 — Project lifecycle

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### NFR-002 — Workspace isolation

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003 — Integrity under concurrency

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-007

> | PRJ-BR-007 | Name, Description and Priority of an Active Project can be edited at any time. |

#### PRJ-BR-008

> | PRJ-BR-008 | Project Name is required, trimmed, and 2–100 characters long after trimming. |

#### PRJ-BR-009

> | PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |

#### PRJ-BR-010

> | PRJ-BR-010 | Description is optional, maximum 1,000 characters. |

#### PRJ-BR-011

> | PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### PRJ-BR-019

> | PRJ-BR-019 | Changing Project Priority affects current attention recommendations, but does not rewrite saved Weekly Plan versions. |

#### §3 — Operation matrix, Edit row

> | Edit Name / Description / Priority | Allowed | Blocked until Restore |

#### UF-03 — Edit an Active Project (steps 3, 5, 6)

> 3. Validate the same constraints as creation; submit.

> 5. Changing Priority updates current recommendations but does not rewrite saved plan versions.

> 6. If the Project has become Archived before save, reject the update and show its current state.

#### PRJ-AC-016 … PRJ-AC-018

> - **PRJ-AC-016:** Name, Description and Priority can be edited while Project is Active.

> - **PRJ-AC-017:** Editing applies the same name, description, uniqueness and priority rules as creation.

> - **PRJ-AC-018:** Updating a Project does not change its ID or its Goal associations.

#### PRJ-AC-020, PRJ-AC-021

> - **PRJ-AC-020:** An Archived Project cannot be edited, including by direct API request.

> - **PRJ-AC-021:** Priority changes update current recommendations without rewriting stored Weekly Plan versions.

#### PRJ-AC-035 … PRJ-AC-038

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

> - **PRJ-AC-037:** The backend enforces Archived restrictions regardless of UI state.

> - **PRJ-AC-038:** Concurrent create/update operations cannot bypass per-Workspace name uniqueness.

#### PRJ-AC-040, PRJ-AC-041

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### §8 — Update Project (proposed endpoint)

> | Update Project | `PATCH /api/v1/projects/:id` | Active only |

#### §8 — Stale races

> - Apply optimistic or transactional safeguards to prevent stale edit/archive races.

#### §11 — QA row

> | Attempt API update on Archived Project | Rejected by server |

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location and ownership

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-005-id-strategy.md

#### Decision — ID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> The check is one shared application helper used by every module's use cases, so the order and
> the codes cannot differ between modules. A write uses the same load-then-check inside its
> transaction before it changes anything.

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column, Read, Write

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, the Weekly Plan of a week, the
>   Reflection draft of a week.

> - **Read.** Every response DTO of such a resource includes `version`.

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write).

#### Decision — Refusal, One name

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

> - **One name.** The field is `version` on the wire for every resource.

#### Decision — State transitions (archive bumps `version`)

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`.

#### Decision — Uniqueness

> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
>   decides, and the loser gets the resource's `409 …_name_taken` code.

#### Consequences — first story and promotion

> - EPIC-02's Edit Project story adds the column pattern and the `stale_write` code; later stories
>   reuse both. api-patterns §4 drops "optimistic concurrency" and gains a short section at that
>   story's acceptance; web-patterns §7 gains the `stale_write` handling with the first web story.

### docs/adr/ADR-015-unique-name-comparison.md

#### Stored name

> 1. Unicode normalization **NFC**.
> 2. Every run of whitespace is replaced by one space (U+0020), then the ends are trimmed — so
>    `Health  Plan` is stored as `Health Plan`. _(detail)_ Whitespace is what JavaScript `\s`
>    matches; tabs and line breaks therefore become a space.
> 3. The length rule of the epic (2–100) is checked on the result, in UTF-16 units like every other
>    length bound (api-patterns §7).

#### Database

> - `projects.name_key` with a unique index on `(workspace_id, name_key)`;
>   `goals.name_key` with a unique index on `(project_id, name_key)`. The index covers archived rows
>   (D10). The key column is written by the application in the same statement as the name.

> - The use case does not check-then-insert: it writes, and a unique violation on that index is the
>   domain error `409 project_name_taken` / `409 goal_name_taken` (ADR-008) with
>   `fieldErrors.name`. This is what makes the rule hold under concurrency (PRJ-AC-038, GOAL-AC-41).

> - Renaming to a name whose key equals the row's own key (a change of case or apostrophe) is
>   allowed.

#### Code and tests

> - One pure function pair (`normalizeName`, `nameKey`) in `apps/api/src/common/`, used by both
>   modules; neither module has its own variant.

> - Shared vectors (ADR-004) cover the stored name and its length: inner whitespace, tabs, NFC and
>   decomposed forms, Cyrillic, boundaries 2 and 100 after normalization.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits — `version`

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §4 State transitions — not allowed from the current state

> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.

### docs/stories/epic-02/decisions.md

#### D-02-02 — Archived Project restrictions (this story's part)

> - **Decision:** EPIC-02 delivers the Project's archived state and refuses edits of an Archived
>   Project (US-02-04-api).

#### D-02-03 — Weekly Focus effects

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record.

#### D-02-04 — Historical records

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.

#### D-02-06 — Priority representation

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response,
>   OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority
BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter.

#### D-02-07 — Description normalization

> - **Decision:** Description is trimmed at both ends only (no NFC, no inner collapse; line breaks
>   and inner text kept as typed). Empty or whitespace-only after trim, `null` and absent are all
>   stored as `NULL`. The ≤1,000 bound (PRJ-BR-010) is counted in UTF-16 units on the trimmed text.
>   Responses carry `description: string | null`. Create and Edit apply the same rule; the web form
>   mirrors it through the shared `descriptionVectors` set (ADR-004).

#### D-02-08 — Control characters in stored names

> - **Decision:** After ADR-015 normalization (whitespace matched by `\s` becomes a space), a stored
>   name that still contains a `\p{Cc}` character (e.g. NUL, DEL, U+0085) is rejected with
>   `400 validation_failed`, code `control_characters` on `name` — the Full Name precedent.

#### D-02-09 — Shared vectors carry the stored form

> - **Decision:** Accept entries of a normalizing rule's vector set may carry an optional `stored`
>   field, the expected stored string; the api and the web tests both assert it.

#### D-02-10 — Project response shape

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
createdAt }`; `name_key` is never returned.

> The read, edit, archive and
> restore endpoints return the same shape.

#### D-02-12 — Control characters in Description

> - **Decision:** After the D-02-07 trim, a Description that contains a `\p{Cc}` character other than
>   tab (U+0009), line feed (U+000A) or carriage return (U+000D) — e.g. NUL, DEL, U+0085 — is
>   rejected with `400 validation_failed`, code `control_characters` on `description` (the code of
>   D-02-08). Nothing is stripped. Create and Edit apply it; its cases are in the shared
>   `descriptionVectors` reject entries.

#### D-02-16 — ADR-011 helper

> - **Decision:** The shared helper lives in `workspaces/contracts/`, next to `CallerWorkspace`. It
>   takes the loaded owner `workspaceId` (or `null` when no row exists) and the caller's Workspace,
>   and throws a not-found error carrying the resource type or a forbidden error, both exported from
>   `workspaces/contracts`. Each module's presentation maps them to `404 <resource>_not_found` and
>   `403 forbidden` with `ApiErrorException`; the error filter stays module-free.

## Existing code

| What                                                                                                                                                                                                                                                                                                  | Where                                                                                                                            | Use                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `ProjectsController` (`listProjects`, `getProject`, `createProject`); `SessionGuard`, `@CurrentPrincipal()`; maps `WorkspaceResourceNotFoundError` → `404 project_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`, `ProjectNameTakenError` → `409 project_name_taken` + `fieldErrors.name` | `apps/api/src/modules/projects/presentation/projects.controller.ts`                                                              | add the edit route here with the same guard, `ApiErrorBody` responses and mappings         |
| `ProjectIdParamDto` (`@IsUUID()` → `400 fieldErrors.id: ['is_uuid']`)                                                                                                                                                                                                                                 | `.../projects/presentation/project-id.param.dto.ts`                                                                              | reuse for `:id`                                                                            |
| `CreateProjectRequestDto`: `name` (`normalizeName` in `@Transform`, `NoControlCharacters`, `MinUtf16Length(2)`, `MaxUtf16Length(100)`), `description` (`trimToNull`, `NoControlCharactersExceptTabAndLineBreaks`, `MaxUtf16Length(1000)`), `priority` (`IsIn(PRIORITIES)`)                            | `.../presentation/create-project.request.dto.ts`, `project-field.validators.ts`; `NoControlCharacters` from `identity/contracts` | the Edit DTO applies the same field rules (PRJ-AC-017); share, do not fork                 |
| `ProjectResponseDto.from(view)` (D-02-10 shape)                                                                                                                                                                                                                                                       | `.../presentation/project.response.dto.ts`                                                                                       | the `200` body                                                                             |
| `ProjectRepository` port: `create`, `list`, `findById` (by ID only, no Workspace or archive filter, returns `{ workspaceId, project }`); no update method yet                                                                                                                                         | `.../application/project-repository.ts`                                                                                          | add the conditional update; `findById` serves the load-then-check and the zero-row re-read |
| `PrismaProjectRepository`; `isNameKeyConflict` (P2002 under `@prisma/adapter-pg`) → `ProjectNameTakenError`; `toProjectView`; `priorityToColumn`                                                                                                                                                      | `.../infrastructure/prisma-project-repository.ts`, `prisma-project-row.ts`, `priority-column.ts`                                 | reuse the conflict mapping and row mapping for the update                                  |
| `GetProject` use case: `UnitOfWork.run` → `CallerWorkspace.of` → `findById` → `assertWorkspaceResource({ resourceType: 'project', … })`                                                                                                                                                               | `.../application/get-project.ts`                                                                                                 | model for the edit use case's first half (pattern 08)                                      |
| `CreateProject` (writes `name` and `nameKey(name)` together)                                                                                                                                                                                                                                          | `.../application/create-project.ts`                                                                                              | the update writes `name_key` in the same statement (ADR-015)                               |
| `normalizeName`, `nameKey`                                                                                                                                                                                                                                                                            | `apps/api/src/common/name.ts`                                                                                                    | reuse; no variant                                                                          |
| `assertWorkspaceResource`, errors, `WorkspaceResourceType = 'project'` (writes the `403` warn)                                                                                                                                                                                                        | `apps/api/src/modules/workspaces/contracts/index.ts`                                                                             | reuse inside the write's transaction; no new log call needed                               |
| `Project` model: `version Int @default(1)`, `archivedAt`, `updatedAt @updatedAt`, unique `projects_workspace_id_name_key_key`                                                                                                                                                                         | `apps/api/prisma/schema.prisma`                                                                                                  | no schema change; `updated_at` is set by Prisma client writes, not by a raw `UPDATE`       |
| `storedNameVectors`, `descriptionVectors` (`NormalizedVectorSet`, with `stored`)                                                                                                                                                                                                                      | `packages/shared/src/validation-vectors/stored-name.ts`, `description.ts`                                                        | iterate them in the Edit DTO tests (pattern 03); no new set                                |
| e2e and int support: `createE2eApp`, `log-capture.ts`, `project-fixtures.ts`, `projects-test-module.ts`, identity fixtures; `projects-get.e2e-spec.ts`, `projects-create.e2e-spec.ts`, `openapi.e2e-spec.ts`                                                                                          | `apps/api/test/`, `apps/api/test/support/`                                                                                       | two users = two Workspaces; OpenAPI drift check                                            |
| Generated client                                                                                                                                                                                                                                                                                      | `packages/api-client` via `pnpm --filter @archipelago/api openapi:generate`                                                      | commit the regenerated client with the new operation (pattern 07)                          |

No `dependency_spec` (`depends_on: null`).

## Answered by the repository

| #   | Question                                           | Answer                                                                                                                                                                                  | Source                            |
| --- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| R1  | Response on success?                               | `200` with the D-02-10 shape; `id` and `createdAt` unchanged, `version` +1, stored `name` and `description`                                                                             | D-02-10, ADR-012 Read, PRJ-AC-018 |
| R2  | Order of checks?                                   | Guard → pipe → handler: `401` before `400`; then in one Unit of Work `CallerWorkspace.of`, `findById`, `assertWorkspaceResource` (`404`, then `403` + warn), then the conditional write | pattern 07, 08; ADR-011           |
| R3  | Which Workspace?                                   | `CallerWorkspace.of(principal.userId, tx)`; no Workspace ID from the request; `workspaceId`, `id`, `status` in the body → `400` (`forbidNonWhitelisted`, `whitelist_validation`)        | ADR-011, pattern 07, 08           |
| R4  | Duplicate name, including Archived and concurrent? | Write without a pre-check; the P2002 on `(workspace_id, name_key)` → `409 project_name_taken` + `fieldErrors.name`; the index covers Archived rows                                      | ADR-015 Database, pattern 06      |
| R5  | Rename to own key (case or apostrophe)?            | Allowed: the row's own key does not conflict with itself in the unique index                                                                                                            | ADR-015 Database                  |
| R6  | Stale `version` and a taken name together?         | The `WHERE … version = $v` matches no row, so no unique check fires; the answer is the stale/archived branch                                                                            | ADR-012 Write                     |
| R7  | `version` rules?                                   | Required integer ≥ 1 in the body (`is_int`, `min`); JSON number only (`enableImplicitConversion: false`)                                                                                | ADR-012 Write, pattern 07         |
| R8  | Is the archived refusal `409` or `422`?            | `409` with the Project's own code: ADR-012/016 §4 name `409`, and the story AC-4 says `409`                                                                                             | ADR-016 §4, ADR-012               |
| R9  | Logging?                                           | Only the helper's `403` warn; `409`/`400`/`404` are 4xx and not logged; no name or description in logs                                                                                  | pattern 07, D-02-16, ADR-007      |
| R10 | Goal, plan or history data touched?                | None exists; only the Project row changes (tests assert nothing else)                                                                                                                   | D-02-03, D-02-04, PRJ-AC-021, 041 |
| R11 | ADR-011 test due here?                             | Mutate a foreign Project → `403`, state unchanged (handed over by US-02-03-api review)                                                                                                  | ADR-011 Tests                     |
| R12 | Promotion at acceptance?                           | api-patterns §4 "Optimistic concurrency" row → a short topic section (conditional write, `stale_write`, archived re-read)                                                               | ADR-012 Consequences              |
| R13 | Does this story add a `projects` contract?         | No; EPIC-03 adds it                                                                                                                                                                     | D-02-02                           |

## Questions for the human

### Q1 [errors] — Archived refusal: code and precedence over `stale_write` — blocking

- **Question:** AC-4 leaves the code to SPECIFICATION. ADR-016 §4 says "a `409` with the
  resource's own code", and ADR-012 says archive increments `version`. So an edit from a form
  loaded before the archive arrives with a stale `version` and an archived Project at once. What
  is the code, and which answer wins?
- **Why it matters:** The AC-3 and AC-4 tests and the OpenAPI codes depend on it. So does the
  web conflict message (US-02-04-web AC-4, UF-03 step 6).
- **Recommended:** `409 project_archived`, with no `fieldErrors` and no copy of the state (like
  ADR-012 Refusal). The adapter writes `UPDATE … WHERE id = $1 AND version = $2 AND archived_at
IS NULL`. When zero rows change, the use case re-reads the row in the same Unit of Work. If it
  is Archived, the answer is `project_archived` whatever the `version`. Otherwise it is
  `stale_write`. The archived answer is more specific, and in both cases the web re-reads the
  Project.

### Q2 [validation] — Full body or partial PATCH — blocking

- **Question:** AC-1 says "Name, Description and/or Priority". D-02-07 says absent is stored as
  `NULL` and that "Create and Edit apply the same rule". In a partial PATCH, an absent
  `description` would mean "unchanged", which contradicts D-02-07. Must every field be sent?
- **Why it matters:** It sets the DTO's required fields, the meaning of an absent
  `description`, and the vectors and tests.
- **Recommended:** A full body: `name`, `priority` and `version` required, and `description`
  optional exactly as on Create (absent, `null` or blank → `NULL`). The web form always sends all
  fields. "And/or" then means any field may differ from the stored value.

### Q3 [response] — Method, path, operationId

- **Question:** Epic §8 proposes `PATCH /api/v1/projects/:id`, and §13.3 leaves the names open.
- **Why it matters:** The generated client name that US-02-04-web calls.
- **Recommended:** `PATCH /api/v1/projects/:id`, `operationId: 'updateProject'`, `200`
  `ProjectResponseDto`. Errors are `400`, `401`, `403`, `404` and `409` (`project_name_taken`,
  `stale_write`, Q1's code), each with `ApiErrorBody` and its codes in the description.

### Q4 [concurrency] — An unchanged save

- **Question:** If every value equals the stored one and `version` is current, does the save
  succeed and increment `version`?
- **Why it matters:** One test case, and whether the web can rely on any successful save
  bumping `version`. BR-020's "unchanged save disabled" binds plans, not Projects.
- **Recommended:** Yes. It succeeds and `version` increases by 1: ADR-012's conditional write
  does not compare values. The web may disable an unchanged save as a UI choice.

### Q5 [validation] — Upper bound on `version`

- **Question:** ADR-012 says only "integer ≥ 1", but the column is `integer` (int4). A larger
  JSON number bound in `version = $2` fails in PostgreSQL and becomes `500`.
- **Why it matters:** Untrusted input must not cause a `500` (AGENTS.md §5).
- **Recommended:** `@Max(2147483647)`, which gives `400 validation_failed` with
  `fieldErrors.version: ['max']`.

## Needs an ADR

None. ADR-005, 008, 011, 012, 015 and 016 are Accepted.

## Drift

- `PRD §6.1` ("Priority changes are recorded") vs `PRJ-BR-019` and epic §13.5. The BRD and the
  epic win: no Priority history is kept in EPIC-02, and only the Project record changes
  (D-02-03). The backlog already lists this for the owner.
- `ADR-008` (`422` for a business rule refusing a valid request) vs `ADR-012`/`ADR-016 §4` (`409`
  for a transition not allowed from the current state). The specific, later ADRs win, as does
  story AC-4 (R8).
- `apps/api/docs/api-patterns.md` §4 still lists ADR-012 as "not implemented yet". This story is
  its first implementation (R12).
