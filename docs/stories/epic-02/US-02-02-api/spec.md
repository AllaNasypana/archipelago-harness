---
artifact_type: specification
story: US-02-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T19:11:17Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-26T19:11:17Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-02-api — List Projects with a status filter

## Summary

`GET /api/v1/projects` returns the caller's Projects (Workspace resolved from the session) as the ADR-013 envelope `{ items, nextCursor }`. The `status` filter selects Active (default), Archived or All; the order is Priority P1→P3, Name in `uk-x-icu`, then `id`, with keyset paging. First implementation of ADR-013 (`Page<T>`, cursor codec) and ADR-018 (collated `$queryRaw`).

## Acceptance criteria

- **AC-1** Given a Workspace with Active and Archived Projects, when I call `GET /projects` with no `status`, then only Active Projects are returned, each as the D-02-10 shape (`id, name, description, priority, status, version, createdAt`; no `name_key`, no Goal data, no `totalCount`). _(PRJ-BR-004, D14, PRJ-AC-011, FR-013, D-02-10, D-02-01, ADR-012 Read)_
- **AC-2** Given the filter `status=archived` or `status=all`, then only Archived Projects, or all of them, are returned and each item's `status` is `archived` or `active` accordingly; `status=active` equals no filter; any other value (incl. `""`, `Active`, repeated key) is `400 validation_failed`, `fieldErrors.status: ["is_in"]`. _(PRJ-AC-011, D-02-15)_
- **AC-3** Given several Projects, then they are ordered by Priority P1→P2→P3, then Name by `uk-x-icu` (`Гра, Ґанок, Енергія, Єдність, Здоров'я, здоров’я, Інвестиції, Їжа, Якість, apple, Apple, Banana`), with `id` ascending as the last key; the order does not depend on insertion or `id` order, and is the same for every `status` and across pages. _(PRJ-AC-010, PRJ-BR-003, ADR-013 Order, ADR-018, R7)_
- **AC-4** Given Projects of another Workspace, then they never appear in my list, whatever the filter or cursor; a Workspace with no matching Project gets `200` with `items: []` and `nextCursor: null`, never `403`. _(PRJ-AC-036, NFR-002, ADR-011 Lists, ADR-011 Tests)_
- **AC-5** Given more Projects than `limit` (default 100), then the response holds `limit` items and a `nextCursor` that, sent as `cursor`, returns the following rows with no gap or repeat; `nextCursor` is `null` exactly when no row follows (a last page of exactly `limit` rows has `null`). A cursor reused with another `status` returns that filter's rows after the tuple, with no check. _(ADR-013, R8, C2)_
- **AC-6** Given invalid input, then the answer is `400 validation_failed`: `limit` `0` → `fieldErrors.limit: ["min"]`, `101` → `["max"]`, `2.5`, `abc`, `0x10`, `1e1`, empty → `["is_int","min","max"]`; `cursor` empty, not canonical base64url, not JSON, or not exactly `[priority 1|2|3, name string without \p{Cc}, id UUID]` → `fieldErrors.cursor: ["invalid_cursor"]`; an unknown query key `<key>` → `fieldErrors.<key>: ["whitelist_validation"]`. No value reaches PostgreSQL unchecked. _(ADR-013 Cursor, C1, C3, R13)_
- **AC-7** Given no valid session, then `401` with `session_expired` / `session_invalid`. _(PRJ-AC-035, R15)_

## Out of scope

- Goals Count and any Goal data on items (D-02-01, EPIC-03; FR-013/PRJ-BR-002 column is shown by the web as `0`); `totalCount` (ADR-013).
- The web filter UI and its "unknown URL filter → Active" rule (US-02-02-web); PRJ-AC-009 display (web).
- Search by name, other filters, an index (ADR-018 Index), a page-size setting.
- Shared validation vectors: the web does not mirror query validation (R14).
- Cursor bound to a filter (C2).

