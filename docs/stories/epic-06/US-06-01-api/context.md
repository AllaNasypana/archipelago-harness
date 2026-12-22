---
artifact_type: context
story: US-06-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T13:34:53Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 7d5835876eba }
---

# US-06-01-api — Context

## Story in one line

A protected read that, for a local Monday of the caller's Workspace, answers the week (Monday,
Sunday, fixed timezone), its kind (current / past / future, BRD §6 Week), whether it is finalized,
whether it is open for planning (current week + 4, BR-020 D40) and the last plannable Monday —
without creating a week row. The Weekly Focus page and every later plan write build on it
(D-06-01 item 1).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Week, Finalized Week

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### §6 Week

> - **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decisions 1, 2

> 1. A week starts Monday at 00:00 and ends at the next Monday at 00:00 in the week's fixed timezone (a half-open time interval).
> 2. Plans may be created for the current and future weeks only; retrospective creation is forbidden. A future week is at most 4 weeks after the current week (BRD D40).

#### §2.2 decisions 21, 22

> 21. Past weeks' plans are read-only, even if Weekly Reflection has not finalized those weeks.
> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### §2.3 decision 32

> 32. The selected week is represented by `/weekly-focus?week=YYYY-MM-DD`, where the value is the Monday of that week.

#### §3 Week, Finalized Week

> | Week | Calendar Monday–Monday interval in the timezone assigned to that week; timezone changes do not rewrite past weeks. |

> | Finalized Week | Week finalized through Reflection; historical records are immutable. |

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.4 Week Lifecycle

> - Current/future weeks: creation and changed-version saves are allowed, subject to validation.
> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.
> - Past weeks: Weekly Plan is read-only even if the week is not finalized; no backdated Original Plan or version may be created.

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### §8 Week contract

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §10 QA — weeks

> - [ ] Week boundaries and DST changes use the week's fixed timezone; week query date is a Monday.

#### WF-AC-01, 02

> - **WF-AC-01:** Weekly periods begin Monday 00:00 in the fixed weekly timezone.
> - **WF-AC-02:** Users can create plans for current and future weeks, at most 4 weeks ahead of the current week (BRD D40).

#### WF-AC-27, 28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

#### WF-AC-32

> - **WF-AC-32:** Profile timezone changes do not modify historical week boundaries.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates, now

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-014-weeks-module.md

#### Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Timezone of a week, today

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.
> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Contract — rows used

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker |

#### Week row

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — boundary, other modules

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).
> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 1

> 1. The planning state of a week comes first — kind and finalized state from `weeks`, the
>    plannable range of D40 from the module its SPECIFICATION names (`focus` or `weeks`; a change
>    of what `weeks` owns needs an ADR) (US-06-01-api); the page and every write use it.

#### D-06-02

> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
>   WF-AC-32 is tested with a second timezone entry written by the test.

#### D-06-06 (OPEN)

> - **Question:** The api validates that `week` is a Monday (epic §3). What does `/weekly-focus`
>   show for a date that is not a Monday, or for a value that is not a date? Options: (a) the week
>   that contains that date, with the URL corrected to its Monday; (b) the current week, with the
>   URL corrected; (c) the Not Found page.

## Existing code

