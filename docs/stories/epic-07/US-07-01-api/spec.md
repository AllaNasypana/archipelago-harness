---
artifact_type: specification
story: US-07-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T08:56:16Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-23T08:55:44Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-01-api — Read the Dashboard week with both plan versions compared

## Summary

A signed-in user reads the current or the previous week as one Dashboard answer: which week it is,
whether it is finalized, its Tracked Time, and its Original and Current plan versions compared with
the recorded minutes, deviations included. The read is built on `WeekAttention`; it writes nothing
and adds no table. US-07-02-api and US-07-03-api extend the same answer.

## Acceptance criteria

- **AC-1** Given `period=current`, `period=previous` or no `period` (read as `current`), when the
  Dashboard is read, then the answer names the period, the week's Monday and Sunday, and its
  finalization: `null` for the current week, `not_finalized` or `finalized` for a previous week
  inside Reflection, with or without a plan. The current week is judged in the timezone that owns
  now. Any other `period` value is refused with `400 validation_failed`.
  _(AD-AC-02, AD-AC-32; FR-034; BR-018; D-03-20; C1, C2)_
- **AC-2** Given a confirmed plan and tracked time, then the answer gives Tracked Time in minutes
  and, for the Original and for the Current version, its number, Focus and Unplanned Attention
  (minutes and share), each Focus Goal (name, state, minutes, Planned, Actual, deviation) and each
  Goal outside the version that has minutes (minutes and share), everything unrounded. A Focus Goal
  without minutes has Actual 0 and deviation −Planned. A Goal only in the Original is Focus under
  the Original and Unplanned under the Current, with the same Tracked Time.
  _(AD-AC-10…13, 15, 17, 23, 43; BR-024, BR-026, BR-027)_
- **AC-3** Given no confirmed plan, then Tracked Time is given, both versions are `null` and there
  is no minutes row per Goal, also when a carry-forward draft would exist. Given a plan and no
  Contributions, then Tracked Time is 0, each Planned value is given, and every Actual, share and
  deviation is `null`, never 0. _(AD-AC-24, 26, 30, 49, 50; BR-025; C3)_
- **AC-4** Given a previous week that lies before the first week of use, then the answer has its
  Tracked Time and the finalization `outside_reflection`; a previous week that is itself the first
  week of use is inside Reflection. _(AD-AC-53; D69, A2, BR-028; C1)_
- **AC-5** Given a permitted change of a Contribution in the previous, not finalized week, then the
  next read has the new values; given data in another user's Workspace, then the caller's answer
  holds none of it. _(AD-AC-05, AD-AC-33; NFR-002; ADR-011)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Minutes per Goal in a week without a confirmed plan | C3; `GET /analytics/weeks/{week}/attention` keeps its `goals` |
| Priority, progress, all-time minutes of a Goal | US-07-02-api |
| Insights (BR-027 second part) | US-07-03-api |
| Page, sections, toggle, empty states and actions, dropping a bad `period` from the URL, rounding and "<0.1%" (FR-034, FR-035, FR-038, BR-026 display, D71, AD-AC-31) | the web stories; the api gives the unrounded values and the states |
| Review Week | EPIC-08 (D-07-02) |
| Immutability of a finalized week (AD-AC-34) | the write side refuses the change already; this story only reads. EPIC-08 proves it on a really finalized week (D-07-02) |
| Measuring NFR-010 / D67 | EPIC-11 (backlog.md, row NFR-010); here the number of queries is fixed |
| A "data version" in the answer (epic §11) | no AC needs one: each version carries its plan number, both come in one read, and the answer is `no-store` |

## Design — api

### Endpoints

| Method and path | Auth | Success |
| --- | --- | --- |
| `GET /api/v1/analytics/dashboard` | `SessionGuard`, bearer | `200`, `Cache-Control: no-store`; operationId `getDashboard`, tag `analytics` |

It joins `AnalyticsController`. `GET /analytics/weeks/{week}/attention` keeps its response body and
its OpenAPI schemas.

### Request DTO (query)

| Field | Type | Rules |
| --- | --- | --- |
| `period` | `'current' \| 'previous'`, optional, OpenAPI default `current` | `@IsOptional() @IsIn(...)`, as `ListGoalsQueryDto.view`; exact, no trim and no case folding; missing = `current` |

### Response DTO

| Field | Type | Meaning |
| --- | --- | --- |
| `period` | `current` \| `previous` | the kind of the week; the period applied, also when none was sent |
| `weekStart`, `weekEnd` | `YYYY-MM-DD` | Monday and Sunday |
| `finalization` | `not_finalized` \| `finalized` \| `outside_reflection`, nullable | `null` only for `period: current` |
| `trackedMinutes` | integer ≥ 0 | all Contributions of the week |
| `original` | version, nullable | version 1; `null` = No Confirmed Plan |
| `current` | version, nullable | the latest confirmed version; `null` exactly when `original` is |

