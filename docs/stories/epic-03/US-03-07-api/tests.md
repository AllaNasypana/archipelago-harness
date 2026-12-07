---
artifact_type: test_report
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/plan.md, version: 1 }
---

# US-03-07-api — Tests

Paths under `apps/api/`. `U` = unit, `I` = integration, `E` = e2e. The two unit specs share their cases
through `test/support/goal-transition-unit.ts` (`describeGoalTransition(kind, UseCase)`), one run per kind.

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| 1, 2 | `src/modules/goals/application/archive-goal.spec.ts`, `restore-goal.spec.ts` | Active/Completed transition once with Clock instant, status/progress kept, version + 1, Project summary | U |
| 1, 2 | same | order: lookup, load, lock, write, summary in one UoW; lock for caller in same tx | U |
| 3 | same | real change under archived Project → `GoalProjectArchivedError`, no write, no summary | U |
| 4 | same | repeat at target (Project Active / archived): no lock, no write, summary only | U |
| 4 | same | write matches 0 rows → re-read answered, one write, no retry | U |
| 5 | same | unknown ID → not found; other Workspace → denied (before lock/summary/write); membership missing | U |
| 1, 2, 4 | `src/modules/goals/infrastructure/prisma-goal-repository.transition.int-spec.ts` | archive/restore write `archived_at`, version + 1, one history row at the instant with the Goal's `workspace_id`; nothing else changes | I |
| 4 | same | first call writes, repeat → `null`, no row, no version; unknown Goal → `null` | I |
| 1, 2 | same | archive, restore, archive → three rows in order, version 4; rollback removes the history row; composite FK refuses a foreign `workspace_id` | I |
| 4 | `src/modules/goals/application/archive-goal.race.int-spec.ts` | two archives / two restores: loser waits on the row, 0 rows, `200`, no version, no row; Archive vs Restore: both fulfilled, version = 1 + history rows | I |
| 3 | `src/modules/goals/application/archive-goal.archive-race.int-spec.ts` | (a) Goal transition first, Archive Project waits; (b) Archive Project first, transition waits then `GoalProjectArchivedError`, Goal and history unchanged; archive and restore | I |
| 1, 4, 5 | `test/goals-archive.e2e-spec.ts` | 200 details shape, history row; GET agrees, body ignored; 409 `project_archived` unchanged; repeat under Active/archived Project; double archive one row; 403 + one `warn`; 404; 400; 401; `DELETE` → 404 | E |
| 3 | same | Archive then Restore Project changes no Goal; independently archived Goal stays archived (regression, green on entry) | E |
| 2, 3, 4, 5 | `test/goals-restore.e2e-spec.ts` | 200 at once, status/progress kept, `restored` row; archive then restore (two rows, version 3); 409 under archived Project; repeat under Active/archived Project; 403, 404, 400, 401 | E |
| 1, 2, 5 | `test/openapi.e2e-spec.ts` (modified) | both paths: `operationId`, tag, no body, 200 `GoalDetailsResponseDto`, 400/401/403/404/409 `ApiError`; drift check unchanged | E |

No Shared vectors (ADR-004 n/a); no manual check.

## Test support (TEST_FIRST owns)

- `test/support/identity-fixtures.ts`: `cleanIdentity` deletes `app.goal_transitions` (guarded) before goals.
- `test/support/goal-fixtures.ts`: `goalTransitionsOf(goalId)` (guarded by `tableExists`).
- `test/support/goals-test-module.ts`: `archiveGoal`, `restoreGoal`; one `FakeClock` shared with projects.
- New: `test/support/goal-transition-unit.ts` (unit cases, fake port), `test/support/goal-transition-e2e.ts` (sign-in, seed, snapshot helpers).

## Stubs

Only so tests compile (IMPLEMENTATION fills them):

