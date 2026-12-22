---
artifact_type: implementation_plan
story: US-06-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T14:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec-review.md, version: 2 }
---

# US-06-01-api — Plan

## Approach

`weeks` gets three calendar additions (`isMonday`, `weekAfter`, `weekKindOf` in the domain;
`positionOf` and `weekAfter` on `WeekCalendar`) and re-exports `isMonday` and the position types
through its contract. A new `focus` module owns the D40 horizon (`PLAN_HORIZON_WEEKS`,
`isPlannable`), `PlanningRange` and the read use case `GetWeekPlanningState`, which runs one
read-only `UnitOfWork.run` and never touches `WeekLock`/`WeekRepository`, so no row is written.
The controller, two DTOs and an `IsMonday` decorator mirror `WeeksController`/`WeekOfQueryDto`.
Nothing is persisted, so there is no migration; the client is regenerated, not edited. It is the
smallest cut that keeps `Temporal` in `weeks/domain` (ADR-017) and the rule in `focus` (D-06-08).

## Changes

| #   | File (create / modify)                                                                 | What and why                                                                                                                                                                                                                                                              | AC                     |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | `weeks/domain/week.ts` (modify)                                                        | Add `isMonday(date: string): boolean` (never throws), `weekAfter(weekStart: string, count: number): string` (calendar weeks, DST-safe), `type WeekKind`, `weekKindOf(weekStart, currentWeekStart): WeekKind`                                                              | AC-1, AC-3             |
| 2   | `weeks/application/week-calendar.ts` (modify)                                          | Add `WeekPosition { weekStart; weekEnd; timeZone; kind; currentWeekStart }`; `positionOf(workspaceId, weekStart, tx): Promise<WeekPosition>` from one `listOf`; sync `weekAfter(weekStart, count): string` delegating to the domain                                       | AC-1, AC-3, AC-5, AC-6 |
| 3   | `weeks/contracts/index.ts` (modify)                                                    | Export `isMonday`, `type WeekKind`, `type WeekPosition`                                                                                                                                                                                                                   | AC-1, AC-2             |
| 4   | `focus/domain/planning-range.ts` (create; remove `focus/domain/.gitkeep`)              | `PLAN_HORIZON_WEEKS = 4`; `PlanningRangeValue { currentWeekStart; lastPlannableWeekStart }`; `isPlannable(weekStart, range): boolean`, inclusive string compare (BR-020 D40)                                                                                              | AC-3                   |
| 5   | `focus/application/planning-range.ts` (create)                                         | `PlanningRange(weekCalendar).from(currentWeekStart: string): PlanningRangeValue` via `weekAfter(current, PLAN_HORIZON_WEEKS)`; not in `focus/contracts` yet                                                                                                               | AC-3                   |
| 6   | `focus/application/get-week-planning-state.ts` (create; remove `application/.gitkeep`) | `GetWeekPlanningState(unitOfWork, callerWorkspace, weekCalendar, weekStatus, planningRange).execute({ userId, week }): Promise<WeekPlanningState>` (the spec's response fields): one `run` → `of` → `positionOf` → `from` → `finalizedOf` for `past` only → `isPlannable` | AC-1, AC-3, AC-4       |
| 7   | `focus/presentation/monday.validator.ts` (create; remove `presentation/.gitkeep`)      | `IsMonday(): PropertyDecorator`, `registerDecorator` name `monday`; passes a non-date or out-of-bound value (so `calendar_date` stands alone), else `isMonday` of `weeks/contracts`                                                                                       | AC-2                   |
| 8   | `focus/presentation/week-planning-state.query.dto.ts` (create)                         | `WeekPlanningStateQueryDto { week }`: `@IsCalendarDate({ max: '9999-12-20' })`, `@IsMonday()`, `@ApiProperty`; comment: last Monday whose Sunday fits (ADR-006)                                                                                                           | AC-2                   |
| 9   | `focus/presentation/week-planning-state.response.dto.ts` (create)                      | `WeekPlanningStateResponseDto`, 8 fields of spec Design, `ApiProperty` as `week.response.dto.ts`; `static from(state: WeekPlanningState)`                                                                                                                                 | AC-1, AC-3, AC-4       |
| 10  | `focus/presentation/focus.controller.ts` (create)                                      | `@Controller('focus')`; `GET planning-state` `getWeekPlanningState(principal, @Query() query)`: guard, `no-store`, `operationId`, responses as `WeeksController`                                                                                                          | AC-1..AC-6             |
| 11  | `focus/focus.module.ts` (create)                                                       | Imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`; `provide(PlanningRange, [WeekCalendar])`, `provide(GetWeekPlanningState, [...])`; weeks symbols from `weeks/contracts`                                                                     | AC-1..AC-6             |
| 12  | `apps/api/src/app.module.ts` (modify)                                                  | Add `FocusModule` after `WeeksModule`                                                                                                                                                                                                                                     | AC-1                   |
| 13  | `packages/api-client` and OpenAPI document (regenerate)                                | `pnpm --filter @archipelago/api openapi:generate`; never edited by hand                                                                                                                                                                                                   | contract               |

Tests (files written by TEST_FIRST, listed in the matrix): `focus` int and e2e specs reuse
`test/support` helpers (`weekCaller`, `getWith`, `weekRowsOf`, `insertWeek`, `FakeClock`); no new
shared fixture is needed. The `focus` use-case unit test builds its collaborators from
`weekReadSetup` (`test/support/week-use-case-fakes.ts`, real `WeekCalendar` over a fake history)
plus a recording `WeekStatus` fake; if TEST_FIRST needs a helper there, it is added there, not
duplicated.

## Impact

- `GET /weeks/today`, `GET /weeks/of`, `WeekCalendar.currentWeek/weekOf/weeksOfInstants/dayBounds`,
  `WeekStatus`, `WeekLock` and their tests are unchanged; only additions to `week.ts`,
  `week-calendar.ts` and the contract barrel. No existing test expectation changes (no `update`
  row). Setup of existing tests is not affected: `WeekCalendar`'s constructor is unchanged.
- `focus/contracts/` and `focus/infrastructure/` keep their `.gitkeep` (nothing added there).
- `focus` depends on `weeks`, `workspaces`, `identity` contracts only: unidirectional, no
  `forwardRef`. `focus` has no `Clock`; time comes through `weeks` (ADR-006). The int test
  overrides `Clock` with `overrideProvider(Clock)` (as `week-of-instant.int-spec.ts`).
- `module-map.md` (`focus` row, `weeks` operations), ADR-014 Ownership note for `weekAfter` (F4)
  and the `IsMonday` placement (F5, kept in `focus`) go to the human at acceptance; this plan
  changes none of them. F6: isolation tested at int level only, as pattern 03 puts authorization
  there. F8: the two `planning-range.ts` files stay (one in `domain/`, one in `application/`).

## Patterns

| §             | Topic                 | How the plan follows it (Changes #)                                                                                                                                     |
| ------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1             | Unit of Work          | The read is one `UnitOfWork.run` (read-only), the only transaction; no write, no outbox: #6                                                                             |
| 3             | Test levels           | Domain, application and DTO rules are database-free unit specs; the DB read, `weekRowsOf` and isolation are `*.int-spec.ts`; HTTP is `test/*.e2e-spec.ts`: matrix       |
| 4             | Conventions           | ADR-006 dates as `YYYY-MM-DD`; ADR-011 Workspace from the session only; ADR-014 `weeks` owns calendar; ADR-017 `Temporal` stays in `weeks/domain`: #1, #2, #6           |
| 7             | HTTP pipeline, errors | Global `ValidationPipe` unchanged; codes `calendar_date`, `monday` (snake_case), `whitelist_validation`; `500` is `{ code: 'internal_error' }` from the filter: #7, #8  |
| 8             | Authentication        | `SessionGuard` + `@CurrentPrincipal()`; Workspace via `CallerWorkspace.of(userId, tx)`; no ID read from the request: #6, #10                                            |
| Backend rules | Layers, modules       | `Temporal` only in `weeks/domain`; `focus/domain` imports nothing; `presentation` calls one use case; cross-module only via `contracts/`; `provide(...)` wiring: #4–#11 |

## Migration

None: no Prisma model, migration, index or trigger change (spec Persistence). Regenerate the
OpenAPI client (#13) after the controller exists; no database step.

## Decisions

- No new library, ADR or convention. Timezone handling reuses `temporal-polyfill` inside
  `weeks/domain` (ADR-017).
- `PlanningRange` is a class with `WeekCalendar` as its only dependency, so `focus` does no date
  arithmetic; `isPlannable` is a pure function over two strings (lexicographic order equals date
  order for `YYYY-MM-DD`, as `timeZoneOfWeek`).
- `WeekStatus.finalizedOf` is called for a `past` week only (A1: current and future are never
  finalized); `weekAfter` for `PLAN_HORIZON_WEEKS` is computed from the current Monday, never
  from the requested week, so the bound `9999-12-20` cannot overflow.
- One `history.listOf` per request inside `positionOf`; the use case does not call `today` and
  `weekOf` separately.

## AC → test matrix

| AC               | Test level | Test file                                                                       | Cases (incl. boundaries)                                                                                                                                                                                                                                                     |
| ---------------- | ---------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-3       | unit       | `apps/api/src/modules/weeks/domain/week.spec.ts` (extend)                       | `isMonday`: Monday true; Tuesday, Sunday, `2026-02-30`, `x`, `''`, `2026-3-16` false; `weekAfter`: +0, +4, DST, year end, leap day; `weekKindOf`: earlier, equal, later                                                                                                      |
| AC-1, AC-3, AC-5 | unit       | `apps/api/src/modules/weeks/application/week-calendar.spec.ts` (extend)         | `positionOf`: past, current, future; Sunday and zone; later entry keeps earlier zone for `W`; clock moved; one `listOf`; no entry → throws                                                                                                                                   |
| AC-3             | unit       | `apps/api/src/modules/focus/domain/planning-range.spec.ts`                      | `PLAN_HORIZON_WEEKS` is 4; `C` and `C+4w` plannable; `C-1w`, `C+5w`, far future not                                                                                                                                                                                          |
| AC-1, AC-3, AC-4 | unit       | `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts`        | exact keys; `kind`; `plannable` edges; range moves with clock; `finalizedOf` once for past (caller's `workspaceId`, same `tx`), never current/future; finalized or not; no `WeekLock` call                                                                                   |
| AC-2             | unit       | `apps/api/src/modules/focus/presentation/week-planning-state.query.dto.spec.ts` | accepts `0001-01-01`, `9999-12-20`; `calendar_date` alone: missing, `undefined`, array, number, `deadlineVectors.reject`, `9999-12-27`, `9999-12-21`, `9999-12-31`, `0000-01-01`; `monday`: `2026-03-17`, `2026-03-22`, `9999-12-19`; `workspaceId` → `whitelist_validation` |
| AC-1, AC-4, AC-5 | int        | `apps/api/src/modules/focus/application/get-week-planning-state.int-spec.ts`    | seeded `finalized_at` → `true`; open row, no row → `false`; later zone entry: `W` keeps zone, later week the new one; other Workspace's finalized week unseen; `weekRowsOf` `[]` after past, current, future reads                                                           |
| AC-1, AC-3..AC-6 | e2e        | `apps/api/test/focus-planning-state.e2e-spec.ts`                                | `200` exact keys; edges `C`, `C+4w` true, `C+5w` false, `C-1w` past; clock +1 week moves both Mondays; `401` no/invalid token; `no-store`; `weekRowsOf` `[]`                                                                                                                 |
| AC-2             | e2e        | `apps/api/test/focus-planning-state.e2e-spec.ts`                                | exact `fieldErrors` for `?week=` missing, empty, `2026-3-16`, `9999-12-27`, `9999-12-21`, repeated; `2026-03-17` (`monday`); `&workspaceId=…`; each `weekRowsOf` `[]`                                                                                                        |
| AC-6             | e2e        | `apps/api/test/focus-planning-state.e2e-spec.ts`                                | `weekCaller(app, [])` → `500`, body `{ code: 'internal_error' }`, `weekRowsOf` `[]`                                                                                                                                                                                          |
| contract         | e2e        | `apps/api/test/openapi.e2e-spec.ts` (existing, no change expected)              | `getWeekPlanningState` appears in the generated document (drift test passes after regeneration)                                                                                                                                                                              |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git status` shows only the expected
  `packages/api-client` and OpenAPI changes (client consistent with the DTOs).
- `pnpm --filter @archipelago/api test:int` and `pnpm --filter @archipelago/api test:e2e` (need
  `pnpm db:up`); `pnpm turbo run lint typecheck test --filter=@archipelago/api` and
  `pnpm --filter @archipelago/api-client` typecheck/build.
- `node scripts/pattern-check.mjs --gate`; `pnpm exec prettier --check` on changed files.
- Dependency check: `focus` imports nothing from `weeks/{application,domain,infrastructure}`
  (`grep -rn "weeks/" apps/api/src/modules/focus` shows `contracts` only).
