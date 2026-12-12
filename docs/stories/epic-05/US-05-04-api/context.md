---
artifact_type: context
story: US-05-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:38:30Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 39424207d8a8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
---

# US-05-04-api — Context

## Story in one line

A protected `GET` in module `goals` returns one page of a Goal's Progress Events (ADR-013
envelope plus `totalCount`), newest first by `occurred_at` then `id`, 10 by default, each Event
with its previous and new percentage, Note, server timestamp, the week it belongs to with the
owning timezone (`weeks` → `weeksOfInstants`, D-05-07) and that week's finalized flag — for a
Goal of the caller's Workspace in any lifecycle state (`404`/`403` per ADR-011). Read only: no
lock, no write, no week row created.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-027

> - **Acceptance criteria:** Section on Goal Details (not a tab/page); newest first; 10 per page with Load More; signed change; per-event Finalized marker.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-01

> - **PRG-AC-01:** New Goal starts with Progress = 0%.

#### PRG-AC-13

> - **PRG-AC-13:** Event stores Previous %, New %, timestamp and optional Note.

#### PRG-AC-18

> - **PRG-AC-18:** History displays newest Events first.

#### PRG-AC-19

> - **PRG-AC-19:** History displays Date/Time, Previous %, New %, signed Change and Note.

#### PRG-AC-20

> - **PRG-AC-20:** Progress History is a section on Goal Details; initially show 10 Events with Load More.

#### PRG-AC-29

> - **PRG-AC-29:** Events belong to the week containing their server timestamp under that week's fixed timezone.

#### PRG-AC-30

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

#### PRG-AC-39

> - **PRG-AC-39:** Backend enforces Workspace authorization and Goal lifecycle restrictions.

#### §2.2 — history order and fields

> - Event history is ordered **newest first** and displays Date/Time, Previous %, New %, signed Change (+/−), and Note.

#### §2.2 — latest 10, Load More, count

> - Initially display the **latest 10 Events**. **Load More** progressively retrieves older Events; any “Showing X of Y” count must match the actual displayed entries.

#### §2.3 rule 1

> 1. Each Progress Event belongs to the week containing its actual server timestamp, interpreted using the timezone fixed for that week.

#### §2.3 rule 2

> 2. A finalized week's Events remain immutable and viewable. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### §2.3 rule 6

> 6. Profile timezone changes do not reassign historical Events to other weeks.

#### §2.3 rule 7

> 7. Mark **only Events from finalized weeks** as `Finalized`; newer Events in open weeks are not marked finalized. Avoid an inaccurate global “Week finalized” label for a mixed history.

#### §6 correction — Finalized labels

> - Finalized labels apply only to Events from finalized weeks.

#### §8 recommendation — order and page size

> - Order Event history newest first by timestamp, then by Event ID as the tie-breaker; page size 10.

#### §8 recommendation — week attribution

> - Week attribution comes from the `weeks` contract; the web shows an Event's date and time in the timezone of the Event's week, which the API returns with the data (ADR-020). No client-clock authority.

#### §9 QA — new Goal

> - [ ] New Goal begins at 0% and has no Progress Events.

#### §9 QA — lifecycle

> - [ ] Existing history is viewable under lifecycle restrictions.

#### §9 QA — pages

> - [ ] Initial History page shows up to 10 Events; Load More retrieves older ones without duplicates.

#### §9 QA — count and Finalized

> - [ ] History count matches visible rows and Finalized labels apply per Event.

#### §9 QA — Workspace

> - [ ] Workspace authorization prevents cross-workspace access and mutations.

#### §10 item 1

> 1. Exact REST endpoint naming and OpenAPI request/response contracts.

#### §10 item 3

> 3. ~~Cursor encoding, total-count availability, and loading-state handling for History~~ — resolved: a cursor list with Load More and `totalCount` (ADR-013), read with TanStack Query apart from the Goal (ADR-019); loading and error states as drawn in the approved mockups (design README → EPIC-05).

#### §10 item 5

> 5. ~~Event timestamp precision and timezone formatting conventions~~ — resolved: a UTC instant with milliseconds (ADR-006), shown as "a date with time" in the timezone of the Event's week (ADR-020, ADR-014).

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as opaque; no ordering or time semantics are promised.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz` (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another Workspace and never answer `403`.

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-013-pagination.md

#### Decision — request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate parameters defined by the epic.

#### Decision — response envelope

> - **Response.** One envelope for every list endpoint:

#### Decision — totalCount

> An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

#### Decision — order

> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id` as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset condition on that tuple, never `OFFSET`.

