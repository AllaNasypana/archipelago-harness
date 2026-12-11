---
artifact_type: context
story: US-04-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:08:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: docs/architecture/module-map.md, commit: 3d8739774d61 }
---

# US-04-02-api — Context

## Story in one line

The first HTTP surface of `weeks`: two protected, read-only answers — "today" with the current
week (Monday–Sunday) and "the week of a local date" — computed only by `weeks` in the timezone
history of the caller's Workspace, so the web never computes a date or a week (ADR-014 → Web,
D-04-08, D-04-16). No week row is created, no lock is taken.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 (cont., D22)

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### Glossary — Week

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

#### §6 Domain concepts — Week

> - **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.

#### FR-008 — description

> - **Description:** View/edit Full Name and Timezone; timezone drives week boundaries and "today".

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-04_Contributions_Management.md

#### §4 item 1

> 1. The default Create date is **Today** in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); ADR-014.

#### §4 item 7

> 7. Week boundaries are determined using the timezone fixed for each respective week; changing profile timezone affects future weeks only and never migrates historical Contributions between weeks.

#### §5 default range

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §6 Create dialog — date

> - Date defaults to Today in the timezone of the current week (§4).

#### §6 Edit dialog — cross-week state

> - Show explanatory state when changing Date crosses weeks.

#### CON-AC-06

> - **CON-AC-06:** Default Date is Today in the timezone of the current week (§4, BRD BR-013).

#### CON-AC-07

> - **CON-AC-07:** Future dates are rejected with inline validation.

#### CON-AC-19

> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.

#### CON-AC-21

> - **CON-AC-21:** Each historical week retains its fixed timezone and boundaries.

### docs/adr/ADR-014-weeks-module.md

#### Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Timezone per week — timezone of week W

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Timezone per week — Today

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Contract — week of a local date

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |

#### Contract — week containing an instant

> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |

#### Finalized state — row on first use

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

#### Now

> - **"Now"** still comes from the `Clock` port; the module converts `clock.now()` and never calls
>   `Temporal.Now`.

#### Daylight saving

> A week is therefore not always 168 hours long; nothing may
> assume it is.

### docs/adr/ADR-006-date-time-handling.md

#### Calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Validation

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

#### OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Instants

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/stories/epic-04/decisions.md

#### D-04-08

> The web never computes "today" or a week (ADR-014 → Web,
> ADR-017), so an api read returns today, the current week and the week of a given date
> (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
> link and the cross-week status line use it.

#### D-04-10 — second timezone entry

> A profile timezone change arrives with EPIC-09: CON-AC-21, 22 are proven with a
> second timezone-history entry written by the test (D-03-33).

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
>   the limit of "not in the future") and the current week are the date and the week in the
>   timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs
>   from the profile timezone only between a timezone change and the end of that week (BR-018).
>   No behaviour, story scope, AC or risk changes; the stories already say so (US-04-02-api AC-1,
>   US-04-04-api AC-3).

#### D-04-14 — hands off

> - **Hands off to:** EPIC-09 (§10 item 6: the week boundary after a timezone change — a gap after a
>   move west, an overlap after a move east; suggested rule, to be confirmed and written into
>   ADR-014 by the timezone story: the current week is the latest week that has started, and
>   "today" is the date in its timezone, so the date never goes back)

#### D-04-16

> - **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only
>   from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.
>   The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the
>   Goal pages and every later Contributions story read today through that route and its server
>   adapter.

#### D-04-17

> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a
>   date before the registration or backfilled first week), the week takes the timezone of the
>   Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace
>   with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as
>   `today`).

### docs/stories/epic-03/decisions.md

#### D-03-33

