---
artifact_type: specification
story: US-06-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T10:36:35Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T10:36:06Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-11-api — Calculate Actual, Focus and Unplanned Attention for a week

## Summary

A new `analytics` module (D-06-23) owns the one attention calculation of the product: for one
week of the caller's Workspace, the tracked minutes, each Goal's minutes and — against the
Original and the Current confirmed version — Focus and Unplanned minutes and unrounded shares.
It is published as an application contract (`WeekAttention`) that EPIC-07 and EPIC-08 reuse,
and read over HTTP as `GET /api/v1/analytics/weeks/{week}/attention`. Nothing is stored or
written; every read recomputes from the Contributions as they are.

## Acceptance criteria

- **AC-1** Given Contributions in week W, then `trackedMinutes` is the integer sum of the
  minutes of every Contribution whose `date` lies in Monday…Sunday of W, and top-level `goals`
  lists each Goal with minutes > 0 with its integer `minutes`, live `name`, `completed`,
  `archived` and `project`; a Contribution of an archived, Completed or archived-Project Goal
  counts; a Contribution dated the Sunday before W or the Monday after W does not; `timeZone` is
  W's fixed zone and `weekStart` is W as `YYYY-MM-DD`. Every Goal row of the body — top-level,
  a version's `goals`, `unplannedGoals` — carries the Goal's live `name`, `completed`, `archived`
  and `project` (`id`, `name`, `archived`) as read at request time. In every case (plan or none,
  any `trackedMinutes`) top-level `goals` is ordered by `minutes` descending, then `goalId`
  ascending. _(WF-AC-01, WF-AC-36, WF-AC-37; BR-013, BR-018, BR-024; ADR-006; R1, R2, R8; C1, A1)_
- **AC-2** Given a confirmed plan and `trackedMinutes > 0`, then for each of `original` (the
  version numbered 1) and `current` (the version numbered as the plan's `version`, unchanged by an
  order-only save): `focusMinutes` = sum of the minutes of the version's Goals;
  `unplannedMinutes` = `trackedMinutes − focusMinutes`; `focus` and `unplanned` =
  `100 · focusMinutes / trackedMinutes` and `100 · unplannedMinutes / trackedMinutes`; each
  version Goal has its stored `plannedAttention`, its `minutes` (0 when none) and `actual` =
  `100 · minutes / trackedMinutes` (`0` for 0 minutes); `unplannedGoals` lists every Goal with
  minutes > 0 that is not in that version, with `minutes` and `actual`. No value is rounded or
  adjusted toward 100. Whenever a version is present (any `trackedMinutes`), its `goals` are in
  the plan's current `position` order, a Goal a later version dropped after the current members
  (so an order-only save re-orders both versions and leaves `current.version` unchanged), and
  its `unplannedGoals` by `minutes` descending, then `goalId` ascending. _(WF-AC-37, WF-AC-38,
  WF-AC-40; BR-024, BR-025, BR-026; EPIC-07 decision 16; D-06-11, D-06-16, D-06-20; R3, R5, R8,
  R11; C1, C3, A1)_
- **AC-3** Given a Goal in the Original but not in the Current version, then it is among
  `original.goals` and in `current.unplannedGoals`, and both versions use the same
  `trackedMinutes`. A plan with one version gives `original` and `current` with equal content.
  _(BR-024 classification, EPIC-07 §4 snapshot-relative example; R4; C1)_
- **AC-4** Given a confirmed plan and `trackedMinutes = 0` (No Actual Data), then `original` and
  `current` are present with `focusMinutes: 0`, `unplannedMinutes: 0`, `focus: null`,
  `unplanned: null`, every version Goal with `minutes: 0` and `actual: null`, and
  `unplannedGoals: []`. Minutes are `0`; no share (`focus`, `unplanned`, any `actual`) is `0`,
  each is `null`. _(WF-AC-36; BR-025; EPIC-07 decision 19; R6)_
- **AC-5** Given no confirmed plan, or a plan only another Workspace holds for that Monday, then
  `200` with `original: null` and `current: null` and still `trackedMinutes` and the top-level
  `goals` with their minutes; no share appears anywhere. Another Workspace's Contributions are
  never counted, so a second user's read of the same Monday gives `trackedMinutes: 0` and
  `goals: []`. _(BR-025, EPIC-07 §4 Important; NFR-002, ADR-011 Lists; R7, R10; C2)_
