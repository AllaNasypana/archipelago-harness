---
artifact_type: context
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:15:30Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: f7a2f45b7440 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 17d13e09a788 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: a6517287a159 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 17d13e09a788 }
  - { path: docs/architecture/module-map.md, commit: b3add7d8ade7 }
---

# US-03-04-api — Context

## Story in one line

A protected `GET` list of the caller's Goals in the `goals` module, filtered by archive view
(default: non-archived, D14), Goal status, Project and Priority in any combination, ordered
Priority → Name (`uk-x-icu`) → ID in the ADR-013 envelope (default 100 rows, cursor); each item
carries the Goal and its Project's ID, name and archive state, read through the `projects`
contract. Foreign Goals or a foreign `projectId` give an empty list, never `403`. The Goals List
page (US-03-04-web, US-03-05-web) and Project Details (US-03-10-web, D-03-04) read it.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-017

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### D14

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010 — latency

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

#### BR-009 — Goals keep their flags

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### Glossary — Priority, Status (Goal), Archived

> | Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |

> | Status (Goal) | Active or Completed | Archived (separate flag) | S3 §2.1 |

> | Archived | Independent flag on Project or Goal; hides from active views, makes the entity read-only | Completed; Deleted | S2; S3 |

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal Fields — what an item carries

> | ID | Stable unique identifier. |

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |

> | Priority | Required: P1, P2 or P3; **no preselected default** in Create Goal. |

> | Status | `Active` or `Completed`. |

> | Archived | Independent archive flag, separate from status. |

> | Progress | Percentage 0–100; initially 0%. |

#### §2.4 — archived parent

> The child's own status and archive flag are unchanged.

#### §3 — IDs

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### §3.1 Goals List Query Parameters

> | `view` | Archive view: `active`, `archived`, `all`. | `/goals?view=archived` |

> | `status` | Goal status: `active`, `completed`. | `/goals?status=completed` |

> | `projectId` | Filter by Project ID. | `/goals?projectId=123` |

> | `priority` | Priority number: `1`, `2`, `3`. | `/goals?priority=1` |

#### §3.1 Approved behavior

> - URL query parameters are the source of truth for filter state.

> - Invalid or unknown values are handled gracefully without crashing the page.
> - The list is read on the server with the normalized filter state of the URL on every request, so no stale or incorrectly shared result is shown (ADR-019: the Goals List shows every row and is not a TanStack Query list).
> - Default Goals List sorting is **Priority P1 → P2 → P3**, then **Name A–Z** within each priority.

#### §3.1 D14 and the invalid-value policy

> **Approved default (D14):** when `view` is absent the list behaves as `view=active`. **Implementation detail to define:** whether an invalid value is ignored or removed from the URL. These choices must be consistent across UI, API and tests; they are not separate approved product rules.

#### GF-03 steps 2–4

> 2. Show table: Name, Project, Priority, Status, Progress, Actions.
> 3. Default sort Priority P1→P3, then Name A–Z.
> 4. Change Status, Project, Priority and Active/Archived/All filters.

#### GOAL-AC-12

> - **GOAL-AC-12:** Goals List includes Name, Project, Priority, Status, Progress and Actions columns.

#### GOAL-AC-13

> - **GOAL-AC-13:** Default sort is Priority P1→P3 and then Name A–Z.

#### GOAL-AC-14

> - **GOAL-AC-14:** Filters support Status, Project, Priority and archive view, independently and in combination.

#### GOAL-AC-15

> - **GOAL-AC-15:** Filters are encoded in `view`, `status`, `projectId`, `priority` query parameters.

#### GOAL-AC-18

> - **GOAL-AC-18:** Clear filters removes filter parameters; invalid values are handled gracefully.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### §6 — list states the read serves

> | 1 | Goals List | `/goals` | Default table; priority/name sorting. |
> | 2 | Goals List | `/goals?view=active&priority=1` | Filtered via query parameters. |
> | 3 | Goals List | `/goals?view=archived` | Empty state, clear filters action. |

#### §7 — conventions

> Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire format

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as opaque; no ordering or time semantics are promised.

#### Consequences — ID parameters

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — validation

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`, `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator` results into `400 validation_failed` with `fieldErrors` = property → constraint codes in snake_case (`is_email`, `max_length`); nested properties use dot paths.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the caller's Workspace for a `userId` inside the caller's transaction. A use case takes `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or body.

