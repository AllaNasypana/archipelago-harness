---
artifact_type: test_report
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T12:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/plan.md, version: 1 }
---

# US-03-02-api — Tests

## Tests

| AC               | Test file                                                                      | Test name (short)                                                                                                                                                        | Level |
| ---------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| AC-1, AC-4       | `apps/api/src/modules/goals/application/get-goal.spec.ts`                      | view + project summary; summary asked for `goal.projectId` with caller in same tx; one UoW order; stored status/archived kept; not found; other Workspace; no membership | unit  |
| AC-1, AC-3       | `apps/api/src/modules/projects/application/project-references.spec.ts`         | `summaryOf`: active/archived; by ID in caller tx, no `findForShare`; missing → plain `Error`; other Workspace → `WorkspaceAccessDeniedError`                             | unit  |
| AC-4             | `apps/api/src/modules/goals/presentation/goal-id.param.dto.spec.ts`            | rejects `abc`, 35 chars, non-hex, `''` with `{ id: ['is_uuid'] }`; accepts v4 and nil                                                                                    | unit  |
| AC-1, AC-3, AC-4 | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.int-spec.ts` | `findById`: owner + stored view; Deadline string under two `TZ`; archived flag, status, progress as stored; `null` for unknown                                           | int   |
| AC-1             | `apps/api/test/goals-get.e2e-spec.ts`                                          | 200 full D-03-15 body + `project`, no `name_key`; null Description/Deadline; row unchanged                                                                               | e2e   |
| AC-2             | `apps/api/test/goals-get.e2e-spec.ts`                                          | Active at 100% stays `active`; Completed → `completed`                                                                                                                   | e2e   |
| AC-3             | `apps/api/test/goals-get.e2e-spec.ts`                                          | Archived Goal; Goal under Archived Project (`archived: false`, `project.archived: true`)                                                                                 | e2e   |
| AC-4             | `apps/api/test/goals-get.e2e-spec.ts`                                          | 403 (no data, one `warn` with `userId`, `resourceType: goal`, ID, row unchanged); 404 `goal_not_found`, no log; 400 `fieldErrors.id`; 401 no/garbage token               | e2e   |
| AC-5             | `apps/api/test/goals-get.e2e-spec.ts`                                          | `DELETE /goals/:id` → 404 `route_not_found`, Goal still readable                                                                                                         | e2e   |
| AC-1, AC-5       | `apps/api/test/openapi.e2e-spec.ts`                                            | `getGoal`, tag `goals`, 200 `GoalDetailsResponseDto`, `ApiError` 400/401/403/404, bearer, no `delete` under `/goals`                                                     | e2e   |

Support (not tests): `test/support/goal-fixtures.ts` `insertGoal` gains `progress`, `status`, `description`, `deadline`; `test/support/goals-test-module.ts` exposes `getGoal`. `create-goal.spec.ts` `FakeGoalRepository` gains a `findById` stub (abstract port method). `project-references.spec.ts` `FakeProjectRepository.findById` now records and returns `found`.

## Stubs

| File                                                                       | Content                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `apps/api/src/modules/goals/application/get-goal.ts`                       | `GetGoal` with the planned ctor and `execute`; rejects `not implemented` |
| `apps/api/src/modules/goals/presentation/goal-id.param.dto.ts`             | `GoalIdParamDto { id }` without decorators                               |
| `apps/api/src/modules/goals/application/goal-repository.ts`                | real: `GoalDetailsView` type and abstract `findById` (plan #3)           |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts`      | `findById` rejects `not implemented`                                     |
| `apps/api/src/modules/projects/application/project-references.ts`          | `summaryOf` rejects `not implemented` (plan #2 signature, with `caller`) |
| `apps/api/src/modules/workspaces/application/workspace-resource-access.ts` | real: `WorkspaceResourceType` gains `'goal'` (plan #1)                   |

Not stubbed: `GoalDetailsResponseDto`, controller `GET`, module provider (IMPLEMENTATION; e2e fail on the missing route). The OpenAPI drift test will stay red after IMPLEMENTATION until `openapi:generate` is run.

## Red run

Prerequisite: `pnpm db:up` (running). Typecheck and lint of `apps/api`: exit 0.

- `pnpm --filter @archipelago/api test`: exit 1; 18 failed, 1668 passed. All 18 are new: `get-goal.spec.ts` 7, `goal-id.param.dto.spec.ts` 6, `project-references.spec.ts` `summaryOf` 5. Reasons: `not implemented` rejection from the stubs; DTO stub has no `@IsUUID` (reject cases resolve, accept cases fail on `whitelist_validation`).
- `vitest.config.integration.ts` on `prisma-goal-repository.int-spec.ts`: 5 failed (all `findById`, `not implemented`), 5 existing `create` tests pass.
- `vitest.config.e2e.ts` on `goals-get.e2e-spec.ts` + `openapi.e2e-spec.ts`: 14 failed, 26 passed. `goals-get`: 13 failed, because `GET /goals/:id` has no route (404 `route_not_found` where 200/403/404 `goal_not_found`/400/401 are expected). `openapi`: `getGoal` operation undefined. The DELETE test fails only at its closing `GET` 200; its `DELETE` 404 half already holds (AC-5 is met by adding no handler).

## Green on entry

None. The `DELETE` → 404 assertion inside the AC-5 e2e is true today by design (no handler); the test as a whole is red.

## Test file hashes

| Test file                                                                      | SHA-256                                                            |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `apps/api/src/modules/goals/application/get-goal.spec.ts`                      | `df0ed4b7034e63bd8e9f29c877bd8882ffd8f2831b0cd0ff4a96fd0944d6a8a4` |
| `apps/api/src/modules/goals/presentation/goal-id.param.dto.spec.ts`            | `f737f5f4db4a71a3f22bc4bd37ac41a1932cfe9ced93113c0e612ed4d5d8bafa` |
| `apps/api/src/modules/projects/application/project-references.spec.ts`         | `df7bd4424f90baf044f5d303cc066154812b0b48e6e3b51bacaf0b2d654133cf` |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.int-spec.ts` | `5bfe7047f3097573c0e84229999b8460a5b5eef824466647575cb5b4df514b3f` |
| `apps/api/src/modules/goals/application/create-goal.spec.ts`                   | `072e096473779dae3b72630bc86b50583194be74d66d24eb549b55643edc58a2` |
| `apps/api/test/goals-get.e2e-spec.ts`                                          | `5041f3280f5322b58cc5ba501668012b3ef7e1032e7ff0253d0e03cc4dc0d1a4` |
| `apps/api/test/openapi.e2e-spec.ts`                                            | `5f27388d9bcc7e9cfdb0d8782754852fa837e05bc0c23e99a5a324784b986874` |
| `apps/api/test/support/goal-fixtures.ts`                                       | `94eb4f0a7acfd2fc25525e36f347b7225b214d2faafcdf0a9061e3ce8b96816a` |
| `apps/api/test/support/goals-test-module.ts`                                   | `2060163993956f53fe16ad2dbc58fe512ddb75021111b62147163e87cc7cfb62` |