- **AC-6** Given a Contribution added, edited (minutes or date) or deleted in an open week,
  then the next read reflects it; the change writes no plan version or position, and the read
  writes no row at all. _(WF-AC-39; epic §8 EPIC-04, EPIC-04 §7; R9, R13)_
- **AC-7** The read answers `200` for any valid Monday, past (finalized or not), current or
  future, with `Cache-Control: no-store`; a `week` that is not a `YYYY-MM-DD` Monday is
  `400 validation_failed`; no session is `401`. The calculation is the `analytics` contract
  `WeekAttention`, one week per call, run inside the caller's transaction, and the HTTP read
  calls it. _(epic §8 One owner, DoD 6; D-06-23; D-06-13, D-06-20 precedent; ADR-008, ADR-014;
  R12; C1, C4)_

## Out of scope

- Display rounding, one decimal, "<0.1%", the rounding tooltip (US-06-11-web; BR-026, epic §12).
- Deviation in pp (BR-027), Dashboard summaries and insights (EPIC-07); Reflection (EPIC-08).
- A contract call or read for several weeks at once (C4).
- `module-map.md` (`analytics` row candidate → delivered, the new `contributions` and `focus`
  contracts, the Expected line) and any `api-patterns.md` entry: at HUMAN_ACCEPTANCE, not by a
  stage.
- Proving that Goal, Project or progress operations never rewrite a version: US-06-12-api.
- Progress Events: never read (BR-024 "Progress never affects these values").
- Sources not met here: FR-035, FR-041 (later epics' screens; they reuse AC-7's contract); the
  design README entries (web layer); epic §8 "Week contract" `expectedCurrentVersion` /
  `409 stale_write` and DoD 5 "recommendations use approved priority weighting" (writes and
  Recommended Attention, not this read).

## Design — api

### Module `analytics` (new) and dependencies

`apps/api/src/modules/analytics/` gets `analytics.module.ts` (`AnalyticsModule`, registered in
`app.module.ts`), `contracts/index.ts`, `application/`, `domain/`, `presentation/`; no
`infrastructure/` (no table; its `.gitkeep` stays). Imports: `DatabaseModule`, `IdentityModule`,
`WorkspacesModule`, `WeeksModule`, `GoalsModule`, `FocusModule`, `ContributionsModule`. Depends
on the contracts of `contributions`, `focus`, `goals`, `weeks`, `workspaces`, `identity`; none of
them imports `analytics` (root §3.7; module map → Expected). `exports: [WeekAttention]`.

### New contracts in existing modules