#### Decision — lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another Workspace and never answer `403`.

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-013-pagination.md

#### Decision — request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate parameters defined by the epic.

#### Decision — order

> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id` as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset condition on that tuple, never `OFFSET`.

#### Decision — cursor

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to clients, valid only with the same filters and sort, and carries nothing secret. An undecodable cursor is `400 validation_failed` with `fieldErrors.cursor`.

#### Decision — unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of 100, and the web follows `nextCursor` until it is `null`, so the table shows every row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not change.

### docs/adr/ADR-018-name-ordering.md

#### Decision — collation

> **Option A.** Every list ordered by a name uses the ICU collation `uk-x-icu`, the same for every UI locale.

#### Decision — where

> - **Where.** In `ORDER BY` and in the keyset condition, both as `name COLLATE "uk-x-icu"`; `id` stays the last key (ADR-013). Projects: `priority` ascending, then name, then `id`. The cursor carries the stored name, not `name_key`.

#### Decision — query

> - **Query.** Prisma Client `orderBy` cannot express a collation, so the list query is `$queryRaw` with bound parameters in the module's `infrastructure/` repository, as identity repositories already do.

#### Decision — index

> - **Index.** _(detail)_ None for the MVP (lists of up to 100 rows per Workspace, ADR-013). If a list gets slow, an index on `(workspace_id, priority, name COLLATE "uk-x-icu", id)` is added in that list's epic.

#### Decision — equality is not ordering

> - **Equality is not ordering.** Uniqueness stays `name_key` (ADR-015); two names that differ only in case or apostrophe sort next to each other, and the deterministic `uk-x-icu` collation decides their order; `id` decides only between byte-identical names (corrected at the acceptance of US-02-02-api, 2026-11-26).

#### Consequences — test

> - The list's integration test asserts the order of the `uk-x-icu` row above.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation: Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end (ADR-013 → Unpaged lists).

#### Decision — epic wording

> For a gate list the same intent — no stale or wrongly shared result — is met by reading on every request with the filters of the URL.

### docs/stories/epic-03/decisions.md

#### D-03-04 — Where the Projects pages read their Goals

> - **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects pages get their Goal data from the `goals` module: the Projects List shows a per-Project count from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals list read with that Project and every archive view (US-03-04-api). The web composes both on the server (ADR-019 gate); the `projects` endpoints stay as they are. Endpoint and read-model shape are settled at the stories' SPECIFICATION.

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no Project name or Project state, and a read story adds what its screen needs.

#### D-03-17 — Goal details shape

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract. `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete, Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends D-03-15's "a read story adds what its screen needs".

### docs/stories/epic-02/decisions.md

#### D-02-15 — Projects list filter parameter (precedent)

> - **Decision:** `GET /api/v1/projects` takes the query parameter `status` with the values `active`, `archived`, `all`; an absent `status` means `active` (PRJ-BR-004). An unknown value is `400 validation_failed` with `fieldErrors.status: ["is_in"]`. The web keeps its own rule that an unknown filter in the page URL shows Active (US-02-02-web AC-2) and always sends a known value.

#### D-02-02 — Project state through the contract

