---
artifact_type: context
story: US-04-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-09T19:44:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 7922e71bc5d4 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 7922e71bc5d4 }
---

# US-04-05-api — Context

## Story in one line

A protected, Workspace-scoped `GET` list of the caller's Contributions in `contributions`: cursor
pages (ADR-013, default 25) ordered by `date` desc then `id` desc, filtered by `from`/`to`
(inclusive, either alone, current week when neither), `projectId` and `goalId`; each item carries
its `version`, its Goal and Project (ID, name, archived) and whether its week is finalized; a
`from` later than `to` is `400` with a shared vector set for the web.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-023

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### D15 (Q16)

> - **Decision:** D15 — `/contributions` without date parameters shows the current week (Mon–Sun, profile timezone); 25 rows per page. Affects FR-023.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

#### CON-AC-34

> - **CON-AC-34:** Default sorting is Date descending.

#### CON-AC-35

> - **CON-AC-35:** Date Range, Project, and Goal filters are combinable.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

#### §5 — query parameters

> | `from` | Start date, inclusive | `2026-11-01` |
> | `to` | End date, inclusive | `2026-11-09` |
> | `projectId` | Project filter | `123` |
> | `goalId` | Goal filter | `456` |

> `123` and `456` are illustrative: real IDs are UUIDs (ADR-005).

#### §5 — filtering rules

> - Date Range, Project, and Goal filters are combinable.

> - Handle invalid or inconsistent parameters gracefully.

> - Default sort is Contribution Date descending (newest first). A deterministic tie-breaker is an implementation choice.

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §5 — pagination

> **Pagination:** cursor-based, 25 rows, then **Load More** — no page numbers (ADR-013; a mockup that draws numbered pages is superseded). The order is Date descending, then ID descending. **Implementation detail to finalize:** exact normalization of invalid values.

#### §6 — List columns

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### §11 — version, scope, contracts, Goal tables

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

> - Scope Contribution access to the authorized Workspace and Goal/Project hierarchy.

> - Expose typed contracts for Contribution mutations, filter parameters, and validation errors.

> - **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

#### §13 — question 2

> 2. Exact handling/normalization of malformed query parameters. ~~`from > to`~~ — resolved (owner, 2026-12-07): `from` later than `to` is a validation error; the list does not apply it and shows the error at the date fields, and the API refuses the pair.

#### §13 — question 1

> 1. ~~Date-filter default and page size~~ — resolved: current week, 25 rows (D15); deterministic same-date tie-breaker remains technical.

### docs/stories/epic-04/decisions.md

#### D-04-02

> - **Decision:** A From later than To is not applied: both date fields are marked, one message under them ("From can't be later than To."), the URL and the rows keep the last valid range and no request is sent; a URL opened with such a pair shows the same message and a block instead of rows. The api refuses the pair too. The rule is implemented on both sides, so it has shared validation vectors (ADR-004), written by US-04-05-api.

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no version.

#### D-04-04

