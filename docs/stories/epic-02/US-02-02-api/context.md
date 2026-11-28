---
artifact_type: context
story: US-02-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T18:57:16Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: 87e5bbca0aca }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 87e5bbca0aca }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
---

# US-02-02-api — Context

## Story in one line

`GET /api/v1/projects` in the `projects` module: the caller's Projects (Workspace from the session),
filtered Active (default) / Archived / All, in the total order Priority P1→P3, Name (`uk-x-icu`),
`id`, returned in the ADR-013 cursor envelope `{ items, nextCursor }` with default `limit` 100;
the first implementation of ADR-013 (`Page<T>`, cursor codec) and ADR-018 (collated keyset query).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D14 (Q15)

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

#### FR-017 (Goals filter names, for Q1)

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. |

#### PRJ-BR-003

> | PRJ-BR-003 | Default ordering is Priority P1 → P2 → P3, then Name A–Z within each Priority. |

#### PRJ-BR-004

> | PRJ-BR-004 | Projects List provides Active, Archived and All filters; Active is the default when no filter is specified (D14). |

#### UF-02 steps 2–3

> 2. Apply Active / Archived / All filter.
> 3. Default order is Priority P1→P3, then Name A–Z.

#### PRJ-AC-009

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions.

#### PRJ-AC-010

> - **PRJ-AC-010:** Default ordering is Priority P1→P2→P3 and then Name A–Z.

#### PRJ-AC-011

> - **PRJ-AC-011:** Active / Archived / All filters work and Archived Projects remain discoverable.

#### PRJ-AC-035

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### §8 Proposed API capabilities — List

> | List/filter Projects | `GET /api/v1/projects` | Filter and ordering parameters to be defined |

#### §8 Proposals note

> These paths are **proposals**, not approved implementation contracts. The public Next.js routes in Section 4 are approved. NestJS authorization must not trust client-provided Workspace IDs without server-side verification.

#### §13.3

> 3. Exact NestJS REST endpoints, request/response DTOs, pagination and filter parameter names.

### docs/adr/ADR-013-pagination.md

#### Decision — Request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

#### Decision — Response

> - **Response.** One envelope for every list endpoint:

#### Decision — Response type

> type Page<T> = {
> items: T[];
> nextCursor: string | null; // null: no further rows
> };

#### Decision — totalCount

> An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

#### Decision — Order

> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id`
>   as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset
>   condition on that tuple, never `OFFSET`.

#### Decision — Cursor

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.

#### Decision — Unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of
>   100, and the web follows `nextCursor` until it is `null`, so the table shows every row. If a
>   Workspace outgrows this, the list gets a page size in its epic; the API does not change.

#### Consequences — first list story

> - The first list story adds the `Page<T>` schema to OpenAPI and a small cursor codec in
>   `src/common/`; later lists reuse them. api-patterns §4 drops "pagination" and gains a section
>   at that story's acceptance; web-patterns §4 changes "pagination lives in URL search params" in
>   the first web list story.

### docs/adr/ADR-018-name-ordering.md

#### Decision

> **Option A.** Every list ordered by a name uses the ICU collation `uk-x-icu`, the same for every
> UI locale.

#### Decision — Where

> - **Where.** In `ORDER BY` and in the keyset condition, both as `name COLLATE "uk-x-icu"`; `id`
>   stays the last key (ADR-013). Projects: `priority` ascending, then name, then `id`. The cursor
>   carries the stored name, not `name_key`.

#### Decision — Query

> - **Query.** Prisma Client `orderBy` cannot express a collation, so the list query is
>   `$queryRaw` with bound parameters in the module's `infrastructure/` repository, as identity
>   repositories already do. _(detail)_ The column keeps the database default collation: no
>   collation in a migration, no change to `schema.prisma`.

#### Decision — Index

> - **Index.** _(detail)_ None for the MVP (lists of up to 100 rows per Workspace, ADR-013). If a
>   list gets slow, an index on `(workspace_id, priority, name COLLATE "uk-x-icu", id)` is added in
>   that list's epic.

#### Decision — Equality is not ordering

> - **Equality is not ordering.** Uniqueness stays `name_key` (ADR-015); two names that differ
>   only in case or apostrophe sort next to each other and `id` decides their order.

#### Context — expected `uk-x-icu` order

> | `uk-x-icu` | Гра, Ґанок, Енергія, Єдність, Здоров'я, здоров’я, Інвестиції, Їжа, Якість, apple, Apple, Banana |

#### Consequences — ICU

> - PostgreSQL must be built with ICU. The `postgres:18.6-alpine` image is; a change of image is
>   checked against `SELECT 1 FROM pg_collation WHERE collname = 'uk-x-icu'`.

#### Consequences — integration test

> - The list's integration test asserts the order of the `uk-x-icu` row above.

#### Consequences — promotion

> - api-patterns §4 gains a row now and a topic section at the acceptance of US-02-02-api.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — Lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Validation

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire form

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

#### Consequences — UUID validation

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/stories/epic-02/decisions.md

#### D-02-01 — Decision

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

#### D-02-06 — Decision

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response,
>   OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority
BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter. Ascending order
>   by the stored value is P1 → P3. The web uses the API values as-is and maps them only to labels.

#### D-02-10 — Decision

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header);
>   a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and
>   restore endpoints return the same shape.

#### D-02-12 — Source (NUL precedent, for Q2)

> - **Source:** D-02-07 (silent), PRJ-BR-010; spec review F1 (NUL → 500 at insert); human,
>   US-02-01-api CLARIFICATION Q8, 2026-11-26

## Existing code

| What                                                                                                  | Where                                                                                                       | Use                                                                                                      |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `ProjectsModule`, `ProjectsController` (`POST /projects`, `createProject`)                            | `apps/api/src/modules/projects/{projects.module.ts,presentation/projects.controller.ts}`                    | add the `GET` handler and the use-case provider here                                                     |
| `ProjectView`, `ProjectRepository` port (only `create` today)                                         | `projects/application/project-repository.ts`                                                                | reuse `ProjectView` as the item; add the list method to the port                                         |
| `PrismaProjectRepository`                                                                             | `projects/infrastructure/prisma-project-repository.ts`                                                      | add the `$queryRaw` list query (ADR-018)                                                                 |
| `ProjectResponseDto.from(view)` (D-02-10 shape)                                                       | `projects/presentation/project.response.dto.ts`                                                             | reuse as `items[]`                                                                                       |
| `priorityFromColumn` / `priorityToColumn`, `PRIORITIES`                                               | `projects/infrastructure/priority-column.ts`, `projects/domain/priority.ts`                                 | map `smallint` rows and cursor priority                                                                  |
| `projects` table: `workspace_id`, `name`, `priority smallint`, `version`, `archived_at`, `created_at` | `apps/api/prisma/schema.prisma` (`model Project`), migration `20261126132636_add_projects`                  | no schema change (ADR-018 Query)                                                                         |
| `CreateProject` (UoW + `CallerWorkspace.of`)                                                          | `projects/application/create-project.ts`                                                                    | the shape of the new read use case                                                                       |
| `CallerWorkspace.of(userId, tx)`                                                                      | `apps/api/src/modules/workspaces/contracts/index.ts`                                                        | Workspace resolution (ADR-011)                                                                           |
| `SessionGuard`, `@CurrentPrincipal()`                                                                 | `modules/identity/contracts/`                                                                               | `401` (pattern §8)                                                                                       |
| `ApiErrorException`, `ApiErrorBody`, `createValidationPipe()`                                         | `apps/api/src/common/{api-error,validation-pipe}.ts`                                                        | `400 validation_failed` / `fieldErrors`; `enableImplicitConversion: false`, `forbidNonWhitelisted: true` |
| `$queryRaw` precedent with bound parameters                                                           | `modules/identity/infrastructure/prisma-session-repository.ts`                                              | raw-query style                                                                                          |
| e2e/int support: `createE2eApp`, `createUserWithWorkspace`, `projectRowsOf`, `cleanIdentity`          | `apps/api/test/support/{e2e-app,project-fixtures,identity-fixtures}.ts`, `test/projects-create.e2e-spec.ts` | test setup to copy                                                                                       |
| OpenAPI drift check, `openapi:generate`                                                               | `apps/api/test/openapi.e2e-spec.ts`, `packages/api-client/openapi.json`                                     | commit regenerated `openapi.json` + `src/generated` (pattern §7)                                         |
| No `@Query` DTO exists yet (only `@Get()` in `account.controller.ts`)                                 | `apps/api/src/modules/identity/presentation/account.controller.ts`                                          | this story writes the first query DTO                                                                    |

## Answered by the repository

| #   | Question                                             | Answer                                                                                                                                                                     | Source                                 |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| R1  | Is the story still blocked by the name-ordering ADR? | No. ADR-018 is Accepted (2026-11-26); the story Note "BLOCKED at SPECIFICATION" no longer applies.                                                                         | ADR-018 Status; backlog Open questions |
| R2  | Item shape?                                          | The D-02-10 Project shape (`ProjectResponseDto`); `status` states "archived" (AC-2). The story Note's shorter list is a subset of it; D-02-10 wins.                        | D-02-10, ADR-012 Read                  |
| R3  | Goals Count / `totalCount`?                          | Neither: the api returns no Goal data; no count is shown by the epic.                                                                                                      | D-02-01, ADR-013 Response              |
| R4  | Endpoint path?                                       | `GET /api/v1/projects`, same controller as Create.                                                                                                                         | Epic §8 (proposal), pattern §7         |
| R5  | `limit` default and range?                           | Integer 1–100, default 100.                                                                                                                                                | ADR-013 Request, Unpaged lists         |
| R6  | Sort tuple and cursor content?                       | `(priority asc, name COLLATE "uk-x-icu" asc, id asc)`; cursor = base64url of the last item's tuple with the stored name, never `name_key`; keyset `WHERE`, never `OFFSET`. | ADR-013 Order/Cursor, ADR-018 Where    |
| R7  | Does "All" group Active before Archived?             | No: one order for every filter (PRJ-BR-003 names no archive key).                                                                                                          | PRJ-BR-003, ADR-013 Order              |
| R8  | `nextCursor` semantics?                              | `null` exactly when no row follows; so the query reads `limit + 1` rows (a full last page has `nextCursor: null`). Tests cover `limit` rows exactly and `limit + 1`.       | ADR-013 Response                       |
| R9  | Transaction for a read?                              | A short `UnitOfWork.run` with `CallerWorkspace.of(principal.userId, tx)`; missing membership → `500`.                                                                      | pattern §1, §8                         |
| R10 | Other Workspace's rows / `403`?                      | The query filters by `workspace_id`; never `403`; a test lists as another Workspace's user and gets `items: []`.                                                           | ADR-011 Lists, Tests                   |
| R11 | Codec in `src/common/` with one user?                | Yes: ADR-013 places it there; the Accepted ADR overrides `apps/api/AGENTS.md` "two concrete use cases".                                                                    | ADR-013 Consequences                   |
| R12 | ICU available locally and in tests?                  | Yes, `postgres:18.6-alpine` (`infra/docker/docker-compose.yml`); the int test asserts the ADR-018 `uk-x-icu` row order.                                                    | ADR-018 Consequences                   |
| R13 | Query DTO conversion?                                | `enableImplicitConversion: false`: `limit` needs an explicit `@Transform`/`@Type`; `forbidNonWhitelisted` makes an unknown query key `400`.                                | pattern §7, `validation-pipe.ts`       |
| R14 | Shared validation vectors (ADR-004)?                 | None: the web does not mirror the query validation; it maps an unknown URL filter to Active itself (US-02-02-web AC-2).                                                    | AGENTS.md §6, US-02-02-web story       |
| R15 | `401`?                                               | `SessionGuard`: `session_expired` / `session_invalid`, as on Create.                                                                                                       | pattern §8, PRJ-AC-035                 |
| R16 | Logging?                                             | Nothing new; 4xx are not logged; no `403` path in a list.                                                                                                                  | pattern §7, ADR-011                    |
| R17 | Promote at HUMAN_ACCEPTANCE                          | ADR-013 (Page, cursor codec, keyset) and ADR-018 (collated `$queryRaw`) move from api-patterns §4 table into a topic section.                                              | ADR-013, ADR-018 Consequences          |

## Questions for the human

### Q1 [validation] — blocking

- **Question:** What are the filter parameter's name and values, and what does an unknown value
  do? Epic §8 and §13.3 leave the names open; ADR-013 hands filters to the epic.
- **Why it matters:** the OpenAPI contract, the generated client and the BFF call of US-02-02-web.
  The item already has `status: "active"|"archived"` (D-02-10); the Goals list (FR-017) will
  use `view` for archived and `status` for Active/Completed, so `status` here could collide with
  the Goals naming later.
- **Recommended:** `status=active|archived|all`, absent = `active` (PRJ-BR-004, D14), matching
  the item's `status` values; an unknown value is `400 validation_failed` with
  `fieldErrors.status: ["is_in"]` (D-02-06 code). The web keeps its own "unknown → Active" rule
  for the URL (US-02-02-web AC-2). Alternative: `view=active|archived|all`, aligned with FR-017.

### Q2 [errors] — blocking

- **Question:** What counts as an "undecodable" cursor, and which code goes in
  `fieldErrors.cursor`? A cursor that decodes from base64url and parses but holds a non-UUID `id`,
  a priority outside 1–3, a non-string name or a NUL character reaches PostgreSQL as a cast or
  text error → `500 internal_error` (the D-02-12 "NUL → 500 at insert" precedent).
- **Why it matters:** AC-5's `400` vs a `500`; the codec's tests.
- **Recommended:** the codec validates the decoded tuple's whole shape (exactly
  `[priority 1|2|3, name string without \p{Cc}, id UUID]`); anything else — bad base64url, bad
  JSON, wrong shape — is `400 validation_failed` with `fieldErrors.cursor: ["invalid_cursor"]`. An
  empty `cursor=` is the same `400`.

### Q3 [data] — non-blocking

- **Question:** A cursor issued under one filter sent with another: reject or continue?
  ADR-013 says a cursor is "valid only with the same filters and sort" but defines no check.
- **Why it matters:** whether the cursor must encode the filter.
- **Recommended:** the cursor holds only the sort tuple; with another filter it returns the rows
  of that filter after the tuple. No leak is possible (the query is Workspace-filtered), and the
  web restarts from the first page on a filter change (ADR-013 Web).

### Q4 [validation] — non-blocking

- **Question:** `limit` outside 1–100 or not an integer (`0`, `101`, `2.5`, `abc`): reject or
  clamp?
- **Why it matters:** the query DTO and its tests.
- **Recommended:** reject: `400 validation_failed` with `fieldErrors.limit` (`is_int`, `min`,
  `max`), as every other bound; no silent clamp.

## Needs an ADR

None. ADR-013 and ADR-018 cover paging and name ordering; nothing else in the story is a
project-wide convention.

## Drift

- `story.md` Notes "BLOCKED at SPECIFICATION until [the name-ordering ADR] is accepted" — superseded:
  ADR-018 is Accepted (R1).
- `story.md` Notes item list (ID, Name, Priority, archived state, `version`) vs D-02-10 — the
  decision wins: the full Project shape (R2).

## Mockups (web)

Not applicable (api story).