| Module          | Contract (application service, not a repository)                                                                                                                                                   | Change                                                                                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contributions` | `ContributionMinutes.byGoal({ workspaceId, from, before }, tx): Promise<GoalMinutes[]>`, `GoalMinutes = { goalId: string; minutes: number }`; `from` inclusive, `before` exclusive (`YYYY-MM-DD`)  | `application/contribution-minutes.ts` (new); `ContributionRepository.minutesByGoal` (new, same signature); `contracts/index.ts` (new) exports it; `ContributionsModule` provides it and `exports: [ContributionMinutes]`                                             |
| `focus`         | `PlanBaselines.of({ workspaceId, weekStart }, tx): Promise<{ original: PlanBaseline; current: PlanBaseline } \| null>`, `PlanBaseline = { number: number; goals: { goalId; plannedAttention }[] }` | `application/plan-baselines.ts` (new) over the existing `findVersions`: version number 1 and number = `version`, Goals in the order `findVersions` gives (the History order, D-06-11, D-06-20); `contracts/index.ts` (new); `FocusModule` `exports: [PlanBaselines]` |
| `weeks`         | `IsMonday`, `LAST_WEEK_START` exported from `weeks/contracts`                                                                                                                                      | `focus/presentation/monday.validator.ts` moves to `weeks/` unchanged (ADR-014 contract row: `?week` Monday validation is `weeks`'); `focus`'s `WeeklyPlanParamsDto` and `WeekPlanningStateQueryDto` change only their import; code stays `monday`                    |

`analytics` never imports `focus/presentation` or another module's `application/`, and
`common/` stays module-free (pattern 07: a validator is never rebuilt per module).

### Endpoint

`GET /api/v1/analytics/weeks/{week}/attention`, `operationId: getWeekAttention`, tag
`analytics`, `@UseGuards(SessionGuard)`, `@ApiBearerAuth()`, `@Header('Cache-Control',
'no-store')`, `200`. `AnalyticsController` in `presentation/`. OpenAPI: `@ApiOkResponse({ type:
WeekAttentionResponseDto, headers: no-store })`, `@ApiBadRequestResponse`,
`@ApiUnauthorizedResponse` with the session codes, as `GET /focus/plans/{week}`; the operation
description names exact minutes, unrounded shares, `null` without a plan or with 0 tracked.
Client regenerated (`pnpm --filter @archipelago/api openapi:generate`), never hand-edited.

### Request DTO

`WeekAttentionParamsDto` (`presentation/`): `week` — `@IsMonday({ max: LAST_WEEK_START })`,
`@IsCalendarDate({ max: LAST_WEEK_START })`, `@ApiProperty({ type: String, format: 'date' })`,
as `WeeklyPlanParamsDto`. No query, no body. Shared vectors: none (no web form mirrors it,
ADR-004).

### Response DTO — `presentation/week-attention.response.dto.ts`

| DTO                               | Fields                                                                                                                                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WeekAttentionResponseDto`        | `weekStart` (`YYYY-MM-DD`), `timeZone` (IANA), `trackedMinutes` (integer ≥ 0), `goals: AttentionGoalResponseDto[]`, `original`, `current`: `VersionAttentionResponseDto \| null`; `static from(read)`            |
| `AttentionGoalResponseDto`        | `goalId` (uuid), `name`, `completed`, `archived`, `project` (`WeeklyPlanProjectResponseDto` shape: `id`, `name`, `archived`), `minutes` (integer ≥ 0)                                                            |
| `AttentionShareGoalResponseDto`   | `AttentionGoalResponseDto` + `actual` (number \| null)                                                                                                                                                           |
| `AttentionPlannedGoalResponseDto` | `AttentionShareGoalResponseDto` + `plannedAttention` (integer 1–100)                                                                                                                                             |
| `VersionAttentionResponseDto`     | `version` (integer ≥ 1), `focusMinutes`, `unplannedMinutes` (integers ≥ 0), `focus`, `unplanned` (number \| null), `goals: AttentionPlannedGoalResponseDto[]`, `unplannedGoals: AttentionShareGoalResponseDto[]` |

- Every Goal row carries `goalId`, live name and state: a planned Goal with 0 minutes is not in
  top-level `goals` (C1), so its row must name it itself (R8; C1 "live name and state").
- `original` and `current` use the pattern 07 nullable form (`type: () => …, nullable: true`).
- Nullability: `original`/`current` `null` ⇔ no confirmed plan; `focus`, `unplanned`, every
  `actual` `null` ⇔ `trackedMinutes = 0`; top-level `goals` has no share (C2).
- Shares are plain JSON numbers, unrounded (BR-026); minutes integers. No `workspaceId`, no
  priority, no Prisma type. The new `WeeklyPlanProjectResponseDto`-shaped class is declared in
  `analytics/presentation` (no import from `focus/presentation`).

### Errors

| Status | Code                                            | When                            |
| ------ | ----------------------------------------------- | ------------------------------- |
| 400    | `validation_failed` (`monday`, `calendar_date`) | `week` not a Monday date (AC-7) |
| 401    | `session_invalid`, `session_expired`            | guard                           |

No `403`, `404`, `409`, `422`: another Workspace's data is "no data" (ADR-011 Lists, AC-5). A
Goal ID without a summary is an invariant breach → `500` (`summariesOf`).

### Authorization

`SessionGuard` → `CallerWorkspace.of(principal.userId, tx)` → every read filtered by that
`workspaceId`: Contributions (`workspace_id`), plan (`(workspace_id, week_start)`), Goal
summaries with the same `Caller` (ADR-011, pattern 08, NFR-002). No ID from the client names a
Workspace or a Goal.

### Domain rules — `analytics/domain/week-attention.ts` (pure)

`weekAttentionOf(minutes: { goalId; minutes }[], baselines: { original; current } | null)` (input
types declared in the domain file, none imported from another module) returns
`trackedMinutes`, `goals` (minutes only, AC-1 order) and per baseline `focusMinutes`,
`unplannedMinutes`, `focus`, `unplanned`, planned Goal rows and `unplannedGoals` (AC-2 order).