| What                                                                                                                                | Where                                                                                  | Use                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `WeekCalendar.currentWeek(workspaceId, tx)` → `{ weekStart, weekEnd }` from `today` via `Clock`                                     | `modules/weeks/application/week-calendar.ts`                                           | the current Monday; reuse                                                                 |
| `WeekCalendar.weekOf(workspaceId, date, tx)` → `{ weekStart, timeZone }` (`WeekRef`)                                                | same                                                                                   | the week's fixed zone (`timeZoneOfWeek`, earliest entry before the first, D-04-17); reuse |
| `WeekStatus.finalizedOf({ workspaceId, dates }, tx)`                                                                                | `modules/weeks/application/week-status.ts`                                             | unlocked, creates no row; reuse for AC-4                                                  |
| `WeekLock` / `WeekRepository.lockShared`                                                                                            | `modules/weeks/application/week-lock.ts`                                               | inserts the week row: **not** for this read (AC-2)                                        |
| domain `mondayOf`, `assertMonday` (throws `RangeError`), `weekEndOf`, `timeZoneOfWeek`                                              | `modules/weeks/domain/week.ts`                                                         | Temporal only here (ADR-017); no Monday-N-weeks-after helper yet                          |
| `GET /weeks/today` (`today`, `weekStart`, `weekEnd`), `GET /weeks/of?date=` (`weekStart`, `weekEnd`; zone deliberately not exposed) | `modules/weeks/presentation/weeks.controller.ts`, `GetToday`, `GetWeekOfDate`          | consumed by the `contributions` and `goals` web features; any change must be additive     |
| `WeekOfQueryDto`: `@IsCalendarDate({ max: '9999-12-26' })` → `calendar_date`                                                        | `modules/weeks/presentation/week-of.query.dto.ts`, `common/calendar-date.validator.ts` | date validation precedent; no Monday constraint exists in any DTO                         |
| `CallerWorkspace`, `SessionGuard`, `@CurrentPrincipal()`                                                                            | `workspaces`/`identity` contracts (pattern 08)                                         | Workspace resolution                                                                      |
| raw `INSERT INTO app.workspace_time_zones …` in a test; `createUserWithWorkspace`                                                   | `modules/weeks/infrastructure/week-of.int-spec.ts`, `test/support/project-fixtures.ts` | precedent for AC-5 and for setting `finalized_at` (D-06-02)                               |
| `focus` module                                                                                                                      | `modules/focus/*/.gitkeep` only                                                        | planned (module map); this story may create its first code                                |

## Answered by the repository

| #   | Question                                        | Answer                                                                                                                                                              | Source                                  |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| R1  | How is the current week found?                  | The week containing `Clock.now()` in the zone of the entry that owns it (`WeekCalendar.currentWeek`); tests move the clock, so "the range moves" (AC-3) is testable | ADR-014 today, ADR-006 Now              |
| R2  | Kind of a week?                                 | `weekStart` < current Monday → past; = → current; > → future; a string compare of Mondays                                                                           | BRD §6 Week, BR-018                     |
| R3  | Plannable range?                                | Current Monday through current Monday + 4 weeks, inclusive; past and later weeks not plannable                                                                      | BR-020 D40, epic §4.4                   |
| R4  | Finalized?                                      | `WeekStatus.finalizedOf`; no row → not finalized; only a past week can be finalized (Glossary)                                                                      | ADR-014 Week row, BR-029                |
| R5  | Must the read create a week row?                | No: rows are created on first use by `assertOpen` of a mutation; reading uses the unlocked read                                                                     | ADR-014, AC-2                           |
| R6  | Timezone of a week before a later entry (AC-5)? | `timeZoneOfWeek` keeps the older entry's zone; the test inserts a second `workspace_time_zones` row                                                                 | ADR-014, D-06-02, `week-of.int-spec.ts` |
| R7  | Authorization?                                  | Read by date, not by ID: `CallerWorkspace` from the principal; no `403` path; no Workspace ID accepted                                                              | ADR-011 Resolution, NFR-002             |
| R8  | Week end on the wire?                           | Sunday as `YYYY-MM-DD` (`weekEndOf`), as `/weeks/today` and `/weeks/of`                                                                                             | ADR-006, `week.response.dto.ts`         |
| R9  | Can `focus` add 4 weeks to a Monday itself?     | No date library outside `weeks/domain`; it asks the `weeks` contract                                                                                                | ADR-017                                 |
| R10 | Does a non-Monday reach the domain?             | Today nothing rejects it in presentation; `assertMonday`'s `RangeError` would surface as `500`, so validation must happen at the DTO                                | `week.ts`, ADR-008                      |

