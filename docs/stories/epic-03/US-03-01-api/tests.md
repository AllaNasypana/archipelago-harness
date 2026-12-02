---
artifact_type: test_report
story: US-03-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-02T22:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/plan.md, version: 1 }
---

# US-03-01-api — Tests

Paths: `m/` = `apps/api/src/modules/`, `t/` = `apps/api/test/`.

## Tests

| AC      | Test file                                                                        | Test name (summary)                                                                                                                | Level   |
| ------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-2    | `packages/shared/src/validation-vectors/deadline.ts` (new vector set, D-03-16)   | `deadlineVectors` accept 7 / reject 18, exported from the index                                                                    | fixture |
| AC-2    | `m/goals/presentation/create-goal.request.dto.spec.ts`                           | name / description / deadline vector sets (`stored` asserted), priority `is_in`, `projectId` `is_uuid`, all-fields, unknown fields | unit    |
| AC-2    | `m/goals/presentation/goal-field.validators.spec.ts`                             | `IsCalendarDate`: code `calendarDate`, non-strings, leap years, month ends, no roll-over                                           | unit    |
| —       | `apps/api/src/common/priority.spec.ts`                                           | P1↔1 … P3↔3, unknown column throws (moved from `priority-column.spec.ts`, cases unchanged)                                         | unit    |
| AC-5    | `m/projects/application/project-references.spec.ts`                              | not found, foreign, own Active / Archived, same `tx`, failure rethrown                                                             | unit    |
| AC-5, 7 | `m/goals/application/create-goal.spec.ts`                                        | step order, caller `workspaceId`, 404 / 403 / archived leave `create` uncalled, membership, name-taken rethrown                    | unit    |
| AC-1    | `m/goals/infrastructure/prisma-goal-repository.int-spec.ts`                      | defaults and view; Deadline round-trip under TZ +14 / −11; taken key; CHECK rethrown (message 23514)                               | int     |
| AC-3, 4 | `m/goals/application/create-goal.int-spec.ts`                                    | taken key, archived Goal's key, other Project, concurrent → one row, CHECK rethrown                                                | int     |
| AC-5, 7 | `m/goals/application/create-goal.int-spec.ts`                                    | foreign → `WorkspaceAccessDeniedError`, unknown, archived wins over taken name, `workspace_id` = caller's                          | int     |
| AC-6    | `m/goals/application/create-goal.archive-race.int-spec.ts`                       | (a) create's lock held → Archive waits → archives; (b) uncommitted Archive → create waits → `GoalProjectArchivedError`, no row     | int     |
| AC-5    | `m/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts` | unknown → null; Active / Archived; held lock makes an `UPDATE` hit `lock_timeout`                                                  | int     |
| AC-1    | `t/goals-create.e2e-spec.ts`                                                     | 201 D-03-15 body, no `Location` / `nameKey` / `workspaceId`, row, optional fields, deadline bounds                                 | e2e     |
| AC-2    | `t/goals-create.e2e-spec.ts`                                                     | per-field codes, missing fields, several at once, unknown fields, non-object body, no row                                          | e2e     |
| AC-3    | `t/goals-create.e2e-spec.ts`                                                     | case / NFC / spaces / apostrophes → 409 + `fieldErrors.name`, archived Goal, repeat, other Project, concurrent                     | e2e     |
| AC-5    | `t/goals-create.e2e-spec.ts`                                                     | 404, 403, 409 `project_archived` (no `fieldErrors`, wins over taken name), no row                                                  | e2e     |
| AC-7    | `t/goals-create.e2e-spec.ts`                                                     | no token / garbage → `session_invalid`, expired → `session_expired`, 401 before body validation                                    | e2e     |
| AC-1    | `t/goals-create.e2e-spec.ts` (OpenAPI case)                                      | `createGoal`, tag, 201 `GoalResponseDto`, ApiError 400/401/403/404/409, exact DTO property sets                                    | e2e     |
| AC-1    | `t/openapi.e2e-spec.ts` (existing, unchanged)                                    | drift check against `packages/api-client/openapi.json`: green now by design; goes red if the client is not regenerated             | e2e     |

Support (also written here): `t/support/goal-fixtures.ts` (`goalRowsOf`, `insertGoal`), `t/support/goals-test-module.ts` (`compileGoalsTestModule`), `t/support/identity-fixtures.ts` (`cleanIdentity` deletes `app.goals` first, guarded by `tableExists`).

Not covered by a new test: the old `m/projects/infrastructure/priority-column.spec.ts` stays until IMPLEMENTATION moves the code (plan rows 2, 4) and deletes it; web is out of scope.

## Stubs

Throw `not implemented` (or are plain types) so the tests compile; IMPLEMENTATION fills or replaces them.