> They read the Project's state through the `projects` contract (ADR-011 references); the first EPIC-03 story adds that contract method.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                   | Where                                                                                     | Use                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `goals` module: `GoalsController` (`GET /goals/:id`, `POST /goals`), `GetGoal`, `CreateGoal`                                                                                                                                                                                                                                                           | `apps/api/src/modules/goals/`                                                             | add the list route, use case and repository method here                          |
| `GoalRepository` port (`create`, `findById`), `GoalView`, `GoalDetailsView`                                                                                                                                                                                                                                                                            | `goals/application/goal-repository.ts`                                                    | add a list method; `GoalDetailsView` = D-03-17                                   |
| `PrismaGoalRepository` — raw SQL, `GoalRow` → `toGoalView`, `deadline` via `to_char`, `archived` = `archived_at IS NOT NULL`                                                                                                                                                                                                                           | `goals/infrastructure/prisma-goal-repository.ts`                                          | reuse the row mapping for list rows                                              |
| `GoalResponseDto`, `GoalDetailsResponseDto` (`project: GoalProjectDto`)                                                                                                                                                                                                                                                                                | `goals/presentation/goal.response.dto.ts`                                                 | item DTO candidates (Q4)                                                         |
| `app.goals`: `workspace_id`, `project_id`, `priority smallint 1–3`, `status goal_status (active, completed)`, `archived_at`, `progress smallint 0–100`; only index besides PK: unique `(project_id, name_key)`                                                                                                                                         | `prisma/migrations/20261202215027_add_goals/migration.sql`                                | no schema change expected                                                        |
| `ProjectReferences.summaryOf({ projectId, caller }, tx)` — one `findById` per call, `assertWorkspaceResource`, missing Project → plain `Error` (500); no by-IDs method                                                                                                                                                                                 | `projects/application/project-references.ts`, exported from `projects/contracts/index.ts` | Q2                                                                               |
| `Page<T>`, `pageOf(item, name)`                                                                                                                                                                                                                                                                                                                        | `src/common/page.ts`                                                                      | envelope + OpenAPI schema                                                        |
| `encodeCursor` / `decodeCursor`                                                                                                                                                                                                                                                                                                                        | `src/common/cursor.ts`                                                                    | goals cursor codec                                                               |
| `PRIORITIES`, `priorityToColumn`, `priorityFromColumn`                                                                                                                                                                                                                                                                                                 | `src/common/priority.ts`                                                                  | priority filter ↔ column                                                         |
| Projects list (reference implementation): `ListProjects` (`limit + 1`), `project-cursor.ts` (`[priority 1–3, name, id]`, control-char and UUID checks), `IsProjectCursor` (`invalidCursor`), `ListProjectsQueryDto` (`digitsToNumber`, `@IsIn`), `ProjectPageResponseDto`, `PrismaProjectRepository.list` (expanded-`OR` keyset, `COLLATE "uk-x-icu"`) | `projects/{application,presentation,infrastructure}/`                                     | copy the pattern into `goals`; do not import (only `contracts/` crosses modules) |
| `CallerWorkspace.of(userId, tx)`, `SessionGuard`, `@CurrentPrincipal()`                                                                                                                                                                                                                                                                                | `workspaces/contracts`, `identity/contracts`                                              | Workspace resolution, 401                                                        |

## Answered by the repository

| #   | Question                                                            | Answer                                                                                                                                                                                                                                                                                                                                                                 | Source                                               |
| --- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| R1  | Where does the Workspace come from?                                 | `CallerWorkspace.of(principal.userId, tx)` inside the read's `UnitOfWork.run`; no Workspace ID on the wire                                                                                                                                                                                                                                                             | ADR-011 Resolution; patterns §1, §8                  |
| R2  | A `projectId` filter of another Workspace, or of no Project at all? | Empty result, no contract call and no `404`/`403`: the filter is a list search (`workspace_id` AND `project_id`), not a reference in a request (whose examples are all mutations)                                                                                                                                                                                      | ADR-011 Lists and searches vs References; story AC-5 |
| R3  | Order and keyset?                                                   | `priority` asc (column 1–3), `name COLLATE "uk-x-icu"`, `id`; expanded-`OR` keyset on `limit + 1` rows; `$queryRaw` in `goals/infrastructure/`; the cursor carries the stored name                                                                                                                                                                                     | ADR-013, ADR-018; pattern §10                        |
| R4  | Page size?                                                          | `limit` 1–100, default 100 (epic sets none); the web follows `nextCursor` to the end                                                                                                                                                                                                                                                                                   | ADR-013 Request, Unpaged lists                       |
| R5  | Bad cursor?                                                         | `400 validation_failed`, `fieldErrors.cursor: ["invalid_cursor"]`, via a goals-owned `@IsGoalCursor()` over a goals-owned tuple parser                                                                                                                                                                                                                                 | ADR-013 Cursor; pattern §10                          |
| R6  | Query conversion, repeated key, unknown key?                        | Integers only through the `digitsToNumber` transform; a repeated key arrives as an array and fails; an unknown key → `400` `whitelist_validation`                                                                                                                                                                                                                      | pattern §7                                           |
| R7  | No / expired session?                                               | `401 session_invalid` / `session_expired` from `SessionGuard`                                                                                                                                                                                                                                                                                                          | pattern §8                                           |
| R8  | Index for the list?                                                 | None in the MVP                                                                                                                                                                                                                                                                                                                                                        | ADR-018 Index                                        |
| R9  | `projectId` format?                                                 | UUID (`IsUUID`); a non-UUID is an invalid value (Q1 decides the answer)                                                                                                                                                                                                                                                                                                | epic §3, ADR-005                                     |
| R10 | Logging?                                                            | None needed: a list never answers `403`, so no ADR-011 `warn`                                                                                                                                                                                                                                                                                                          | ADR-011 Logging/Lists                                |
| R11 | Tests the ADRs require                                              | An int/e2e test lists as another Workspace's user and expects an empty result; the list's integration test asserts the `uk-x-icu` order row of ADR-018                                                                                                                                                                                                                 | ADR-011 Tests; ADR-018 Consequences                  |
| R12 | Parameter names on the wire (for SPECIFICATION)                     | Not for the human: the story gives them to SPECIFICATION. Note: the Projects list uses `status` for its archive view (D-02-15), but Goals have their own `status` filter (`active`/`completed`), so the archive view needs another name (epic URL: `view`). Priority: the URL uses `1`–`3`, the API's enum is `P1`–`P3` (D-03-15); the spec picks one and the web maps | story Notes; D-02-15; epic §3.1                      |

