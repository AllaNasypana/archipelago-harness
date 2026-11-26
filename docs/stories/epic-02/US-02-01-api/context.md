---
artifact_type: context
story: US-02-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T12:47:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
feedback:
  - { at: 2026-11-26T12:46:34Z, from: CONTEXT, key: REWORK }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: 0867d14dc03c }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 876a4643c716 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
---

# US-02-01-api — Context

## Story in one line

A protected `POST` that creates an Active Project in the caller's own Workspace. The Workspace is resolved from the session through a new `workspaces` contract method (ADR-011). The Name is stored normalized, and its `name_key` is unique per Workspace through a database index (ADR-015). The response carries `version` 1 (ADR-012). The story also writes the shared stored-name and Description vector sets (ADR-004). It is the first Workspace-owned table.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Priority

> | Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |

#### BR-007

> - **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.
> - **Example:** `Health` then ` health ` → second rejected.
> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.
> - **Rule (cont.):** Names of archived Projects stay reserved.

#### FR-012

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D10

> - **Decision:** D10 — Uniqueness of Project names (per Workspace) and Goal names (per Project) includes archived items. Affects BR-007, BR-008.

#### D29

> - **Decision:** D29 — Inner whitespace is collapsed in the stored name; names equal up to case, Unicode composition (NFC) and apostrophe variant are duplicates. Mechanism: ADR-015. Affects BR-007, BR-008, EPIC-02, EPIC-03.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-001

> | PRJ-BR-001 | A Project belongs to a Workspace and groups Goals. |

#### PRJ-BR-008…011

> | PRJ-BR-008 | Project Name is required, trimmed, and 2–100 characters long after trimming. |
> | PRJ-BR-009 | Project Name is unique within a Workspace, ignoring case and surrounding whitespace; names of Archived Projects remain reserved (D10). Repeated inner spaces are stored as one; names that differ only by case, Unicode composition or apostrophe variant (`'`, `’`, `ʼ`) are duplicates (BRD D29, ADR-015). |
> | PRJ-BR-010 | Description is optional, maximum 1,000 characters. |
> | PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |

#### §2 Priority representation

> **Priority representation:** P1–P3 are the approved UI labels; integer persistence follows the architecture baseline. Mapping and API representations are to be defined in implementation contracts.

#### §3 Lifecycle

> Project lifecycle: **Active ⇄ Archived**. No Delete transition in the MVP.

#### UF-01 step 4

> 4. Client validates; server independently validates Workspace access, field rules and name uniqueness.

#### PRJ-AC-001…005

> - **PRJ-AC-001:** Only an authenticated, authorized Workspace member may create a Project in that Workspace.
> - **PRJ-AC-002:** Name is required, trimmed, and contains 2–100 characters after trimming.
> - **PRJ-AC-003:** Names are unique per Workspace after case-insensitive comparison and trimming; uniqueness is enforced against concurrent requests.
> - **PRJ-AC-004:** Description is optional and at most 1,000 characters.
> - **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.

#### PRJ-AC-007

> - **PRJ-AC-007:** A successful Create yields an Active Project and redirects to Project Details.

#### PRJ-AC-035, 036

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.
> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-AC-038

> - **PRJ-AC-038:** Concurrent create/update operations cannot bypass per-Workspace name uniqueness.

#### PRJ-AC-040

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

#### §8 Create Project (proposed endpoint)

> | Create Project | `POST /api/v1/projects` | Workspace-scoped; validated fields |

#### §8 Client-provided Workspace IDs

> NestJS authorization must not trust client-provided Workspace IDs without server-side verification.

#### §8 Persistence/validation

> - The stored name and its comparison key follow ADR-015: NFC, inner whitespace collapsed, trimmed; key = lower case with apostrophe variants unified, in a `name_key` column with a unique index `(workspace_id, name_key)`; a duplicate is `409 project_name_taken`.
> - Scope the uniqueness key by Workspace; archived names remain reserved (PRJ-BR-009, D10), so the constraint covers Active and Archived Projects alike.
> - This is the first epic with Workspace-owned data. The project-wide conventions it needs are: Workspace resolution and `403` for another Workspace's Project (ADR-011), the stale-write `version` and `409 stale_write` (ADR-012), the list envelope (ADR-013) and the name comparison key (ADR-015) — all Accepted. Goals, Contributions and Weekly Focus reuse them.

