---
artifact_type: test_report
story: US-06-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T15:05:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
---

# US-06-02-api — Test report

Paths: `src/modules/…` and `test/…` under `apps/api`. Run `pnpm --filter @archipelago/shared build`
before any api test. Order tests (`[c, a, b]`): Goals seeded by `seedGoals`, IDs sorted ascending
`a < b < c`.

## Tests

| AC               | Test file                                                           | Test name (tag)                                                                                          | Level   |
| ---------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------- |
| AC-2 (fixture)   | `packages/shared/src/validation-vectors/weekly-plan.ts` + `index.ts` | `weeklyPlanVectors` `plannedAttention`, `goals`, `total` (ADR-004), no test of its own                   | fixture |
| AC-1, AC-3       | `focus/domain/weekly-plan.spec.ts`                                  | bounds `1,5,1,100,100`; `planTotalsOf` `[40,30,20]`, `[100]`, `[1]`, `[20×5]`, `[99,1]`, `[50,49]`       | unit    |
| AC-2             | `focus/presentation/confirm-weekly-plan.request.dto.spec.ts`        | every vector accept/reject of the three sets (exact keys, code); transport cases; version; unknown keys | unit    |
| AC-6             | `focus/presentation/weekly-plan.params.dto.spec.ts`                 | Monday ok; `monday`; `calendar_date` alone                                                               | unit    |
| AC-1, 3, 4, 5    | `focus/application/confirm-first-plan.spec.ts`                      | lock order, one tx, request order, Clock, totals, `null` → stale, first failing `refOf` stops, finalized | unit    |
| AC-1             | `goals/application/goal-references.spec.ts`                         | `GoalReferences.lockForPlan`: Projects then Goals ascending, tx, no read, not refused (C1), vanished     | unit, update |
| AC-1, AC-4       | `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts`    | rows for `[c, a, b]`; existing plan → `null`; other Workspace; two weeks; rollback after `createFirst`   | int     |
| AC-1, 3, 4, 5    | `focus/application/confirm-first-plan.int-spec.ts`                  | stored + week lock; finalized; ineligible not refused (A1); race; repeat; foreign/unknown/first decides  | int     |
| AC-1 (catalog)   | `workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | unchanged, existing; see Green on entry                                                                  | int     |
| AC-1 to AC-6     | `test/focus-plans.e2e-spec.ts`                                      | 201 exact keys/values/rows; 400 samples and `week` values; 401; 404/403 + order; 409; race; Workspace B  | e2e     |
| contract         | `test/openapi.e2e-spec.ts`                                          | `confirmWeeklyPlan`: path `week`, 201 DTO, 400/401/403/404/409 `ApiError`, required keys                 | e2e, update |

Test support (setup only, no assertions of its own): `test/support/weekly-plan-fixtures.ts` (new:
`planRowsOf`, guarded by `tableExists`; `seedGoals`), `test/support/identity-fixtures.ts` (update:
`cleanIdentity()` deletes the four tables, each behind `tableExists`, before `contributions`).

## Stubs

Created only so the tests compile; IMPLEMENTATION fills or replaces them. No `schema.prisma`,
migration, controller or `focus.module.ts` change.

- `focus/domain/weekly-plan.ts`: bounds as `0`, `planTotalsOf` throws.
- `focus/domain/errors.ts`: `StalePlanWriteError` (final).
- `focus/application/weekly-plan-repository.ts`: port and types (final shape).
- `focus/application/confirm-first-plan.ts`: planned constructor, `execute` rejects.
- `focus/infrastructure/prisma-weekly-plan-repository.ts`: `createFirst` rejects.
- `focus/presentation/weekly-plan.params.dto.ts`, `confirm-weekly-plan.request.dto.ts`: no decorators.
- `goals/application/goal-references.ts`: `lockForPlan` rejects `not implemented`.

## Red run

Tables are absent from `archipelago_test` (no migration yet), so the plan tables read as empty.

- `pnpm --filter @archipelago/api test`: exit 1; 101 failed, 3149 passed (the 3149 are existing
  tests). Every failure is in the five new or updated files below.
  - `confirm-first-plan.spec.ts` (13): `not implemented` at `execute`, or `rejects.toBe/InstanceOf`
    got `Error: not implemented`.
  - `weekly-plan.spec.ts` (7): bounds `[0,0,0,0,0]` → `[1,5,1,100,100]`; six `planTotalsOf` calls throw.
  - `confirm-weekly-plan.request.dto.spec.ts` (66): accepts rejected by the undecorated DTO;
    rejects give `{}` → expected keys (`goals`, `goals.0.plannedAttention`, `version`, …).
  - `weekly-plan.params.dto.spec.ts` (8): valid Mondays rejected; `{}` → `{ week: ['calendar_date'] | ['monday'] }`.
  - `goal-references.spec.ts` (7, the `lockForPlan` describe): `not implemented`; vanished Goal
    message `not implemented` ≠ `/missing/`.
- `pnpm --filter @archipelago/api test:int`: exit 1; 14 failed, 826 passed.
  `prisma-weekly-plan-repository.int-spec.ts` (5) and `confirm-first-plan.int-spec.ts` (9): stub
  `not implemented` at `createFirst`/`execute`, or `rejects.toBeInstanceOf(<domain error>)` got
  `Error: not implemented`; the race test: `[]` → length 1.
- `pnpm --filter @archipelago/api test:e2e`: exit 1; 31 failed, 1093 passed. `focus-plans.e2e-spec.ts`
  (30): the route is absent, so `404`/`route_not_found` → 201, 400, 401, 403, 409 or
  `{ code: 'goal_not_found' }`; `openapi.e2e-spec.ts` (1): `operationId` undefined →
  `'confirmWeeklyPlan'`. (The drift check stays green until the client is regenerated.)

## Green on entry

- `workspaces/infrastructure/workspace-revision-triggers.int-spec.ts`: existing and unchanged
  (plan row "AC-1 catalog"); it reads `information_schema` for every `workspace_id` table, so it
  can only fail once the four tables exist without their trigger. It passes now (no table).

## Test file hashes

| Test file                                                                     | SHA-256                                                          |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `packages/shared/src/validation-vectors/weekly-plan.ts`                       | `691ed1e577268cf9e5883210aa1963d9cc5dac135ebdbda1e20f7db2635ac7b4` |
| `packages/shared/src/validation-vectors/index.ts`                             | `eae8d21127b7267623157cf32565767605bfa47c068cac6216bd471c85eba75c` |
| `apps/api/src/modules/focus/domain/weekly-plan.spec.ts`                       | `755b20e43f145b431c0c873b9687ed4beb69d232289fe7b7b77bace9eef6f0c9` |
| `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts` | `b383b8e0cf4032ad5714d0d66eb954027be982363eb50c09819b5357df37460d` |
| `apps/api/src/modules/focus/presentation/weekly-plan.params.dto.spec.ts`      | `27f933059ca355fdca7b736fa3c21782e3a58063444a522a56c2bd2e1536fa27` |
| `apps/api/src/modules/focus/application/confirm-first-plan.spec.ts`           | `fe46ed1c7e17745b0694ab01ea6e769d495c13df4faed163a7e80f5fcb2736df` |
| `apps/api/src/modules/goals/application/goal-references.spec.ts`              | `80895b095a174beddd44a487a7aafca6691ed4b1178fb7156be37590cb98a55e` |
| `apps/api/src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | `9699578cb2f44f6c254fda99696d0fd79797c53f9b2a35e61c1157c26af9138e` |
| `apps/api/src/modules/focus/application/confirm-first-plan.int-spec.ts`       | `30cb943acdd7204281f041174632bd12e294b3e7e1a312e928e1eac93c345fa4` |
| `apps/api/test/focus-plans.e2e-spec.ts`                                       | `aa1dc60e0578f49dbd820171ecaea40945f20ded02cfd2ed715ef10658d212da` |
| `apps/api/test/openapi.e2e-spec.ts`                                           | `af621a6700e27fe54d43aa8418a6f51b7a447bf0c7cede728618a2c059ba7c08` |
| `apps/api/test/support/weekly-plan-fixtures.ts`                               | `7f3e7d1b3c897fa434a3c2f669d461cae3778117e39ec842d3356d5b7e0ae511` |
| `apps/api/test/support/identity-fixtures.ts`                                  | `700f6f0d210c8e1e248dc1cc89215219c8eec56e5924c22a0c51c3959f49713b` |