- `src/modules/goals/application/archive-goal.ts`, `restore-goal.ts`: class with the planned constructor and `execute`, rejects `not implemented`.
- `src/modules/goals/application/goal-repository.ts`: abstract `archive`, `restore` (final signatures).
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`: `archive`, `restore` reject `not implemented`.
- Existing fakes in `create-goal.spec.ts`, `update-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts` gained `archive`/`restore` that reject `unused` (plan Impact; no assertion changed).

## Red run

Typecheck, lint and prettier check clean. `pnpm --filter @archipelago/api test`: exit 1, 24 failed (the two unit specs, every case: `not implemented`; the 403/404/membership cases get that error instead of the expected one), 1917 passed (no other test changed).
`pnpm --filter @archipelago/api test:int src/modules/goals`: exit 1, 16 failed, 84 passed.

- transition.int-spec (9): `not implemented`; the FK test: `app.goal_transitions` does not exist (no migration).
- archive-race (4): `not implemented` for (a); (b) no wait on the Project lock, use case rejects at once.
- race (3): rejected `not implemented` / table missing, not the 200 asserted.

`pnpm --filter @archipelago/api test:e2e test/goals-archive… goals-restore… openapi…`: exit 1, 24 failed, 28 passed.

- archive/restore e2e (22): route answers `404 route_not_found` where `200/400/401/403/409` are expected; the 404 test gets `route_not_found`, not `goal_not_found`.
- openapi (2): `operationId` undefined, path missing.

## Green on entry

By design, no code change belongs to them:

- `goals-archive.e2e-spec.ts` "keeps an independently archived Goal archived…": Archive/Restore Project already change no Goal (AC-3 regression).
- `goals-archive.e2e-spec.ts` "has no delete route for a Goal": no route exists.
- `openapi.e2e-spec.ts` drift check: passes until IMPLEMENTATION adds the routes; it then needs the regenerated `openapi.json`.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/modules/goals/application/archive-goal.spec.ts` | 0738dfaf456f95a767af370b24a8339994505e90d0e832e3c53f2aa0f8b5fc8d |
| `src/modules/goals/application/restore-goal.spec.ts` | 73910d9bd1d528ff498aaa93ddac55b36dd06e02a571ec36a61c34c3eaa8b615 |
| `test/support/goal-transition-unit.ts` | 9e785cd5f8de80037d8dfa3b0f44694d9cccb39a8630d4e2e8d917783b3bd14a |
| `src/modules/goals/infrastructure/prisma-goal-repository.transition.int-spec.ts` | ed9d2b7524bbdd9252c3ff845918431f51ca42c7970ecb4d69d5cee5a31ab231 |
| `src/modules/goals/application/archive-goal.race.int-spec.ts` | 7ad11519f2292e7ca59e8ec9271773a6898adc3d1206cd306c3858352fa66d65 |
| `src/modules/goals/application/archive-goal.archive-race.int-spec.ts` | fc37fcd4422053a333788334e2fee2ed74bdb695a5f965cfbae5303e86bf2fce |
| `test/goals-archive.e2e-spec.ts` | 45fb6cd5b4cef07b9cbe15e09b43f5e8fc8199e5432b51790ca30de10ae136f5 |
| `test/goals-restore.e2e-spec.ts` | 97719ca8319b81b63979c6280ba5de5a78592a17a89b7e4dd7583ae6d76aa68b |
| `test/support/goal-transition-e2e.ts` | ced8d6df16fd85fc8aa2f42df8b0ca5c87f65ccd5378bab22ff33f0e054026ea |
| `test/openapi.e2e-spec.ts` | 2078c9b5f99832a78ec9898aa88e7fd022c0c0bf4f37e3838d226db50f983ce4 |
| `test/support/goal-fixtures.ts` | 87172ff3565d8c6ec021da51035bdc81418ef200b83eb72340b70740922ea9bb |
| `test/support/goals-test-module.ts` | 09981b3d99ebea8b4ff80684e2f166f308da4f46c0ca58935fd76283170642bd |
| `test/support/identity-fixtures.ts` | ddf35d8407d06fc31a4d3b3851db2402ebe67ec13fc02d3fb38698922d3b684c |
