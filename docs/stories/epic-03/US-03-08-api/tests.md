---
artifact_type: test_report
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:20:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/plan.md, version: 1 }
---

# US-03-08-api: Tests

Paths under `apps/api/`. AC numbers are those of `spec.md`. Shared unit cases live in the kit `test/support/goal-status-unit.ts` (`describeGoalStatus`), used by both unit specs.

## Tests

| AC      | Test file                                                                | Test name (short)                                                                                                                                        | Level |
| ------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1       | `src/modules/goals/application/complete-goal.spec.ts` (kit)              | completes once at Clock instant, version + 1, summary; call order; one `tx`                                                                              | unit  |
| 2       | same                                                                     | project / archived Goal / progress 99 and 0 errors; order project > goal > progress; no write                                                            | unit  |
| 3, 4    | `src/modules/goals/application/reopen-goal.spec.ts` (kit)                | reopens at 100 and 60, order, one `tx`; project / archived Goal errors; project first                                                                    | unit  |
| 5       | both specs (kit)                                                         | target-state repeat x (Project archived, Goal archived): answer, no lock, no write, log `findById, summaryOf`; Completed below 100 is a Complete repeat   | unit  |
| 6       | both specs (kit)                                                         | write `null` + re-read in target state / still at start / archived: answer or own error, one write                                                       | unit  |
| 7       | both specs (kit)                                                         | unknown ID, other Workspace (start and target state), missing membership: before lock, summary, write                                                    | unit  |
| 1,3,5   | `src/modules/goals/infrastructure/prisma-goal-repository.status.int-spec.ts` | complete/reopen row, version, history at `at`, nothing else changed; `null` for 99, archived, repeats, unknown; history sequence; rollback               | int   |
| 6       | `src/modules/goals/application/complete-goal.archive-race.int-spec.ts`   | (a) Complete first, Archive Project waits; (b) Archive Project first: `GoalProjectArchivedError`, nothing changed                                        | int   |
| 6       | `src/modules/goals/application/reopen-goal.archive-race.int-spec.ts`     | same for Reopen                                                                                                                                          | int   |
| 6       | `src/modules/goals/application/goal-status.race.int-spec.ts`             | loser behind an uncommitted equal transition answers 200, no bump; two simultaneous Complete / Reopen; Complete vs Reopen history equals real changes    | int   |
| 1,2,5,7 | `test/goals-complete.e2e-spec.ts`                                        | 200 details + history row; GET agrees, body ignored; 409 x6 incl. combined order, `snapshotOf` unchanged; repeat x4 -> 200; 403 + one warn; 404; 400; 401 | e2e   |
| 3,4,5,7 | `test/goals-reopen.e2e-spec.ts`                                          | 200 at 100 and 60, one `reopened` row; GET agrees; 409 x3; repeat x4 -> 200; 403; 404; 400; 401; Complete/Reopen/Complete history order                  | e2e   |
| 1,3     | `test/openapi.e2e-spec.ts`                                               | goals action table gains `completeGoal`, `reopenGoal` (200 details, 400/401/403/404/409 ApiError, no body)                                               | e2e   |

AC-6 first-case Complete/Reopen races and `409` mapping in the controller are covered by the rows above; the drift check vs `packages/api-client/openapi.json` stays as is and goes red after IMPLEMENTATION adds the routes until it regenerates.

## Stubs

Files created or touched only so tests compile (IMPLEMENTATION fills or keeps them):