> - **Decision:** For an instant, the Workspace's timezone is that of the entry whose
>   `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest
>   instant ≤ the given instant. Moving east (overlap) the new entry takes over at its own Monday
>   00:00; moving west (gap) the old entry keeps the instant until the new entry's Monday 00:00.

## Existing code

| What                                                                                                | Where                                                               | Use                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WeekCalendar.today(workspaceId, tx): Promise<string>`                                              | `apps/api/src/modules/weeks/application/week-calendar.ts`           | today (D-03-33 owner of the instant, US-03-11-api); reuse                                                                                                               |
| `WeekCalendar.weekOf(workspaceId, date, tx): Promise<WeekRef>`, `WeekRef = { weekStart, timeZone }` | same file; exported by `weeks/contracts/index.ts`                   | week of a local date (US-04-01-api, D-04-17); reuse. It has no week end                                                                                                 |
| `mondayOf`, `timeZoneOfWeek`, `todayOf`, `assertMonday`                                             | `apps/api/src/modules/weeks/domain/week.ts`                         | `mondayOf` throws `RangeError` on a non-`YYYY-MM-DD` or impossible date. A "last day" (Monday + 6) is new and belongs here (ADR-017 Boundary)                           |
| `WeeksModule`                                                                                       | `apps/api/src/modules/weeks/weeks.module.ts`                        | imports only `DatabaseModule`; no controller yet; `Clock` provided as `SystemClock`                                                                                     |
| `SessionGuard`, `@CurrentPrincipal()`                                                               | `apps/api/src/modules/identity/contracts/`                          | protected route (pattern 08); module imports `IdentityModule`                                                                                                           |
| `CallerWorkspace.of(userId, tx)`                                                                    | `apps/api/src/modules/workspaces/contracts/index.ts`                | Workspace of the caller (ADR-011, pattern 08)                                                                                                                           |
| `GetGoal`                                                                                           | `apps/api/src/modules/goals/application/get-goal.ts`                | model for a read: `UnitOfWork.run` → `CallerWorkspace.of` → `weekCalendar.today`                                                                                        |
| `IsCalendarDate()` (code `calendar_date`, 0001–9999 Gregorian, D-03-16)                             | `apps/api/src/modules/goals/presentation/goal-field.validators.ts`  | `weeks` cannot import it (`goals` depends on `weeks` → cycle); this story is its second user, so it may move to `src/common/` (apps/api AGENTS: two concrete use cases) |
| `deadlineVectors`                                                                                   | `packages/shared/src/validation-vectors/deadline.ts`                | calendar-date accept/reject set of the Deadline (D-03-16); reusable in this story's unit tests                                                                          |
| `Cache-Control: no-store` header + OpenAPI header schema                                            | `identity/presentation/account.controller.ts`, `auth.controller.ts` | precedent for Q4                                                                                                                                                        |
| `createE2eApp({ clock })`, `FakeClock`, `createUserWithWorkspace({ withTimeZone })`                 | `apps/api/test/support/`                                            | e2e time control; entry `UTC` from `2000-01-03`; `withTimeZone: false` → the `500` path (pattern 03)                                                                    |
| OpenAPI generation and drift test                                                                   | `openapi:generate`, `test/openapi.e2e-spec.ts`                      | new endpoints regenerate `packages/api-client` (pattern 07)                                                                                                             |

## Answered by the repository

| #   | Question                                                | Answer                                                                                                                                                                                                           | Source                                                                 |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| R1  | Would a `weeks` controller create a Nest module cycle?  | No: `IdentityModule` imports Config, Database, Email, Outbox; `WorkspacesModule` imports Database; neither imports `WeeksModule` (only `workflows/registration` and `goals` do). Whether ADR-014 allows it is Q1 | `identity.module.ts`, `workspaces.module.ts`, `registration.module.ts` |
| R2  | Which today?                                            | `WeekCalendar.today`: the instant from `Clock` in the zone of the entry owning it                                                                                                                                | ADR-014 Today, D-03-33, D-04-14                                        |
| R3  | Which current week?                                     | The Monday on or before today (`mondayOf(today)`) and the Sunday after it, as calendar dates; never "now minus 168 h"                                                                                            | BR-018, ADR-017 Daylight saving, epic §5                               |
| R4  | Week of a date before the first entry or in the future? | Before the first entry: the earliest entry's zone (D-04-17). Future: the latest entry ≤ its Monday (D22). Neither changes the dates of the answer                                                                | D-04-17, BR-018 D22                                                    |
| R5  | Does the read create a week row or take the lock?       | No: read-only, no `WeekLock.assertOpen`; rows are created by the mutations that use them                                                                                                                         | story Notes, ADR-014 row on first use                                  |
| R6  | No valid session?                                       | `401 session_expired` / `session_invalid` from `SessionGuard`                                                                                                                                                    | pattern 08, ADR-008                                                    |
| R7  | How is the Workspace resolved?                          | `CallerWorkspace.of(principal.userId, tx)` inside a short `UnitOfWork.run`; nothing taken from the request                                                                                                       | ADR-011, patterns 01 and 08                                            |
| R8  | Does ADR-011's "other Workspace → 403" test apply?      | No resource by ID, so no `403`/`404`. AC-4 is proven by two Workspaces with different timezone histories each getting their own answer                                                                           | ADR-011, NFR-002                                                       |
| R9  | Workspace without a timezone entry?                     | Invariant breach → `500 internal_error`, as `today`                                                                                                                                                              | D-04-17                                                                |
| R10 | Invalid `date`?                                         | Validated in the DTO → `400 validation_failed` with `fieldErrors.date`, so `mondayOf`'s `RangeError` (a `500`) is never reached                                                                                  | AC-2, ADR-008, pattern 07                                              |
| R11 | How are AC-3 and timezone histories tested?             | Unit: fake `Clock` and fake history (zone west and east of UTC around Monday 00:00, Kyiv DST). e2e: `createE2eApp({ clock })`; a second history entry written by the test                                        | ADR-017 Tests, D-04-10, pattern 03                                     |
| R12 | Is the finalized state of the week in the answer?       | Not asked here: the story gives it to SPECIFICATION                                                                                                                                                              | story Notes                                                            |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** The two reads need `SessionGuard` (`identity`) and `CallerWorkspace` (`workspaces`).
  ADR-014 says `weeks` "depends on no other domain module". May `weeks` get a `presentation/`
  controller that imports `IdentityModule` and `WorkspacesModule`?
