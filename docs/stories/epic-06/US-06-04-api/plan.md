---
artifact_type: implementation_plan
story: US-06-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T19:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-04-api — Plan

## Approach

The refusals go into the one existing use case, `ConfirmFirstPlan`, in the order of spec AC-6:
range from `WeekCalendar.positionOf` + `PlanningRange` + a new pure `planningRefusalOf` (before any
lock, so no week row), then `assertOpen` (its `WeekFinalizedError` only needs a mapping), then
eligibility. Eligibility is decided on the rows `GoalReferences.lockForPlan` already locks
`FOR SHARE`: the method keeps its locks and order and returns the refusals as a map instead of
`void`. A throw inside `UnitOfWork.run` rolls back everything, including the week row. No table,
migration, endpoint, DTO or ADR.

## Changes

Paths are under `apps/api/` unless noted. Order: domain → application → presentation.

| #   | File                                                      | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | AC         |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `src/modules/focus/domain/planning-range.ts` (M)          | `planningRefusalOf(weekStart: string, range: PlanningRangeValue): 'week_in_past' \| 'week_beyond_planning_range' \| null`; uses `isPlannable`, no second D40 constant.                                                                                                                                                                                                                                                                                                                                          | AC-2, 3    |
| 2   | `src/modules/focus/domain/errors.ts` (M)                  | `WeekInPastError`, `WeekBeyondPlanningRangeError` (plain `Error`s), `GoalIneligibility` union (3 codes), `PlanGoalsNotEligibleError(goals: { index: number; reason: GoalIneligibility }[])` with `goals` sorted by `index`. No import from `goals` (spec-review F4, option a).                                                                                                                                                                                                                                  | AC-1..3    |
| 3   | `src/modules/goals/application/goal-references.ts` (M)    | Export `GoalRefusal` (same 3 codes). Private `refusalOf(projectArchived: boolean, goal: { archived: boolean; status: string }): GoalRefusal \| null` (Project archived → Goal archived → Completed), shared with `lock()`, whose thrown errors stay as today. `lockForPlan(ref, tx): Promise<ReadonlyMap<string, GoalRefusal>>`: same locks and order, keeps each `lockOfChild.archived` and `findForShare` result, returns refused Goals only; a missing Goal stays a plain `Error`. Update both doc comments. | AC-1, 5    |
| 4   | `src/modules/goals/contracts/index.ts` (M)                | Export `type GoalRefusal`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | AC-1       |
| 5   | `src/modules/focus/application/confirm-first-plan.ts` (M) | Constructor appends `weekCalendar: WeekCalendar`, `planningRange: PlanningRange` after `assembler`. `execute`: after the `refOf` loop, `positionOf` → `planningRange.from` → `planningRefusalOf`, non-null throws its error before `assertOpen`; `assertOpen` unchanged; a non-empty `lockForPlan` map throws `PlanGoalsNotEligibleError` with each Goal's request index; then `createFirst` as today.                                                                                                          | AC-1..6    |
| 6   | `src/modules/focus/focus.module.ts` (M)                   | `provide(ConfirmFirstPlan, [...existing, WeekCalendar, PlanningRange])`; both already provided there.                                                                                                                                                                                                                                                                                                                                                                                                           | AC-2, 3    |
| 7   | `src/modules/focus/presentation/focus.controller.ts` (M)  | `toApiError`: the four mappings of spec Mapping (`422 week_in_past`, `422 week_beyond_planning_range`, `409 week_finalized`, `409` first reason + `fieldErrors` `goals.<index>.goalId`). OpenAPI of `confirmWeeklyPlan`: add `@ApiUnprocessableEntityResponse`, extend the `@ApiConflictResponse` description, name D40 in the operation description.                                                                                                                                                           | AC-1..4, 6 |
| 8   | `packages/api-client` (regenerate)                        | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited.                                                                                                                                                                                                                                                                                                                                                                                                                                           | contract   |

## Impact

- `lockForPlan` has one caller (`ConfirmFirstPlan`); `lockForNew` / `lockForExisting` behavior is
  unchanged and stays covered by their tests through `lock()`.
- Existing tests needing only new **setup**: `confirm-first-plan.spec.ts` (fakes for `WeekCalendar`,
  current Monday `2026-03-16`, and `PlanningRange`; `lockForPlan` fake returns an empty `Map`);
  `confirm-first-plan.int-spec.ts` (real `WeekCalendar`, `PlanningRange`). Existing e2e or int cases
  confirming a week outside `2026-03-16..2026-04-13` get an in-range week as setup, TEST_FIRST
  checks them; no expectation changes.
