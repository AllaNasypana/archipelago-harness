---
artifact_type: specification
story: US-07-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:44:00Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-api — Read each Focus Goal's priority, progress and recorded time

## Summary

In the Dashboard read of US-07-01-api every Focus Goal row of both plan versions also gives the
Goal's own priority, its manual progress and the minutes recorded on it in all weeks. The route,
its parameter, its errors and every value it gives today stay as they are. The story writes nothing.

## Acceptance criteria

- **AC-1** Given a confirmed version, when the Dashboard is read, then every Goal of the version,
  including a Completed one, an archived one and one of an archived Project, has a row with its
  name, Project, own priority (`P1`…`P3`), state and manual progress (0–100) as they are now, for
  the current and for the previous week. _(AD-AC-22, AD-AC-05; AD-05; FR-036; BR-010, BR-016;
  R1–R3)_
- **AC-2** Given a Focus Goal, then its row gives the minutes recorded on it in the selected week,
  the same minutes its Actual is calculated from, and 0 when there are none.
  _(AD-AC-54, AD-AC-13; D73)_
- **AC-3** Given a Focus Goal with Contributions in several weeks, then its row gives the sum of all
  of them as it is now, whatever the period and the finalization of the week, including dates before
  the first week of use and weeks after the selected one; 0 when the Goal has none; the same value
  in the Original and in the Current version. _(AD-AC-54; D73; BR-028; R4)_
- **AC-4** Given a progress update of a Focus Goal, when the Dashboard is read again, then only that
  Goal's progress differs, in each version that holds the Goal. _(AD-AC-18; BR-016, BR-024)_
- **AC-5** Given Goals and Contributions of another Workspace, then neither new read answers any of
  them, even when asked for their IDs. _(NFR-002; ADR-011)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Insights | US-07-03-api |
| The Focus Goals panel, the ADR-020 duration format and `0 min`, the link to Goal Details, not repeating Planned and Actual in the panel (FR-036, D74, AD-AC-54 display) | US-07-03-web; the api gives whole minutes and the `goalId`, and keeps Planned and Actual for the attention comparison |
| The new fields on `unplannedGoals` | R5: AD-AC-54 names Focus Goals only |
| The Project's priority | R1 |
| Body or number of queries of `GET /contributions` and `GET /analytics/weeks/{week}/attention` | must not change |
| Measuring NFR-010 / D67 | EPIC-11; here the number of queries is fixed |

## Design — api

### Endpoints

`GET /api/v1/analytics/dashboard` (`getDashboard`) as in the spec of US-07-01-api: same guard,
`200`, `no-store`. Only its answer grows. No new route.

### Request DTO

Unchanged.

### Response DTO

New on `DashboardFocusGoalResponseDto` only, all three required and never `null`:

| Field | Type | OpenAPI | Meaning |
| --- | --- | --- | --- |
| `priority` | `'P1' \| 'P2' \| 'P3'` | `enum: PRIORITIES` | the Goal's own priority now |
| `progress` | integer | `minimum: 0, maximum: 100` | the manual progress now; independent of `actual` |
| `allTimeMinutes` | integer | `minimum: 0` | sum of all Contributions of the Goal now (D73) |

- The minutes of the selected week are the existing `minutes`; there is no second field for them.
- With `trackedMinutes` 0, `actual` and `deviation` stay `null` while the three new fields have
  their values.
- The DTOs shared with the attention route (`AttentionPlannedGoalResponseDto` and its parents,
  `VersionAttentionResponseDto`) do not change.
- The contract change commits `openapi.json` and the regenerated client types (pattern 07).

### Errors

No new error (R8). A Goal of a stored version that `goals` does not find in the Workspace is a
broken invariant, `500 internal_error`, as with `summariesOf` today.

### Authorization

Unchanged: the signed-in user's own Workspace from `CallerWorkspace.of`; no ID is accepted, so no
`403` or `404`. Both new reads filter by that `workspace_id` themselves and do not rely on the IDs
being the caller's.

### Domain rules

| Rule | Owner |
| --- | --- |
| Priority and progress of a Goal (BR-016), any lifecycle or archive state | `goals` |
| All-time minutes: every Contribution of the Goal, no date bound, no Goal-state filter (D73) | `contributions` |
| A Goal without a sum has 0; the Focus Goals of the answer are the union of both versions' `goals` | `analytics`, `GetDashboard` |
| Shares, minutes, deviations (BR-024) | unchanged; none of the three new values enters them |

### Contracts between modules

| Contract | Change |
| --- | --- |
| `GoalReferences.priorityAndProgressOf(ref: { goalIds: string[]; caller: Caller }, tx): Promise<ReadonlyMap<string, GoalPriorityAndProgress>>` | new; `GoalPriorityAndProgress = { priority: Priority; progress: number }`, exported by `goals/contracts`. One query on `goals`, no lock; a missing or foreign ID → plain `Error`, as `summariesOf` |
| `ContributionMinutes.allTimeByGoal(query: { workspaceId: string; goalIds: string[] }, tx): Promise<GoalMinutes[]>` | new, beside `byGoal`. One grouped query; a Goal without Contributions has no row |
| `GoalSummary` / `summariesOf` | unchanged: `ListContributions` spreads the summary into its `goal`, so a new field would reach `GET /contributions` |
| `prioritiesOf` | unchanged and not used: it also reads the Projects' priorities and gives no progress |
| `WeekAttention.of`, `WeekAttentionRead` | unchanged, so the attention route runs no extra query |