## Questions for the human

### Q1 [validation] — blocking

- **Question:** What does the API answer for an invalid filter value (unknown `view` / `status`, `priority` outside the allowed set, a non-UUID `projectId`)?
  - (a) **Recommended:** `400 validation_failed` with `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 did for Projects; the web (US-03-05-web, US-03-10-web) normalizes the URL and always sends a known value, and shows the default for an unknown one.
  - (b) The API ignores an invalid value and treats it as absent (`200`).
- **Why it matters:** epic §3.1 and GOAL-AC-18 leave it as "an implementation detail" that UI, API and tests must share; it fixes the DTO, the e2e tests and binds US-03-05-web and US-03-10-web.
- **Recommended:** (a) — one rule across Projects and Goals; the API stays strict and the "graceful" handling stays on the page (D-02-15).

### Q2 [data] — blocking

- **Question:** How does each item get its Project's name and archive state?
  - (a) **Recommended:** a new `projects` contract method that reads the summaries of many Projects in one query (e.g. `ProjectReferences.summariesOf({ projectIds, caller }, tx)`), called once per page. The story then touches `projects` too and SPECIFICATION raises it to `risk: high` (story Notes).
  - (b) Call the existing `summaryOf` once per item: no change to `projects`, but up to 100 queries per page.
  - A SQL join to `app.projects` from the goals adapter is not an option (D-02-02: Project state is read through the contract; `apps/api/AGENTS.md`).
- **Why it matters:** decides the module scope and risk of the story, the contract, and the query count against NFR-010 (p95 < 300 ms).
- **Recommended:** (a) — one round-trip per page; the contract stays the only way to Project data.

### Q3 [rules] — blocking

- **Question:** Does the default (`active`) archive view show a non-archived Goal whose Project is archived?
  - (a) **Recommended:** yes. The archive view filters only the Goal's own archive flag (epic §3.1 `view` "Archive view"; §2.4 "The child's own status and archive flag are unchanged"; BR-009); the item carries `project.archived`, so the UI can mark it. Project Details of an archived Project (D-03-04, every archive view) then still lists its active Goals.
  - (b) No: `active` also hides Goals whose Project is archived (reading the BRD glossary "Archived … hides from active views" as inherited); `archived` then also lists them.
- **Why it matters:** changes the SQL predicate of every view, the tests of AC-1 and the Project Details section (US-03-10-web).
- **Recommended:** (a) — the sources keep the Goal's flag independent of its Project's.

### Q4 [response] — non-blocking

- **Question:** What is the shape of a list item?
  - (a) **Recommended:** the D-03-17 details shape (D-03-15 Goal plus `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.
  - (b) A slimmer item with only what the table shows (AC-4: ID, Name, Priority, status, archived, progress, Project).
- **Why it matters:** the OpenAPI item schema and the web types; (a) also gives Overdue (US-03-12) its `deadline` without a contract change.
- **Recommended:** (a) — one Goal shape for Details and List; at ≤100 rows the extra fields cost little.

## Needs an ADR

None. Every convention the story uses is Accepted (ADR-005, 006, 008, 011, 012, 013, 018, 019).

## Drift

None. PRD §6 says the same as the BRD and the epic for this read.