- `trackedMinutes` = Σ minutes (BR-024); membership per baseline (BR-024, R4).
- `unplannedMinutes = trackedMinutes − focusMinutes`; each share `100 · m / trackedMinutes`
  from integers, `null` when `trackedMinutes = 0` (BR-025, BR-026, R5, R6).
- Never rounds, never adjusts toward 100; `focus + unplanned` is not asserted to be `100`.
- No NestJS, Prisma or Temporal import.

### Application

- `application/week-attention.ts` — `WeekAttention.of({ caller: Caller; weekStart }, tx):
Promise<WeekAttentionRead>`, the contract (AC-7, C4): takes the caller's `tx`, never opens a
  Unit of Work. Steps: `WeekCalendar.weekOf(workspaceId, weekStart)` → `timeZone`; `before =
WeekCalendar.weekAfter(weekStart, 1)`; `ContributionMinutes.byGoal({ workspaceId, from:
weekStart, before })`; `PlanBaselines.of`; one `GoalReferences.summariesOf` over the distinct
  union of contributed and both baselines' Goal IDs (skipped when empty); `weekAttentionOf`;
  rows joined with summaries. No date arithmetic in `analytics` (ADR-017). Creates no week row.
- `WeekAttentionRead` (exported from `contracts/`): the response shape with plain types.
- `application/get-week-attention.ts` — `GetWeekAttention.execute({ userId, week })`:
  `UnitOfWork.run` → `CallerWorkspace.of` → `WeekAttention.of`; no lock, nothing written
  (pattern 01, R13).

### Persistence

No model, migration or index change.

- `ContributionRepository.minutesByGoal({ workspaceId, from, before }, tx)` (+ Prisma adapter):
  one `$queryRaw`: `SELECT goal_id::text, SUM(duration_minutes)::bigint FROM app.contributions
WHERE workspace_id = … AND date >= from::date AND date < before::date GROUP BY goal_id`,
  mapped with `Number`; no join or filter on Goal or Project state (AC-1). Served by
  `contributions_workspace_id_date_id_idx`.
- `PlanBaselines` reuses `WeeklyPlanRepository.findVersions`; no new plan query.

### Side effects

None: no outbox, no write, so no revision trigger fires.

## Tests (for plan and test stages)

Clock `2026-03-18`, current Monday `2026-03-16`, open past week `2026-03-09`. Contributions on
archived, Completed or archived-Project Goals and on dates outside the open window via
`insertContribution`; plan versions 2…N via `SavePlanChanges` (int) or `PUT` (e2e), not
`insertPlanVersion` (US-06-10-api → Tests). Helpers: `createUserWithWorkspace`, `insertProject`,
`insertGoal`, `seedGoals`, `planRowsOf`, `weekRowsOf`, `finalizeWeek`, `FakeClock`.

- **unit** `analytics/domain/week-attention.spec.ts` (new): exact sums; 1/3-type shares asserted
  `toBe(100 * m / t)`; `unplannedMinutes = tracked − focus`; planned Goal 0 minutes → `actual`
  `0`; tracked 0 → every share `null`, `unplannedGoals: []`; no baselines → `null`s and minutes
  kept; Goal in Original only → Focus vs Unplanned; one version → equal content; order minutes
  desc then `goalId`. _AC-2..AC-5_
- **unit** `analytics/application/week-attention.spec.ts` (new, fakes): calls with the caller's
  Workspace and `tx`; range `from = week`, `before = weekAfter(week, 1)`; one `summariesOf` over
  the distinct union, none when empty; no Unit of Work opened. _AC-1, AC-7_
- **unit** `analytics/presentation/week-attention.response.dto.spec.ts` (new): exact key lists
  of the body, a version, each Goal row kind; `null`s preserved. _AC-2, AC-4, AC-5_
- **unit** `focus/application/plan-baselines.spec.ts` (new): number 1 and number = `version`
  picked; one version → both equal; `null` without a plan. _AC-3_
- **int** `contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts`
  (new): per-Goal sums; Sunday before and Monday after excluded, Monday and Sunday included;
  archived / Completed / archived-Project Goals counted; another Workspace excluded. _AC-1, AC-5_
