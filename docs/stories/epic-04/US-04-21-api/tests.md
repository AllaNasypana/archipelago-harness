---
artifact_type: test_report
story: US-04-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T20:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/plan.md, version: 1 }
---

# US-04-21-api — Tests

Paths are under `apps/api/`. Spec ACs are AC-1..AC-7 (spec.md); "C1/C2" are the order rules.

## Tests

| AC      | Test file                                                | Test name (group)                                                                                                                                                       | Level      |
| ------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1,3,5   | `src/modules/goals/domain/goal-deadline.spec.ts`         | `isDeadlineRefused`: past/stored-null, past A to B, today/later, equal to stored, `null`                                                                                | unit (new) |
| 1,2,6   | `src/modules/goals/application/create-goal.spec.ts`      | `CreateGoal Deadline before today`: past refused, today/later created, one read in tx, no read for `null`, C2 order (archived, 404/403, name taken), no timezone entry | unit (update: setup + new cases) |
| 6       | `src/modules/goals/application/create-goal.deadline.spec.ts` | Tokyo, New York, Kyiv (two DST changes), UTC-vs-local trap: day before refused, today accepted, 1 min either side of local midnight                                 | unit (new) |
| 3,4,5,6 | `src/modules/goals/application/update-goal.spec.ts`      | `UpdateGoal Deadline before today`: changed past refused (stored null, A to B), today/later saved, same past date saved, `null` clears, archived order, C1 stale first, request-version comparison, name-taken order, no timezone entry; existing "older version" case now expects no write | unit (update + new) |
| 6       | `src/modules/goals/application/update-goal.deadline.spec.ts` | Same boundary table as Create, on Update                                                                                                                             | unit (new) |
| 1,2,6,7 | `test/goals-create.e2e-spec.ts`                          | `Deadline before today`: 422 body + no row, today/later 201, UTC day change, Tokyo day, 409/404/403 order, name-taken order, malformed stays 400, no tz entry 500 vs 201; accept list loses `1999-12-31`, `0001-01-01` | e2e (update) |
| 3,4,5,6 | `test/goals-update.e2e-spec.ts`                          | `Deadline before today`: 422 + rows/version unchanged, today/later saved, same past date saved, `null`/absent clear, stale first, archived order, 403, name-taken order, Tokyo day, no tz entry 500 vs 200 | e2e (update) |
| 7       | `test/openapi.e2e-spec.ts`                               | `createGoal` and `updateGoal` list a 422 `ApiError` naming `goal_deadline_before_today`, 400 kept                                                                       | e2e (update) |
| 7       | `test/support/goals-test-module.ts`                      | support only: `weekCalendar` passed as last argument of `new CreateGoal` / `new UpdateGoal`                                                                             | support (update) |

Not written: the regenerated-client check (plan row "check") is a command, not a test: `pnpm --filter @archipelago/api openapi:generate`, then `git status` shows only the expected `packages/api-client` change. `openapi.e2e-spec.ts` already holds the drift check against `packages/api-client/openapi.json`, which fails after IMPLEMENTATION until the client is regenerated. No vector set (spec: Shared vectors). The 4 `*.int-spec.ts` of goals via `compileGoalsTestModule` (129 tests) stay green with the new wiring.

## Stubs

- `src/modules/goals/domain/errors.ts`: appended `GoalDeadlineBeforeTodayError extends Error` (final form).
- `src/modules/goals/domain/goal-deadline.ts`: `isDeadlineRefused` throws `not implemented` (IMPLEMENTATION fills it).
- `CreateGoal` / `UpdateGoal` constructors are NOT changed: vitest ignores the extra `WeekCalendar` argument, so `pnpm typecheck` fails on the new `new CreateGoal(…, weekCalendar)` calls until IMPLEMENTATION adds the parameter (plan #3, #4).

## Red run

Commands: `pnpm exec vitest run` (unit, exit 1: 39 failed, 2260 passed) and `pnpm exec vitest run --config ./vitest.config.e2e.ts test/goals-create.e2e-spec.ts test/goals-update.e2e-spec.ts test/openapi.e2e-spec.ts` (exit 1: 15 failed, 137 passed). All failures are missing behavior:

- `goal-deadline.spec.ts` (13): `not implemented` from the stub.
- `create-goal.deadline.spec.ts`, `update-goal.deadline.spec.ts` (5 each): a day before today resolved instead of rejecting.
- `create-goal.spec.ts` (6): past Deadline resolves; today not read from history; name-taken wins over the refusal; no-entry Workspace resolves.
- `update-goal.spec.ts` (9): changed past Deadline saved; no history read; older version still reaches `update` (updated case); stale not first; no-entry Workspace saves.
- e2e create (7) and update (6): `201`/`200`/`409` where `422` or `500` is expected; the Tokyo cases get `201`/`200` for 2026-03-15.
- openapi (2): no 422 response on `createGoal` / `updateGoal`.

The tests of existing behavior in the same files stay green. Integration: `pnpm exec vitest run --config ./vitest.config.integration.ts src/modules/goals`: 129 passed (needs `pnpm db:up`, was running).

## Green on entry

None (first entry).

## Test file hashes

| Test file                                                    | SHA-256                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------ |
| `apps/api/src/modules/goals/domain/goal-deadline.spec.ts`    | 77995fb9c63e655463250019a3d0bd91f593be39a006d06feb610c117e76ae1b |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | af6a0ed6950c4ffd56313f690a0e453b535f302921624c53202968bc104fa105 |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | 1dbbb1b1e2ea4644ccb29d6d46cb2c40ff4355275de60cbfa3bb072431d24523 |
| `apps/api/src/modules/goals/application/create-goal.deadline.spec.ts` | 3960df382ecbbc930530dde047ee9f1b61fe1aea83e8f66bf634cd580fe73f83 |
| `apps/api/src/modules/goals/application/update-goal.deadline.spec.ts` | fcb4bb4ccf2fb762a896f87479981650397ed096cccb1a54e6d2fb5daba223e2 |
| `apps/api/test/goals-create.e2e-spec.ts`                     | a7370cde2957248d7b166dcfc9e2a62311f4c24bbd5791dc5c1800dda274117e |
| `apps/api/test/goals-update.e2e-spec.ts`                     | 2d987cc0e3fb03ff3a58eea4f4a00d4dd0dd40c3fe5d18270882224c02f51c67 |
| `apps/api/test/openapi.e2e-spec.ts`                          | e51a2af84b45ee95cf594b8d2e61d508a218fc22ff36261c767ab40916bb3864 |
| `apps/api/test/support/goals-test-module.ts`                 | e14cdebc893764d1dd96babca438d02e8665ce6409ee3337d9106c671a1f09d2 |