#### Decision — cursor

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to clients, valid only with the same filters and sort, and carries nothing secret. An undecodable cursor is `400 validation_failed` with `fieldErrors.cursor`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — timezone of week W

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`.

#### Decision — contract: week of an instant

> | the week containing an instant              | Progress Event timestamp → week; "current week"; "today"                             |

#### Decision — contract: status of weeks

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014).

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack list (the consumer)

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a mutation made on the same page without a navigation (a dialog that adds, edits or deletes a row): Contributions (EPIC-04), Progress History (EPIC-05).

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — instants need a server timezone

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA timezone that comes from the server with the data — the timezone of the week or of the account (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant without a timezone from the server is a contract gap, not a reason to guess.

### docs/stories/epic-05/decisions.md

#### D-05-01 item 4

> 4. The history read (US-05-04-api) and the independence checks (US-05-05-api, after US-04-17-api) are separate, `normal`.

#### D-05-03

> - **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at` is set by the test or a seed; PRG-AC-29 and §2.3.6 with a second timezone-history entry written by the test (D-03-33).

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the returned timezone.

#### D-05-08

> After a move east that start comes earlier than the old timezone's Monday, so an entry saved after its own start has passed would take over instants that already belonged to the previous week and move Progress Events recorded there to another week, which BR-018 and §2.3 rule 6 forbid. It is not fixed in this epic (SPEC_REVIEW F4 of US-05-01-api): nothing writes a second entry before EPIC-09, and `weeks` only reads the history.

#### D-05-09

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test support, never in `apps/api/src`;

#### D-05-11

> - **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.

## Existing code

`dependency_spec` (US-05-02-api `spec.md`) is read whole by later stages; from it this story
consumes the table `app.goal_progress_events` (columns, CHECKs), its index
`(goal_id, occurred_at DESC, id DESC)`, the write `PATCH /api/v1/goals/:id/progress` (to create
Events end to end) and the e2e fixture `progressEventsOf`. No vector set: the story validates only
`limit` and `cursor`.

| What | Where | Use |
| --- | --- | --- |
| Table `goal_progress_events` (`id` uuidv7, `workspace_id`, `goal_id`, `previous_progress`, `new_progress`, `note`, `occurred_at timestamptz(3)`), index `(goalId, occurredAt desc, id desc)` | `apps/api/prisma/schema.prisma` model `GoalProgressEvent` | read; no migration needed for the keyset |
| `GoalRepository` port (no read of Events yet); `appendProgressEvent` raw `INSERT` | `goals/application/goal-repository.ts`, `goals/infrastructure/prisma-goal-repository.ts` | add the page read and the count to this port/adapter |
| `GetGoal` — `CallerWorkspace.of` → `findById` (no archive or status filter) → `assertWorkspaceResource({ resourceType: 'goal', … })` | `goals/application/get-goal.ts` | model for load-then-check in any lifecycle state |
| `GoalsController` maps `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`; `GoalIdParamDto` | `goals/presentation/goals.controller.ts`, `goal-id.param.dto.ts` | reuse on the new route |
| `ListContributions` — reads `limit + 1`, `nextCursor` of the last kept row, one `WeekStatus.finalizedOf` per page | `contributions/application/list-contributions.ts` | model for the page use case |
| `encodeCursor` / `decodeCursor`; `Page<T>`, `pageOf(Item, name)` | `src/common/cursor.ts`, `src/common/page.ts` | reuse; the response DTO extends `pageOf` and adds `totalCount` |
| Cursor parser + validator registered as `invalidCursor` | `contributions/application/contribution-cursor.ts`, `presentation/contribution-cursor.validator.ts`; `goals/application/goal-cursor.ts` | template for a `[occurredAt, id]` cursor |
| `limit` query: `@Transform(digitsToNumber) @IsOptional @IsInt @Min(1) @Max(100)`, default in the controller | `contributions/presentation/list-contributions.query.dto.ts` | template (default 10 here) |
| `WeekCalendar.weeksOfInstants(workspaceId, instants, tx)` → `WeekRef[]` `{ weekStart, timeZone }` in input order, one history read; `[]` with no read for no instants; throws when no entry owns an instant (D-05-07) | `weeks/application/week-calendar.ts` (contract) | one call per page (story Notes) |
| `WeekStatus.finalizedOf({ workspaceId, dates }, tx)` — unlocked, no row created, a week without a row is open; maps each date to its Monday, so `weekStart` values pass unchanged | `weeks/application/week-status.ts`; exported by `WeeksModule`, **not yet injected in `GoalsModule`** | the per-Event finalized flag (pattern 01 last bullet) |
| `createUserWithWorkspace()` — one `UTC` entry from `2000-01-03` | `test/support/project-fixtures.ts` | e2e/int setup |
| `insertWeek(workspaceId, weekStart, finalized)`, `finalizeWeek` | `test/support/week-fixtures.ts` | seed finalized weeks (D-05-03) |
| A second timezone-history entry written by raw `INSERT INTO app.workspace_time_zones` | `weeks/infrastructure/week-of-instant.int-spec.ts`, `test/support/week-e2e.ts` | AC-3 mixed timezones (D-05-03) |
| `insertGoal({ … progress })`; `progressEventsOf(goalId)` (oldest first) | `test/support/goal-fixtures.ts` | setup / assertions |
| `cleanIdentity()` → `deleteProgressEventsOf(workspaceIds)` | `test/support/identity-fixtures.ts` | cleanup already covers Events (D-05-09, D-05-11) |
| **Missing:** a fixture that inserts an Event with a chosen `occurred_at` (and, for ties, the same instant) | — | ordering, tie, old/finalized-week tests; a raw `INSERT` is allowed (the trigger refuses only `UPDATE`, `DELETE`, `TRUNCATE`) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Can the history of a Completed, Archived or archived-Project Goal be read? | Yes: the read has no lifecycle check; the lifecycle restrictions of PRG-AC-39 bind writes (US-05-03-api) | story AC-4; §2.3 rule 2; QA "lifecycle"; `GetGoal` |
| R2 | Order and tie-break? | `occurred_at` DESC, then `id` DESC; keyset on that tuple, no `OFFSET` | §8; ADR-013 Order; pattern 10 |
| R3 | Page size and `limit`? | `limit` 1–100, default 10; `cursor` optional | ADR-013 Request; §2.2; FR-027 |
| R4 | Error for a bad cursor or `limit`? | `400 validation_failed` with `fieldErrors.cursor: ['invalid_cursor']` (`min`/`max`/`is_int` for `limit`), from the pipe before the use case runs; the index line of pattern 10 ("`400 invalid_cursor`") means this code in `fieldErrors` | ADR-013 Cursor; `test/contributions-list.e2e-spec.ts`, `goals-list.e2e-spec.ts` |
| R5 | Foreign or missing Goal? | `403 forbidden` / `404 goal_not_found` via `assertWorkspaceResource`, before any Event is read; the Event query also filters by `workspace_id` | ADR-011; pattern 08 |
| R6 | Which week and timezone does an Event carry? | `weeksOfInstants` of its `occurred_at`: the owning entry's timezone (D-05-07), not recomputed in `goals` | D-05-07; ADR-014; ADR-017 |
| R7 | Finalized flag? | `WeekStatus.finalizedOf` over the page's `weekStart` values; no lock, no week row created | pattern 01; module map `weeks` |
| R8 | Does the read lock or write? | No: a read in a short `UnitOfWork.run`; no `assertOpen`, no `lockOfChild` | pattern 01 |
| R9 | Timestamp and week on the wire? | `occurredAt` ISO 8601 UTC with ms; `weekStart` `YYYY-MM-DD`; `timeZone` IANA name | ADR-006; ADR-020 |
| R10 | A new Goal? | `items: []`, `nextCursor: null`, `totalCount: 0`; `weeksOfInstants` makes no read | PRG-AC-01; QA "new Goal" |
| R11 | Is the history part of `GET /goals/:id`? | No: a separate list endpoint, read by the web apart from the Goal | §10 item 3; ADR-019 |
| R12 | Endpoint path and operationId | Chosen at SPECIFICATION | §10 item 1; story Notes |
| R13 | Cross-Workspace test? | e2e reading another Workspace's Goal's history expects `403` | ADR-011 Tests |
| R14 | Logging? | No new log line; the `403` warn comes from the existing helper | pattern 08 |
| R15 | May an AC-3 test seed a second timezone entry anywhere? | Only one that a real change could write: its start (its Monday 00:00 in its own timezone) comes after every Event seeded under the previous entry, so no recorded Event changes its week | D-05-08 |

