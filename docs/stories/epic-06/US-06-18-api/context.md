---
artifact_type: context
story: US-06-18-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T12:21:46Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: fd7f0cc00e8e }
---

# US-06-18-api — Context

## Story in one line

`GET /focus/planning-state?week=<Monday>` (US-06-01-api, module `focus`) gains three dates the web
may not compute itself (ADR-014 → Web, ADR-017): `previousWeekStart` and `nextWeekStart` (the
Mondays one week before and after the asked week) and `lastPlannableWeekEnd` (the Sunday of the
last plannable week, moving with the current week, BR-020 D40). They come from the `weeks`
calendar operations (D-06-08, D-06-24). Every other field, refusal and the no-row, own-Workspace
behaviour stay as they are; OpenAPI and the generated client are regenerated.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-032

> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-02

> - **WF-AC-02:** Users can create plans for current and future weeks, at most 4 weeks ahead of the current week (BRD D40).

#### WF-AC-27

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.4 Week Lifecycle — range

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.

#### §7 Navigation

> **Navigation:** `/weekly-focus` defaults to the current week; `?week=YYYY-MM-DD` is the URL source of truth for an explicitly selected week. Week navigation must support refresh and browser Back/Forward. Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only. A calendar in the week control opens any week (BRD D40).

#### §8 Week contract

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

### docs/stories/epic-06/decisions.md

#### D-06-01 item 1

> 1. The planning state of a week comes first — kind and finalized state from `weeks`, the
>    plannable range of D40 from the module its SPECIFICATION names (`focus` or `weeks`; a change
>    of what `weeks` owns needs an ADR) (US-06-01-api); the page and every write use it.

#### D-06-06

> - **Decision:** (a). A valid date that is not a Monday opens the week that contains it, and the
>   URL is corrected to that week's Monday; the web gets the Monday from the existing
>   `GET /weeks/of` and never computes it. A value that is not a date opens the current week (URL
>   corrected). The planning-state read of US-06-01-api accepts only a Monday and refuses anything
>   else with `400`.

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`. The planning state of a week is a new read in `focus/presentation`.
>   `weeks` only adds calendar operations to its contract within ADR-014 Ownership (the status of a
>   week; the Monday N weeks after a Monday, ADR-017); `GET /weeks/today` and `GET /weeks/of` stay
>   unchanged. No ADR is needed. Settles the module named in D-06-01 item 1.

#### D-06-24

> - **Decision:** Contract gap: `GET /focus/planning-state` (US-06-01-api) gives `weekStart`,
>   `weekEnd`, `currentWeekStart` and `lastPlannableWeekStart`, but the week control needs the
>   previous and next Mondays and the calendar needs the Sunday of the last plannable week, and the
>   web computes no week boundary (ADR-014 → Web, ADR-017). A new api story, US-06-18-api, adds
>   `previousWeekStart`, `nextWeekStart` and `lastPlannableWeekEnd` to that read, from the `weeks`
>   calendar operations; the rest of the read is unchanged. US-06-01-web is dropped and replaced by
>   US-06-19-web (same ACs, `depends_on: US-06-18-api`), which only renders these dates.

### docs/adr/ADR-014-weeks-module.md

#### Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — boundary

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — validation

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

## Existing code

The dependency's contract is `docs/stories/epic-06/US-06-01-api/spec.md` (read it whole): the
endpoint, `WeekPlanningStateQueryDto`, the eight response fields, AC-1…AC-6 and their errors
(`400 validation_failed` `calendar_date` / `monday` / `whitelist_validation`, `401`, `500
internal_error` without a timezone entry), no `403`/`404`, no week row written.

| What                                                                                                          | Where (`apps/api/src/modules/…` unless stated)                                                                                                            | Use                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GetWeekPlanningState.execute({ userId, week })`, `WeekPlanningState`                                         | `focus/application/get-week-planning-state.ts`                                                                                                            | the read to extend: one `UnitOfWork.run`, `CallerWorkspace.of` → `positionOf` → `PlanningRange.from` → `finalizedOf` (past only); spreads `position` into the result |
| `WeekPlanningStateResponseDto.from`                                                                           | `focus/presentation/week-planning-state.response.dto.ts`                                                                                                  | `Object.assign` of the state; `ApiProperty(date(...))` with the `YYYY-MM-DD` pattern for each date field                                                             |
| `PlanningRange.from(current)`, `PlanningRangeValue`, `PLAN_HORIZON_WEEKS`, `isPlannable`, `planningRefusalOf` | `focus/application/planning-range.ts`, `focus/domain/planning-range.ts`                                                                                   | the D40 range; also used by the plan writes and Carry Forward (do not change their behaviour)                                                                        |
| `WeekCalendar.weekAfter(weekStart, count)` (sync, in the contract)                                            | `weeks/application/week-calendar.ts` → `weeks/domain/week.ts` `weekAfter`                                                                                 | the Monday N weeks after a Monday, DST-safe; negative `count` gives an earlier Monday                                                                                |
| `weekAfter(week, -1)` precedent                                                                               | `focus/application/get-carry-forward.ts:36`                                                                                                               | the preceding Monday through the contract, US-06-09-api                                                                                                              |
| `WeekCalendar.positionOf` → `WeekPosition { weekStart, weekEnd, timeZone, kind, currentWeekStart }`           | `weeks/application/week-calendar.ts`                                                                                                                      | gives the asked week's Sunday; no other Sunday is in the contract                                                                                                    |
| `weekEndOf(weekStart)` (Monday + 6 days, throws `RangeError` on a non-Monday)                                 | `weeks/domain/week.ts` only, not exported by `weeks/contracts`                                                                                            | the Sunday of `lastPlannableWeekStart` needs a contract operation (R2)                                                                                               |
| `LAST_WEEK_START = '9999-12-20'`, `IsMonday`, `isCalendarDate` (years 0001–9999)                              | `weeks/presentation/monday.validator.ts`, `src/common/calendar-date.validator.ts`                                                                         | the accepted `week` range is `0001-01-01` … `9999-12-20` (Q1)                                                                                                        |
| Unit spec (exact keys, `toEqual` of the whole state at lines ~43–57, ~83, ~96)                                | `focus/application/get-week-planning-state.spec.ts`                                                                                                       | existing expectations to extend with the three fields (R3)                                                                                                           |
| E2e spec (`KEYS` list ~line 16, `toEqual` at ~51, ~84, ~100; clock-move case ~89)                             | `apps/api/test/focus-planning-state.e2e-spec.ts`                                                                                                          | same; the clock-move case is where AC-2's "moves with the current week" belongs                                                                                      |
| OpenAPI check of `getWeekPlanningState`                                                                       | `apps/api/test/openapi.e2e-spec.ts:1020`                                                                                                                  | existing operation assertion                                                                                                                                         |
| Generated type of the response                                                                                | `packages/api-client/src/generated/types.gen.ts` (~line 496)                                                                                              | regenerated by `pnpm --filter @archipelago/api openapi:generate`, never edited                                                                                       |
| Test helpers                                                                                                  | `apps/api/test/support/week-e2e.ts` (`weekCaller`, `getWith`), `week-fixtures.ts` (`weekRowsOf`, `insertWeek`), `fake-clock.ts`, `week-use-case-fakes.ts` | reuse                                                                                                                                                                |