Version:

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | integer ≥ 1 | number of the version |
| `focusMinutes`, `unplannedMinutes` | integer ≥ 0 | sum to `trackedMinutes`; 0, not `null`, without tracked time |
| `focus`, `unplanned` | number, nullable | unrounded share in %; `null` when `trackedMinutes` is 0 |
| `goals` | Focus Goal rows | every Goal of the version, in the order `WeekAttention` gives (plan order) |
| `unplannedGoals` | outside rows | Goals with minutes outside the version, in the order `WeekAttention` gives (most minutes first, then Goal ID) |

Goal rows:

| Field | Rows | Type |
| --- | --- | --- |
| `goalId`, `name`, `completed`, `archived`, `project { id, name, archived }` | both | live state, as in `AttentionGoalResponseDto` |
| `minutes` | both | integer ≥ 0 |
| `actual` | both | number, nullable; unrounded % |
| `plannedAttention` | Focus | integer 1–100 |
| `deviation` | Focus only | number, nullable; unrounded pp |

- With one confirmed version, `original` and `current` have equal content.
- There is no top-level `goals` (C3), no `timeZone` (no AC asks for it) and no Workspace ID.
- `deviation` goes on new Dashboard DTOs, not on `AttentionPlannedGoalResponseDto` or
  `VersionAttentionResponseDto`, which the attention route uses. Its Project and outside-row DTOs
  are reused as they are.
- Nullable versions use the pattern 07 form (`type: () => X, nullable: true`).

### Errors

ADR-008 format.

| Status and code | When |
| --- | --- |
| `400 validation_failed`, `fieldErrors.period: ['is_in']` | another value, an empty value, a repeated key |
| `400 validation_failed`, `fieldErrors.<key>: ['whitelist_validation']` | an unknown query key |
| `401 session_invalid` / `session_expired` | the guard refuses the session (pattern 08) |

A Workspace without a membership or a timezone entry is a broken invariant: `500 internal_error`,
as on the existing week reads; no new handling.

### Authorization

Any signed-in user, for their own Workspace, resolved with `CallerWorkspace.of(userId, tx)`. No ID
is accepted, so there is no `403` or `404`; the ADR-011 test is the second user's own answer.

### Domain rules

| Rule | Owner |
| --- | --- |
| First week of use = the smallest `effectiveFromWeek` of the Workspace's timezone history (A2, ADR-014): a pure function | `weeks`, `domain/week.ts` |
| The week `n` calendar weeks from the current one, with its zone (BR-018, D-04-17), from one history read and one `Clock` read | `weeks`, `WeekCalendar` |
| Shares, Focus and Unplanned (BR-024, BR-025) | `analytics`, `weekAttentionOf`, unchanged and not copied |
| Deviation = `actual − plannedAttention`, not rounded; `null` when `actual` is `null` (BR-027): a pure function | `analytics`, `domain/` |
| Finalization, first match wins: current period → `null`; week before the first week of use → `outside_reflection`; finalized → `finalized`; else `not_finalized` | `analytics`; `weeks` publishes the first week and the finalized state only |

### Contracts between modules

| Contract | Change |
| --- | --- |
| `WeekCalendar.relativeWeek(workspaceId: string, weeksFromCurrent: number, tx): Promise<RelativeWeek>` | new; `RelativeWeek = WeekRef & { weekEnd: string; firstWeekStart: string }`, exported by `weeks/contracts`. The Dashboard passes 0 or −1 |
| `WeekPosition` / `positionOf` | unchanged: `GetWeekPlanningState` spreads the position into its answer, so a new field there would reach `GET /focus/planning-state` |
| `WeekAttention.of({ caller, week: WeekRef }, tx)` | takes the resolved week instead of `weekStart` and no longer calls `weekOf`, which would read the history a second time. `WeekAttentionRead` is unchanged |
| `GetWeekAttention` | calls `WeekCalendar.weekOf` itself and passes the result on; same answer |
| `WeekStatus.finalizedOf` | used as it is, only for a previous week inside Reflection |

### Persistence

No model, migration or index. The use case (`GetDashboard`) is one `UnitOfWork.run`: Workspace →
`relativeWeek` → `finalizedOf` when needed → `WeekAttention.of`. The number of queries does not
depend on the number of Goals or Contributions. The finalized state is read before the minutes:
under `READ COMMITTED` a week answered as `finalized` then always comes with its final minutes. The
read takes no lock and creates no week row.

### Side effects

None.

### Shared vectors