- Unchanged: `201` body; `400`, `401`, `403`, `404`, `stale_write`; planning-state read; `weeks`,
  `projects`, `workspaces`. `WeekFinalizedError` was `500`, now `409 week_finalized`.
- Imports: `focus` → `goals/contracts` and `weeks/contracts` only; no cycle.

## Patterns

| §   | Topic                   | How the plan follows it (Changes #)                                                                              |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Unit of Work            | Every refusal throws inside the one `run`, rolling back the week row; ADR-014 order kept: #3, #5.                |
| 3   | Test levels             | Unit tests database-free; DB, race and HTTP in `*.int-spec.ts`, `*.race.int-spec.ts`, e2e; clock before sign-in. |
| 4   | ADR-006, 017            | `focus` reads "today" only through `WeekCalendar.positionOf`; no `Date` arithmetic: #5.                          |
| 7   | HTTP errors (ADR-008)   | Body `{ code, fieldErrors? }` via `ApiErrorException`; `422` range, `409` state; mapping in controller: #7.      |
| 8   | Authentication, ADR-011 | `404`/`403` stay first through `refOf`, before `positionOf`: #5.                                                 |

## Migration

None.

## Decisions

None new: D-06-08 range, D-06-14 codes and order, ADR-008, ADR-014 lock order.

## AC → test matrix

Files under `apps/api/`.

- **AC-2, 3** · unit · `src/modules/focus/domain/planning-range.spec.ts` (extend): `2026-03-09` →
  `week_in_past`; `2026-03-16`, `2026-04-13` → null; `2026-04-20` → `week_beyond_planning_range`.
- **AC-1..3, 6** · unit · `src/modules/focus/application/confirm-first-plan.spec.ts` (extend):
  call order Workspace → `refOf` → `positionOf` → `assertOpen` → `lockForPlan` → `createFirst`;
  past or far week throws before `assertOpen`; failing `refOf` stops before `positionOf`; non-empty
  map → `PlanGoalsNotEligibleError`, indexes ascending, no `createFirst`; finalized week rethrows
  before `lockForPlan`; ineligible Goal with a plan existing → not `StalePlanWriteError`.
- **AC-1** · unit · `src/modules/goals/application/goal-references.spec.ts`: `update` case
  `does not refuse %s (C1)` → "returns the refusal of %s" (`goal_archived`, `goal_completed`,
  `project_archived`); added: several rules → one code in order; Active Goals → empty map; lock order
  unchanged; `lockForNew` / `lockForExisting` still throw the three errors.
- **AC-1..4, 6** · integration · `src/modules/focus/application/confirm-first-plan.int-spec.ts`:
  `update` case `does not refuse an archived Goal or a Goal of an archived Project until
US-06-04-api (A1, C1)` → each of the three states refused with its reason, `planRowsOf` and
  `weekRowsOf` empty; two of three ineligible → both indexes; past and +5 weeks → range errors, no
  week row; seeded finalized → `WeekFinalizedError`; finalized past → `WeekInPastError`.
- **AC-1, 4, 5** · integration (race) ·
  `src/modules/focus/application/confirm-first-plan.race.int-spec.ts` (create): for finalize,
  archive Project, archive Goal, complete Goal: confirm first (paused in `createFirst`, change
  waits via `waitsForLock`, both then commit); change first (uncommitted on a held connection,
  confirm waits, after `COMMIT` refused at index 0, `planRowsOf` empty, `weekRowsOf` the seeded
  row).
- **AC-1..4, 6** · e2e · `test/focus-plans.e2e-spec.ts` (extend): three `409` Goal codes with
  `fieldErrors`; two of three → first code, both indexes; archived + Completed → `goal_archived`;
  `422 week_in_past` (also seeded finalized); `422 week_beyond_planning_range` at +5; `201` at +4;
  +5 `201` after the clock moves a week; `409 week_finalized`; nothing stored on each refusal;
  precedence (foreign Goal on past week → `403`, past finalized → `422`, ineligible Goal with a plan
  → Goal code).
- **contract** · e2e · `test/openapi.e2e-spec.ts` (extend): `confirmWeeklyPlan` documents `422` and
  the new `409` codes, no drift against the client.

## Checks

Beyond the baseline: `pnpm --filter @archipelago/api test:int`, `pnpm --filter @archipelago/api
test:e2e`, `pnpm --filter @archipelago/api openapi:generate` (no diff left in `packages/api-client`),
`pnpm format:check`, `pnpm build`, `node scripts/pattern-check.mjs --gate`.
