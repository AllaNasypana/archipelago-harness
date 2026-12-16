---
artifact_type: implementation_plan
story: US-06-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:45:30Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
---

# US-06-11-api — Plan

## Approach

Two small read contracts are published where the data lives: `contributions` gets
`ContributionMinutes` (one grouped `$queryRaw`) and `focus` gets `PlanBaselines` (over the
existing `findVersions`). The new `analytics` module combines them in a pure domain function
`weekAttentionOf` (exact integer minutes, unrounded shares, `null` when tracked is 0) and joins
one `GoalReferences.summariesOf` for live names and state. `WeekAttention.of` is the contract
(caller's `tx`, no Unit of Work); `GetWeekAttention` wraps it in one `UnitOfWork.run` for the
HTTP read. `IsMonday` moves to `weeks` so `analytics` validates `{week}` without importing
`focus/presentation`. Nothing is stored; no migration.

## Changes

Paths under `apps/api/src/modules/` unless stated. Order: weeks → contributions → focus →
analytics (domain → application → contracts → presentation → module) → app → client.

1. `weeks/presentation/monday.validator.ts` (create) — `IsMonday(options: { max: string }):
PropertyDecorator` and `LAST_WEEK_START` moved verbatim from `focus/presentation/`; only
   change: `isMonday` imported from `../domain/week.js`. AC-7
2. `weeks/contracts/index.ts` (modify) — re-export `IsMonday`, `LAST_WEEK_START`. AC-7
3. `focus/presentation/monday.validator.ts` (delete) — moved (#1).
4. `focus/presentation/weekly-plan.params.dto.ts`, `week-planning-state.query.dto.ts` (modify) —
   import from `../../weeks/contracts/index.js`; nothing else. AC-7
5. `contributions/application/contribution-repository.ts` (modify) — abstract
   `minutesByGoal(query: { workspaceId: string; from: string; before: string }, tx):
Promise<GoalMinutes[]>`; doc: `from` inclusive, `before` exclusive, no Goal-state filter.
   AC-1, AC-5
6. `contributions/application/contribution-minutes.ts` (create) — `type GoalMinutes = { goalId:
string; minutes: number }`; `class ContributionMinutes` (ctor `ContributionRepository`),
   `byGoal(query, tx): Promise<GoalMinutes[]>` delegates. AC-1
7. `contributions/infrastructure/prisma-contribution-repository.ts` (modify) — `minutesByGoal`:
   one `$queryRaw` per spec → Persistence, sums mapped with `Number`, no join. AC-1, AC-5
8. `contributions/contracts/index.ts` (create; delete `contracts/.gitkeep`) — exports
   `ContributionMinutes`, `type GoalMinutes`. AC-7
9. `contributions/contributions.module.ts` (modify) — `provide(ContributionMinutes,
[ContributionRepository])`, `exports: [ContributionMinutes]`. AC-7
10. `focus/application/plan-baselines.ts` (create) — `type PlanBaseline = { number: number;
goals: PlanGoal[] }`; `class PlanBaselines` (ctor `WeeklyPlanRepository`), `of(query: {
workspaceId; weekStart }, tx): Promise<{ original: PlanBaseline; current: PlanBaseline } |
null>`: `findVersions`, then number 1 and number = `version`, Goals in the order given
    (position, dropped last). AC-2, AC-3
11. `focus/contracts/index.ts` (create; delete `contracts/.gitkeep`) — exports `PlanBaselines`,
    `type PlanBaseline`. AC-7
12. `focus/focus.module.ts` (modify) — `provide(PlanBaselines, [WeeklyPlanRepository])`,
    `exports: [PlanBaselines]`. AC-7
13. `analytics/domain/week-attention.ts` (create) — input types declared here;
    `weekAttentionOf(minutes, baselines: { original; current } | null): AttentionFigures` per
    spec → Domain rules. Sort: minutes desc, then `goalId` by `<` (code units, not
    `localeCompare`); share computed as `100 * m / tracked` in that order. AC-1..AC-5
14. `analytics/application/week-attention.ts` (create) — type `WeekAttentionRead` (spec →
    Response DTO, plain types); `class WeekAttention` (ctor `WeekCalendar`, `ContributionMinutes`,
    `PlanBaselines`, `GoalReferences`), `of(input: { caller: Caller; weekStart: string }, tx):
Promise<WeekAttentionRead>`; steps per spec → Application; one `summariesOf({ goalIds, caller
}, tx)` over the distinct union. AC-1..AC-7
15. `analytics/application/get-week-attention.ts` (create) — `class GetWeekAttention` (ctor
    `UnitOfWork`, `CallerWorkspace`, `WeekAttention`), `execute({ userId, week }):
Promise<WeekAttentionRead>`; template `ListWeeklyPlanVersions`. AC-6, AC-7
16. `analytics/contracts/index.ts` (create) — exports `WeekAttention`, `type WeekAttentionRead`.
    AC-7
17. `analytics/presentation/week-attention.params.dto.ts` (create) — `WeekAttentionParamsDto`
    as `WeeklyPlanParamsDto`, decorators from `weeks/contracts` and `common/`. AC-7
18. `analytics/presentation/week-attention.response.dto.ts` (create) —
    `AttentionProjectResponseDto`, `AttentionGoalResponseDto`, `AttentionShareGoalResponseDto`,
    `AttentionPlannedGoalResponseDto`, `VersionAttentionResponseDto`, `WeekAttentionResponseDto`
    (`static from(read)`); fields per spec → Response DTO; nullable numbers `{ type: Number,
nullable: true }`; `original`/`current` in the pattern 07 `allOf` form. AC-1..AC-5
19. `analytics/presentation/analytics.controller.ts` (create) — `@ApiTags('analytics')
@Controller('analytics')`, `@Get('weeks/:week/attention')` `getWeekAttention` per spec →
    Endpoint; local `NO_STORE`, `SESSION_CODES` as in `FocusController`. AC-7
20. `analytics/analytics.module.ts` (create) — imports per spec → Module; `provide` for
    `WeekAttention`, `GetWeekAttention`; `exports: [WeekAttention]`. Delete `.gitkeep` in
    `analytics/contracts`, `application`, `domain`, `presentation`; keep `infrastructure/`. AC-7
21. `apps/api/src/app.module.ts` (modify) — `AnalyticsModule` after `ContributionsModule`. AC-7
22. `packages/api-client/openapi.json`, `src/generated` (regenerate) — `pnpm --filter
@archipelago/api openapi:generate`. AC-7

## Impact

- `focus`: only the two DTO imports change (#4); `GET /focus/planning-state` and every
  `/focus/plans/{week}` route keep code `monday` and their OpenAPI shape. Their specs
  `weekly-plan.params.dto.spec.ts`, `week-planning-state.query.dto.spec.ts` import the DTOs, not
  the validator: unchanged.
- `ContributionRepository` gains an abstract method (#5). Five unit fakes extend it and stop
  type-checking: `create-`, `update-`, `delete-contribution.spec.ts`, `list-contributions.spec.ts`,
  `get-contribution-total.spec.ts` → each gets a `minutesByGoal` stub that throws (setup only,
  no expectation change; IMPLEMENTATION records it).
- `FocusModule` and `ContributionsModule` gain `exports`; no existing provider changes. No
  module imports `analytics`; `analytics` imports no `application/` of another module.
- Behavior that must not change: every focus and contributions response, the plan write path,
  the `contributions.total` query.
- Review F5 (non-blocking): the `IsMonday` location becomes the pattern 07 candidate line for
  HUMAN_ACCEPTANCE; `module-map.md` rows likewise (spec → Out of scope).

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                                        |
| --- | -------------- | ------------------------------------------------------------------------------------------ |
| 1   | Unit of Work   | one short `UnitOfWork.run` for the read (#15); the contract takes the caller's `tx` (#14)  |
| 3   | Test levels    | pure and faked logic unit; adapters and use case int; HTTP e2e; int then e2e, not parallel |
| 4   | Conventions    | ADR-006 date strings (#5); ADR-011 scope (#7, #14); ADR-014/017 dates via `weeks` (#14)    |
| 7   | HTTP pipeline  | `IsCalendarDate`, `IsMonday` reused, not rebuilt (#1, #17); `allOf` nullable (#18); #22    |
| 8   | Authentication | `SessionGuard`, `@CurrentPrincipal()` from `identity/contracts`, `CallerWorkspace` (#15)   |
| 10  | Lists          | week-keyed aggregate, not a list: no `limit`/cursor; no name order, no ADR-018 (#13)       |
| —   | Layers         | domain pure (#13); contracts are application services, not repositories (#6, #10, #14)     |

Searched: no per-Goal minutes helper exists (`total` sums one number); no project DTO is shared
across modules, so #18 declares its own.

## Migration

None: no model, migration or index change (`contributions_workspace_id_date_id_idx` serves #7).

## Decisions

- **`IsMonday` home:** `weeks/presentation/`, re-exported by `contracts/` (spec Open point).
  `domain/` may not import `class-validator`; the file imports only `common/` and `../domain`,
  so the `weeks/*/**` oxlint group passes unchanged.
- **Project row schema name:** `AttentionProjectResponseDto`. Swagger keys schemas by class
  name; a second `WeeklyPlanProjectResponseDto` would collide.
- **`NO_STORE`, `SESSION_CODES`:** local constants, as in the weeks, workspaces and focus
  controllers; moving them to `common/` is outside the story.
- **Int-test wiring:** `test/support/analytics-test-module.ts` (`compileAnalyticsTestModule`)
  extends `compileContributionsTestModule` with `PrismaWeeklyPlanRepository`, `ConfirmFirstPlan`,
  `SavePlanChanges`, `PlanBaselines`, `WeekAttention`, `GetWeekAttention`, so no file under
  `src/modules/analytics` imports another module's `application/`.
- **Libraries:** none. No architectural decision beyond D-06-23.

## AC → test matrix

Test files (under `apps/api/src/modules/` unless `test/`):

- **D** `analytics/domain/week-attention.spec.ts` (unit)
- **A** `analytics/application/week-attention.spec.ts` (unit, fakes)
- **R** `analytics/presentation/week-attention.response.dto.spec.ts` (unit)
- **B** `focus/application/plan-baselines.spec.ts` (unit, fake repository)
- **M** `contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` (int)
- **G** `analytics/application/get-week-attention.int-spec.ts` (int)
- **E** `test/analytics-week-attention.e2e-spec.ts` (e2e)
- **O** `test/openapi.e2e-spec.ts` (e2e, extended)

| AC   | Level | File | Cases                                                                                                         |
| ---- | ----- | ---- | ------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit  | D    | exact sum; top-level `goals` minutes > 0 only; minutes desc, tie by `goalId`                                  |
| AC-1 | unit  | A    | Workspace and `tx` passed; `from` = week, `before` = `weekAfter(week, 1)`; zone of `weekOf`                   |
| AC-1 | unit  | A    | one `summariesOf` over the distinct union, none when empty; live fields on each row kind                      |
| AC-1 | int   | M    | per-Goal sums; Monday, Sunday in; Sunday before, Monday after out; any Goal state counted                     |
| AC-1 | int   | G    | archived planned, Completed unplanned, archived Project, renamed → counted, live per row                      |
| AC-2 | unit  | D    | `focusMinutes`; `unplannedMinutes` = tracked − focus; 1/3 shares `toBe(100 * m / t)`                          |
| AC-2 | unit  | D    | planned 0 minutes → `actual: 0`; `unplannedGoals` order; nothing adjusted toward 100                          |
| AC-2 | unit  | R    | exact key lists of body, version and each Goal row kind; no `workspaceId`, no priority                        |
| AC-2 | int   | G    | v1 → v2 → order-only save: `current.version` 2, new position order, dropped Goal last                         |
| AC-2 | e2e   | E    | `POST /focus/plans`, `POST /contributions` → `200` with the AC-2 values                                       |
| AC-3 | unit  | D    | Original-only Goal: Focus for Original, `current.unplannedGoals`; same tracked; 1 version                     |
| AC-3 | unit  | B    | number 1 and number = `version` picked; one version → equal; no plan → `null`                                 |
| AC-3 | int   | G    | v2 drops a Goal with minutes → in `original.goals` and `current.unplannedGoals`                               |
| AC-4 | unit  | D    | tracked 0 + plan: minutes 0, `focus`/`unplanned`/`actual` `null`, `unplannedGoals: []`                        |
| AC-4 | unit  | R    | `null` shares and versions preserved by `from`                                                                |
| AC-4 | int   | G    | confirmed plan, no Contributions                                                                              |
| AC-5 | unit  | D    | no baselines → `null` versions, minutes kept                                                                  |
| AC-5 | int   | M    | another Workspace's rows excluded                                                                             |
| AC-5 | int   | G    | no plan, three Goals, two equal → exact order; other Workspace's plan → `null` versions                       |
| AC-5 | e2e   | E    | second user, same Monday → `trackedMinutes: 0`, `goals: []`, `null` versions                                  |
| AC-6 | int   | G    | add, edit minutes, edit date out, delete via use cases → next read changes                                    |
| AC-6 | int   | G    | `planRowsOf` equal around each change; `planRowsOf`, `weekRowsOf` equal around each read                      |
| AC-7 | unit  | A    | no Unit of Work opened; one week per call                                                                     |
| AC-7 | int   | G    | finalized past week (`finalizeWeek`) read                                                                     |
| AC-7 | e2e   | E    | `no-store`; past, future Monday `200`; `400` `monday` / `calendar_date`; `401`                                |
| AC-7 | e2e   | O    | `getWeekAttention`, tag, path param, `200` + `Cache-Control`, `allOf` nullable, `400`/`401` `ApiError`; drift |

TEST_FIRST also writes `test/support/analytics-test-module.ts` (Decisions). No `update` row: no
existing expectation changes. No deferred manual check.

## Checks

- `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e`
  (`pnpm db:up`).
- `pnpm --filter @archipelago/api openapi:generate` leaves no diff in `packages/api-client`.
- Grep over non-test files: `src/modules/analytics/**` imports other modules only through
  `contracts/` (and `*.module.ts`); nothing but `app.module.ts` imports `analytics`; no
  `focus/presentation` import outside `focus`.
- `pnpm --filter @archipelago/api lint` clean for the moved validator (weeks oxlint override).