## Design — api

### Endpoints

| Method | Path               | Auth                                | Success | operationId    |
| ------ | ------------------ | ----------------------------------- | ------- | -------------- |
| GET    | `/api/v1/projects` | `SessionGuard` (`@ApiBearerAuth()`) | `200`   | `listProjects` |

Added to `ProjectsController` (`presentation/projects.controller.ts`). The Workspace comes only from `principal.userId` (ADR-011); no Workspace ID is accepted.

### Request DTO — `ListProjectsQueryDto` (`presentation/list-projects.query.dto.ts`)

Bound with `@Query()`; the global pipe has `forbidNonWhitelisted` (unknown key → `400`) and `enableImplicitConversion: false`, so conversion is explicit. Defaults are applied in the controller (`query.status ?? 'active'`, `query.limit ?? 100`), not by property initializers.

| Field    | Type / OpenAPI                                            | Rules                                                                                                                                                                                                              |
| -------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `status` | optional enum `active\|archived\|all`, default in OpenAPI | `@IsOptional() @IsIn(PROJECT_STATUS_FILTERS)` → `is_in`. Case-sensitive, no trimming. A repeated key arrives as an array → `is_in`.                                                                                |
| `limit`  | optional integer, `minimum 1`, `maximum 100`, default 100 | `@Transform`: a string matching `/^\d+$/` → `Number`, anything else left as is; then `@IsOptional() @IsInt() @Min(1) @Max(100)` → `is_int`, `min`, `max`. No clamp. `0x10`, `1e1`, `2.5`, `abc`, `` fail `is_int`. |
| `cursor` | optional string                                           | `@IsOptional()` + custom `@IsProjectCursor()` registered with name `invalidCursor` (pipe → `invalid_cursor`); runs `parseProjectCursor`; empty string and non-string fail.                                         |

`PROJECT_STATUS_FILTERS = ['active','archived','all'] as const` and `ProjectStatusFilter` live in `domain/project-status-filter.ts`.

### Response DTO

`ProjectPageResponseDto` = `{ items: ProjectResponseDto[]; nextCursor: string | null }` (existing `ProjectResponseDto.from(view)` for each item; no change to it). OpenAPI: a named schema `ProjectPageResponseDto` with `items: ProjectResponseDto[]` (required) and `nextCursor: string`, `nullable: true` (required), built from a reusable `Page<T>` helper in `src/common/` (its form is a plan detail). `Page<T>` TypeScript type `{ items: T[]; nextCursor: string | null }` in `src/common/`. Both are ADR-013 Consequences, not a new convention (R11).

### Errors (ADR-008 format, `ApiErrorBody` on each response)

