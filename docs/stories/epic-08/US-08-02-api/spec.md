---
artifact_type: specification
story: US-08-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T20:58:53Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-25T20:58:22Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-02-api — Read a past week's attention for its review

## Summary

A signed-in user can read one past week for its review: its dates, timezone and reflection status,
its Tracked Time and, against the Original and the Current Plan, the attention with deviations, the
same numbers as on the Dashboard. The module `reflections` adds the check of the week and its
status; `analytics` keeps the only formulas. Nothing is written and no table is added.

Terms: **first week** = the first week of use (A2). **Current week** = the week of the Workspace's
today (ADR-014 Amendment). **Reviewable week** = first week ≤ week < current week.

## Acceptance criteria

- **AC-1** Given a reviewable week, when its review is read, then the answer gives its Monday, its
  Sunday, its timezone, `pending` with `finalizedAt: null` or `finalized` with the time of
  finalization, Tracked Time, and for the Original and the Current Plan each Goal's Planned, Actual
  and deviation and the Focus and Unplanned Attention. All are unrounded and equal to those of
  `WeekAttention.of`; the deviation is that of the Dashboard's formula. Completed and archived Goals
  are included. _(WR-02, WR-03; WR-AC-08, 09, 10; FR-041; BR-024, BR-026, BR-027; D05, D-06-23,
  D-07-01, D-08-10, D-08-11)_
- **AC-2** Given a week without a confirmed plan, then `original` and `current` are `null`; given a
  confirmed plan and no Contributions, then Planned is given and every Actual, deviation, Focus and
  Unplanned share is `null`. Tracked Time is given in every case, `0` included. _(BR-025; epic §5.1;
  D11, D12)_
- **AC-3** Given a pending week, when a Contribution is added, edited or deleted in it, then the
  next read has the new Tracked Time, Actual, deviations, Focus and Unplanned. _(WR-AC-17; D26)_
- **AC-4** Given a `week` that is not reviewable, not a Monday or not a date, then the answer is
  `400 validation_failed` with the one code of its Errors row under `week`; a date that is not a
  Monday is never rounded to its Monday. A week before the first week is refused also when it holds
  Contributions or a finalized week row. _(WR-AC-47, 48; BR-028; D01, D03, D60,
  D61, D-08-12)_
- **AC-5** Given a timezone history with two entries, then a week on each side of the change has the
  timezone and the dates fixed for it. Another Workspace's plan, Contributions and finalized state
  for the same Monday never change the caller's answer. _(WR-AC-07; BR-018, D25; NFR-002; ADR-011)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Goals' progress of the week; time by Goal and day | US-08-03-api; US-08-04-api, which add parts beside `attention` (D-08-11) |
| The answers; the `version` of a draft (epic §12) | US-08-06-api |
| Pending weeks block no later work (D04) | delivered by US-08-01-api, AC-5 |
| Finalizing, also a week without a plan or time (D01, second half of D11 and D12) | US-08-08-api |
| What the user confirms and the version it is checked against (epic §12, D-08-05) | US-08-09-api; the answer is an object, so a field can be added |
| Names and states kept for a finalized week (D-08-02) | US-08-10-api; until then they are live for a finalized week too |
| WR-AC-18 when finalizing | US-08-10-api AC-4; this read writes nothing |
| The page, the Original/Current toggle, rounding, "<0.1%", "—", No Actual Data, dropping the URL parameter (FR-040, FR-041, BR-026, rendering half of BR-025) | US-08-02-web |
| Insights of BR-027, priority, current progress, all-time minutes | the Dashboard only (R11) |
| `GET /analytics/weeks/{week}/attention`, `GET /analytics/dashboard` | unchanged contracts and answers |

## Design — api

### Endpoints

| Method and path | Auth | Success |
| --- | --- | --- |
| `GET /api/v1/reflections/weeks/{week}` | `SessionGuard` (bearer) | `200`, `Cache-Control: no-store` |

