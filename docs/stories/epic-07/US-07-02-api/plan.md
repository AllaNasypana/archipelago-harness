---
artifact_type: implementation_plan
story: US-07-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:53:17Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-api — Plan

## Approach

Two unlocked reads are added to contracts that `analytics` already uses: priority and progress in
`goals`, all-time minutes in `contributions`. `GetDashboard` calls each once, after `WeekAttention.of`, with
the distinct Focus Goals of both versions, and adds the three values to every Focus row.
`WeekAttention`, `GoalSummary` and `prioritiesOf` stay untouched, so the attention route and
`GET /contributions` can neither change nor pay for this. This is the simplest way: two single-statement
queries, one merge, three DTO fields; no migration, no lock, no new module dependency.

## Changes

Paths are under `apps/api/src/modules/` unless stated. Order: `goals`, `contributions`, `analytics`, client.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `goals/application/goal-repository.ts` (modify) | New port method `priorityAndProgressOf(goalIds: string[], workspaceId: string, tx: TransactionContext): Promise<{ id: string; priority: Priority; progress: number }[]>`: any state, no lock; foreign or unknown IDs are absent | AC-1, AC-5 |
| 2 | `goals/application/goal-references.ts` (modify) | New `type GoalPriorityAndProgress = { priority: Priority; progress: number }` and `priorityAndProgressOf(ref: { goalIds: string[]; caller: Caller }, tx: TransactionContext): Promise<ReadonlyMap<string, GoalPriorityAndProgress>>`, keyed by Goal ID. Uses only #1, not `ProjectReferences`; a missing ID throws a plain `Error` as in `summariesOf` | AC-1, AC-5 |
| 3 | `goals/contracts/index.ts` (modify) | Export `type GoalPriorityAndProgress` | AC-1 |
| 4 | `goals/infrastructure/prisma-goal-repository.ts` (modify) | Implements #1: one `SELECT` by ID set and `workspace_id`; priority through `priorityFromColumn` | AC-1, AC-5 |
| 5 | `contributions/application/contribution-repository.ts` (modify) | New port method `allTimeMinutesByGoal(query: { workspaceId: string; goalIds: string[] }, tx: TransactionContext): Promise<{ goalId: string; minutes: number }[]>`: no date bound, no Goal-state filter; a Goal without Contributions has no row | AC-3, AC-5 |
| 6 | `contributions/application/contribution-minutes.ts` (modify) | New `allTimeByGoal(query: { workspaceId: string; goalIds: string[] }, tx: TransactionContext): Promise<GoalMinutes[]>`, delegating to #5. The class comment says "over a date range": reword it to cover both reads. `contracts/index.ts` already exports the class and `GoalMinutes` | AC-3 |
| 7 | `contributions/infrastructure/prisma-contribution-repository.ts` (modify) | Implements #5: one grouped sum, `::bigint` and `Number(...)` as `minutesByGoal`. The `WHERE` comes from the existing `termsOf` with `from` and `to` `null` | AC-3, AC-5 |
| 8 | `analytics/application/get-dashboard.ts` (modify) | Constructor gains, last, `goals: GoalReferences` and `minutes: ContributionMinutes`. `DashboardFocusGoalRead` gains `priority: Priority`, `progress: number`, `allTimeMinutes: number`. After `attention.of`: the distinct Goal IDs of `original.goals` and `current.goals`; none (no confirmed plan) → neither read is called; else #2, then #6, awaited in turn on the same `tx`. The mapper that adds `deviation` (`withDeviations`, renamed to fit) also adds the three values; a Goal without a sum gets 0 | AC-1…AC-4 |
| 9 | `analytics/presentation/dashboard.response.dto.ts` (modify) | `DashboardFocusGoalResponseDto` gains the three required fields (types, enum, bounds: spec → Response DTO); `dashboardVersionOf` maps them by name. `week-attention.response.dto.ts` is not touched | AC-1, AC-3 |
| 10 | `analytics/analytics.module.ts` (modify) | Add `GoalReferences` and `ContributionMinutes` to the inject list of `GetDashboard`; both are imported there already | all |
| 11 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` | Regenerate with `openapi:generate` | AC-1, AC-3 |

## Impact

**Must not change:** the body, schemas and queries of `GET /analytics/weeks/{week}/attention`; the body of
`GET /contributions`; `GET /focus/expected-attention`, which uses `prioritiesOf`.

**Existing tests that need new setup only** (what they expect stays). The new abstract methods need a
stub in every class that extends the port:

- `GoalRepository` (#1), in `goals/application/`: `create-goal`, `update-goal`, `update-goal-progress`,
  `get-goal`, `list-goals`, `count-goals-by-project`, `list-goal-progress-events` (each `.spec.ts`); in
  `apps/api/test/support/`: `goal-transition-unit.ts`, `goal-status-unit.ts`, and `goal-references-fakes.ts`,
  whose stub records the call and answers rows from a new option, as `prioritiesOf` does.
- `ContributionRepository` (#5), in `contributions/application/`: `create-`, `update-`,
  `delete-contribution`, `list-contributions`, `get-contribution-total` (each `.spec.ts`).
- `analytics/application/get-dashboard.spec.ts`: two more constructor arguments; the baselines fake must be
  able to answer versions.

**Queries.** Two more per Dashboard request with a plan, none without one, whatever the number of Goals.
The priority read is a primary-key lookup of at most 200 Goals (BR-019).

**The all-time sum and its index: none is added.** `contributions_workspace_id_date_id_idx` starts with
`workspace_id`, so the read is bounded by one Workspace's history, never by the table, and answers at most
200 rows. Measured on temporary tables in the local PostgreSQL: 100 Workspaces, 50 Goals each, 5 years at
the D67 rate (5,200 rows per Workspace, 520,000 in all):

| Goals asked | Existing index | With `(workspace_id, goal_id)` |
| --- | --- | --- |
| 10 of 50 | 5.9 ms, 5,200 heap pages | 1.6 ms, 1,040 heap pages |
| 50 of 50 | not measured; reads the same 5,200 rows | 6.0 ms, 5,200 heap pages |

The index helps a narrow plan and not a wide one, and it costs every Contribution write. About 6 ms after
five years is small against the 300 ms of NFR-010. It is one local run, not proof of NFR-010: EPIC-11
measures that, and the index can be added then with a one-line migration and no code change.

**Transaction and concurrency.** Reads only, in the existing `UnitOfWork.run`: no lock, no write to repeat.
Separate statements under `READ COMMITTED` can disagree for one answer; the spec accepts it (Persistence). The
finalized state is still read before the minutes.

**Could regress:** a Goal that is in one version only, if just one version's IDs are read; `minutes` of the
week overwritten by the all-time sum. The AC-3 e2e case covers both.

**Findings answered.** Spec review F1: accepted; the integration test keeps the priority mapping and
progress 0, the Goal states are in the AC-1 e2e case. US-07-01-api review F1 (Focus rows mapped twice), optional:
not done, because it needs a change in the mapper shared with the attention route.

**At acceptance, not in this diff:** the `goals`, `contributions` and `analytics` rows of the module map.

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | Unit of Work | One `run`; the same `tx` goes to both new contract calls; no lock for a read: #8 |
| 3 | Test levels | Adapters in `*.int-spec.ts`, the use case with fakes, HTTP in e2e; existing fixtures reused: matrix |
| 4 | Conventions | ADR-011: both adapters filter by `workspace_id` from the principal: #4, #7. No `Date` is read (ADR-006): #7 |
| 7 | HTTP and errors | Fields from decorators; document and client committed together: #9, #11 |
| 8 | Authentication | Guard and `CallerWorkspace.of` unchanged; a missing Goal is a plain `Error` → `500`, not `403`: #2, #8 |

## Migration

None (Impact → index).

## Decisions

| Decision | Chosen | Why |
| --- | --- | --- |
| Goals port read | A new method, not one more column in `prioritiesOf` | That read serves Expected Attention, needs `projectId`, and has exact-row tests |
| Contributions port read | A new method, not optional bounds on `minutesByGoal` | Each caller needs one form; optional bounds would allow an unbounded read of all Goals by omission |
| Empty ID list | Checked once, in `GetDashboard` | It is the only caller, and a confirmed version always has a Goal (BR-019) |

No new library and no new project-wide convention.

## AC → test matrix

`M` = `apps/api/src/modules`, `T` = `apps/api/test`.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | e2e | `T/analytics-dashboard.e2e-spec.ts` | One version with an Active, a Completed, an archived Goal and a Goal of an archived Project: each has its row, state and Project; `priority` is the Goal's and differs from its Project's; `progress` differs per Goal |
| AC-1 | e2e | `T/analytics-dashboard.e2e-spec.ts` | `period=previous`: priority and progress changed after the confirm → the new values |
| AC-1 | int | `M/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts` | `priorityAndProgressOf`: `P1`, `P2`, `P3`; progress 0 and 100 as numbers |
| AC-1 | unit | `M/goals/application/goal-references.spec.ts` | `priorityAndProgressOf`: values keyed by Goal; a missing ID → plain `Error` naming it; the Projects are not read |
| AC-2 | e2e | `update` `T/analytics-dashboard.e2e-spec.ts` | "compares the same Tracked Time with the Original and the Current version…": the exact body gains the three fields on Focus rows and none on `unplannedGoals` rows; `minutes`, 0 included, stays as expected today |
| AC-3 | e2e | `T/analytics-dashboard.e2e-spec.ts` | `period=previous`, finalized, first week of use; Contributions before it, in it and in the current week: a Goal in both versions has the full sum in both; a Goal only in the Original has its sum; a Goal without Contributions has 0; `minutes` stays the week's |
| AC-3 | e2e | `update` `T/analytics-dashboard.e2e-spec.ts` | "gives each Planned value and null shares, Actual and deviations, never 0, for a plan without Contributions (AC-3)": add a Contribution in another week and say so in the title; `actual` and `deviation` stay `null`, the three fields are given, `allTimeMinutes` above 0 |
| AC-3 | int | `M/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` | `allTimeMinutesByGoal`: one row per Goal, the sum a number, dates years apart; Completed, archived and archived-Project Goals counted; no row for a Goal not asked for or without Contributions |
| AC-4 | e2e | `T/analytics-dashboard.e2e-spec.ts` | Two versions holding the Goal: the body after `PATCH /goals/{id}/progress` equals the body before with only that Goal's `progress` replaced in both |
| AC-5 | int | both int files above | Asked with the caller's Workspace for an own and a foreign Goal ID, each read answers the own Goal only |
| AC-1, AC-3 | unit | `M/analytics/application/get-dashboard.spec.ts` | Versions with different Goals: each new read called once, in the caller's transaction, with every Focus Goal once and no Goal outside both versions; no confirmed plan: neither is called, both versions `null` |
| AC-1, AC-3 | e2e | `update` `T/openapi.e2e-spec.ts` | "describes reading the Dashboard…": `DashboardFocusGoalResponseDto` requires the three fields with enum and bounds, none nullable; `AttentionPlannedGoalResponseDto` has none of them. The existing drift check |
| AC-1 | e2e | `update` `T/analytics-week-attention.e2e-spec.ts` | "answers 200 no-store with the minutes…": also the exact keys of a Focus row. Passes before the code |
| AC-1 | e2e, existing | `T/contributions-list.e2e-spec.ts` | "answers completed true whatever the archive state of the Goal (AC-5)": the exact `goal` object, unchanged |

Levels are those of the spec; the row "`trackedMinutes` 0" is met by the updated AC-3 case instead of a second one.
AC-2 and, of AC-1, name, Project and state are delivered already and cannot be red first.
`ContributionMinutes.allTimeByGoal` only delegates and is covered through HTTP. Notes for the setup:

- **Inactive Focus Goals (AC-1).** The confirm refuses them. Confirm while they are active, then set the state
  in SQL, as the existing archived case does.
- **Priorities and progress.** `seedGoals` fixes Goal `P2`, Project `P1` and progress 0; use `insertProject` and
  `insertGoal` where the values must differ.
- **Finalized previous week with a plan (AC-3).** `confirmIn(token, P, …, IN_PREVIOUS)` creates the week row, so mark
  it with `finalizeWeek` afterwards; `insertWeek` would hit the unique key. The first week of use is
  `seeded(count, [{ timeZone: 'UTC', effectiveFromWeek: P }])`; the second version comes from `insertPlanVersion`.
- **Contributions on any date:** `insertContribution`.

No manual check is needed.

## Checks

Beyond the baseline:

- `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e` (one after the
  other, `pnpm db:up` first).
- `pnpm --filter @archipelago/api openapi:generate` leaves no further diff; the diff of `openapi.json` touches only
  `DashboardFocusGoalResponseDto`.
- `pnpm turbo run typecheck --filter=@archipelago/web`: through Turborepo, so the regenerated client is built
  first.
- The diff has no change in `week-attention.ts`, `week-attention.response.dto.ts` or `apps/api/prisma/`.