No new module dependency (R9, D-06-23); the read model stays in `analytics` (D-07-01).

### Persistence

- No new table or column; an index is PLANNING's decision, below. `GetDashboard` stays one `UnitOfWork.run`. After `WeekAttention.of` it calls
  each new read once, with the distinct Goal IDs of `original.goals` and `current.goals` (at most
  200, BR-019). Not `WeekAttentionRead.goals`: that list holds the Goals with minutes in the week.
  Without a confirmed plan neither read is called.
- The number of queries does not depend on the number of Goals or Contributions; the all-time sum is
  made in the database (epic §11) and answers at most one row per Goal asked for.
- **Index, decided by PLANNING.** The sum filters by `workspace_id` and a set of `goal_id`. No index
  of `contributions` starts with both: `contributions_workspace_id_date_id_idx` narrows by Workspace
  only, so the read covers the Workspace's whole history, which grows with use. The plan adds an
  index that starts with `workspace_id` (ADR-011), with its migration, or says why none is needed.
- **Separate statements under `READ COMMITTED` are accepted** (pattern 01). A change committed
  between two of them can, for one answer, give an all-time value below the week's minutes, or a
  progress newer than the state beside it. Each value is a committed one, nothing is stored from
  them, and the next read agrees again. No lock and no stricter isolation for it.

### Side effects

None.

### Shared vectors

None: no input is added.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: priority and progress of Focus rows | e2e | one version with an Active, a Completed, an archived Goal and a Goal of an archived Project: each has its row, state and Project; `priority` and `progress` are the Goal's, with priorities that differ from the Project's and progress values that differ from each other |
| AC-1: values as they are now, previous week | e2e | priority and progress changed after the version was confirmed; `period=previous` gives the new ones |
| AC-1: `priorityAndProgressOf` | integration | the adapter read: `P1`…`P3` and progress, 0 included, of Goals in every state |
| Contracts: `priorityAndProgressOf` | unit | a missing ID rejects with a plain `Error`; the Projects are not read |
| AC-2 | e2e, existing | `analytics-dashboard.e2e-spec.ts`, "compares the same Tracked Time with the Original and the Current version, unrounded, with deviations (AC-2)": `minutes` of each Focus row, 0 for the Goal without any; it holds before this story |
| AC-3: several weeks, two versions | e2e | `period=previous`, that week finalized and the first week of use; Contributions before it, in it and in the current week. A Goal in both versions has the full sum in both; a Goal only in the Original has its sum; a Goal without Contributions has 0; `minutes` stays the week's |
| AC-3: `allTimeByGoal` | integration | one row per Goal with the sum as a number over far-apart dates; Completed, archived and archived-Project Goals counted; a Goal not asked for and a Goal without Contributions have no row |
| AC-4 | e2e | two versions holding the Goal: the body after `PATCH /goals/{id}/progress` equals the body before with only that Goal's `progress` replaced in both |
| AC-5: `allTimeByGoal`, `priorityAndProgressOf` (adapter) | integration | asked with the caller's Workspace and a list that holds another Workspace's Goal ID, each answers the caller's Goal only |
| Persistence: one call each, union of both versions | unit | `GetDashboard` with versions that hold different Goals calls each new read once, in its transaction, with every Focus Goal once and no Goal outside both versions |
| Persistence: no confirmed plan | unit | neither new read is called and both versions are `null` |
| Response DTO: `trackedMinutes` 0 | e2e | a plan with Contributions only in other weeks: `actual` and `deviation` `null`, the three new fields given |
| Response DTO: Focus rows only | e2e, the test of the AC-2 row extended | exact body: a Focus row has the three new fields, an `unplannedGoals` row has none of them |
| Response DTO: OpenAPI | e2e (`openapi.e2e-spec.ts`) | `DashboardFocusGoalResponseDto` requires the three fields with their enum and bounds, none nullable; `AttentionPlannedGoalResponseDto` has none of them; the drift check passes |
| Attention route unchanged | e2e, `analytics-week-attention.e2e-spec.ts`, "answers 200 no-store with the minutes and the Focus, Unplanned and actual shares of the Original and the Current version, unrounded (AC-2, AC-7)" extended | a Focus row has exactly the keys it has today; passes before the code. Its number of queries follows from `WeekAttention` being unchanged |
| `GET /contributions` unchanged | e2e, existing | `contributions-list.e2e-spec.ts`, "answers completed true whatever the archive state of the Goal (AC-5)": the exact `goal` object |

Already delivered by US-07-01-api, so these cannot be red first: AC-2, and of AC-1 the name, Project
and state. `analytics-dashboard.e2e-spec.ts`, "gives the live name, completed, archived and Project
state of a Focus row and of an outside row (AC-2)" has them for an archived Focus Goal; the first
row above adds the Completed Goal and the archived Project on Focus rows. The guard, the
errors and the second user's own answer keep their tests in the same file.

## Open points

- The exact-body cases of `analytics-dashboard.e2e-spec.ts` gain the three fields; what they expect
  of the present fields stays. The new port methods also touch the fakes of `GoalRepository` and
  `ContributionRepository`; PLANNING lists them.
- Optional (F1 of the review of US-07-01-api): `dashboardVersionOf` maps the Focus rows twice. This
  story changes that mapper, so the plan may tidy it, without changing the attention body.
- For acceptance: the `goals`, `contributions` and `analytics` rows of the module map name the new
  reads.
