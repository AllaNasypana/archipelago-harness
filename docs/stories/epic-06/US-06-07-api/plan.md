---
artifact_type: implementation_plan
story: US-06-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T20:49:43Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
---

# US-06-07-api — Implementation plan

## Approach

A new `PUT /api/v1/focus/plans/{week}` (`saveWeeklyPlan`) calls a new use case `SavePlanChanges`
that follows the D-06-14 sequence of `ConfirmFirstPlan` with one added step: the plan row is
locked `FOR UPDATE` and its `version` compared before eligibility (D-06-17). A pure domain
function classifies the request against the Current version (`substantive` / `order_only` /
`unchanged`, BR-020 D41) and a second one computes the new order (C3). The repository gains three
methods on the existing tables; no migration. Errors, `toApiError`, the response DTO, the
assembler and the shared vectors are reused; the request DTO shares `goals` with the confirm
through a base class. Everything stays in `focus`; no contract of another module changes.

## Changes

Paths under `apps/api/src/modules/focus/` unless stated. Details of #4 and #6 below the table.

| #   | File                                                    | What and why                                                                       | AC       |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------- |
| 1   | `domain/plan-change.ts` (create)                        | Pure `planChangeOf`, `positionsAfter` (signatures and rules: spec → Domain rules)  | 1,2,3,5  |
| 2   | `domain/errors.ts`                                      | Doc of `StalePlanWriteError` only: "a `version` other than Current, or no plan"    | 4        |
| 3   | `application/weekly-plan-repository.ts`                 | Abstract `lockForSave`, `addVersion`, `reorder` (signatures: spec → Persistence)   | 1,2,4    |
| 4   | `application/save-plan-changes.ts` (create)             | `SavePlanChanges.execute(command): Promise<WeeklyPlanRead>`, steps 1–8 of the spec | 1–7      |
| 5   | `../goals/application/goal-references.ts`               | **Comment only**: `lockForPlan` doc "A first plan" → "A plan write"                | —        |
| 6   | `infrastructure/prisma-weekly-plan-repository.ts`       | The three methods                                                                  | 1,2,4    |
| 7   | `presentation/confirm-weekly-plan.request.dto.ts`       | `goals` moves to exported base `WeeklyPlanGoalsRequestDto`; confirm `extends` it   | 6        |
| 8   | `presentation/save-weekly-plan.request.dto.ts` (create) | `SaveWeeklyPlanRequestDto extends WeeklyPlanGoalsRequestDto` + `version` ≥ 1       | 6        |
| 9   | `presentation/focus.controller.ts`                      | `@Put('plans/:week') saveWeeklyPlan`, decorators per spec → Endpoint, `toApiError` | 1–7      |
| 10  | `focus.module.ts`                                       | `provide(SavePlanChanges, [...])`, the dependency list of `ConfirmFirstPlan`       | —        |
| 11  | `packages/api-client`                                   | Regenerate (`pnpm --filter @archipelago/api openapi:generate`), never hand-edited  | contract |

- **#1** `planChangeOf(current: PlanGoal[], requested: PlanGoal[]): 'substantive' | 'order_only' | 'unchanged'`,
  `positionsAfter(planOrder: string[], requested: string[]): string[]`. The parameters take
  the shape inline (`{ goalId: string; plannedAttention: number }[]`), no second named type; the
  domain imports nothing from `application/`.
- **#3** `lockForSave(query: { workspaceId; weekStart }, tx): Promise<{ planId: string; version: number; current: StoredPlan; order: string[] } | null>`;
  `addVersion(input: { workspaceId; planId; expectedVersion: number; confirmedAt: Date; goals: PlanGoal[] }, tx): Promise<boolean>`;
  `reorder(input: { workspaceId; planId; order: string[] }, tx): Promise<void>`.
- **#4** Constructor identical to `ConfirmFirstPlan` (same nine dependencies, same order).
  `command = { userId; week; version: number; goals: PlanGoal[] }`. One `UnitOfWork.run`:
  Workspace → `refOf` per Goal → `positionOf` + `planningRefusalOf` → `assertOpen` →
  `lockForSave` (`null` or `version` ≠ → `StalePlanWriteError`) → `lockForPlan`, refusals of Goals
  in `locked.current.goals` dropped, the rest → `PlanGoalsNotEligibleError` with request indexes
  ascending → `planChangeOf`: `unchanged` nothing; `order_only` `reorder(positionsAfter(locked.order, ids))`;
  `substantive` `addVersion` (`confirmedAt` = `clock.now()`, `false` → `StalePlanWriteError`) then
  `reorder` → `findCurrent` → `assembler.assemble`.
