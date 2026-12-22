---
artifact_type: test_report
story: US-06-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T21:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-04-api — Tests

Paths under `apps/api/`. Matrix rows of plan.md → AC → test matrix, one row each.

## Tests

| AC               | Test file                                                    | Test name (abridged)                                                                                                                                        | Level           |
| ---------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| AC-2, AC-3       | `src/modules/focus/domain/planning-range.spec.ts`            | `planningRefusalOf` per Monday (C-1w, far past, C, C+1w, C+4w, C+5w, far future); null exactly when `isPlannable`                                           | unit, update    |
| AC-1..3, AC-6    | `src/modules/focus/application/confirm-first-plan.spec.ts`   | lock order incl. `positionOf`; `positionOf` args; past/far week refused before lock and write; range wins; request indexes ascending; Goal code not Stale; finalized before `lockForPlan`; `refOf` failure stops before `positionOf` | unit, update    |
| AC-1, AC-5       | `src/modules/goals/application/goal-references.spec.ts`      | `lockForPlan` returns the refusal of an archived / Completed / archived-Project Goal; one code in order; only refused Goals in the map; lock order unchanged | unit, update    |
| AC-1..4, AC-6    | `src/modules/focus/application/confirm-first-plan.int-spec.ts` | five Goal states refused with reason, no plan and no week row; two of three by index; past and +5 weeks; +4 accepted; finalized past → in past; finalized before Goal; foreign Goal on past week; Goal code with a plan | int, update     |
| AC-1, AC-4, AC-5 | `src/modules/focus/application/confirm-first-plan.race.int-spec.ts` | (a) confirm first, paused in `createFirst`: change waits, both commit; (b) change first, uncommitted: confirm waits, then refused, nothing stored; each for finalize, archiveProject, archiveGoal, completeGoal | int (race), new |
| AC-1..4, AC-6    | `test/focus-plans.e2e-spec.ts`                               | 409 per Goal code with `fieldErrors`; first code, both indexes; 422 past (also finalized), 422 +5, 201 +4, 201 +5 after clock moves; 409 `week_finalized`; precedence 403/404/409/400/401 | e2e, update     |
| contract         | `test/openapi.e2e-spec.ts`                                   | `confirmWeeklyPlan` documents `422` ApiError and the lifecycle codes in the `422` and `409` descriptions                                                    | e2e, update     |
| support          | `test/support/goal-references-fakes.ts`                      | option `goalById`: per-Goal override of the locked row (a mixed answer of `lockForPlan`)                                                                    | support, update |

The replaced tests: `does not refuse %s (C1)` (goal-references.spec) became "returns the refusal of %s";
`does not refuse an archived Goal … until US-06-04-api (A1, C1)` (int-spec) became the refusal tests.
Setup-only changes: both `ConfirmFirstPlan` constructions get `WeekCalendar` and `PlanningRange`.

## Stubs

Only so tests compile (IMPLEMENTATION fills them):

- `src/modules/focus/domain/planning-range.ts`: `planningRefusalOf` throws `not implemented`.
- `src/modules/focus/domain/errors.ts`: `WeekInPastError`, `WeekBeyondPlanningRangeError`, `GoalIneligibility`, `PlanGoalsNotEligibleError` (final shape).
- `src/modules/goals/application/goal-references.ts`, `goals/contracts/index.ts`: `GoalRefusal` exported; `lockForPlan` typed `Promise<ReadonlyMap<string, GoalRefusal>>` and returns an empty `Map` (locks unchanged).
- `src/modules/focus/application/confirm-first-plan.ts`: constructor takes `weekCalendar`, `planningRange` (unused); `focus.module.ts` not wired yet.

## Red run

`pnpm --filter @archipelago/api test`: exit 1, 21 failed, 3308 passed. `tsc`, `lint`, `pattern-check --gate`: clean.