OpenAPI: tag `reflections`, `operationId: getWeekReview`; `200`, `400` and `401` documented.

### Request DTO

Path parameter only. No Workspace ID is accepted.

| Field | Type | Rules |
| --- | --- | --- |
| `week` | `YYYY-MM-DD` | `IsMonday({ max: LAST_WEEK_START })` and `IsCalendarDate({ max: LAST_WEEK_START })` (pattern 07); no trim, no conversion |

`IsMonday` (`weeks/presentation/monday.validator.ts`) passes a value that is not a date or is above
`max`, so each malformed value has exactly one code.

### Response DTO

`WeekReviewResponseDto` is `PastWeekResponseDto`, the item of `GET /reflections/weeks`, plus
`attention`.

| Field | Type | Content |
| --- | --- | --- |
| `weekStart`, `weekEnd`, `timeZone`, `status`, `finalizedAt` | as in the list | same values as the list item of that week; dates, instant and zone per ADR-006, no `Temporal` type (ADR-017) |
| `attention` | object, required | the figures; the week and timezone are not repeated in it |

| `attention` | Type | Content |
| --- | --- | --- |
| `trackedMinutes` | integer ≥ 0 | Tracked Time |
| `goals` | Goal[] | every Goal with minutes in the week, most minutes first, ties by Goal ID; `[]` without time |
| `original` | version or `null` | version 1; `null` without a confirmed plan |
| `current` | version or `null` | the latest confirmed version; `null` exactly when `original` is |

| Part | Fields |
| --- | --- |
| Goal | `goalId`, `name`, `completed`, `archived`, `project { id, name, archived }`, `minutes` |
| version | `version`, `focusMinutes`, `unplannedMinutes`, `focus`, `unplanned` (number or `null`), `goals`: planned Goal[] in plan order, `unplannedGoals`: outside Goal[], most minutes first, ties by Goal ID |
| planned Goal | Goal + `plannedAttention` (integer 1–100), `actual` (number or `null`), `deviation` (number or `null`) |
| outside Goal | Goal + `actual` (number or `null`) |

- `deviation` = `actual − plannedAttention` in percentage points; `null` exactly when `actual` is.
- Outside Goals and the Unplanned total have no `deviation` field (BR-025, epic §5.1).
- A planned Goal without minutes has `actual: 0` when Tracked Time is above 0.

### Errors

Body per ADR-008. No resource is read by ID, so there is no `403` or `404` (R12). The guard answers
first, then the DTO, then the use case.

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E1 | `400 validation_failed` | `week` is not a real date in `YYYY-MM-DD`, or is after `LAST_WEEK_START` (`9999-12-20`), a Monday included | `week: ["calendar_date"]` |
| E2 | `400 validation_failed` | a real date up to `LAST_WEEK_START` that is not a Monday | `week: ["monday"]` |
| E3 | `400 validation_failed` | a Monday up to `LAST_WEEK_START` that is the current week, a future week or a week before the first week | `week: ["week_not_reviewable"]` |
| E4 | `401 session_invalid` / `session_expired` | the guard refuses | none |
| E5 | `500 internal_error` | no timezone entry owns the current instant, an invariant breach | none |

### Authorization

| Question | Answer |
| --- | --- |
| Who | any signed-in user, for their own Workspace |
| Workspace | `CallerWorkspace.of(principal.userId, tx)` inside the Unit of Work (ADR-011, pattern 08) |
| Another Workspace | not addressable; every read filters by the resolved `workspaceId` |
| ADR-011 Tests | nothing is read or changed by ID, so the `403` half does not apply; isolation is the AC-5 row "another Workspace" |

### Domain rules