No consumer of `getWeekPlanningState` exists in `apps/web/src` yet (US-06-19-web is the first).

## Answered by the repository

| #   | Question                                                                                     | Answer                                                                                                                                                                                                                                                                                                                                                                                | Source                              |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| R1  | Which module and endpoint?                                                                   | `focus`, the existing `GET /focus/planning-state`; field names fixed by the owner: `previousWeekStart`, `nextWeekStart`, `lastPlannableWeekEnd`                                                                                                                                                                                                                                       | D-06-08, D-06-24                    |
| R2  | How does `focus` get the dates without date arithmetic?                                      | Previous / next: `WeekCalendar.weekAfter(week, -1 / +1)` (as Carry Forward). The last plannable Sunday: `weekEndOf` is not in the contract, so `weeks` adds a calendar operation to `WeekCalendar` (e.g. a sync delegator of `weekEndOf`, like `weekAfter`); the exact signature is a SPECIFICATION choice. Within ADR-014 Ownership ("identity and boundaries of a week"), so no ADR | D-06-08, ADR-014, ADR-017           |
| R3  | Story AC-3 says "unchanged", but US-06-01-api AC-1 and its tests assert _exactly_ eight keys | "Unchanged" means every existing field's value and every refusal; the key set grows by the three fields (D-06-24). The exact-key and `toEqual` expectations of the unit and e2e specs above are extended, not loosened; PLANNING lists them under Changes and TEST_FIRST in `tests.md`                                                                                                | D-06-24, root AGENTS.md §6          |
| R4  | Are the new dates given for every week, also past, beyond-range and the last plannable one?  | Yes: story AC-1 "Given a Monday"; the web disables Next on the last plannable week from `lastPlannableWeekStart` (README → Week control, US-06-19-web)                                                                                                                                                                                                                                | story AC-1, D-06-24                 |
| R5  | Does `lastPlannableWeekEnd` follow the clock?                                                | Yes: it is the Sunday of `lastPlannableWeekStart`, which moves with `currentWeekStart` (US-06-01-api AC-3); tested with `FakeClock`                                                                                                                                                                                                                                                   | BR-020 D40, story AC-2              |
| R6  | Timezone or DST effects?                                                                     | None: the three are calendar dates (`YYYY-MM-DD`), computed in `weeks/domain` with `Temporal.PlainDate`; no instant involved                                                                                                                                                                                                                                                          | ADR-006, ADR-017, BR-018            |
| R7  | New refusals, authorization, rows, logging?                                                  | None: no new error, still no `403`/`404`, Workspace only from the session, no week row created, no log line                                                                                                                                                                                                                                                                           | US-06-01-api spec, ADR-011, NFR-002 |
| R8  | Shared validation vectors?                                                                   | None: no request field changes                                                                                                                                                                                                                                                                                                                                                        | ADR-004                             |

## Questions for the human

### Q1 [response] — non-blocking

- **Question:** At the two bounds the read accepts, the neighbour falls outside what the read
  itself accepts: for `week=0001-01-01` the previous Monday is `0000-12-25` (year 0, refused as
  `calendar_date`), and for `week=9999-12-20` (`LAST_WEEK_START`) the next Monday is `9999-12-27`
  (above the bound, refused). Neither throws (checked with `temporal-polyfill`). What do the fields
  say there?
- **Why it matters:** the response type (nullable or not) for `previousWeekStart` /
  `nextWeekStart`, the edge tests, and whether US-06-19-web must handle `null`.
- **Options:** (a) `null` at those two bounds (the fields are `string | null`); every Monday the
  read emits stays inside `0001-01-01 … 9999-12-20`, and the web disables the link. (b) Return the
  computed Monday as it is, as US-06-09-api accepted a year-0000 `weekStart` for Carry Forward
  (its C1: unreachable from the web); a link there answers `400` and D-06-06 opens the current
  week.
- **Recommended:** (a): unlike the Carry Forward label, these values are navigation links, so the
  read should only name a week it can open. (b) is acceptable if the owner prefers non-nullable
  fields; then a test pins the two edge values.

## Needs an ADR

None. Adding a calendar operation to the `weeks` contract is within ADR-014 Ownership and allowed
by D-06-08.

## Drift

None.
