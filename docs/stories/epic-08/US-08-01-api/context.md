---
artifact_type: context
story: US-08-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T19:31:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: f50d890b4edd }
  - { path: docs/architecture/module-map.md, commit: 93270a2edd5d }
---

# US-08-01-api — Context

## Story in one line

One authorized, paged read of the caller's past weeks from the first week of use, newest first, each
Pending Reflection or Finalized with its finalization time and fixed timezone, plus the date the
first week ends. It is the first code of `reflections`, writes nothing and adds no table.

Not here: opening one week and `?week=` validation (US-08-02-api), drafts (US-08-06-api), setting
`finalized_at` (US-08-08-api), the page and its texts (US-08-01-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

> - Given past weeks exist, then the overview lists all of them newest first, each with Pending Reflection or Finalized, and loads more as the other lists do (ADR-013) (D62).

> - Given no past week exists yet (every account in its first week), then an empty state gives the date the first week ends and says that its reflection appears then; it offers no action (D59).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

#### BRD D59

> - **Decision:** D59 — Reflection with no past week: an empty state that gives the date the first week ends and says its reflection appears then. No action. Affects FR-040, EPIC-08.

#### BRD D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### BRD D62

> - **Decision:** D62 — The Reflection overview lists all past weeks newest first, each with Pending Reflection or Finalized, loading more by ADR-013. Affects FR-040, EPIC-08.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D03, D04, D25

> | D03 | All past weeks, starting with the user's first week of app use (the calendar week containing account creation, in the registration timezone — A2), are available in the MVP. |

> | D04 | Unfinalized past weeks are marked **Pending Reflection**; they do not block work in later weeks. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

#### §4 Week identity, lifecycle, overview

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - **Overview** (BRD D62). `/reflection` lists all past weeks from the first week of use, newest first, each with **Pending Reflection** or **Finalized**, loading more by ADR-013.

> - **No past week yet** (BRD D59). Every account is in this state during its first week: the overview shows an empty state that gives the date the first week ends and says its reflection appears then. It offers no action.

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### WR-01

> | WR-01 | Open Weekly Reflection | Navigate to `/reflection`; see eligible past weeks and statuses, newest first (BRD D62); with no past week, the empty state of BRD D59. |

#### WR-AC-02, 04, 05, 07

> | WR-AC-02 | All past weeks from the user's first week of use can be selected. |

> | WR-AC-04 | Past, unfinalized weeks display Pending Reflection. |

> | WR-AC-05 | A pending past week does not block a new week's work. |

> | WR-AC-07 | Historical week boundaries use the timezone fixed for that week. |

#### WR-AC-46, 48, 49

> | WR-AC-46 | With no past week (an account in its first week), `/reflection` shows an empty state that gives the date the first week ends and says its reflection appears then; it offers no action (BRD D59). |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

> | WR-AC-49 | The overview lists all past weeks from the first week of use, newest first, each with Pending Reflection or Finalized, and loads more by ADR-013 (BRD D62). |

### docs/adr/ADR-006-date-time-handling.md

#### Decision

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-013-pagination.md

#### Decision

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

> - **Response.** One envelope for every list endpoint:
>
>   ```ts
>   type Page<T> = {
>     items: T[];
>     nextCursor: string | null; // null: no further rows
>   };
>   ```
>
>   An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id`
>   as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset
>   condition on that tuple, never `OFFSET`.

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module _(noted 2026-12-21: except the `identity` and `workspaces` contracts, which
> its protected reads import, US-04-02-api C1; `docs/architecture/module-map.md`)_. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision → Timezone per week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision → Contract

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |

#### Decision → Finalized state

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Amendment (2026-12-21)

> - **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
>   that has started: the local Monday of the current instant in the timezone of the entry that
>   owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
>   is what "the week that contains it" means under Timezone per week.

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/adr/ADR-017-date-library.md

#### Decision

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/design/README.md

#### EPIC-08 — Overview

> - **Overview.** A table of Week, Status and the time of finalization; no Pending / Finalized
>   filter and no figures of the week; 25 weeks, then Load more (ADR-013).

### docs/stories/epic-04/decisions.md

#### D-04-10, until EPIC-08 can finalize

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
>   (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
>   seed, and the race with a running mutation with a concurrent lock in an integration test.

#### D-04-25

> - **Decision:** The api does not normalize or ignore a malformed query value of the Contributions
>   list: a `from` / `to` that is not a calendar date, a `projectId` / `goalId` that is not a UUID,
>   a `limit` outside 1–100 or an undecodable `cursor` is `400 validation_failed` with
>   `fieldErrors` for that field, as the Goals list does (api pattern 07). "Handle invalid or
>   inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never
>   sends an invalid value. Closes the rest of EPIC-04 §13 question 2.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 3

> 3. `risk: high` for every api story that spans more than one backend module or writes under the week
>    lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>    outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>    `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

## Existing code

Paths under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `WeekCalendar`, `WeekStatus`, `isMonday`, `FIRST_WEEK_START`, `LAST_WEEK_START` | `src/modules/weeks/contracts/index.ts` | the contract that gains the paged read of past weeks |
| `WeekCalendar.relativeWeek` | `src/modules/weeks/application/week-calendar.ts` | already answers a week by offset with `weekEnd`, `timeZone` and `firstWeekStart`, but reads the history on every call: not once per row |
| `firstWeekOf`, `todayOf`, `mondayOf`, `weekAfter`, `weekEndOf`, `timeZoneOfWeek` | `src/modules/weeks/domain/week.ts` | reuse; all rows of a page come from one history read |
| `WeekStatus.finalizedOf`, `WeekRepository.finalizedAmong` | `src/modules/weeks/application/`, `infrastructure/prisma-week-repository.ts` | answer only which weeks are finalized, not when; used by `contributions`, `goals`, `focus`, `analytics` |
| `WeekRecord` (`app.weeks`), unique `(workspace_id, week_start)` | `prisma/schema.prisma` | holds `finalized_at`; the unique index serves a read by Workspace and week range |
| `Page`, `pageOf`, `encodeCursor`, `decodeCursor`, `digitsToNumber` | `src/common/` | the list envelope, cursor and `limit` |
| `ListContributions`, `contribution-cursor.ts`, `contribution-cursor.validator.ts`, `list-contributions.query.dto.ts` | `src/modules/contributions/` | the closest paged list (25 rows, date cursor) |
| `AnalyticsModule`, `GetDashboard` | `src/modules/analytics/` | a read-only module over `weeks` and `workspaces`: wiring model |
| `AppModule` | `src/app.module.ts` | registers the new module |
| `weekCaller`, `getWith` | `test/support/week-e2e.ts` | a signed-in caller with exactly the given timezone entries |
| `insertWeek`, `finalizeWeek` | `test/support/week-fixtures.ts` | seed a finalized week; both write the database `now()`, so an exact `finalizedAt` needs a given value |
| `createUserWithWorkspace` | `test/support/project-fixtures.ts` | its default history starts on 2000-01-03, more than 1,000 past weeks: use explicit entries here |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Can the list be read from `app.weeks`? | No. A week without activity has no row, and a Contribution before the first week of use creates one. The weeks come from the calendar; the rows give only `finalized_at`, and no row means pending | ADR-014 (row created on first use), `WeekLock.assertOpen`, pattern 01, AC-1, AC-4 |
| R2 | What is the first week of use? | The smallest `effectiveFromWeek` of the timezone history; registration and the backfill of older accounts write the registration week | `firstWeekOf`, `WeekCalendar.startHistory`, migration `20261204105503`, A2 |
| R3 | Which week is current, so not listed? | The local Monday of `todayOf` (`Clock`), also after a timezone change | `relativeWeek`, ADR-014 Amendment |
| R4 | Which timezone does a row carry? | The fixed one of the week (`timeZoneOfWeek`), which can differ between rows | BR-018 (D22), AC-2 |
| R5 | What is the sort key, when a week without a row has no `id`? | The Monday alone, descending: it is the week's ID and unique in the Workspace, so the order is total | BR-018, ADR-013 Order |
| R6 | Why 25 a page when the epic names no size? | The approved mockup decision sets it; `limit` stays 1–100 | design README EPIC-08 Overview, AC-1 |
| R7 | Is an ADR needed for the module or the wider `weeks` contract? | No. `reflections` is planned in the module map, and ADR-014 names the Reflection overview as a reader of the week status | module map, ADR-014 Contract |
| R8 | Which way do the dependencies go? | `reflections` → `weeks`, `workspaces`, `identity` contracts; `weeks` never imports `reflections` (oxlint enforces it) | module map, `.oxlintrc.json` |
| R9 | Does AC-5 need code? | No. Mutations check only the weeks they touch (`assertOpen`), so a pending past week refuses nothing; the story proves it with a test | ADR-014, pattern 01 |
| R10 | A Workspace without a timezone entry? | An invariant breach, `500`, as in `GET /weeks/today` | D-04-17, `todayOf` |
| R11 | Does the local command `move-test-account-back` change? | No: no new table or week column | pattern 06, D-08-09 |
| R12 | What else moves with a new endpoint? | `packages/api-client` (`openapi.json` and generated types) is regenerated and committed | pattern 07 |

## Questions for the human

None is blocking.

### Q1 [response] — where the end of the first week stands in the answer

- **Question:** The list and the empty case are one read (story Notes), but the ADR-013 envelope is
  `{ items, nextCursor }`. Is the date one extra field beside them, and is it always given or only
  when no past week exists?
- **Why it matters:** the contract US-08-01-web reads, and one more case to test if it is conditional.
- **Recommended:** one extra field, always given: the Sunday of the first week as `YYYY-MM-DD`, like
  `weekEnd` elsewhere. It is a fixed fact of the account, so no condition is needed; the web shows it
  only when the first page is empty. `totalCount` is the precedent for a field beside the envelope.

### Q2 [response] — the values of the status

- **Question:** The Dashboard answers `not_finalized` / `finalized`; the epic calls the first state
  Pending Reflection. Which values does Reflection use?
- **Why it matters:** US-08-02-api returns the same status, and the web maps it to a badge.
- **Recommended:** `pending` / `finalized`, the epic's terms, with the time of finalization `null`
  while pending. The Dashboard field stays as it is: it also has `outside_reflection`, which cannot
  occur here.

### Q3 [validation] — a well-formed cursor that points outside the list

- **Question:** An undecodable cursor is `400 validation_failed` (ADR-013, D-04-25). What about one
  that decodes to a date that is not a Monday, or to a Monday outside the caller's past weeks?
- **Why it matters:** a crafted cursor must not bring the current week, a future week or a week before
  the first week of use into the list (AC-1, AC-4).
- **Recommended:** not a Monday is `400` with `fieldErrors.cursor: ["invalid_cursor"]`, since no page
  ever gives it. Any Monday is accepted, and the page always stays within first week of use ≤ week <
  current week, so it may be empty.

## Needs an ADR

None.

## Drift

None.