| Rule | Owner |
| --- | --- |
| The bounds of the past weeks, their Sunday and timezone (BR-018, BR-028) | `weeks/domain`, existing `pastWeeksOf` |
| "This week is reviewable, or it is refused" | `reflections`, one place; US-08-06-api and US-08-08-api use it |
| `pending` / `finalized` (D-08-10) | `reflections/domain`, existing `reflectionStatusOf` |
| Tracked Time, Actual, Focus, Unplanned (BR-024, BR-025) | `analytics`, existing `WeekAttention.of` |
| Deviation (BR-027) | `analytics/domain`, existing `deviationOf` |

### Contracts and modules

| Part | What |
| --- | --- |
| `analytics/contracts` | also exports the existing `deviationOf`, as `weeks/contracts` exports `isMonday` from its domain; `WeekAttentionRead` is unchanged |
| `analytics/contracts`, response parts | also exports the DTO classes of a Goal, a planned Goal and a version (`week-attention.response.dto.ts`) with their mapping, as `projects/contracts` exports `ProjectResponseDto`; no second copy and no import of `analytics/presentation` |
| Reviewable week (`reflections/application`) | takes `workspaceId`, `week` and `tx`; answers `{ weekStart, weekEnd, timeZone }` or throws `WeekNotReviewableError` |
| How it decides | `WeekCalendar.pastWeeks(workspaceId, { before: weekAfter(week, 1), take: 1 }, tx)`; reviewable exactly when the one week returned has the asked `weekStart` (R5). No new operation in `weeks` |
| `WeekNotReviewableError` (`reflections/domain`) | plain class with `code = 'week_not_reviewable'`; the controller maps it to E3 with `ApiErrorException` |
| `GetWeekReview` (`reflections/application`) | one `UnitOfWork.run`, steps below |
| `ReflectionsModule` | also imports `AnalyticsModule`; still exports nothing. `analytics` never imports `reflections` |

`reflections/contracts` stays empty here: US-08-08-api, a workflow, publishes the reviewable-week check
there when it needs it.

Steps of `GetWeekReview`, all with the same `tx`:

1. the caller's Workspace;
2. the reviewable week; a refusal ends here, before any status or figure is read;
3. `WeekStatus.finalizedAtOf` for that week;
4. `WeekAttention.of({ caller, week }, tx)` with the week of step 2, a `WeekRef`
   (D-07-11);
5. each planned Goal of both versions gets `deviationOf(actual, plannedAttention)`, in the use case and
   not in the DTO mapping, as `GetDashboard` does.

Step 3 comes before step 4: under READ COMMITTED an answer of `finalized` then always has the final
minutes (R8). The reverse, `pending` with minutes already final, is accepted: the next read shows
it.

### Persistence

| Topic | Fact |
| --- | --- |
| Schema | no change, no migration |
| Reads per request | fixed, whatever the number of Goals and past weeks: Workspace, timezone history, week row, minutes by Goal, plan versions, Goal summaries (none when no Goal is concerned); one `Clock` read (NFR-010) |
| Locks and rows | none taken, no week row created |

### Side effects

None: no write, outbox event or log call.

### Shared vectors