- `planning-range.spec.ts`: 8 `planningRefusalOf` cases fail at the stub call (`not implemented`).
- `confirm-first-plan.spec.ts` (7): lock-order list lacks `positionOf`; `positionOf` never called; the two range cases resolve instead of rejecting; range-wins test rejects `WeekFinalizedError`, not `WeekInPastError`; ineligible indexes: resolves; Goal code with plan: rejects `StalePlanWriteError` instead.
- `goal-references.spec.ts` (6): `lockForPlan` map empty, expected the refusals (3 states, 2 order cases, 1 mixed).

`pnpm --filter @archipelago/api test:int` (focus + goal-references files): 13 failed, 81 passed.

- `confirm-first-plan.int-spec.ts` (10): five Goal states and the mixed case resolve instead of `PlanGoalsNotEligibleError`; past and +5 weeks resolve (no range error); finalized past week gives `WeekFinalizedError`, expected `WeekInPastError`; Goal-with-plan gives `StalePlanWriteError`.
- `confirm-first-plan.race.int-spec.ts` (3): (b) archiveProject / archiveGoal / completeGoal first: confirm resolves, expected `PlanGoalsNotEligibleError`.

`pnpm --filter @archipelago/api test:e2e` (`focus-plans`, `openapi`): 13 failed, 85 passed.

- `focus-plans.e2e-spec.ts` (12): four single-Goal 409s and the first-code case answer 201 instead of 409; two past weeks and +5 answer 201 (expected 422); finalized past, finalized current and finalized-before-Goal answer 500 (expected 422, 409, 409); Goal code with a plan answers 201 (expected 409).
- `openapi.e2e-spec.ts` (1): no `422` response (`$ref` undefined).

## Green on entry

Not a re-entry; these pass now because they guard behavior that already holds or that the stubs keep. Each must stay green:

- `confirm-first-plan.race.int-spec.ts` (a) x4 and (b) finalize: the locks and the `WeekFinalizedError` come from US-06-02-api; the tests prove this story's new reads do not weaken them (ADR-014, R9).
- unit `accepts the current Monday` / `the last plannable Monday`, `stores the plan when the answer of lockForPlan is empty`: success path unchanged.
- e2e `still accepts Active Goals`, `201 for +4 weeks`, `+5 after the clock moves a week`, and the `403`/`404`/`400`/`401` precedence cases: those statuses are decided before this story's steps.
- int `accepts the Monday 4 weeks after`, `foreign Goal on a past week`: same reason.

## Test file hashes

| Test file                                                            | SHA-256                                                          |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/focus/application/confirm-first-plan.int-spec.ts`       | 4695322a9dffeadec374878275e2f8c7ab88ac4a7875a0837f46b324a1f40d45 |
| `src/modules/focus/application/confirm-first-plan.spec.ts`           | c16ba5df5385dff02fb563ec4fc750ca31b69a3c0ce8f62ba8ed6de5c986e6bf |
| `src/modules/focus/application/confirm-first-plan.race.int-spec.ts`  | e5f6ed333162d49223b4b73f654e66c8d7e39a9dd2b74824b6755e7648502d6a |
| `src/modules/focus/domain/planning-range.spec.ts`                    | e75ed690f74b677bf2dc7ffc4762a68fad664f2d2e8106a0e2c356988f194a64 |
| `src/modules/goals/application/goal-references.spec.ts`              | 674b61e0ed580a56d9a30d96523a2dd38fe199a3d7bce3e7442a319672918a7c |
| `test/focus-plans.e2e-spec.ts`                                       | b9621090d474b47876476a6ccbafd5f3970aa69e2c46b8ffa0243491b38613f9 |
| `test/openapi.e2e-spec.ts`                                           | 4491f9292948ea1c4a99fe159b943b90a4b22ef6ec19ccf88678e8f24d21900b |
| `test/support/goal-references-fakes.ts`                              | dce1737f449775cab9f7a9925706507fd9155034cb6a62ab7e5240dd2164199f |