> - **Decision:** The Contributions section of Goal Details links to `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day, so the list shows every Contribution of the Goal and the line under the filters says "Up to <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06 (OPEN)

> - **Question:** The list URL (or the filters) can carry a `goalId` whose Goal belongs to another Project than `projectId`. Is that an empty result, a validation error, or is the Goal filter cleared? EPIC-04 §13 question 2; design README → EPIC-04 → Filters "Open for the story".

#### D-04-10

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a seed, and the race with a running mutation with a concurrent lock in an integration test.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs from the profile timezone only between a timezone change and the end of that week (BR-018).

#### D-04-17

> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a date before the registration or backfilled first week), the week takes the timezone of the Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).

#### D-04-21

> - **Decision:** A Contribution's date (Create, and the new date of Edit) is any valid calendar date not after today; there is no lower bound, also before the Workspace's registration or first timezone entry (such a week takes the earliest entry's timezone, D-04-17). No extra refusal, code or vector. Answers the question D-04-17 left to US-04-04-api.

#### D-04-06 (DECIDED at CLARIFICATION)

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId` whose Goal is in another Project than `projectId` answers `200` with an empty page (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a validation error and the Goal filter is not cleared by the api.

#### D-04-25

> - **Decision:** The api does not normalize or ignore a malformed query value of the Contributions list: a `from` / `to` that is not a calendar date, a `projectId` / `goalId` that is not a UUID, a `limit` outside 1–100 or an undecodable `cursor` is `400 validation_failed` with `fieldErrors` for that field, as the Goals list does (api pattern 07). "Handle invalid or inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never sends an invalid value. Closes the rest of EPIC-04 §13 question 2.

### docs/adr/ADR-013-pagination.md

#### Decision — request, response

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

> type Page<T> = {
> items: T[];
> nextCursor: string | null; // null: no further rows
> };

> An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

#### Decision — order, cursor

> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id`
>   as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset
>   condition on that tuple, never `OFFSET`.

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, lists

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-014-weeks-module.md

#### Timezone per week — today

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Contract — status of weeks

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker |

#### Finalized state

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

#### Consequences — missing operation

> - A need for timezone arithmetic outside `weeks` is a sign that the `weeks` contract lacks an
>   operation; it is added there instead of importing the library elsewhere.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire, DTO

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — codes, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).

> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

> - Each set names its rule ID (e.g. BR-002) in a comment.

## Existing code

| What                                                                                                                                                                                 | Where                                                                                                                    | Use                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ContributionsController` (`POST /contributions`), `toApiError`                                                                                                                      | `apps/api/src/modules/contributions/presentation/contributions.controller.ts`                                            | add the `GET`; `SessionGuard` + `@CurrentPrincipal()` already there                                                                                                               |
| `ContributionResponseDto` (`id, goalId, projectId, date, durationMinutes, note, version`)                                                                                            | `contributions/presentation/contribution.response.dto.ts`                                                                | base of the list item; Create's response is not changed by this story                                                                                                             |
| `ContributionRepository` port (`findByRequestId`, `create`) and Prisma adapter (raw SQL for `date`)                                                                                  | `contributions/application/contribution-repository.ts`, `contributions/infrastructure/prisma-contribution-repository.ts` | add the page query here                                                                                                                                                           |
| Table `app.contributions`: `workspace_id`, `goal_id`, `date date`, `duration_minutes`, `note`, `version`, `request_id`; only index `(workspace_id, request_id)`; **no `project_id`** | `apps/api/prisma/schema.prisma` (model `Contribution`), migration `20261208215408_add_contributions`                     | keyset on `(date, id)` needs no new column; see Q5 for the index, Q3 for `projectId`                                                                                              |
| `Page<T>`, `pageOf`, `encodeCursor`/`decodeCursor`                                                                                                                                   | `apps/api/src/common/{page.ts,cursor.ts}`                                                                                | reuse (pattern 10)                                                                                                                                                                |
| Cursor tuple parser + `@IsGoalCursor()` (`invalid_cursor` under `fieldErrors.cursor`)                                                                                                | `goals/application/goal-cursor.ts`, `goals/presentation/goal-cursor.validator.ts`                                        | model for a module-owned Contribution cursor (`[date, id]`)                                                                                                                       |
| `ListGoalsQueryDto` (`@IsUUID` `projectId`, `limit` via `digitsToNumber` 1–100, cursor) and `ListGoals` (`limit + 1`, then one `summariesOf` per page)                               | `goals/presentation/list-goals.query.dto.ts`, `goals/application/list-goals.ts`                                          | the precedent for the query DTO and the use case                                                                                                                                  |
| `IsCalendarDate({ max? })` (code `calendar_date`), `digitsToNumber`                                                                                                                  | `apps/api/src/common/calendar-date.validator.ts`, `common/digits-to-number.ts`                                           | `from`/`to` format and `limit` (pattern 07)                                                                                                                                       |
| `CallerWorkspace.of`                                                                                                                                                                 | `workspaces/contracts`                                                                                                   | resolve the Workspace in the read's Unit of Work (pattern 01, 08)                                                                                                                 |
| `ProjectReferences.summariesOf({ projectIds, caller })` → id, name, archived; missing ID = `500`                                                                                     | `projects/application/project-references.ts`                                                                             | Project of each item, one query per page (D-03-22)                                                                                                                                |
| `GoalReferences`: only `lockForNew`, `lockForExisting` (locking), `refOf` (one Goal)                                                                                                 | `goals/application/goal-references.ts`, `goals/contracts/index.ts`                                                       | **gap:** no page read of Goals (name, archived, projectId); **gap:** no "Goal IDs of a Project" for the `projectId` filter — §11 forbids reading Goal tables from `contributions` |
| `WeekCalendar.today`, `weekOf` (Monday + timezone, D-04-17)                                                                                                                          | `weeks/application/week-calendar.ts`, `weeks/contracts/index.ts`                                                         | "today" for the default range                                                                                                                                                     |
| `mondayOf`, `weekEndOf` (domain), used by `GetToday` (`GET /weeks/today` → `today, weekStart, weekEnd`)                                                                              | `weeks/domain/week.ts`, `weeks/application/get-today.ts`                                                                 | **gap:** the current week's Monday–Sunday is not in the contract; ADR-017 Consequences: add the operation to `weeks` rather than compute it in `contributions`                    |
| `WeekLock.assertOpen` (creates rows, locks `FOR SHARE`) and `WeekRepository.lockShared`                                                                                              | `weeks/application/week-lock.ts`, `week-repository.ts`                                                                   | **not for a read.** **gap:** no unlocked read of finalized state ("the status of weeks", ADR-014 contract table); a week with no row is open                                      |
| `deadlineVectors` (format-only `YYYY-MM-DD` set), `VectorSet`, `NormalizedVectorSet`, `contributionVectors`                                                                          | `packages/shared/src/validation-vectors/`                                                                                | no pair-shaped set exists; the `from`/`to` order set is new (Q2)                                                                                                                  |
| `createUserWithWorkspace()` (UTC timezone entry from `2000-01-03`)                                                                                                                   | `apps/api/test/support/project-fixtures.ts`                                                                              | int/e2e fixtures (pattern 03)                                                                                                                                                     |

## Answered by the repository

| #   | Question                                                                   | Answer                                                                                                                                                                                                  | Source                              |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| R1  | Page size and limit bounds?                                                | `limit` 1–100, default 25; Goal Details sends `limit=5`                                                                                                                                                 | ADR-013 Request, D15, story Notes   |
| R2  | Order and tie-breaker?                                                     | `date` desc, then `id` desc; keyset on the tuple, `limit + 1` read, never `OFFSET`                                                                                                                      | ADR-013 Order, epic §5, pattern 10  |
| R3  | Bad cursor?                                                                | `400 validation_failed`, `fieldErrors.cursor: ['invalid_cursor']`, before SQL                                                                                                                           | ADR-013 Cursor, pattern 10          |
| R4  | A `projectId` / `goalId` of another Workspace, or one that does not exist? | Empty page (`items: []`, `nextCursor: null`); never `403`, never `404` — as the Goals List does for a foreign or random `projectId` (`list-goals.int-spec.ts`, "answers an empty page for its Project") | ADR-011 Lists and searches, NFR-002 |
| R5  | `to` alone / `from` alone?                                                 | Open-ended range; the current week applies only when neither is given                                                                                                                                   | D-04-04, story AC-2                 |
| R6  | Which timezone defines "current week"?                                     | The week containing now in its own fixed timezone (today from `weeks`), not the profile timezone                                                                                                        | BR-013, epic §5, ADR-014, D-04-14   |
| R7  | A date before the first timezone entry?                                    | Its week takes the earliest entry's timezone; no lower bound on dates                                                                                                                                   | D-04-17, D-04-21                    |
| R8  | Is `version` in the item?                                                  | Yes                                                                                                                                                                                                     | ADR-012 Read, D-04-03               |
| R9  | Is a total count returned?                                                 | No `totalCount` on this list; totals are US-04-06-api                                                                                                                                                   | ADR-013, US-04-06-api               |
| R10 | Finalized flag before EPIC-08?                                             | Always `false` in practice; tests seed `finalized_at` on a week row                                                                                                                                     | ADR-014, D-04-10                    |
| R11 | No session?                                                                | `401 session_invalid` / `session_expired` from `SessionGuard`                                                                                                                                           | pattern 08                          |
| R12 | Unknown query key, repeated key, non-digit `limit`?                        | `400 validation_failed` (`whitelist_validation`, `is_int`)                                                                                                                                              | pattern 07                          |
| R13 | Error body and OpenAPI?                                                    | `ApiError`; the endpoint lists its codes; `openapi:generate` commits `openapi.json` and the client                                                                                                      | ADR-008, pattern 07                 |
| R14 | Does the Goal's `status` (Completed) belong in the item?                   | Not needed: Completed does not block Edit/Delete (BR-014 D24); eligibility = finalized + archived Goal/Project                                                                                          | BR-014, CON-AC-18, epic §6          |

## Questions for the human

### Q1 [rules] — blocking (D-04-06)

- **Question:** A `goalId` whose Goal is in another Project than `projectId`: empty page, `400
validation_failed`, or the Goal filter ignored?
- **Why it matters:** the query semantics, an extra Goal lookup, a test row, and the same answer
  for US-04-06-api and US-04-09-web (both depend on D-04-06).
- **Recommended:** empty page — the filters are a plain AND (CON-AC-35). It needs no lookup, gives
  the same answer as a foreign or unknown `goalId` (R4) so it reveals nothing, and the web keeps
  the pair consistent in its own Goal select (US-04-09-web).

### Q2 [validation] — blocking (AC-3, epic §13 question 2)

- **Question:** How does the api answer a malformed query value (`from`/`to` not a calendar date,
  `projectId`/`goalId` not a UUID, `limit` out of range)?
- **Why it matters:** AC-3 leaves the policy to this clarification; it sets the DTO and the e2e
  rows, and what the web must normalize before it calls.
- **Recommended:** strict `400 validation_failed` with `fieldErrors` per field (`calendar_date`,
  `is_uuid`, `is_int`/`min`/`max`), like `ListGoalsQueryDto` (pattern 07); "graceful" (epic §5) is
  the web's job — it parses the URL with Zod and never sends an invalid value (US-04-09-web).

### Q3 [errors] — blocking (D-04-02)

- **Question:** For `from` later than `to`: which `fieldErrors` keys and code, and what is the
  vector set?
- **Why it matters:** the web maps the code to "From can't be later than To." under both fields;
  the shared set fixes the boundary cases.
- **Recommended:** `400 validation_failed` with `fieldErrors: { from: ['date_range_order'],
to: ['date_range_order'] }` (both fields are marked, D-04-02), checked in the DTO after both
  values pass `calendar_date`. Set `dateRangeVectors` in
  `packages/shared/src/validation-vectors/date-range.ts`: accept/reject entries whose `value` is
  `{ from, to }` (a new pair-shaped type) — accept `from = to`, `to` alone, `from` alone, a range
  across a year end; reject `from` one day after `to`. Format cases stay with `deadlineVectors`.

### Q4 [validation] — non-blocking

- **Question:** Is a `from` or `to` after today accepted?
- **Why it matters:** "no day after today" is a DatePicker rule (design); a bound on the api needs
  today in the DTO, which is per Workspace (D-04-23 kept "not after today" out of DTOs).
- **Recommended:** accepted; no Contribution can be in the future, so it only widens the range.

### Q5 [nfr] — non-blocking

- **Question:** Add an index `(workspace_id, date DESC, id DESC)` on `app.contributions` in this
  story?
- **Why it matters:** `to` alone reads the whole history and Contributions grow without bound
  (NFR-010 p95 < 300 ms); today the only index is `(workspace_id, request_id)`.
- **Recommended:** yes, one migration with the index only (no data change).

### Q6 [data] — non-blocking

- **Question:** How is `projectId` resolved without reading Goal tables (epic §11)?
- **Why it matters:** decides a new `goals` contract call versus a new column and migration.
- **Recommended:** a new non-locking `goals` contract read returning the caller's Goal IDs of a
  Project (empty for a foreign or unknown Project, R4), used as `goal_id IN (…)`; no `project_id`
  column (it would duplicate an immutable fact, BR-008, and touch Create).

### Q7 [response] — non-blocking

- **Question:** The item shape.
- **Why it matters:** fixes the OpenAPI schema the web stories (US-04-05-web, US-04-14-web) build on.
- **Recommended:** `ContributionListItemDto` = `id, date, durationMinutes, note, version,
goal: { id, name, archived }, project: { id, name, archived }, weekFinalized: boolean`, page
  `ContributionPageResponseDto` via `pageOf`; Goal data from a new non-locking `goals` contract
  `summariesOf` (one query per page, like `ProjectReferences.summariesOf`), finalized flags from a
  new unlocked `weeks` read for the page's distinct Mondays, the current week from a new `weeks`
  operation (ADR-017 Consequences).

## Needs an ADR

None. Every convention involved is Accepted (ADR-004, 005, 006, 008, 011, 012, 013, 014, 017);
the new `weeks` and `goals` reads are operations inside the contracts ADR-014 and the module map
already define.

## Drift

`BRD D15` ("Mon–Sun, profile timezone") vs `BR-013` / `BR-018` / epic §5 ("that week's fixed
timezone"): the rule and the epic win, as D-04-14 records — the current week is the week in the
timezone of the current week.