## Questions for the human

### Q1 [response] — non-blocking

- **Question:** Is `totalCount` returned on every page, or only on the first one? It counts all the
  Goal's Events at the time of that request, so a save made between two pages changes it by one.
- **Why it matters:** It decides the response DTO and the tests. US-05-04-web shows "Showing X of
  Y" from it (§2.2, §6 correction "Showing X of Y").
- **Recommended:** Return it on every page, counted in the same transaction as the page. The
  envelope then stays the same on every page, and the web's Y is always the latest count. After a
  save, the web invalidates the query and re-reads from the first page anyway (ADR-019).

### Q2 [response] — non-blocking

- **Question:** Should each Event also carry the signed change (`new − previous`), or only
  `previousProgress` and `newProgress`? The story leaves this to SPECIFICATION.
- **Why it matters:** One more DTO field and test assertion, or a computation in the web.
- **Recommended:** Do not return it. It is display arithmetic on two values already in the
  response, and stating one fact once avoids a third field that could disagree with the other two.
  Business rules stay in the api; no rule is involved here.

## Needs an ADR

None. Pagination (ADR-013), the cursor (pattern 10), scoping (ADR-011) and the week of an instant
(ADR-014, D-05-07) are all decided.

## Drift

- `story.md AC-3` ("that week's timezone") and epic §2.3 rule 1 / PRG-AC-29 ("the timezone fixed
  for that week") vs `D-05-07`: the owner decided that the API returns the timezone of the entry
  that owns the instant. It differs from the week's fixed timezone only in the gap after a
  westward change. D-05-07 is a later decision by the owner and settles it, so the spec follows
  D-05-07.
