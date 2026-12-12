---
artifact_type: context
story: US-05-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:27:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-05-01-api — Context

## Story in one line

Add to the `weeks` contract the ADR-014 operation "the week containing an instant": for one or
many server timestamps of a Workspace, return each one's local Monday and the timezone of that
week, in one history read, plus an unlocked "is that week finalized" answer — so that `goals`
can lock the week of a Progress Event (US-05-02-api) and show each Event's week, timezone and
Finalized flag (US-05-04-api). No REST endpoint, no new table, no `Temporal` type across the
contract.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 (cont., D22)

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.3 rule 1

> 1. Each Progress Event belongs to the week containing its actual server timestamp, interpreted using the timezone fixed for that week.

#### §2.3 rule 6

> 6. Profile timezone changes do not reassign historical Events to other weeks.

#### §2.3 rule 7

> 7. Mark **only Events from finalized weeks** as `Finalized`; newer Events in open weeks are not marked finalized. Avoid an inaccurate global “Week finalized” label for a mixed history.

#### PRG-AC-29

> - **PRG-AC-29:** Events belong to the week containing their server timestamp under that week's fixed timezone.

#### PRG-AC-30

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

#### §8 week attribution

> - Week attribution comes from the `weeks` contract; the web shows an Event's date and time in the timezone of the Event's week, which the API returns with the data (ADR-020). No client-clock authority.

#### §10 closing note

> The week of an Event and its Finalized marker come from the `weeks` contract (ADR-014).

### docs/stories/epic-05/decisions.md

#### D-05-01 item 1

> 1. `weeks` first gives the week of an instant, with its timezone (US-05-01-api): ADR-014 lists
>    "the week containing an instant" for a Progress Event, and `WeekCalendar` has only the week
>    of a local date. Both the write and the history use it.

#### D-05-03

> - **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and
>   nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive
>   refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at`
>   is set by the test or a seed; PRG-AC-29 and §2.3.6 with a second timezone-history entry written
>   by the test (D-03-33). PRG-AC-33 is proven here only as "setting a week finalized changes no
>   Event"; EPIC-08 proves it with its Finalize workflow, and the race of a Finalize with a running
>   progress update.

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the
>   timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
>   from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
>   `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
>   from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
>   they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
>   returned timezone.

### docs/stories/epic-03/decisions.md

#### D-03-33

> - **Decision:** For an instant, the Workspace's timezone is that of the entry whose
>   `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest
>   instant ≤ the given instant. Moving east (overlap) the new entry takes over at its own Monday
>   00:00; moving west (gap) the old entry keeps the instant until the new entry's Monday 00:00.
>   `weeks` implements it in US-03-11-api and unit-tests it with two entries both ways; EPIC-04
>   and EPIC-09 (which writes the second entry) inherit it.

### docs/stories/epic-04/decisions.md

#### D-04-17

> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a
>   date before the registration or backfilled first week), the week takes the timezone of the
>   Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace
>   with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as
>   `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).

### docs/adr/ADR-014-weeks-module.md

#### Decision — Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision — timezone of a week

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision — today

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Decision — Contract

> Other modules use only these operations, inside their own transaction:

#### Contract — the week containing an instant

> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |

#### Contract — the status of weeks

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker |

#### Decision — week row

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

### docs/adr/ADR-017-date-library.md

#### Decision — Boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

#### Decision — Now

> - **"Now"** still comes from the `Clock` port; the module converts `clock.now()` and never calls
>   `Temporal.Now`.

#### Decision — Tests

> - **Tests.** The module's unit tests cover, with a fake `Clock`: a week across the spring and the
>   autumn clock change in `Europe/Kyiv`, a timezone west and east of UTC around Monday midnight,
>   `UTC`, and a zone with a non-hour offset.

#### Consequences — missing operation

> - A need for timezone arithmetic outside `weeks` is a sign that the `weeks` contract lacks an
>   operation; it is added there instead of importing the library elsewhere.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — Instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — Calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — Now

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — Instants

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

## Existing code