| Status | Code                                      | When                                                                                           |
| ------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`, `fieldErrors.status` | `is_in` (AC-2)                                                                                 |
| 400    | `validation_failed`, `fieldErrors.limit`  | `is_int` / `min` / `max` (AC-6)                                                                |
| 400    | `validation_failed`, `fieldErrors.cursor` | `invalid_cursor` (AC-6)                                                                        |
| 400    | `validation_failed`                       | unknown query key: `fieldErrors.<key>: ["whitelist_validation"]` (AC-6)                        |
| 401    | `session_expired` / `session_invalid`     | `SessionGuard` (AC-7)                                                                          |
| 500    | `internal_error`                          | caller has no Workspace membership (`CallerWorkspace` invariant; R9); not a caller-facing case |

No `403`/`404`: a list never answers them (ADR-011 Lists). Swagger: `@ApiOkResponse({ type: ProjectPageResponseDto })`, `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` as in `create`.

### Authorization

Any signed-in user lists only their own Workspace's Projects: the query always filters `workspace_id = <resolved id>`. Other Workspaces' rows are unreachable by cursor, filter or ID guessing (NFR-002, PRJ-AC-036).

### Domain rules (module `projects`)

| Rule                                                                                                | Where                                                                      |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Active = `archived_at IS NULL`; Archived = not null; All = no check (PRJ-BR-004, D-02-10)           | repository query (`status` filter) and the existing row→view mapping       |
| Total order `(priority asc, name COLLATE "uk-x-icu" asc, id asc)` (PRJ-BR-003, ADR-013, ADR-018)    | repository: `ORDER BY` and keyset condition                                |
| `nextCursor` = cursor of the last returned item iff `limit + 1` rows were read                      | use case `ListProjects`                                                    |
| Cursor tuple `[priority 1\|2\|3, stored name without `\p{Cc}`, id UUID]`, no filter inside (C1, C2) | `application/project-cursor.ts` (shape) over `common/cursor.ts` (encoding) |

### Use case and ports

- `application/list-projects.ts` — `ListProjects.execute({ userId, status, limit, after: ProjectCursor | null }): Promise<Page<ProjectView>>`. In one `unitOfWork.run`: `callerWorkspace.of(userId, tx)` → `projects.list({ workspaceId, status, after, take: limit + 1 }, tx)`; if more than `limit` rows, drop the extra and set `nextCursor = formatProjectCursor(lastKeptItem)`, else `null`. Wired in `projects.module.ts` with `provide(ListProjects, [UnitOfWork, CallerWorkspace, ProjectRepository])`.
- `ProjectRepository.list(query: { workspaceId: string; status: ProjectStatusFilter; after: ProjectCursor | null; take: number }, tx): Promise<ProjectView[]>` added to the port (`application/project-repository.ts`); `PrismaProjectRepository.list` implements it.
- `application/project-cursor.ts`: `type ProjectCursor = { priority: Priority; name: string; id: string }` (priority as the API enum; mapped with `priorityToColumn` / `priorityFromColumn`); `formatProjectCursor(item: ProjectView): string`; `parseProjectCursor(raw: string): ProjectCursor | null` (never throws).
- `common/cursor.ts`: `encodeCursor(values: readonly (string | number)[]): string` (base64url of `JSON.stringify`, no padding) and `decodeCursor(raw: string): unknown[] | null` (accepts only the canonical unpadded base64url, i.e. re-encoding the decoded bytes gives `raw`; JSON must parse to an array; otherwise `null`). Technical only, no Project knowledge (AGENTS.md §3.8).

### Persistence

No schema or migration change (ADR-018 Query). `list` is `$queryRaw` with bound parameters (`Prisma.sql` fragments) on `app.projects`, in `infrastructure/prisma-project-repository.ts`, selecting `id::text, name, description, priority, version, archived_at, created_at` and mapping to `ProjectView` (shared with `create`'s mapper):

- `WHERE workspace_id = $1::uuid` + status fragment (`archived_at IS NULL` / `IS NOT NULL` / none).
- Keyset when `after` is set, written as the expanded form so each name comparison carries the collation: `priority > $p OR (priority = $p AND name COLLATE "uk-x-icu" > $n::text COLLATE "uk-x-icu") OR (priority = $p AND name COLLATE "uk-x-icu" = $n::text COLLATE "uk-x-icu" AND id > $i::uuid)`; `$p` is the stored smallint cast `::smallint`.
- `ORDER BY priority ASC, name COLLATE "uk-x-icu" ASC, id ASC LIMIT $take`. Never `OFFSET`.
- The cursor carries the stored `name`, not `name_key` (ADR-018 Where). `uk-x-icu` is deterministic (`collisdeterministic = t`), so names that differ in any byte (case, apostrophe) are ordered by the collation alone; byte-identical names cannot coexist in a Workspace (unique `(workspace_id, name_key)` in `app.projects`, ADR-015). `id` is therefore a defensive last key that Workspace data never reaches; it stays in `ORDER BY` and the keyset (ADR-013 Order) and is checked by reading the SQL, not by a data test.

### Side effects

None (read only; no outbox, no log line; 4xx are not logged, R16).

### Shared vectors

None (R14). Cursor and query accept/reject cases are api-only unit tests.

## Test plan (for PLANNING; AC → level)

Levels: unit; integration (`*.int-spec.ts`, real DB); e2e (`test/projects-list.e2e-spec.ts`).

- **AC-1, AC-2** — unit: `ListProjects` with a fake repo passes `status` and `take = limit + 1`. Integration: Active / Archived / All sets, `status` value per item. e2e: default and each value over HTTP; `status=foo`, `Active`, `` → 400.
- **AC-3** — integration: the ADR-018 `uk-x-icu` row in one Priority, plus mixed priorities; fixtures set explicit `id`s whose ascending order is the reverse of the expected order, and distinct `name_key`s. e2e: the order in one HTTP list.
- **AC-4** — integration: another Workspace's user lists → `items: []`; own rows absent from the other's list; empty Workspace. e2e: `200 { items: [], nextCursor: null }`.
- **AC-5** — unit: `ListProjects` with `limit` rows → `null`, `limit + 1` → cursor of the last kept item. Integration: walk pages with `limit` 1, 2 and an exactly-full last page; walk the ADR-018 fixture set with `limit` 1 and assert the joined pages equal the AC-3 order (keyset boundaries `Здоров'я`→`здоров’я`, `Якість`→`apple`, `apple`→`Apple`, where byte and ICU order differ); cursor under another `status`; no gap or repeat. e2e: follow `nextCursor` until `null`.
- **AC-6** — unit: `cursor.spec.ts` / `project-cursor.spec.ts`: valid; empty, bad base64url, padded, bad JSON, non-array, arity 2/4, priority 0/4/`"1"`/1.5, non-string name, NUL and other `\p{Cc}` in name, non-UUID id; round trip. Query DTO: `limit` `0, 1, 100, 101, 2.5, abc, 0x10, 1e1`, empty. e2e: `limit`, `cursor`, `status` and unknown-key 400 bodies (tests may assert the exact code lists of AC-6).
- **AC-7** — e2e: no cookie, expired, invalid → `401` codes.
- **Contract** — e2e: OpenAPI drift test; regenerate `packages/api-client/openapi.json` and `src/generated` (pattern §7).