- **#6** `lockForSave`: raw `SELECT id, version FROM app.weekly_plans WHERE workspace_id AND
week_start FOR UPDATE`; no row → `null`; then `this.findCurrent(query, tx)` for `current` (no
  copy of its SQL); then `goal_id::text` of the plan's position rows by `position`.
  `addVersion`: pattern 01 conditional write `weeklyPlan.updateMany({ where: { id: planId,
workspaceId, version: expectedVersion }, data: { version: { increment: 1 } } })`; count 0 →
  `false`, nothing inserted; else `weeklyPlanVersion.create` with `number = expectedVersion + 1`
  and `weeklyPlanVersionGoal.createMany` (as `createFirst`). `reorder`: one
  `INSERT … ON CONFLICT (plan_id, goal_id) DO UPDATE SET position = EXCLUDED.position WHERE
weekly_plan_goal_positions.position IS DISTINCT FROM EXCLUDED.position`, position `i + 1` for
  `order[i]`, so an equal row is not written.
- **#7–#8** The base class (in the confirm DTO file, beside `PlanGoalDto` and `goalIdOf`) holds
  `goals` with every current decorator; the confirm keeps only `version` `@Min(0) @Max(0)`.
  The save's `version`: `@ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
@IsInt() @Min(1) @Max(2147483647)` as `update-goal-progress.request.dto.ts`.
- **#9** Nest's `PUT` default `200`, no `@HttpCode`; maps `body.goals` as `confirmWeeklyPlan`;
  `toApiError` unchanged; injects `SavePlanChanges`.

## Impact

- **Unchanged:** `POST` confirm (status, codes, `version: 0` only, DTO tests `[1,'max']`,
  `[2,'max']`), `GET` read, `findCurrent`, `createFirst`, `toApiError`, `lockForPlan` behaviour,
  every `goals` / `weeks` / `workspaces` contract. `weekly_plans.version` stays equal to the
  latest version number (context R1), so `findCurrent`'s join holds.
- **OpenAPI:** `/focus/plans/{week}` gains `put`. `ConfirmWeeklyPlanRequestDto`'s schema may list
  `goals` before `version` after #7; after regeneration only that order and the new operation and
  schema may differ. No test lists the methods of a path (`openapi.e2e-spec.ts` l. 441 filters
  `/api/v1/test` only).
- **Fakes, setup only** (new abstract methods of #3; stubs rejecting `'unused'`): `FakePlans` in
  `application/confirm-first-plan.spec.ts` and the fake in `application/get-weekly-plan.spec.ts`.
  `PausedPlans` extends the Prisma class and needs nothing. TEST_FIRST adds the stubs.
- **Test support doc:** `test/support/weekly-plan-fixtures.ts` → `insertPlanVersion` comment "no
  write path of later versions exists yet" becomes "a raw shortcut for read tests;
  `SavePlanChanges` is the write path" (TEST_FIRST, comment only).
- **Revision:** an unchanged save writes no row: `lockForSave` is a `SELECT … FOR UPDATE`;
  `assertOpen`'s `INSERT … ON CONFLICT DO NOTHING` writes nothing on an existing week row
  (verified in `weeks/infrastructure/prisma-week-repository.ts`); `reorder` skips equal rows.
  Order-only and substantive saves bump it through the existing deferred triggers.
- **Lock order:** week `FOR SHARE` → plan `FOR UPDATE` → Projects → Goals `FOR SHARE`; the
  spec's deadlock argument holds (no other writer locks a plan row).

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                                      |
| --- | -------------- | ---------------------------------------------------------------------------------------- |
| 1   | Unit of Work   | One `run`, explicit `tx`, errors unchanged; `assertOpen` first; ADR-012 write (#4, #6)   |
| 3   | Tests          | Unit without DB; int/race beside code; all-or-nothing on the real adapter (matrix)       |
| 4   | Conventions    | ADR-006 `Clock`, 008, 011, 012 `version`, 014 lock order, 016 §1 repeat (#4, #8, #9)     |
| 7   | HTTP errors    | Mapping only in `presentation/`; global pipe; OpenAPI regenerated + drift test (#9, #11) |
| 8   | Authentication | `SessionGuard`, `@CurrentPrincipal()`, `CallerWorkspace.of`, `refOf` per Goal (#4, #9)   |

- **§1** The substantive save is the ADR-012 conditional write in pattern 01's `updateMany`
  form, count 0 → `false` → `409 stale_write`. **The order-only save checks `version` under
  `FOR UPDATE` without incrementing it: the accepted D-06-16 exception**; its pattern 01 line is
  written at HUMAN_ACCEPTANCE (spec → Out of scope). No retry, no `P2010` catch.
- **§3** All-or-nothing: `Object.assign(new PrismaWeeklyPlanRepository(), { reorder: () =>
Promise.reject(failure) })`; the same error is rethrown and rows deep-equal their snapshot.
  Retained Goals are changed through the real use cases or endpoints, never a raw `UPDATE`.
- Reuse: `planTotalsOf`, BR-019 constants, `PlanningRange`, `planningRefusalOf`, the errors,
  `WeeklyPlanAssembler`, `WeeklyPlanParamsDto`, `MaxPlannedAttentionTotal`, `goalIdOf`,
  `provide()`. Nothing new in `src/common/` or `test/support/`.

## Migration

None: the tables, uniques, CHECKs and revision triggers of `20261215150647_add_weekly_plans`
cover vN+1 and positions (spec → Persistence).

## Decisions

No library, pattern or project-wide convention is introduced. Local choices:

- `addVersion` uses pattern 01's `updateMany` form instead of the spec's raw `UPDATE …
RETURNING`: the same single conditional write; new number = `expectedVersion + 1`.
- `lockForSave` reuses `findCurrent` in the same `tx`, under the plan lock.
- The DTO base class lives in the confirm DTO file (no third file for one property).

## AC → test matrix

Clock `2026-03-18` (current Monday `2026-03-16`, last plannable `2026-04-13`); setup per spec →
Tests → Helpers. **Spec-review F8:** the Goal to be completed is `insertGoal({ progress: 100 })`;
the Goal whose Project is archived gets its own `insertProject`, so the other retained Goals keep
an Active Project (int and e2e). Paths under `apps/api/`; cases per file below the table.

| AC         | Test level  | Test file                                                                    |
| ---------- | ----------- | ---------------------------------------------------------------------------- |
| 1, 2, 3, 5 | unit        | `src/modules/focus/domain/plan-change.spec.ts` (new)                         |
| 6          | unit        | `src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts` (new)  |
| 1–5, 7     | unit        | `src/modules/focus/application/save-plan-changes.spec.ts` (new)              |
| 1, 2, 4    | integration | `src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` |
| 1–7        | integration | `src/modules/focus/application/save-plan-changes.int-spec.ts` (new)          |
| 4, 5, 6    | int (race)  | `src/modules/focus/application/save-plan-changes.race.int-spec.ts` (new)     |
| 1–7        | e2e         | `test/focus-plan-save.e2e-spec.ts` (new)                                     |
| contract   | e2e         | `test/openapi.e2e-spec.ts` (existing, new case)                              |

- **plan-change.spec** `planChangeOf`: added, dropped, replaced Goal, one changed Planned
  Attention → `substantive`; same pairs reordered → `order_only`; identical → `unchanged`;
  reorder + changed allocation → `substantive`. `positionsAfter`: `[a,b,c]` + `[c,a]` →
  `[c,a,b]`; `[a,b,c,d]` + `[d,b]` → `[d,b,a,c]`.
- **save-weekly-plan.request.dto.spec** the three `weeklyPlanVectors` sets as the confirm DTO
  spec; `version` 1 and 2147483647 accepted; `undefined`, `'1'`, `0.5`, `null` → `is_int`; `0` →
  `min`; 2147483648 → `max`; unknown key → `whitelist_validation`.
- **save-plan-changes.spec** (fakes) call order Workspace → `refOf` → `positionOf` →
  `assertOpen` → `lockForSave` → `lockForPlan` → write; range refusal before `assertOpen`;
  `refOf` failure before `positionOf`; `lockForSave` `null`, lower, higher version →
  `StalePlanWriteError`, no `lockForPlan`; retained Goal's refusal ignored, new Goal's thrown
  with its index (retained not listed); `unchanged` no write; `order_only` `reorder` only, in
  `positionsAfter` order; `substantive` `addVersion` (clock time, `expectedVersion`) then
  `reorder`; `addVersion` `false` → `StalePlanWriteError`.
- **prisma-weekly-plan-repository.int-spec** (extended) `lockForSave`: version, Current Goals in
  order, full order with a dropped Goal; `null` for no plan and for another Workspace's plan of
  the same Monday. `addVersion`: N+1 row and Goal rows, `weekly_plans.version` raised, older rows
  unchanged; wrong `expectedVersion` → `false`, no row. `reorder`: C3 positions, a missing row
  inserted, an equal order writes nothing.
- **save-plan-changes.int-spec** (`SavePlanChanges` built by hand on `compileGoalsTestModule`):
  - v1 → v2 → v3, v1 and v2 rows deep-equal snapshots; plan on `2026-04-13` saved to v2. _AC-1_
  - order-only: versions unchanged, positions new. D-06-16: two reorders at v1 both resolve
    (second stored, `version` 1), then substantive at v1 with the pre-reorder order → v2, positions
    in that order. _AC-2_
  - unchanged: `planRowsOf` and `app.workspaces.revision` equal. _AC-3_
  - `StalePlanWriteError`, rows unchanged: below Current, above (2 on v1), no plan (no new
    `weekRowsOf` row), below Current with a newly added archived Goal. _AC-4, AC-7_
  - retained: three Goals Active in v1, then `completeGoal`, `archiveGoal`, `archiveProject`; a
    save with new allocations resolves N+1 with `completed` / `archived` / `project.archived`
    `true`; a newly added and a re-added (in v1, dropped in v2, then archived) ineligible Goal
    refused with their indexes, the retained one not listed. _AC-5_
  - `finalizeWeek` after confirm → `WeekFinalizedError`; plan confirmed at clock `2026-03-11` on
    `2026-03-09`, clock set to `2026-03-18`, week finalized → `WeekInPastError`. _AC-6, AC-7_
  - all-or-nothing: `reorder` rejects after `addVersion` → same error, rows equal snapshot. _AC-1_
- **save-plan-changes.race.int-spec** (`PausedPlans` overriding `addVersion`; held connection and
  `waitsForLock` as `confirm-first-plan.race.int-spec.ts`; seed per spec → Tests race: W v1
  `[G0]`, W1 v1 `[G0, G]`, G Active at progress 100):
  1. two saves of W at v1, first paused → second waits, rejects `StalePlanWriteError`, one v2;
  2. per change (finalize, archive Project, archive Goal, complete Goal), save first → change
     waits; release → v2 with G all flags `false`, then the change commits;
  3. per change, change first uncommitted → save waits (`assertOpen` / `lockForPlan`); `COMMIT` →
     `WeekFinalizedError` / `PlanGoalsNotEligibleError` at index 1, rows equal snapshot;
  4. per Goal change on W1, change first → save resolves v2 with G, its changed flag `true`.
- **focus-plan-save.e2e-spec** `200` vN+1 body and stored rows; `POST` on `2026-04-13` then `PUT`
  v1 changed → `200` `version: 2`; order-only `200` and its repeat `200`; unchanged `200`,
  `GET /api/v1/workspace/revision` equal; repeat of a substantive save → `409 stale_write`;
  `version: 2` on v1 → `409`; no plan → `409`, no new week row; `stale_write` has no
  `fieldErrors`; retained Goals changed through `POST /goals/{id}/complete`,
  `/goals/{id}/archive`, `/projects/{id}/archive` → `200` with the flags `true`; retained vs new
  ineligible `fieldErrors`; `422 week_in_past` and `422 week_beyond_planning_range` on weeks
  with no plan; confirm + `finalizeWeek` → `409 week_finalized`; `400` total > 100 and
  `version: 0`; `401` without a session; `403` foreign Goal; `404` unknown Goal; precedence:
  foreign Goal on a past week `403`, stale `version` on a finalized week `409 week_finalized`,
  stale `version` + newly added archived Goal `409 stale_write`; `POST` on a week with a plan
  still `409 stale_write`.
- **openapi.e2e-spec** `put` on `/api/v1/focus/plans/{week}`: `operationId` `saveWeeklyPlan`,
  `week` path parameter, `200` → `WeeklyPlanResponseDto`, `400/401/403/404/409/422` →
  `ApiError`; request `version` `minimum: 1`, `maximum: 2147483647`; drift check passes.

No `update` row: no existing expectation changes. No manual check.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/api`):

1. `pnpm --filter @archipelago/shared build` (the DTO spec imports the vectors).
2. `pnpm db:up`, then `pnpm --filter @archipelago/api test:int`, then
   `pnpm --filter @archipelago/api test:e2e`, one after the other (pattern 03).
3. `pnpm --filter @archipelago/api openapi:generate`; `git diff --stat packages/api-client` shows
   only the changes under Impact → OpenAPI; `test/openapi.e2e-spec.ts` passes.
4. `node scripts/pattern-check.mjs --gate`.