- **int** `analytics/application/get-week-attention.int-spec.ts` (new): v1 → v2 dropping a Goal
  with minutes (AC-3), then an order-only `SavePlanChanges` → `current.version` still `2`,
  `original.goals` and `current.goals` in the new position order, the dropped Goal last in
  `original.goals` (AC-2); live state (AC-1): after the confirm a planned Goal is archived, an
  unplanned one Completed, a third Goal's Project archived and a planned Goal renamed, each
  with minutes → all counted in `trackedMinutes`, and every row listing one of them (top-level,
  version `goals`, `unplannedGoals` — each kind covered) shows its new `name`, `completed`,
  `archived`, `project.archived` (changes made as in
  `focus/application/list-weekly-plan-versions.int-spec.ts` "shows a Completed, an archived and
  an archived-Project Goal in every version holding it" and "shows the new name of a renamed Goal in v1"); tracked 0
  with a plan (AC-4); no plan with minutes, three Goals two of them with equal minutes →
  top-level `goals` exactly in minutes-desc-then-`goalId` order (AC-1, AC-5); add, edit
  (minutes, date out of the week) and delete through the contributions use cases → next read
  changes, `planRowsOf` equal before/after each change, `planRowsOf` and `weekRowsOf` equal
  before/after each read (AC-6); a finalized past week read (AC-7); `timeZone` = `weekOf`'s
  zone. _AC-1..AC-7_
- **e2e** `test/analytics-week-attention.e2e-spec.ts` (new): `POST /focus/plans` then
  Contributions via `POST /contributions` → `200`, `no-store`, values of AC-2; a second user's
  read of the same Monday → `trackedMinutes: 0`, `goals: []`, `null` versions; past and future
  Mondays → `200`; non-Monday, non-date → `400`; no session → `401`. _AC-2, AC-5, AC-7_
- **e2e** `test/openapi.e2e-spec.ts` (extended): `getWeekAttention` with `200`
  `WeekAttentionResponseDto` carrying `no-store`, nullable `original`/`current` in the `allOf`
  form, `400` and `401` `ApiError`; no drift against the generated client. _contract_
- Existing focus tests of `WeeklyPlanParamsDto` and `WeekPlanningStateQueryDto` stay green after
  the `IsMonday` move (no expectation changes).

`apps/api/.oxlintrc.json` restricts imports only for `weeks` (ADR-014, ADR-017); the moved
`IsMonday` must pass it (`class-validator` and `common/` only). No check covers `analytics`:
REVIEW checks by grep that it imports only other modules' `contracts/` (and `*.module.ts`) and
that nothing imports `analytics`.

## Open points

- `findVersions` reads every version to pick two; with at most 5 Goals per version this is small
  (US-06-10-api → Open points). A dedicated query is a later optimization, not a contract change.
- Where `IsMonday` sits inside `weeks/` (`presentation/` re-exported by `contracts/`, or
  `contracts/` itself) is the plan's choice; only the export from `weeks/contracts` is fixed.
- Candidate pattern 07 line for HUMAN_ACCEPTANCE: a week path param uses `IsMonday` from
  `weeks/contracts` (review F5).

## Feedback addressed

| Finding | Change                                                                                                                                                                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | AC-1 states that every Goal row kind carries the live name and state. The int `get-week-attention` gains a case: archived planned, Completed unplanned, archived-Project and renamed Goals with minutes → counted, and each row kind shows the new state. |
| F2      | AC-2 states the position order (dropped Goal last) and the unchanged `current.version` after an order-only save for every present version; the int test adds an order-only save after v2 and asserts both.                                                |
| F3      | AC-4 now says minutes are `0` and no share (`focus`, `unplanned`, any `actual`) is `0`, each `null`.                                                                                                                                                      |
| F4      | The top-level `goals` order moved to AC-1 for every case; `unplannedGoals` order sits in AC-2 for any present version. The int no-plan case asserts the order with a tie on minutes.                                                                      |
| F5      | Kept the move; candidate pattern line listed under Open points.                                                                                                                                                                                           |
| F6      | Not taken (optional): `timeZone` comes from `WeekCalendar.weekOf`, covered by `weeks/infrastructure/week-of.int-spec.ts` "keeps a past week in its zone after a second entry is written (AC-1, D-04-10)" (BR-018).                                        |
