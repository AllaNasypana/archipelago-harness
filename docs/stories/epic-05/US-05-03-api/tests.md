---
artifact_type: test_report
story: US-05-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:22:14Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/plan.md, version: 1 }
---

# US-05-03-api — Tests

## Tests

Paths under `apps/api/`. `update` = existing file changed; `unit`, `int`, `e2e` as in pattern 03.

| AC                    | Test file                                                                      | Test name                                                                                                                                                       | Level       |
| --------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| AC-4, AC-6            | `src/modules/goals/application/update-goal-progress.spec.ts`                   | "refusals": stale (lower, higher) and unchanged run `clock.now`, `weeksOfInstants`, `assertOpen`, `lockOfChild` in order, never `setProgress`/Event/`summaryOf` | unit update |
| AC-1, AC-2            | same                                                                           | "locked states": Completed / Archived / archived Project refuse with own error after the locks, for any version and value, no commit                            | unit update |
| AC-3, AC-4            | same                                                                           | finalized week refuses before `lockOfChild`, wins over every state; C1 pairs (week+Project+stale, Project+Goal, Archived+Completed, Completed+stale/unchanged)  | unit update |
| AC-1, AC-4            | same                                                                           | Completed Goal at the stored value answers `GoalCompletedError`                                                                                                 | unit update |
| AC-2, AC-5            | same                                                                           | "after a lost guarded write": `null` re-read in same `tx` → archived / completed / archived+completed / stale; no Event, no commit                              | unit update |
| AC-1, AC-2, AC-5      | `src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | `setProgress` on Archived, Completed, Archived+Completed answers `null`, row unchanged                                                                          | int update  |
| AC-1–AC-3, AC-6       | `src/modules/goals/application/update-goal-progress.lifecycle.int-spec.ts`     | "a refusal writes nothing": 8 cases, Goal row, Events, week rows equal snapshot                                                                                 | int         |
| AC-2, AC-4            | same                                                                           | "archiving the Project": Goal unchanged; Project wins over Goal                                                                                                 | int         |
| AC-1                  | same                                                                           | "Reopen": re-read version succeeds; old version `stale_write`                                                                                                   | int         |
| AC-7                  | same                                                                           | (a) still refuses after Restore Project; (b) unchanged version; (c) re-read version + old stale; (d) Restore Project then Goal                                  | int         |
| AC-3                  | same                                                                           | "earlier week finalized succeeds", Event `occurred_at` in the open week                                                                                         | int         |
| AC-5                  | `src/modules/goals/application/update-goal-progress.archive-race.int-spec.ts`  | (a) update first: Archive Project, Archive Goal succeed; Complete → `GoalProgressBelowFullError`                                                                | int         |
| AC-5                  | same                                                                           | (b) Archive Project / Archive Goal / Complete first, uncommitted: update waits, then own code; no Event                                                         | int         |
| AC-1–AC-4, AC-6, AC-7 | `test/goals-progress.e2e-spec.ts`                                              | "locked Goals and weeks": four `409` bodies `{ code }`, C1 pairs, 403/404/400 first, Reopen 200, Restore Project then Goal 200, earlier weeks 200, snapshots    | e2e update  |
| AC-6                  | same                                                                           | "answers 409 stale_write after the week lock and leaves no week row"                                                                                            | e2e update  |
| contract              | `test/openapi.e2e-spec.ts`                                                     | no change; passes with the regenerated spec (IMPLEMENTATION)                                                                                                    | e2e         |

The 422 unchanged e2e test and the "stale version (AC-4)" cases stay unchanged, as the spec says.

## Stubs

None. `test/support/goals-test-module.ts` (test support, not `src`) gains `updateGoalProgress`
(Changes #6): listed in the hashes, not a stub.

## Red run

Commands (`apps/api`): `vitest run` (unit), `vitest run --config ./vitest.config.integration.ts`,
`vitest run --config ./vitest.config.e2e.ts`; `pnpm typecheck` and `pnpm lint` clean.

- Unit: 17 of 36 fail. Stale/unchanged refusals: `ranInOrder` false (no `clock.now` before the
  throw). Locked states: `GoalCompletedError`/`GoalArchivedError`/`GoalProjectArchivedError` not
  thrown, the use case reached `setProgress`; finalized week with other states: `assertOpen`
  after the Goal checks gives stale; lost-write re-read: single `findById`, stale instead of the
  state's error.
- `prisma-goal-repository.progress.int-spec.ts`: 3 fail, `setProgress` returns the view, expected
  `null`.
- Lifecycle int: 7 fail. Completed, Archived, archived Project, Restore (a): the update resolves,
  expected rejection; finalized-week-wins and Completed+stale: `GoalStaleWriteError`.
- Archive-race int: 3 of 6 fail, the (b) cases: update resolves (Archive Project) or answers
  `GoalStaleWriteError` (Archive Goal, Complete), expected the state's error.
- e2e `goals-progress`: 10 fail: `200` or `stale_write` or `422` where `409 <code>` is expected;
  `week_finalized` answers `500` (no mapping yet).

## Green on entry

Not a re-entry. Kept behaviour that already holds and guards the reordering (a failing form of
each AC exists above):

- Unit: none; every new unit case is red.
- Lifecycle int: plain finalized week (AC-3), stale and unchanged leave no week row (AC-6), Project
  archive leaves the Goal unchanged (AC-2), Reopen / Restore (b), (c), (d) recoveries (AC-1,
  AC-7), earlier week finalized.
- Archive-race int (a): update first with Archive Project, Archive Goal, Complete. The update's locks
  are held by hand (as in `complete-goal.archive-race.int-spec.ts`), so they hold today.
- e2e: plain stale, 403/404/400-first, earlier weeks `200`, Reopen `200`.

## Test file hashes

| Test file                                                                               | SHA-256                                                          |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/modules/goals/application/update-goal-progress.spec.ts`                   | c16321676332cb4eb15de719cc603ddcd2003a67bcb0a8ea2b603b16d5b4daf9 |
| `apps/api/src/modules/goals/application/update-goal-progress.lifecycle.int-spec.ts`     | 65c551d3d01c847643c96ad6ac62973d9931e064188b55ca4880b644e7dd8d98 |
| `apps/api/src/modules/goals/application/update-goal-progress.archive-race.int-spec.ts`  | ac976151c382e5bad407c22190b3c2937132546ab85d39f3b6782c9ab41842e9 |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | 1428761c3ca2ef9ad3a6a36b2b71e1e60ef54412ca353b0539d4ab39a82c30db |
| `apps/api/test/goals-progress.e2e-spec.ts`                                              | 7fd3f3df8caef07a1f80742e1ab09176f5fd7f765432c9fafc07c06a399bdad2 |
| `apps/api/test/support/goals-test-module.ts`                                            | ff9ed392602a79da5483787e9ba5b48eb1dc18b39cdeaaac19781b5ba37321d6 |