## Open points

- The keyset is specified in the expanded OR form; the plan may use a row comparison only if the integration test (ICU order, pages) stays green.
- For the owner (non-blocking): ADR-018 "Equality is not ordering" says `id` decides the order of names that differ only in case or apostrophe; with the deterministic `uk-x-icu` the collation decides it (Persistence). The decision is unaffected; correct the ADR sentence at HUMAN_ACCEPTANCE together with the R17 promotion.
- Clarification Spec checklist "ties by id" is not a data test, for the reason under Persistence; AC-3's `id`-independence is tested instead.
- Integration fixtures insert rows through Prisma with explicit `id` and `nameKey` values (`Здоров'я` and `здоров’я` share an ADR-015 key, so the create use case would refuse the second).
- At HUMAN_ACCEPTANCE promote ADR-013 (Page, codec, keyset) and ADR-018 (collated query) into a topic under `apps/api/docs/patterns/` and drop "pagination" from api-patterns §4 (R17); not part of this story's code.

## Feedback addressed

- **F1 (blocking)** — Persistence: the "equal-collating names ordered by `id`" claim replaced by the deterministic-collation reason; Test plan AC-3: "equal names tie by `id`" dropped, fixtures use explicit `id`s in the reverse of the expected order; AC-3 reworded.
- **F2** — Open points: the ADR-018 "Equality is not ordering" wording raised for the owner.
- **F3** — AC-6 and Errors: exact `fieldErrors` per `limit` vector and `whitelist_validation` for an unknown key.
- **F4** — Response DTO keeps only the OpenAPI shape; the factory is left to the plan; its Open point removed.