None: no web form mirrors this rule.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: Original differs from Current | e2e | the whole body of a pending week: literal unrounded shares and deviations of both versions, one `trackedMinutes`; a Goal outside one version is in its `unplannedGoals` without `deviation`; a planned Goal without minutes has `actual: 0` and `deviation: −plannedAttention`; a Completed and an archived Goal are present with their state |
| AC-1: same numbers as the Dashboard | e2e | for the Previous Week, Tracked Time and each version's Focus, Unplanned, `actual` and `deviation` equal those of `GET /analytics/dashboard?period=previous` |
| AC-1: finalized week | e2e | a seeded `finalized_at` comes back as the same instant with `finalized`, together with the figures |
| AC-2: no plan, with time | e2e | `original` and `current` are `null`; `trackedMinutes` and `goals` are given |
| AC-2: plan, no time | e2e | `trackedMinutes: 0`; `plannedAttention` given; `actual`, `deviation`, `focus`, `unplanned` are `null` in both versions |
| AC-2: neither; no write | e2e | `trackedMinutes: 0`, `goals: []`, both versions `null`; no week row exists after the read |
| AC-3 | e2e | in one pending week, a read after the Contribution's create, after its edit and after its delete each has the new `trackedMinutes`, `actual`, `deviation`, `focus` and `unplanned` |
| AC-4: bounds, E3 | unit (reviewable week, real `WeekCalendar` over fakes) | accepted: the first week, the latest past week, a week between; refused: the current week, the next week, `9999-12-20`, the week before the first, `0001-01-01` |
| AC-4: a refusal reads nothing more | unit (use case) | a refused week reads neither week rows nor minutes |
| AC-4: E1, E2 | unit (params DTO) | `calendar_date` alone: `2026-02-30`, `2026-3-16`, `tomorrow`, `9999-12-27`; `monday` alone: a Tuesday and a Sunday; `0001-01-01` and `9999-12-20` pass |
| AC-4: wiring of E1, E2, E3 | e2e | a non-date, a Tuesday of a reviewable week and the current Monday each answer `400` with exactly the `fieldErrors` of their row |
| AC-4: before the first week with data | e2e | with a Contribution and a finalized row in that week the answer is E3 |
| AC-5: two timezone entries | e2e | the week before the change and the week of the change, both past, each have their own `timeZone`, `weekStart` and `weekEnd`; a Contribution on the last Sunday counts only in the first, one on the next Monday only in the second |
| AC-5: another Workspace | e2e | with another user's plan, Contributions and finalized row for the same Monday, the caller gets `pending`, `trackedMinutes: 0` and `null` versions |
| Persistence: fixed number of reads | unit (use case, over counting fakes) | a week with several Goals in both versions reads the Workspace, the history, the `Clock`, the week row, the minutes, the plan and the Goal summaries once each |
| Step 3 before step 4 | unit (use case) | the minutes are not read until the status has resolved, as `get-dashboard.spec.ts`, "does not read the minutes of a previous week until the finalized state has resolved (AC-1)" |
| E4: before E1 | e2e | no token and an invalid token, each with the malformed `week` `tomorrow`, answer `401 session_invalid`, not `400`; `session_expired` is the guard's own case, covered by `test/session-guard.e2e-spec.ts`, "lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)" |
| E5 | e2e | a Workspace without a timezone entry answers `500 internal_error` |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | the operation has the required path parameter `week`, `200` with `no-store`, `400` and `401`; `attention` is required; `original`, `current`, `finalizedAt` and `deviation` are nullable; outside Goals have no `deviation` |
| Response header | e2e | the `200` has `Cache-Control: no-store` |

The deviation formula itself is covered by `analytics/domain/dashboard.spec.ts`.

## Feedback addressed

Round of 2026-12-25T20:58:22Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Tests, row E4: both refused sessions are sent with a malformed `week` and expect `401`, so the row fails if the DTO answers before the guard |
| F2 (non-blocking) | Response DTO: `unplannedGoals` names the tie rule of `attention.goals`, as `mostMinutesFirst` in `analytics/domain/week-attention.ts` orders both |

## Open points

- A plan of a past week is made by confirming it with the `FakeClock` inside that week and moving
  the clock on; past the access-token lifetime the user signs in again (R16, pattern 03).
- The second timezone entry is written by the test (D-05-03), a finalized week by `insertWeek` with
  a given `finalizedAt` (D-04-10). `insertWeek` is a plain `INSERT` and `finalizeWeek` writes `now()`:
  a week that already has a row, such as one planned or tracked through the api, needs its
  `finalized_at` set to the given instant another way.
- `CountingWeekRepository` (`test/support/week-use-case-fakes.ts`) finalizes no week and answers at
  once; the ordering case needs a status that waits, as in `get-dashboard.spec.ts`.
- OpenAPI schemas are keyed by class name: a new DTO class needs a name no other module uses.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07).
- At acceptance: the `reflections` row of the module map (the read, the dependency on `analytics`)
  and the `analytics` row (what its contract now exports).