## Questions for the human

### Q1 [scope] — blocking — D-06-06: a `?week=` that is not a Monday

- **Question:** D-06-06 (quoted above). What does `/weekly-focus` show for a non-Monday or a
  non-date — (a) the containing week, URL corrected; (b) the current week, URL corrected; (c) Not
  Found?
- **Why it matters:** the api side. With (a) the web needs a read that resolves any date to its
  Monday — `GET /weeks/of` already does — so AC-2's refusal applies only to this story's read;
  with (b) the web uses `GET /weeks/today`; with (c) the refusal itself drives Not Found.
- **Recommended:** (a), via the existing `GET /weeks/of`; the web never computes the Monday
  (ADR-014 Web) and this read stays Monday-only (epic §3).

### Q2 [rules] — blocking — who owns the plannable range, and where the read lives

- **Question:** Which module answers "open for planning" and the last plannable Monday, and is
  `GET /weeks/today` / `GET /weeks/of` extended or a new read added (story Notes)?
- **Why it matters:** ADR-014 says `weeks` owns three things and nothing else; D40 is a Weekly
  Plan rule. Putting it in `weeks` changes its ownership → an ADR (root §3.12) and the story
  blocks. Extending `/weeks/of` would put a `focus` rule into `weeks/presentation`.
- **Recommended:** `focus` owns the D40 rule (the horizon of 4 weeks lives there) and exposes a
  new read for the Weekly Focus page in `focus/presentation`; `weeks` adds only calendar
  operations to its contract within its ownership — the kind/finalized status (ADR-014 contract
  row "the status of weeks") and "the Monday N weeks after a Monday" (ADR-017: `focus` cannot do
  date arithmetic). `/weeks/today` and `/weeks/of` stay unchanged. Route name: SPECIFICATION
  (epic §12).

### Q3 [response] — the timezone on the wire

- **Question:** AC-1 returns the week's timezone; `GetWeekOfDate` deliberately does not expose it
  (D-04-17). Expose it on the new read?
- **Why it matters:** later reads show a confirmation time "in the timezone of the week" and the
  web formats instants only in a zone from the server (ADR-020, epic packet).
- **Recommended:** yes, as an IANA name on the new read only (additive; existing reads
  unchanged).

### Q4 [errors] — the code for a non-Monday and for the bounds

- **Question:** Which `fieldErrors` code does a valid date that is not a Monday get, and what is
  the upper bound?
- **Why it matters:** no DTO checks a Monday today (R10). The web must tell "not a date" from
  "not a Monday" only if Q1 is not (a).
- **Recommended:** `400 validation_failed` with a new constraint code `monday` on the field
  (`calendar_date` stays for a non-date); the last accepted Monday is `9999-12-20` (its week
  ends inside `YYYY-MM-DD`, as `WeekOfQueryDto`'s `9999-12-26`), and the last-plannable
  arithmetic never passes it in practice. The rule is api-only (the web does not mirror it, so no
  ADR-004 vector set).

### Q5 [response] — what the answer carries besides the week

- **Question:** Should the read also name the current week's Monday (for "Go to the current
  week" and the calendar's dimmed weeks), beside `lastPlannableWeek`?
- **Why it matters:** the web may not compute "today" or the range (ADR-014 Web, ADR-017); a
  later week opened by URL is answered, not `404` (AC-3).
- **Recommended:** yes: `weekStart`, `weekEnd`, `timeZone`, `kind` (`current`/`past`/`future`),
  `finalized`, `plannable`, `currentWeekStart`, `lastPlannableWeekStart`. A later week is `200`
  with `plannable: false`.

## Needs an ADR

None while Q2 keeps the plannable range out of `weeks`. If the human places it in `weeks`, an
ADR amending ADR-014 Ownership is needed first (root §3.12; D-06-01 item 1).

## Drift

None.