- `src/modules/goals/application/complete-goal.ts`, `reopen-goal.ts`: classes with the planned constructor and `execute`, which rejects `not implemented`.
- `src/modules/goals/domain/errors.ts`: `GoalProgressBelowFullError` (final form).
- `src/modules/goals/application/goal-repository.ts`: abstract `complete`/`reopen` (final form).
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`: `complete`/`reopen` reject `not implemented`.
- Existing fakes of `GoalRepository` gained rejecting `complete`/`reopen` (compile only): `create-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts`, `update-goal.spec.ts`, `test/support/goal-transition-unit.ts`.
- Support: `test/support/goals-test-module.ts` (`completeGoal`, `reopenGoal`), `test/support/goal-transition-e2e.ts` (`postGoalAction` accepts `complete`/`reopen`), new `goal-status-unit.ts`, `goal-status-race.ts`.

## Red run

- `pnpm --filter @archipelago/api typecheck`: exit 0.
- `pnpm --filter @archipelago/api test`: exit 1; 41 failed (23 `complete-goal.spec.ts`, 18 `reopen-goal.spec.ts`), 1941 passed. Every failure is the stub's `not implemented`.
- `pnpm --filter @archipelago/api test:int`: exit 1; 22 failed (13 repository status, 4 archive-race, 5 status race), 483 passed. Failures are `not implemented` or the consequence (no lock wait, rejected promises, `boom` expected).
- `pnpm --filter @archipelago/api test:e2e`: exit 1; 34 failed (17 in complete, 15 in reopen, 2 OpenAPI), 610 passed. The routes do not exist (404 instead of the expected status/body); the two OpenAPI table rows miss the operations.

## Green on entry

None (not a re-entry).

## Test file hashes

| Test file                                                                    | SHA-256                                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/goals/application/complete-goal.spec.ts`                        | ae2bbb0da42fc69b26f6696d80eacd042ce44bc7aefd604406955af31199192c |
| `src/modules/goals/application/reopen-goal.spec.ts`                          | 9569603102b2fa81229e6ca79f862955c0dba47722878a54bbda01c9e3abe6b2 |
| `test/support/goal-status-unit.ts`                                           | dd4129dc4402fd2ab9a8c5c6326d98dfeb5d370089294d088526b35b55ae336e |
| `test/support/goal-status-race.ts`                                           | 4fc9425b75690d788afbcdf3240f8c44485d539037041895e1249f6020b50524 |
| `src/modules/goals/infrastructure/prisma-goal-repository.status.int-spec.ts` | 3ba8b94549ca4bb4229abc8de4c960f138949d033dad394067bb6509f7576817 |
| `src/modules/goals/application/complete-goal.archive-race.int-spec.ts`       | 0a9e7976e8ff01b2017086138d98112025829240fe89e307a85a383413ffe614 |
| `src/modules/goals/application/reopen-goal.archive-race.int-spec.ts`         | e3e42e31396b6864bcbda4c77c651b579de50acd2372e8c48ee7105a334a166f |
| `src/modules/goals/application/goal-status.race.int-spec.ts`                 | e34c3eb3b798b088ecbad21dd1888a99d8f84ea76ae7e9dd0fb83deb0b7076a6 |
| `test/goals-complete.e2e-spec.ts`                                            | 47e98f1d3dc89081b5ba50e586844756074356bb04288c71d8214f3c1e5fb51d |
| `test/goals-reopen.e2e-spec.ts`                                              | 3e4ae85479bdeed8ad7268b7394fd882587b68dbcbb1680b28f1470de9d14922 |
| `test/openapi.e2e-spec.ts`                                                   | 585aabe0bdfc9ac9e0999cd60c02caf9abaf42cfc2a49d1d058d8911a2a4fe8d |
| `test/support/goals-test-module.ts`                                          | c993265d179fb386278b83bcdba72707f838195383c9a2815a77b02962e6f14f |
| `test/support/goal-transition-e2e.ts`                                        | 179867f2ffc10ae1f463af0752424ababe551112b3acea7cec565fd74f76ba80 |
| `test/support/goal-transition-unit.ts`                                       | 4415aa020daacbbc85275305c200f94921218e0adb2a89e45069892eb750f648 |
| `src/modules/goals/application/create-goal.spec.ts`                          | 2770a615b6cdf6c8b98d94c75e625f25a09838ff6d421a32bedff10dad3c7a6f |
| `src/modules/goals/application/get-goal.spec.ts`                             | fc0f077068a6eff98c1acd94e67c42c293a13f89591fb31e1803679bf8d4f902 |
| `src/modules/goals/application/update-goal.spec.ts`                          | 468f37aefcfeb5ee35c72941fe895a0c53a7cd945ef931e41d7802569d6417b0 |
| `src/modules/goals/application/list-goals.spec.ts`                           | 15a37e62d7fc9ec7807c28f8cac7b9fc6b31192de71e6eaaae5163beac27d1d2 |