#### §11 QA — duplicate name

> | Create `Health`, then ` health ` in same Workspace | Second rejected as duplicate |

#### §11 QA — field validation

> | Name is whitespace only | Required/min-length validation error |
> | Name shorter than 2 or longer than 100 after trim | Validation error |
> | Description exceeds 1,000 characters | Validation error |
> | Create without Priority | Validation error |

#### §11 QA — concurrent create

> | Concurrent create of same normalized Name | At most one succeeds in Workspace |

#### §12 Definition of Done — OpenAPI

> - OpenAPI contracts and generated clients are updated after endpoint approval.

#### §13 item 3

> 3. Exact NestJS REST endpoints, request/response DTOs, pagination and filter parameter names.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location, shape, ownership

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }` — values and a one-line reason only; no error messages or codes (those differ per side).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma: `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — database now

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`, `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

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

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column, read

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
> 2. The apostrophe variants **U+2019** (’), **U+02BC** (ʼ) and _(detail)_ **U+2018** (‘), **U+0060** (`) are replaced by **U+0027** ('), so `Здоров'я`, `Здоров’я` and `Здоровʼя` are one name.
>
> The key is never shown and never returned by the API.

#### Decision — database

> - `projects.name_key` with a unique index on `(workspace_id, name_key)`; `goals.name_key` with a unique index on `(project_id, name_key)`. The index covers archived rows (D10). The key column is written by the application in the same statement as the name.
> - The use case does not check-then-insert: it writes, and a unique violation on that index is the domain error `409 project_name_taken` / `409 goal_name_taken` (ADR-008) with `fieldErrors.name`. This is what makes the rule hold under concurrency (PRJ-AC-038, GOAL-AC-41).

#### Decision — code and tests

> - One pure function pair (`normalizeName`, `nameKey`) in `apps/api/src/common/`, used by both modules; neither module has its own variant.
> - The web form mirrors only the stored-name normalization and the length rule (Zod). It never computes the key and never decides that a name is a duplicate: it shows the `409` from the server.
> - Shared vectors (ADR-004) cover the stored name and its length: inner whitespace, tabs, NFC and decomposed forms, Cyrillic, boundaries 2 and 100 after normalization. Key equality — case, the apostrophe variants, `Health` / ` health ` — is tested in the api.

### docs/adr/ADR-016-idempotent-mutations.md

#### §2 Creates with a natural key

> A repeated Project or Goal create is `409 …_name_taken` (ADR-015); the client re-reads the list.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `projects` module | `src/modules/projects/*/.gitkeep` only; no `ProjectsModule` in `app.module.ts` | create the module and register it |
| `workspaces` contract | `src/modules/workspaces/contracts/index.ts` exports only `PersonalWorkspaces.createPersonal(userId, tx)`; port `WorkspaceRepository`, adapter `PrismaWorkspaceRepository` | add the "Workspace of `userId` in `tx`" method here (ADR-011) |
| `Workspace`, `Membership` models | `prisma/schema.prisma`; `memberships` `@@unique([userId])`, FK `ON DELETE RESTRICT` | one Workspace per user; the resolution reads `memberships` |
| `SessionGuard`, `@CurrentPrincipal()` | `modules/identity/contracts` | protect the endpoint (pattern §8) |
| `MinUtf16Length`, `MaxUtf16Length` | `src/common/utf16-length.ts` | length bounds (pattern §7) |
| `NoControlCharacters` and `stringRule` | `identity/presentation/account-field.validators.ts`, re-exported by the identity contracts | the Full Name precedent for `\p{Cc}`; see Q3 |
| `provide()` | `src/common/provide.ts` | provider wiring, as `WorkspacesModule` does |
| `ApiErrorException(status, code, fieldErrors?)` | `src/common/api-error.ts` | map `ProjectNameTakenError` in `presentation/` |
| Unique-violation detection under `@prisma/adapter-pg` | `isEmailNormalizedConflict` in `identity/infrastructure/prisma-account-repository.ts`: P2002 with the constraint in `meta.driverAdapterError.cause` | copy the technique for `(workspace_id, name_key)`; do not import identity infrastructure |
| `VectorSet`, `fullNameVectors` | `packages/shared/src/validation-vectors/{sign-in,full-name}.ts`, `index.ts` | the shape and header-comment style; re-export the new sets from `index.ts` |
| e2e/int support | `test/support/e2e-app.ts`, `identity-fixtures.ts` (`cleanIdentity`, `createUser`), `registration-fixtures.ts` (`workspacesOf`) | `cleanIdentity()` deletes workspaces. A `projects.workspace_id` FK with `RESTRICT` makes it fail unless projects are deleted first |
| OpenAPI | `pnpm --filter @archipelago/api openapi:generate`; `test/openapi.e2e-spec.ts` | commit `openapi.json` and the generated client (pattern §7) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Answer without a session? | `401 session_invalid` / `session_expired` from `SessionGuard`, before any write | pattern §8, PRJ-AC-035 |
| R2 | What if the body carries `workspaceId`? | `400 validation_failed` (`forbidNonWhitelisted`); the Workspace comes only from the principal | pattern §7, ADR-011 Resolution |
| R3 | Is the length checked on raw or stored input? | On the stored (normalized) Name, in UTF-16 units; whitespace-only becomes `""` and fails `min_length` | ADR-015 stored name, BR-007 D29 |
| R4 | Should the API pre-check for duplicates? | No. Insert, then map the unique violation to `409 project_name_taken` with `fieldErrors.name`; the race loser gets the same answer | ADR-015 database, ADR-012 Uniqueness |
| R5 | A repeated create after a timeout? | `409 project_name_taken`; no request key | ADR-016 §2 |
| R6 | Does create take `version`? | No. The row starts at `version` 1 (column default) and the response includes it | ADR-012 Column/Read |
| R7 | `403` for create? | Not applicable: nothing is loaded by ID. The Workspace is always the caller's own | ADR-011 |
| R8 | Workspace without a membership row? | Cannot happen: registration creates both atomically and `memberships.user_id` is unique. Treat it as an invariant breach → `500 internal_error` | BR-001, schema; human may veto |
| R9 | Goal data (count, list) in the response? | None. Goals do not exist yet; D-02-01 (OPEN, web only) says the api stories return no Goal data | decisions.md D-02-01 |
| R10 | Archived-name reservation tested here? | No archive transition exists yet. The index covers every row, and US-02-05-api tests reservation | story notes, D10 |
| R11 | Does an EPIC-02 decision bind this story? | No `DECIDED` entry names US-02-01-api or `projects` create | decisions.md |
| R12 | Log a `409`/`400`? | No. 4xx are not logged; a Project name is never logged | pattern §7, AGENTS.md §7 |

## Questions for the human

### Q1 [data] — Priority on the wire and in the database (blocking)

- **Question:** Is Priority `"P1" | "P2" | "P3"` on the wire, or an integer 1–3? Is it stored as `smallint` 1–3 (with a `CHECK`) or as a PostgreSQL enum?
- **Why it matters:** The epic §2 note defers this to implementation contracts. It fixes the DTO, the OpenAPI enum, the validation code for an unknown value, the column type, the US-02-02-api sort ("priority ascending", ADR-018) and the Goal priority of EPIC-03.
- **Recommended:** `"P1" | "P2" | "P3"` string enum on the wire (`IsIn`, code `is_in`; the UI labels, no mapping in the web). Store `smallint NOT NULL CHECK (priority BETWEEN 1 AND 3)` with mapping in the adapter, as the epic's "integer persistence" says. Ascending order is then P1→P3. Goals reuse it.

### Q2 [validation] — Description normalization (blocking)

- **Question:** Is Description trimmed or normalized? Are `""`, whitespace-only and `null` the same as absent? Is it stored as `NULL` or `""`? Are line breaks allowed? Is the 1,000 bound counted on the raw or the trimmed text?
- **Why it matters:** PRJ-BR-010 says only "optional, maximum 1,000". The shared Description vector set (ADR-004) and the web form mirror whatever is chosen.
- **Recommended:** Trim the ends only (no NFC, no inner collapse; line breaks kept, it is free text). `""` or whitespace-only after trim is stored as `NULL`; `null` and absent are accepted. Count ≤1,000 UTF-16 units on the trimmed text. The response returns `description: string | null`.

### Q3 [validation] — Control characters in Name

- **Question:** After ADR-015 normalization (`\s` → space), may a Name still contain other `\p{Cc}` characters (NUL, DEL, U+0085 NEL)?
- **Why it matters:** ADR-015 is silent. Full Name rejects `\p{Cc}` (`NoControlCharacters`, code `control_characters`). Such a name would be stored and shown.
- **Recommended:** Reject `\p{Cc}` on the stored Name with `control_characters`, reusing the identity validator through its contract or a `common/` copy (plan decides). Add these cases to the shared reject vectors.

### Q4 [validation] — Shape of the stored-name vector set

- **Question:** ADR-004's shape is `{ value, note }`. The web must mirror the normalization, not only accept/reject. May accept vectors carry the expected stored form?
- **Why it matters:** Without an expected value, the api and the web can accept the same inputs but store different strings, for example decomposed vs NFC.
- **Recommended:** Add an optional `stored` field to the accept entries of the stored-name set only, which is a small extension of the ADR-004 shape. Name the set for the rule, not for Projects (e.g. `storedNameVectors`, BR-007 D29 / ADR-015), and the second set `descriptionVectors` (PRJ-BR-010).

### Q5 [data] — Archive-state column

- **Question:** Archive state as `archived_at timestamptz NULL` or as a boolean?
- **Why it matters:** The story creates the column now, so Edit/Archive add none.
- **Recommended:** `archived_at timestamptz(3) NULL` (ADR-006), matching ADR-012/016's `WHERE … AND archived_at IS NULL`, plus `created_at` / `updated_at` audit defaults `now()`.

### Q6 [response] — Status and response body

- **Question:** What are the success status and the fields?
- **Why it matters:** OpenAPI and the generated client that US-02-01-web consumes. FR-012 needs the `id` for `/projects/[id]`.
- **Recommended:** `201` with `{ id, name (stored form), description: string | null, priority, status: 'active' | 'archived', version, createdAt }`. No `Location` header and no `name_key`. The 409 body is `{ code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }`.

### Q7 [scope] — ADR-011 helper placement

- **Question:** ADR-011 Consequences say the first EPIC-02 api story adds the contract method **and** the load-then-check helper. Create loads nothing by ID. Does the helper wait for US-02-03-api (first read by ID)?
- **Why it matters:** A helper without a use case is speculative (AGENTS.md §5; `apps/api/AGENTS.md`: a shared abstraction needs two use cases).
- **Recommended:** Yes. This story adds only the `workspaces` contract method; US-02-03-api adds the helper.

## Needs an ADR

None. Priority representation (Q1) is left to implementation contracts by the epic (§2, §13.3). It is not a project-wide convention without a decision.

## Feedback addressed

| REWORK item | Change |
| --- | --- |
| EPIC-02 PRJ-BR-001, 008…011 | Split: PRJ-BR-001 and PRJ-BR-008…011 are separate passages (not adjacent rows in the source) |
| EPIC-02 PRJ-AC-001…005, 007 | Split: PRJ-AC-001…005 and PRJ-AC-007 (PRJ-AC-006 lies between) |
| EPIC-02 PRJ-AC-035, 036, 038, 040 | Split into 035–036, 038, 040 |
| EPIC-02 §11 QA (create) | Split into duplicate name, field validation, concurrent create (non-adjacent rows) |
| ADR-006 instants / database now | Split into two passages (other bullets lie between) |
| ADR-008 status / OpenAPI | Split into two passages |
| ADR-012 column, read / uniqueness | Split into Column+Read and Uniqueness races |

Wording unchanged; every passage is now one contiguous span of its source.

## Drift

- `EPIC-02 PRJ-BR-008 / PRJ-AC-002 / PRJ-AC-003 vs BR-007 (D29)`: the epic says "trimmed" and "case-insensitive". The BRD wins: inner whitespace collapsed, NFC, apostrophe variants equal, length counted on the stored name. PRJ-BR-009 and §8 already follow the BRD.
- `ADR-011 Consequences vs backlog placement`: see Q7.
