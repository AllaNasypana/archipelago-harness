---
artifact_type: implementation_plan
story: US-06-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T22:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-09-api — Plan

## Approach

One new use case, `GetCarryForward`, in `focus/application`, shaped like `GetWeeklyPlan`: one
`UnitOfWork.run`, `CallerWorkspace.of`, then `WeekCalendar.positionOf` + `PlanningRange.from` to
decide whether the asked week is plannable, `findCurrent` for the asked week and, only if it is
plannable and unplanned, for the preceding Monday (`WeekCalendar.weekAfter(week, -1)`), and
`WeeklyPlanAssembler.assemble` with the source Monday. Everything it needs exists (repository,
assembler, `isPlannable`, `PlanningRange`, `WeeklyPlanResponseDto`, `WeeklyPlanParamsDto`), so the
change is the use case, one controller route, one module provider and tests; no domain function,
DTO, migration or new dependency. The scope rule (BR-021, BR-020 D40) stays in `focus`; the answer
is `200 plan: null` for everything not carried (D-06-19).

## Changes

| #   | File (create / modify)                                                 | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                          | AC         |
| --- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/api/src/modules/focus/application/get-carry-forward.ts` (create) | `class GetCarryForward { constructor(unitOfWork: UnitOfWork, callerWorkspace: CallerWorkspace, weekCalendar: WeekCalendar, planningRange: PlanningRange, plans: WeeklyPlanRepository, assembler: WeeklyPlanAssembler); execute(command: { userId: string; week: string }): Promise<WeeklyPlanRead> }`. Steps as spec Domain rules 1-4. Reads only: no `assertOpen`, no lock, no write. One-line class doc naming BR-021.                                              | AC-1..AC-5 |
| 2   | `apps/api/src/modules/focus/focus.module.ts` (modify)                  | `provide(GetCarryForward, [UnitOfWork, CallerWorkspace, WeekCalendar, PlanningRange, WeeklyPlanRepository, WeeklyPlanAssembler])`; import the class.                                                                                                                                                                                                                                                                                                                  | AC-1       |
| 3   | `apps/api/src/modules/focus/presentation/focus.controller.ts` (modify) | Inject `GetCarryForward` (last constructor parameter). Add `@Get('plans/:week/carry-forward') getCarryForward(@CurrentPrincipal() principal, @Param() params: WeeklyPlanParamsDto): Promise<WeeklyPlanResponseDto>` with the decorators of spec Endpoints (same set as `getWeeklyPlan`, `operationId: 'getCarryForward'`, description per spec). No `try/catch`: no mapped error. Declared next to `getWeeklyPlan`; the path has one more segment, so no route clash. | AC-1..AC-6 |
| 4   | `packages/api-client` (regenerate)                                     | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited (AGENTS §5). Review the diff: the new `getCarryForward` operation only.                                                                                                                                                                                                                                                                                                                          | contract   |

Order for the implementor: 1, 2, 3, 4.

## Impact

- Existing code: only an added constructor parameter of `FocusController` and one provider; every
  existing route, DTO and use case is unchanged. `WeeklyPlanResponseDto` is reused as is: `weekStart`
  is the source Monday here (spec Response DTO).
- Existing tests: no expectation changes, so no `update` rows. Any test that builds
  `FocusController` by hand (none found; the e2e tests boot the module) would need the new
  argument; this is setup only.
- No migration, no schema, no outbox, no log line (nothing sensitive is logged).
- `docs/architecture/module-map.md` and `api-patterns.md`: updated at acceptance, not here.
- `apps/api/src/modules/focus/domain/planning-range.ts` is not touched; `weeks` contract is not
  touched (`weekAfter` with a negative count exists, `weeks/application/week-calendar.ts`).
- Spec-review F2 (`0001-01-01` gives a year-0000 source Monday in a `200 plan: null`): kept as the
  human decided; no test for it (the implementor does not add a guard).

## Patterns

| §   | Topic                      | How the plan follows it (Changes #)                                                                                                                                                                  |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Unit of Work               | A read still runs inside `UnitOfWork.run` so `CallerWorkspace`, the plan reads and `weekOf` share one transaction, as `GetWeeklyPlan`: #1.                                                           |
| 03  | Test levels and files      | unit with fakes (`*.spec.ts`), int against the DB (`*.int-spec.ts`), HTTP in `test/*.e2e-spec.ts`; helpers from `test/support/` reused, none duplicated (AC → test matrix).                          |
| 07  | HTTP errors                | Only `400 validation_failed` (params DTO) and `401` (`SessionGuard`); no new code, no `toApiError` branch, `ApiErrorBody` on both responses: #3.                                                     |
| 08  | Authentication             | `SessionGuard` + `@CurrentPrincipal()`; the Workspace is resolved only by `CallerWorkspace.of(userId, tx)`, never from the request: #1, #3.                                                          |
| 10  | Lists                      | Not applicable: a single plan, not a list.                                                                                                                                                           |
| —   | Module boundaries (AGENTS) | `focus` reaches `weeks` only through the `WeekCalendar` contract and `goals` through the assembler's `GoalReferences`; no date arithmetic in `focus` (ADR-017); layer `application/` for #1: #1, #2. |

Searched for what the plan would repeat: no existing helper computes "the plan of the preceding
week"; `planning-range` helpers, the assembler and the DTO are reused; the e2e fixtures
(`weekCaller`, `getWith`, `seedGoals`, `planRowsOf`, `insertPlanVersion`) already exist in
`apps/api/test/support/` — no new fixture file.

## Migration

None.

## Decisions

None new. The own read and the `plan: null` scope answer are D-06-19; the preceding Monday through
`weekAfter(week, -1)` is ADR-014 / ADR-017 / D-06-08. No library, no ADR needed.

## AC → test matrix

Conventions for the tests: a source plan is seeded through `ConfirmFirstPlan` / the confirm route or
`PrismaWeeklyPlanRepository.createFirst`; `insertPlanVersion` seeds a version 2. Test paths follow
the story's layer rules (`apps/api`).

| AC               | Test level | Test file                                                              | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ---------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, 2, 4, 5, 6 | unit       | `apps/api/src/modules/focus/application/get-carry-forward.spec.ts`     | Fakes as `get-weekly-plan.spec.ts` (`FakePlans` extending `WeeklyPlanRepository`, recording `findCurrent` queries) with a `WeekCalendar` from `weekReadSetup` (current Monday fixed). Plannable unplanned week with a source plan → assembler gets the source Monday and its stored plan. No source plan → `stored` null, `findCurrent` asked only for the asked week and the source. Asked week planned and its preceding week planned → `plan` null, the source is not read. Asked Monday = current − 1, current, current + 4, current + 5, each with a plan in the fake for its preceding Monday (current − 2, − 1, + 3, + 4) → carried only for current and current + 4; the other two `plan` null with `weekStart` the preceding Monday and its zone. Both `findCurrent` calls carry the caller's `workspaceId`; one transaction; `writes` stays 0.                                     |
| AC-1, 2, 3, 4, 6 | int        | `apps/api/src/modules/focus/application/get-carry-forward.int-spec.ts` | Source plan `[c, a, b]` plus version 2 dropping a Goal → only the Current's Goals in position order with stored allocations and `version` 2. A Completed, an archived and an archived-Project Goal (SQL) → live flags and stored allocation, plan rows unchanged. Preceding week empty and the week before it planned → `plan` null. Another Workspace's plan for the source Monday → `plan` null. After each call `planRowsOf` and `weekRowsOf` are equal to before.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AC-1..AC-6       | e2e        | `apps/api/test/focus-carry-forward.e2e-spec.ts`                        | `200` with exact keys (`weekStart`, `timeZone`, `plan`) and `no-store` for a carried plan: `weekStart` the preceding Monday, Goals order, live names and flags, totals. No source plan → `plan` null with the zone. `weekCaller` with a `Europe/Kyiv` entry → that zone. AC-5, each with a confirmed plan in the asked week's preceding week so only the scope rule can null it: asked week current + 1 planned, current planned; past week current − 1 with current − 2 planned (see Clock below); current + 5 with current + 4 planned → `200`, `plan` null, `weekStart` the preceding Monday; current + 4 with current + 3 planned carries. Other Workspace's plan → `plan` null, no `403`/`404`. No token and a bad token → `401`. Invalid `week` (`calendar_date`, not a Monday) → `400 validation_failed` with `fieldErrors.week`. Plan tables and `weeks` unchanged after every call. |
| contract, AC-6   | e2e        | `apps/api/test/openapi.e2e-spec.ts` (existing, extended)               | New `it` after the `getWeeklyPlan` one: `getCarryForward` at GET `/api/v1/focus/plans/{week}/carry-forward`; parameters exactly `week` (path, required); `200` → `WeeklyPlanResponseDto` with a `Cache-Control` header; `400`, `401` → `ApiError`. The drift check against the generated client stays as is.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

No `deferred` manual rows: every AC is automated.

### Clock and caller in the e2e (human notes N1, N2)

- **N2.** `weekCaller` and `getWith` are imported from `apps/api/test/support/week-e2e.ts` (the spec
  wrote `test/week-e2e.ts`; the file is under `test/support/`), as `focus-plan-read.e2e-spec.ts`
  does. No new helper.
- **N1.** The past-week AC-5 case (asked week current − 1, plan in current − 2): the caller is
  signed in with the clock on `START` (`weekCaller` signs in at the current clock), then
  `clock.set(<a time in the current − 2 week>)`, the plan is confirmed through the confirm route
  (`POST /focus/plans/{current − 2}`, plannable at that moment), then `clock.set(START)` before the
  read of current − 1. The file's `beforeEach(() => clock.set(START))` resets it for the next case,
  as the other focus e2e files do. A test that moves the clock back leaves it on `START` before its
  assertions, so a failed assertion cannot leak a moved clock.

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api`):

- `pnpm --filter @archipelago/api test:int` (needs `pnpm db:up`): the new `get-carry-forward.int-spec.ts`.
- `pnpm --filter @archipelago/api test:e2e`: `focus-carry-forward` and `openapi`.
- `pnpm --filter @archipelago/api openapi:generate`, then `git status` shows only the expected
  `packages/api-client` change; `pnpm --filter @archipelago/api-client typecheck` (if the package
  has one).
- `node scripts/pattern-check.mjs --gate`.
