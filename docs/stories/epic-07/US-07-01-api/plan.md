---
artifact_type: implementation_plan
story: US-07-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:06:40Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec-review.md, version: 2 }
---

# US-07-01-api — Plan

## Approach

`weeks` gains one read, `WeekCalendar.relativeWeek`, which answers the week, its Sunday, its zone
and the first week of use from one history read and one `Clock` read. `WeekAttention.of` takes that
resolved week instead of resolving it again, so the shares keep one calculation (D-06-23) and no read
is repeated. A new use case, `GetDashboard`, decides the finalization, then reads the attention, then
adds the deviations; one route in `AnalyticsController` publishes it. This is the simplest way
because every query, formula and row mapper exists already: the story adds two pure functions, one
calendar method, one use case and its DTOs. Nothing is stored and nothing is locked.

## Changes

Paths are under `apps/api/src/modules/` unless stated. Order: `weeks`, then `analytics` (domain →
application → presentation → module), then the client.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `weeks/domain/week.ts` (modify) | New pure `firstWeekOf(history: readonly TimeZoneEntry[]): string`: the smallest `effectiveFromWeek`. `timeZoneOfWeek` stays as it is. No guard for an empty history: in `relativeWeek` `todayOf` has already thrown | AC-4 |
| 2 | `weeks/application/week-calendar.ts` (modify) | New `interface RelativeWeek extends WeekRef { weekEnd: string; firstWeekStart: string }` and `relativeWeek(workspaceId: string, weeksFromCurrent: number, tx: TransactionContext): Promise<RelativeWeek>`. One `history.listOf`, one `clock.now()`; everything comes from those entries through the domain functions, not through `currentWeek`, `positionOf` or `weekOf`, which would each read again. `WeekPosition` is not touched | AC-1, AC-4 |
| 3 | `weeks/contracts/index.ts` (modify) | Export `type RelativeWeek` | AC-1 |
| 4 | `analytics/domain/dashboard.ts` (create) | `DASHBOARD_PERIODS` and `type DashboardPeriod`; `WEEK_FINALIZATIONS` and `type WeekFinalization` (values: spec → Response DTO); `deviationOf(actual: number \| null, plannedAttention: number): number \| null` | AC-1…AC-4 |
| 5 | `analytics/application/week-attention.ts` (modify) | `of(input: { caller: Caller; week: WeekRef }, tx)`; no `weekOf` call. `WeekCalendar` stays a dependency for `weekAfter`. `WeekAttentionRead` is unchanged | AC-2 |
| 6 | `analytics/application/get-week-attention.ts` (modify) | Constructor `(unitOfWork, callerWorkspace, calendar: WeekCalendar, attention)`; calls `weekOf` and passes the result on. Same answer | AC-2 |
| 7 | `analytics/application/get-dashboard.ts` (create) | `class GetDashboard`, constructor `(unitOfWork, callerWorkspace, calendar: WeekCalendar, status: WeekStatus, attention: WeekAttention)`, `execute(command: { userId: string; period: DashboardPeriod }): Promise<DashboardRead>`. One `UnitOfWork.run`: Workspace → `relativeWeek` (0 or −1) → finalization, awaited → `WeekAttention.of`. The precedence (spec → Domain rules) is one private method that calls `finalizedOf` only in its last step. The result is built field by field, so `timeZone`, `firstWeekStart` and the top-level `goals` do not reach it. Exports the types `DashboardRead`, `DashboardVersionRead` (`VersionAttentionRead` whose `goals` are `DashboardFocusGoalRead`) and `DashboardFocusGoalRead` (`AttentionPlannedGoalRead & { deviation: number \| null }`) | AC-1…AC-5 |
| 8 | `analytics/presentation/dashboard.query.dto.ts` (create) | `DashboardQueryDto { period?: DashboardPeriod }`, decorators as `ListGoalsQueryDto.view`, default `current` in OpenAPI | AC-1 |
| 9 | `analytics/presentation/week-attention.response.dto.ts` (modify) | Export the existing mappers `plannedGoalOf` and `versionOf`, so #10 does not copy them. No class or decorator changes | AC-2 |
| 10 | `analytics/presentation/dashboard.response.dto.ts` (create) | `DashboardFocusGoalResponseDto extends AttentionPlannedGoalResponseDto` with `deviation`; `DashboardVersionResponseDto extends OmitType(VersionAttentionResponseDto, ['goals'])` with its own `goals`; `DashboardResponseDto` with `static from(read: DashboardRead): DashboardResponseDto`. Fields: spec → Response DTO | AC-1…AC-4 |
| 11 | `analytics/presentation/analytics.controller.ts` (modify) | `GET dashboard`, `getDashboard(principal, query: DashboardQueryDto): Promise<DashboardResponseDto>`, decorators as the attention route; `period` missing → `current` here, as the Goals list does for `view`. The constructor also takes `GetDashboard` | AC-1 |
| 12 | `analytics/analytics.module.ts` (modify) | Provide `GetDashboard`; add `WeekCalendar` to the inject list of `GetWeekAttention`; import `WeekStatus` (`WeeksModule` exports it already) | all |
| 13 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` | Regenerate with `openapi:generate` | AC-1 |

`analytics/contracts/index.ts` does not change: no other module reads the Dashboard.

## Impact

**Existing tests that need new setup only** (what they expect stays):

- `analytics/application/week-attention.spec.ts`: the shared `read()` passes `week: { weekStart, timeZone }`.
- `analytics/application/get-week-attention.int-spec.ts`, "answers through the WeekAttention contract
  the same value as the use case…": passes the week from `app.weekCalendar.weekOf`.
- `apps/api/test/support/analytics-test-module.ts`: `new GetWeekAttention(…)` gets `app.weekCalendar`.
  `GetDashboard` is not wired there: no integration test uses it.

**Must not change:** the body and schemas of `GET /analytics/weeks/{week}/attention` (read by the
Weekly Focus Comparison tab), and `GET /focus/planning-state`, which spreads `WeekPosition`.

**Queries per request:** Workspace, history, finalized state (previous week inside Reflection only),
minutes per Goal, plan versions, Goal summaries. The number does not grow with Goals or
Contributions. The minutes are grouped in SQL over one week of one Workspace, which
`contributions_workspace_id_date_id_idx` serves. `PlanBaselines.of` reads every version of that one
week's plan; this is delivered behaviour and is not changed here.

**Transaction and concurrency:** one transaction with reads only: no lock, no week row, no write to
repeat. Under `READ COMMITTED` a write may commit between two reads. The finalized state is therefore
read before the minutes, so an answer of `finalized` always has the final minutes. One `Clock` read
means that a request at Monday 00:00 cannot mix two weeks.

**Could regress:** the zone of the attention route, now resolved in `GetWeekAttention`; the existing
int case "takes the zone from WeekCalendar.weekOf" covers it.

**At acceptance, not in this diff:** the `weeks` and `analytics` rows of the module map and the Week
row of `api-patterns.md` §4 (spec → Open points). The review of the spec left no finding to answer.

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | Unit of Work | One `run`, the same `tx` handed to every contract; the unlocked `WeekStatus.finalizedOf` for a read, not `assertOpen`: #7 |
| 3 | Test levels | Rules and the use case in unit tests without a database, HTTP in e2e; existing fixtures reused: matrix |
| 4 | Conventions | ADR-014: the week is computed only in `weeks`, and no `Temporal` type crosses its contract: #1, #2. ADR-011: Workspace from the principal: #7 |
| 7 | HTTP and errors | Global pipe gives `is_in` and `whitelist_validation`; nullable versions as `type: () => X, nullable: true`; document and client committed together: #8, #10, #13 |
| 8 | Authentication | `SessionGuard`, `@CurrentPrincipal()`, `CallerWorkspace.of` inside the Unit of Work: #7, #11 |

## Migration

None: no model, index or data change.

## Decisions

| Decision | Chosen | Why |
| --- | --- | --- |
| Schema of `finalization` | `enum: [...WEEK_FINALIZATIONS, null]` with `nullable: true` | The client generator (`@hey-api/shared` 0.5.0, OpenAPI 3.0 `parseEnum`) adds `null` to a type only when the enum list holds it; `nullable: true` alone would give US-07-07-web a type without `null`. The repository has no earlier nullable enum |
| Version DTO | `OmitType` from `@nestjs/swagger` | `goals` gets another row type without redeclaring an inherited field; `PickType` is used the same way in `weekly-plan-versions.response.dto.ts` |
| Place of the finalization rule | A private method of `GetDashboard`, not a domain function | Its last step needs a query that the earlier steps make unnecessary; a pure function would repeat the condition |

No new library and no new project-wide convention.

## AC → test matrix

`A` = `apps/api/src/modules/analytics`, `W` = `apps/api/src/modules/weeks`, `T` = `apps/api/test`.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-4 | unit | `W/domain/week.spec.ts` | `firstWeekOf`: one entry; the smallest of several, whatever their order |
| AC-1, AC-4 | unit | `W/application/week-calendar.spec.ts` | `relativeWeek`: 0 and −1 give Monday, Sunday, zone and first week; last instant of Sunday and Monday 00:00 local give different weeks; the new zone starts with the current week → the previous week keeps the old zone; one history read, of that Workspace, in the caller's transaction; a Workspace without an entry rejects |
| AC-2, AC-3 | unit | `A/domain/dashboard.spec.ts` | `deviationOf`: positive; negative; Actual 0 → −Planned; a third unrounded; `null` → `null` |
| AC-1, AC-4 | unit | `A/application/get-dashboard.spec.ts` | Finalization: current → `null`; previous → `not_finalized`, `finalized`; previous = first week → `not_finalized`; before the first week → `outside_reflection`, also when the week is finalized |
| AC-1 | unit | `A/application/get-dashboard.spec.ts` | For each period, over the real `WeekCalendar` and `WeekAttention`: the history is listed once and the `Clock` read once; for a previous week inside Reflection the minutes are not read until `finalizedOf` has resolved (a deferred promise) |
| AC-2 | unit | `update` `A/application/week-attention.spec.ts` | "reads the week of the caller Workspace from the week start…": the week passed in is used and `weekOf` is not called |
| AC-2 | unit | `update` `A/application/week-attention.spec.ts` | "reads one week per call…": no `weekOf` call, three collaborator calls in the caller's transaction instead of four |
| AC-2 | unit | `update` `A/application/week-attention.spec.ts` | "answers the week, the zone of weekOf…": the zone is that of the week passed in (title and source of the value) |
| AC-1 | e2e | `T/analytics-dashboard.e2e-spec.ts` | `period` missing, `current`, `previous`: `200`, `no-store`, the first two bodies equal, week and finalization of each; a finalized previous week without a plan: `finalized`, Tracked Time, versions `null` |
| AC-1 | e2e | `T/analytics-dashboard.e2e-spec.ts` | `400`: `period` = `next`, empty, repeated → `fieldErrors.period: ['is_in']`; unknown key → `whitelist_validation`. `401 session_invalid`: no token, a garbage token |
| AC-2 | e2e | `T/analytics-dashboard.e2e-spec.ts` | v1 and a v2 without one of its Goals: exact keys of the body, a version and both row kinds; numbers, minutes, shares, Planned, Actual, deviations; the dropped Goal in `original.goals` and `current.unplannedGoals`; one `trackedMinutes` |
| AC-2 | e2e | `T/analytics-dashboard.e2e-spec.ts` | Name and state: a Focus row whose Goal is archived and not Completed; an outside row whose Goal is Completed, not archived, in an archived Project |
| AC-3 | e2e | `T/analytics-dashboard.e2e-spec.ts` | Current week without a plan, a plan in the previous week, minutes tracked: Tracked Time, versions `null`, no `goals` key; a plan without Contributions: Planned given, minutes 0, shares, Actual and deviations `null` |
| AC-4 | e2e | `T/analytics-dashboard.e2e-spec.ts` | First timezone entry at the current Monday, a Contribution in the week before: its minutes and `outside_reflection` |
| AC-5 | e2e | `T/analytics-dashboard.e2e-spec.ts` | A Contribution of the previous week edited with `PATCH`: new Tracked Time, shares and deviation; a second user: own week, 0 minutes, versions `null`, while the first has a plan and minutes |
| AC-1, AC-2 | e2e | `T/openapi.e2e-spec.ts` | `getDashboard`: optional `period` enum with its default, `no-store`, `400` and `401` as `ApiError`; `finalization` nullable with `null` in its enum; nullable `original`, `current`, `deviation`; the existing drift check |
| AC-2 | e2e, existing | `T/analytics-week-attention.e2e-spec.ts`, `T/openapi.e2e-spec.ts` | The attention route keeps its body and schema: no change to either case |

Levels are those of the spec. Notes for the setup:

- **A plan in the previous week.** The confirm route refuses a past week, and `insertPlanVersion`
  needs an existing plan. Sign in at the test's start time, set the `FakeClock` back into that week,
  confirm over HTTP, then restore the clock, as `confirmIn` in `focus-carry-forward.e2e-spec.ts` does.
- **A finalized week:** `insertWeek(workspaceId, monday, true)`; `finalizeWeek` only updates a row
  that exists. Its minutes come from `insertContribution`, since the api refuses the write.
- **AC-4:** `weekCaller(app, entries)` with the later first entry.
- **`get-dashboard.spec.ts`:** `weekReadSetup` gives the real calendar, the recorded history and the
  `FakeClock` to spy on; the other contracts are fakes, as in `week-attention.spec.ts`.

No manual check is needed.

## Checks

Beyond the baseline:

- `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e` (one after
  the other, `pnpm db:up` first).
- `pnpm --filter @archipelago/api openapi:generate` leaves no further diff. The diff of
  `openapi.json` only adds: no line of the attention route or its schemas changes.
- In the generated types, `finalization` of `DashboardResponseDto` includes `null`.
- `pnpm turbo run typecheck --filter=@archipelago/web`: through Turborepo, so the regenerated client is
  built first; a filtered `pnpm` command would check against the old `dist`.