None: no web form mirrors a rule of this story.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: `relativeWeek` 0 and −1 | unit | Monday, Sunday, zone and first week; the last instant of Sunday and Monday 00:00 local give different weeks |
| AC-1: `relativeWeek` across a zone change | unit | when the new zone starts with the current week, the previous week keeps the old zone |
| AC-4: first week of use | unit | the smallest `effectiveFromWeek`, whatever the order of the entries |
| Contracts: `relativeWeek` | unit | one history read, of that Workspace, in the caller's transaction; a Workspace without an entry rejects |
| Persistence, Domain rules: one history read and one `Clock` read per Dashboard request | unit | `GetDashboard` over the real `WeekCalendar` and `WeekAttention`, for each period, lists the history once and reads the `Clock` once |
| Persistence: the finalized state is read before the minutes | unit | `GetDashboard` for a previous week inside Reflection: the read of the minutes starts only after `finalizedOf` has resolved; swapped or parallel reads fail |
| AC-1, AC-4: finalization order | unit | `null`, `not_finalized`, `finalized`, `outside_reflection`; the first week equal to the previous week is `not_finalized`; before the first week, `outside_reflection` also wins over a finalized row |
| AC-2, AC-3: deviation | unit | positive, negative, 0 minutes → −Planned, a third unrounded, `null` Actual → `null` |
| AC-1: `period` missing, `current`, `previous` | e2e | `200`, `no-store`; the first two are equal; each names its week and finalization |
| AC-1: seeded finalized previous week without a plan | e2e | `finalized`, Tracked Time given, versions `null` |
| AC-2: v1 and a v2 without one of its Goals | e2e | exact keys of the body, a version and both row kinds; both version numbers, minutes, shares, Planned, Actual and deviations; the dropped Goal is in `original.goals` and `current.unplannedGoals`; one `trackedMinutes` |
| AC-2: name and state of a Goal | e2e | in the same answer, the values of `name`, `completed`, `archived` and `project` (`id`, `name`, `archived`) on a Focus row whose Goal is archived and not Completed, and on an outside row whose Goal is Completed, not archived and in an archived Project |
| AC-3: current week without a plan, a plan in the previous week, minutes tracked | e2e | Tracked Time, both versions `null`, no `goals` key |
| AC-3: plan without Contributions | e2e | Planned given; shares, Actual and deviations `null`; minutes 0 |
| AC-4: first timezone entry at the current Monday, a Contribution in the week before | e2e | its minutes and `outside_reflection` |
| AC-5: a Contribution of the previous week edited | e2e | the next read has the new Tracked Time, shares and deviation |
| AC-5: a second user | e2e | own week with 0 minutes and `null` versions while the first user has a plan and minutes |
| Errors: `period` = `next`, empty, repeated; an unknown key | e2e | `400` with its Errors row |
| Errors: no token, a garbage token | e2e | `401 session_invalid` |
| Endpoints, DTOs | e2e (`openapi.e2e-spec.ts`) | `getDashboard`: optional `period` enum, `no-store`, nullable `finalization`, `original`, `current`, `deviation`; the drift check passes |
| Attention route unchanged | e2e, existing | `analytics-week-attention.e2e-spec.ts`, "answers 200 no-store with the minutes and the Focus, Unplanned and actual shares of the Original and the Current version, unrounded (AC-2, AC-7)" |

The formula itself is covered by `src/modules/analytics/domain/week-attention.spec.ts` (groups "Focus
and Unplanned against a version (AC-2)", "Original and Current differ (AC-3)", "No Actual Data
(AC-4)", "No confirmed plan (AC-5)") and is not tested again. `session_expired` belongs to the guard and
is covered in `test/session-guard.e2e-spec.ts` ("… answers 401 session_expired at it (AC-3, C4)").

## Feedback addressed

Round of 2026-12-23T08:55:44Z (`spec-review.md`); only the Tests table changed.

| Finding | Change |
| --- | --- |
| F1 | new row "Persistence: the finalized state is read before the minutes" |
| F2 | new row "AC-2: name and state of a Goal": a Focus row and an outside row, `completed` and `archived` differ on both |
| F3 | the row of the one history read now also counts the `Clock` reads, for each period |

## Open points

- The new input of `WeekAttention.of` changes existing tests that pass `weekStart` or expect the
  `weekOf` call inside it: `week-attention.spec.ts` (application) and the contract test in
  `get-week-attention.int-spec.ts`. PLANNING lists them; what they expect of the answer stays.
- The fixtures start the history on 2000-01-03, so AC-4 needs `weekCaller` with a later entry.
- For acceptance: the `weeks` and `analytics` rows of the module map and the Week row of
  `api-patterns.md` §4 name the new read, the changed signature and the route.
