---
artifact_type: test_report
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T07:56:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/plan.md, version: 1 }
---

# US-03-09-api — Tests (red)

## Tests

| AC              | Test file                                                                            | Test name (short)                                                                                | Level |
| --------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ----- |
| AC-1, AC-3      | `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts`              | looks up the Workspace, then counts, in one transaction                                          | unit  |
| AC-3            | same                                                                                 | passes the Workspace of the user and the same transaction to the repository                      | unit  |
| AC-1            | same                                                                                 | returns the repository rows unchanged                                                            | unit  |
| AC-2, AC-3      | same                                                                                 | returns [] when no Project has a Goal                                                            | unit  |
| AC-1            | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.count.int-spec.ts` | counts Active, Completed, archived Active, archived Completed                                    | int   |
| AC-1            | same                                                                                 | counts the Goals of an archived Project                                                          | int   |
| AC-1            | same                                                                                 | goalCount is a JS number, not a bigint                                                           | int   |
| AC-2            | same                                                                                 | leaves out a Project without Goals                                                               | int   |
| AC-2, AC-3      | same                                                                                 | [] for a Workspace without Goals (also an unknown Workspace id)                                  | int   |
| AC-3            | same                                                                                 | never counts the Goals of another Workspace                                                      | int   |
| AC-1            | same                                                                                 | orders the rows by projectId as a uuid                                                           | int   |
| AC-1, AC-2      | `apps/api/test/goals-counts.e2e-spec.ts`                                             | 200, one entry per Project, every status and archive flag; ordered; Project without Goals absent | e2e   |
| AC-3            | same                                                                                 | 200 `items: []` for a user without Goals; foreign Workspace not counted or listed                | e2e   |
| AC-4            | same                                                                                 | 401 `session_invalid` (no token, garbage token); 401 `session_expired` past the absolute limit   | e2e   |
| AC-5 (route)    | same                                                                                 | counts answer (not `:id` 400); a Goal UUID still routes to getGoal (404)                         | e2e   |
| AC-5 (document) | `apps/api/test/openapi.e2e-spec.ts` (modified)                                       | `countGoals` operation; `GoalCountsResponseDto` / `ProjectGoalCountResponseDto` shape            | e2e   |

Drift check (`equals the committed openapi.json`) already exists in `openapi.e2e-spec.ts`; it goes red
only once IMPLEMENTATION adds the route and must be green after regenerating (plan row 8).

## Stubs

- `apps/api/src/modules/goals/application/count-goals-by-project.ts`: `CountGoalsByProject`, `execute` rejects `not implemented`.
- `goal-repository.ts`: `ProjectGoalCount` and abstract `countByProject` (final per plan row 1).
- `prisma-goal-repository.ts`: `countByProject` rejects `not implemented`.
- Plan row 7: `countByProject()` rejecting `'unused'` added to the six `GoalRepository` fakes (`get-goal`, `update-goal`, `list-goals`, `create-goal` specs; `test/support/goal-transition-unit.ts`, `goal-status-unit.ts`); no assertion changed.
- Not stubbed: controller route, DTOs, module wiring (the e2e and OpenAPI tests fail on their absence).

## Red run

- `pnpm exec vitest run src/modules/goals/application/count-goals-by-project.spec.ts`: exit 1; 4 of 4 fail with `not implemented` (stub).
- `vitest run --config vitest.config.integration.ts ...count.int-spec.ts`: exit 1; 7 of 7 fail with `not implemented` (stub).
- `vitest run --config vitest.config.e2e.ts test/goals-counts.e2e-spec.ts test/openapi.e2e-spec.ts`: exit 1; 7 fail, 34 pass.
  - goals-counts: 5 tests expect `200`, get `400` (`counts` captured by `GET /goals/:id`, route missing).
  - openapi: 2 tests, `operationId` and `GoalCountsResponseDto` undefined.
- `tsc --noEmit`, oxlint on `src/modules/goals test`: clean. `vitest run src/modules/goals`: only the 4 new tests fail (455 pass).

## Green on entry

Pass now because they assert behavior that exists and must stay (guard against regression, not red):

- goals-counts AC-4: `session_invalid` (no token, garbage) and `session_expired`: the global `SessionGuard` already answers `401` before routing; `counts` falls into `:id`, which is guarded too.
- goals-counts AC-5: a Goal UUID still routes to `getGoal` (404).

## Test file hashes

| Test file                                                                          | SHA-256                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| apps/api/src/modules/goals/application/count-goals-by-project.spec.ts              | 16c659d73f82d472ccdc91cef23f60d83114f837f046ea443712e2133802ff3a |
| apps/api/src/modules/goals/infrastructure/prisma-goal-repository.count.int-spec.ts | 51d42f9e07c191a56af59ed0dd09d0aa55082aa95201842441e9d633f5d407d1 |
| apps/api/test/goals-counts.e2e-spec.ts                                             | 34207f05500d54233383eefa3d2845d6b1e88c927f71c2ab9c02551a895a0165 |
| apps/api/test/openapi.e2e-spec.ts                                                  | d6904d80f4cc13de265a99da6f084172a8a7f1f729fca61a00a4df61760f8cd3 |
| apps/api/src/modules/goals/application/get-goal.spec.ts (fake only)                | 8c8745dad8d678972fae75649482e4b345908d2b98d493dc2375047daf220b44 |
| apps/api/src/modules/goals/application/update-goal.spec.ts (fake only)             | b0a014afda607354a3e081b1130fa1668d947a4814320f50222a16e3e2adac12 |
| apps/api/src/modules/goals/application/list-goals.spec.ts (fake only)              | fdfe7f994e5cd0619d2d50b439904f4940eed5a9276f3846ca91fdaed9cedc6e |
| apps/api/src/modules/goals/application/create-goal.spec.ts (fake only)             | 8ed9f27798fb38ab9abe79492d87baf56cc5f4d1dcf5d2c475021c6d70f5254a |
| apps/api/test/support/goal-transition-unit.ts (fake only)                          | c073a934f5f07ab55cd4c59db3cd051db44029ab3b525b17cfaf51a26efa005a |
| apps/api/test/support/goal-status-unit.ts (fake only)                              | c47a759da630ff20737ac8e02f2db56ca9cde28f6166c678a488e1f97cf0fdce |