| What                                                                                                             | Where                                                                                    | Use                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WeekCalendar` (`startHistory`, `today`, `currentWeek`, `weekOf(date)`, `dayBounds`)                             | `apps/api/src/modules/weeks/application/week-calendar.ts`                                | the class the new instant operation belongs to; `weekOf` reads `history.listOf` once and computes                                                                                  |
| `WeekRef { weekStart, timeZone }`                                                                                | same file, exported from `weeks/contracts/index.ts`                                      | fits AC-1's answer as is                                                                                                                                                           |
| `weekContaining(instant, tz)`, `todayOf(history, now)`, `timeZoneOfWeek(history, W)`, `mondayOf`, `assertMonday` | `apps/api/src/modules/weeks/domain/week.ts`                                              | domain functions (only file importing `temporal-polyfill`); `todayOf` implements D-03-33's owner rule and throws `weeks: no timezone entry for the instant` before the first entry |
| `WeekStatus.finalizedOf({ workspaceId, dates }, tx)`                                                             | `apps/api/src/modules/weeks/application/week-status.ts`                                  | unlocked, creates no row, a week without a row is open; maps any date (a Monday too) to its Monday                                                                                 |
| `WeekRepository.finalizedAmong` / `lockShared`                                                                   | `weeks/application/week-repository.ts`, `weeks/infrastructure/prisma-week-repository.ts` | one `SELECT … ANY(date[])` with no lock / insert-then-`FOR SHARE` (the US-05-02-api lock, `WeekLock.assertOpen`)                                                                   |
| `TimeZoneHistoryRepository.listOf`                                                                               | `weeks/application/time-zone-history-repository.ts`                                      | one query per call: all entries of a Workspace                                                                                                                                     |
| `Clock`, `FakeClock`                                                                                             | `apps/api/src/common/clock.ts`, `apps/api/test/support/fake-clock.ts`                    | ADR-006 "now"                                                                                                                                                                      |
| `WEEK_VECTORS` (Monday 00:00 boundaries per zone)                                                                | `apps/api/test/support/week-vectors.ts`                                                  | reuse for AC-1                                                                                                                                                                     |
| two-entry `east` / `west` histories                                                                              | `apps/api/src/modules/weeks/domain/week.spec.ts` (`todayOf with two entries`)            | the D-03-33 cases to mirror for AC-3                                                                                                                                               |
| `insertWeek(ws, monday, finalized)`, `finalizeWeek`, `weekRowsOf`                                                | `apps/api/test/support/week-fixtures.ts`                                                 | AC-4: seed a finalized week, prove no row is created                                                                                                                               |
| `createUserWithWorkspace()` (one `UTC` entry from `2000-01-03`)                                                  | `apps/api/test/support/project-fixtures.ts`                                              | int tests; a second entry is a raw `INSERT INTO app.workspace_time_zones` (pattern at line ~40), no helper yet                                                                     |
| import restriction of `temporal-polyfill`                                                                        | `apps/api/.oxlintrc.json`                                                                | the new code outside `weeks/domain/` may not import it                                                                                                                             |

Readers (not in this story): `goals` already depends on `WeekCalendar` (`goal-references.ts`,
`get-goal.ts`); `contributions` uses `WeekStatus.finalizedOf` in `list-contributions.ts`.

## Answered by the repository

| #   | Question                                                  | Answer                                                                                                                                               | Source                                                |
| --- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| R1  | Does the contract already answer the week of an instant?  | No: only of a local date (`weekOf`) and of now (`today`, `currentWeek`); the domain has `weekContaining` and the owner rule in `todayOf`             | `week-calendar.ts`, `week.ts`; D-05-01                |
| R2  | Which Workspace?                                          | The caller passes `workspaceId`, resolved by its own use case through `CallerWorkspace`; `weeks` never takes it from a request                       | ADR-011 Resolution; `weekOf` signature                |
| R3  | Inside which transaction?                                 | The caller's (`TransactionContext` argument), as every `WeekCalendar` call                                                                           | ADR-014 Contract; api-patterns §1                     |
| R4  | Types across the contract                                 | instant `Date` in, `weekStart` `YYYY-MM-DD` and IANA `timeZone` out; no `Temporal`                                                                   | ADR-017 Boundary, ADR-006                             |
| R5  | AC-2 without a query per instant                          | One `history.listOf` per call, then pure computation per instant; the finalized read is one `finalizedAmong` query                                   | `week-calendar.ts`, `prisma-week-repository.ts`       |
| R6  | Can AC-4 reuse `finalizedOf`?                             | Yes: `mondayOf(Monday) = Monday`, it takes no lock and creates no row; whether to reuse it or add a combined read is the spec's choice (story Notes) | `week-status.ts`; ADR-014 week row                    |
| R7  | Where does "now" come from in tests?                      | `FakeClock`; instants in the tests are explicit `Date`s                                                                                              | ADR-006, ADR-017 Now                                  |
| R8  | Can a Progress Event's timestamp precede the first entry? | No in practice: registration writes the first entry from its own week; the backfill migration used each owner's registration week                    | ADR-014 Timezone per week; migration `20261204105503` |
| R9  | Which unit tests are required?                            | Kyiv spring and autumn DST weeks, a zone west and east of UTC around Monday 00:00, `UTC`, a non-hour offset                                          | ADR-017 Tests                                         |
| R10 | How are finalized weeks and timezone changes produced?    | By the test: `finalized_at` via `insertWeek`/`finalizeWeek`; a second `workspace_time_zones` row written by the test                                 | D-05-03, D-03-33                                      |
| R11 | Endpoint, OpenAPI, BFF?                                   | None: contract only; readers are US-05-02-api and US-05-04-api                                                                                       | story Notes                                           |

## Questions for the human

### Q1 [rules] — The week and timezone of an instant in the gap after a westward timezone change — blocking

- **Question:** With the `west` history of `week.spec.ts` (Kyiv from 2026-10-26, New York from
  2026-11-02), the instant `2026-11-02T02:00Z` is owned by Kyiv (D-03-33), so `today` and
  `currentWeek` say week **2026-11-02**. But that week's fixed timezone (ADR-014 "greatest ≤ W")
  is **America/New_York**, where the instant is Sunday 2026-11-01 21:00 — before the week
  starts. For the up-to-a-day gap, which week and which timezone does the contract return?
  - **A** — week 2026-11-02 (as `today`), timezone = the week's fixed zone (New York): matches
    BR-018 / PRG-AC-29 wording; US-05-04 would show a Sunday time under a Monday week.
  - **B** — week 2026-11-02 (as `today`), timezone = the owning entry's zone (Kyiv): the shown
    time stays inside the week and equals "today"; the zone then differs from the week's fixed
    zone only inside the gap.
  - **C** — week 2026-10-26 (the latest week whose start, in its own zone, is ≤ the instant),
    timezone Kyiv: consistent boundaries, but then an Event saved "now" is not in `currentWeek`.
- **Why it matters:** fixes AC-1/AC-3 test vectors; US-05-02 locks the returned week and must
  lock the current week for an Event saved now (C14, PRG-AC-31); US-05-04 displays the Event in
  the returned zone (epic §8, ADR-020); EPIC-08's Start/End progress (BR-030) uses week
  boundaries as instants, which the gap instant lies outside. Reachable only after EPIC-09.
- **Recommended:** **B** — the week must equal `currentWeek` for `clock.now()` (D-03-33, ADR-014
  "today"), and the zone that made the instant fall into that week is the only one that shows it
  inside the week; outside the gap B and A give the same answer.

### Q2 [errors] — An instant before the Workspace's first timezone entry — non-blocking

- **Question:** `todayOf` throws (invariant breach, `500`) for an instant before the first entry;
  D-04-17 gives a local date before it the earliest entry's zone. Which holds for an instant?
- **Why it matters:** one unit test and the error path of the readers.
- **Recommended:** throw, as `today` does (a plain `Error`, `500`): a server timestamp cannot
  precede registration (R8), so such an instant is a data error, not a case to answer; a Workspace
  with no entry is a `500` either way (D-04-17).

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

None: api story.