- `src/common/priority.ts`: `PRIORITIES`, `Priority`, `priorityToColumn` and `priorityFromColumn` (throw).
- `m/projects/application/project-references.ts`: `ProjectReferences.lockForNewChild` (rejects); `m/projects/contracts/index.ts` re-exports it (`.gitkeep` left).
- `m/projects/application/project-repository.ts`: abstract `findForShare` added (the real port change, plan row 6). `m/projects/infrastructure/prisma-project-repository.ts`: `findForShare` rejects. The six projects unit fakes got an `unused` `findForShare` (plan row 7), no case changed.
- `m/goals/domain/errors.ts` and `m/goals/application/goal-repository.ts` (`NewGoal`, `GoalView`, port): final form, not stubs.
- `m/goals/application/create-goal.ts` (rejects), `m/goals/infrastructure/prisma-goal-repository.ts` (rejects), `m/goals/presentation/goal-field.validators.ts` (`IsCalendarDate` throws), `m/goals/presentation/create-goal.request.dto.ts` (constructor throws).
- Not stubbed: controller, response DTO, `GoalsModule`, `AppModule` wiring, Prisma model and migration. The e2e tests meet a `404`; int tests that touch `app.goals` meet "relation does not exist".

## Red run

Build first: `pnpm --filter @archipelago/shared build` (exit 0). `pnpm typecheck`, `pnpm lint` (api): clean. `prettier --write` on every changed file.

- Unit, `pnpm exec vitest run` on the 5 new unit files: exit 1, 168 failed / 0 passed. All fail with `not implemented` or `expected Error: not implemented to be <planned error / value>`: priority 5, `IsCalendarDate` 32, DTO 116, `ProjectReferences` 7, `CreateGoal` 8. The 82 other unit files still pass (`pnpm test`: 1505 passed).
- Int, `vitest.config.integration.ts` on the 4 new int files: exit 1, 20 failed / 0 passed. Reasons: stub rejects `not implemented` (repository, contract, use case), `relation "app.goals" does not exist` (fixtures), CHECK tests expect message `23514` but get `not implemented`, race (b) `the create must wait for the Archive row lock`.
- E2E, `vitest.config.e2e.ts` on `goals-create.e2e-spec.ts`: exit 1, 50 failed / 0 passed. `404` (route absent) where 201 / 400 / 401 / 403 / 409 are expected; OpenAPI case `operationId` undefined; two with `relation "app.goals" does not exist`.
- Regression: `test:int` on the existing `projects` int files: 9 files, 83 passed.

Check while writing: two tests first passed for the wrong reason (race (a) held a raw `FOR SHARE`, which the existing Archive already waits on; the CHECK tests passed because the stub is not `GoalNameTakenError`). Race (a) now holds the lock through the real `ProjectReferences.lockForNewChild` and the CHECK tests assert the DB error text.

## Green on entry

None, except the existing `openapi.e2e-spec.ts` drift check (see Tests; it guards the regeneration, plan Check 4).

## Test file hashes

| Test file                                                                                           | SHA-256                                                          |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `packages/shared/src/validation-vectors/deadline.ts`                                                | 4ae74ea0051700c5ff152e40b55cbbe89bca937644719288a42df5bed4c561b4 |
| `apps/api/src/common/priority.spec.ts`                                                              | f2840c3035a246d2c9d7f23f76dd350b2976f2cbd5b32686e0fb8c56eaf28e67 |
| `apps/api/src/modules/goals/presentation/create-goal.request.dto.spec.ts`                           | 296f378d262b6ff1b415fbed93bfa210323375b8cf55665ce9aa7d2af0689b4c |
| `apps/api/src/modules/goals/presentation/goal-field.validators.spec.ts`                             | 9104653eb4c712106f78a0285f7a413b6301ccd66b6b924b8bd34ff183d4eb64 |
| `apps/api/src/modules/goals/application/create-goal.spec.ts`                                        | 9221778dec74461117e3e3bb4078f4912cafadcbc40935f11ab9c8fc4ade0c66 |
| `apps/api/src/modules/goals/application/create-goal.int-spec.ts`                                    | 4f11bedf1511a05293cc01738931c4f3a6f3d041ac6926c33e7089441204a94c |
| `apps/api/src/modules/goals/application/create-goal.archive-race.int-spec.ts`                       | 52f89acf7a1680357ca51a8b0a634d578142d59382c897a482c0adf2712fc6bc |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.int-spec.ts`                      | 07a8428f67e4954a9a1b1f48b15be872bbfc7a9c9da7edeab7a596fb01a23b84 |
| `apps/api/src/modules/projects/application/project-references.spec.ts`                              | 2f7b381f1af8b09582cc55ba3c702c198a8473a144a90e45bbdfe3c7a5fd4660 |
| `apps/api/src/modules/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts` | 1b77864f22110f04103f974127a3cb8b875c93b4a03f4b6e00ab76b9a73a17a9 |
| `apps/api/test/goals-create.e2e-spec.ts`                                                            | 4c341970335a5e58e50f6138ba795f890064b338975beee6bfa8935fff46ad1e |
| `apps/api/test/support/goal-fixtures.ts`                                                            | 6efd5f5c87c1804c7586f550e390ee96c26aa35b7337190e0096ac23dd659d7d |
| `apps/api/test/support/goals-test-module.ts`                                                        | ef4131c91179098ec9f605296da5b7f4791ab183fb1787adaaa9a91d6c8d1f27 |
| `apps/api/test/support/identity-fixtures.ts`                                                        | 60d5b6c0af9c2afdb91dab74dfa146580eb6a4da4cf5f82476d13b054749d232 |