- **Why it matters:** where the endpoint, its DTOs and its e2e test live, and the module map's
  `weeks` row and dependency list.
- **Recommended:** Yes, controller in `weeks/presentation/`, as the story's Notes say. Every protected
  module depends on these two foundational modules (pattern 08, ADR-011). ADR-014's next sentence
  says what it guards against: `weeks` never imports its dependents. There is no cycle (R1). The
  module map is updated at acceptance. The alternatives are worse. `contributions` does not exist
  yet, and putting the reads in `goals` would give it a responsibility it does not own. A
  `workflows/` entry is meant for atomic cross-module writes, not for a read.

### Q2 [response] — non-blocking

- **Question:** What are the routes and the fields? Should the answer carry the week's `timeZone`?
- **Why it matters:** the OpenAPI contract that US-04-20-web, US-04-13-web and US-04-19-web
  (the "Show that week" link) consume.
- **Recommended:** `GET /api/v1/weeks/today` → `{ today, weekStart, weekEnd }`, and
  `GET /api/v1/weeks/of?date=YYYY-MM-DD` → `{ weekStart, weekEnd }`, with all three as `YYYY-MM-DD`
  (ADR-006). Leave out `timeZone`. Every consumer named by the story (D-04-08) shows only calendar
  dates, which ADR-020 formats without a timezone. A field nobody reads is speculative (root AGENTS
  §5). Between a timezone change and the end of that week (the D-04-14 hand-off to EPIC-09),
  `today`'s zone (D-03-33) and `weekOf`'s zone can also differ while the dates agree. A later
  story adds `timeZone` when it formats an instant in the week's zone (ADR-020 Instants).

### Q3 [validation] — non-blocking

- **Question:** Which `date` values does the week read accept? Calendar-date rule from Deadline
  (D-03-16) allows 0001-01-01…9999-12-31, but the week of 9999-12-27…31 ends on `+010000-01-02`
  (checked with `temporal-polyfill`), which breaks the `YYYY-MM-DD` wire format (ADR-006).
- **Why it matters:** the DTO rule, its `fieldErrors` code and the unit vectors (AC-2).
- **Recommended:**
  - Use the Deadline's rule (`calendar_date`, years 0001–9999), plus one bound: a date whose week
    ends after 9999-12-31 is refused. That narrows AC-2 for five valid dates, so CLARIFICATION
    records it as a story change. The code is the human's choice: the same `calendar_date`
    (simple, though the date is valid) or a distinct one such as `week_out_of_range`.
  - Future dates are accepted. The week of a future date is defined (R4), and refusing it is
    Create's rule (CON-AC-07), not this read's.
  - 0001-01-01 is a Monday, so the lower bound needs nothing more.
  - The web does not mirror this rule (US-04-20-web reads only today; US-04-13-web and US-04-19-web
    send a DatePicker or saved date), so no shared vector set is needed (ADR-004). The unit tests reuse
    `deadlineVectors` and add the 9999 edge.

### Q4 [nfr] — non-blocking

- **Question:** Should both reads answer with `Cache-Control: no-store`?
- **Why it matters:** "today" depends on the clock and on the caller. US-04-20-web AC-4 requires
  "private to the caller's session (never in a shared cache)".
- **Recommended:** Yes, declared in OpenAPI the way the `account` and `auth` controllers already
  do it.

## Needs an ADR

None, if Q1 is answered as recommended. If the owner reads ADR-014's "depends on no other domain
module" literally, the endpoint's placement is a module-ownership change (root §3.12) and needs an
ADR-014 amendment before SPECIFICATION.

## Drift

- `PRD §7 CT-02 vs BR-013 (v1.7)`: the PRD judges "today" in the profile timezone. BR-013 (and
  D-04-14, ADR-014) judge it in the timezone of the current week. BR-013 wins.
- `BRD Appendix A D15 (and D13) vs BR-013, BR-018, epic §5`: the old decision lines say "profile
  timezone". The rules and the epic say the week's fixed timezone. The rules win (D-04-14).
- `ADR-014 Ownership vs pattern 08 / ADR-011`: see Q1.
