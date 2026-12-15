---
artifact_type: test_report
story: US-05-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T12:20:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
---

# US-05-02-api — Tests

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-2 | `apps/api/src/modules/goals/presentation/update-goal-progress.request.dto.spec.ts` | `progressVectors.progress` accept/reject; `progressVectors.note` accept (`stored`)/reject; `is_int` for `"50"`, `null`, absent; Note `null`/absent; `is_string`; `version` 0, 1, 2147483647, 2147483648, `"1"`, absent; extra `occurredAt` and others → `whitelist_validation` | unit |
| AC-2 | `packages/shared/src/validation-vectors/progress.ts` (+ `index.ts` re-export) | `progressVectors = { progress, note }`, `note` is `contributionVectors.note` (T1, ADR-004) | fixture |
| AC-1, 3, 4, 5, 6, 7 | `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | ports get `{id, version, progress}` and the Event (`previousProgress` = loaded value, `occurredAt` = clock instant); increase, decrease, to/from 100; Note `null`; call order week → Project → Goal → Event in one UoW; locked week is the one returned; stale before unchanged; unchanged; `setProgress` `null` → stale, no Event; 404/403/stale/unchanged call no clock, week, lock or write; membership missing; Event failure rethrown | unit |
| AC-1, 3, 4 | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | `setProgress` writes progress, `version` + 1, keeps status; to 100 stays Active; stale and unknown id → `null`, row unchanged; `appendProgressEvent` all columns, `NULL` Note, odd Note text, second Event leaves the first, foreign Workspace refused; raw inserts hit the three named CHECKs; bounds 0/100 accepted | int |
| AC-4, 5, 6, 7 | `apps/api/src/modules/goals/application/update-goal-progress.int-spec.ts` | success writes Goal, Event, week row of the instant (AC-7); real adapter with failing `appendProgressEvent` → same error, Goal row snapshot, no Event, no week row (AC-6); two same-version saves → one `GoalStaleWriteError`, one Event (AC-4); 404 and 403 → no week row, nothing written (AC-5) | int |
| AC-1–5 | `apps/api/test/goals-progress.e2e-spec.ts` | AC-1: seven cases (40→60, 60→40, 99→100 stays `active`, 100→30, Note trimmed, blank Note `NULL`, inner line break), body and exactly one Event; server clock; second Event. AC-2: twelve `400` cases, nothing written. AC-3: `422` with `fieldErrors.progress`. AC-4: `409` stale, repeat, version ahead. AC-5: `403`, `404`, `401` (no write, no week row) | e2e |
| AC-1 | `apps/api/test/openapi.e2e-spec.ts` | existing, unchanged: drift check after `openapi:generate` (IMPLEMENTATION) | e2e (existing) |
| all | `apps/api/test/support/goal-fixtures.ts`, `identity-fixtures.ts` | `progressEventsOf` (plain query); `cleanIdentity` deletes `goal_progress_events` (guarded by `tableExists`) (T2, T3) | update |
| plan Impact | `create-goal`, `get-goal`, `update-goal`, `list-goals`, `count-goals-by-project` `.spec.ts`; `test/support/{goal-references-fakes,goal-status-unit,goal-transition-unit}.ts` | two `unused` port stubs each; no expectation changed (`*.deadline.spec.ts` and `get-goal.overdue.spec.ts` need none: they build no port subclass) | update |

AC-6 and the AC-7 lock order have no HTTP case: they are the unit and int tests above. No manual check is planned.

## Stubs

Created or changed only so the tests compile; IMPLEMENTATION fills or replaces them.

- `apps/api/src/modules/goals/application/update-goal-progress.ts`: `UpdateGoalProgress`, the planned constructor, `execute` rejects `not implemented`.
- `apps/api/src/modules/goals/presentation/update-goal-progress.request.dto.ts`: fields without decorators.
- `apps/api/src/modules/goals/application/goal-repository.ts`: `NewProgressEvent` and the abstract `setProgress`, `appendProgressEvent` (the final signatures, not stubs).
- `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts`: both methods reject `not implemented`.
- `apps/api/src/modules/goals/domain/errors.ts`: `GoalProgressUnchangedError` (final).

Not done, left to IMPLEMENTATION: Prisma model, migration, controller route, module wiring, OpenAPI regeneration.

## Red run

Environment: `pnpm db:up` containers running; `archipelago_test` migrated (no `goal_progress_events` yet); shared built.

- `pnpm --filter @archipelago/api test`: exit 1, 82 failed, 2899 passed. All 82 failures are the two new unit files; no existing test changed result.
  - `update-goal-progress.request.dto.spec.ts` (60, all fail): the stub DTO has no decorators, so bodies are refused or accepted wrongly at the `expect` (e.g. `fieldErrors` of `progress` undefined, `dto.note` undefined).
  - `update-goal-progress.spec.ts` (22, all fail): `execute` rejects `not implemented` at the call, or an `expect` on an empty call list reads undefined (`goals.sets`, `goals.appended`); the refusal cases expect `GoalStaleWriteError`, `GoalProgressUnchangedError`, `WorkspaceResourceNotFoundError` and others and receive `Error: not implemented`.
- `vitest --config vitest.config.integration.ts` on the two int files: exit 1, 24 of 24 fail.
  - `setProgress` and `appendProgressEvent` cases (8): `Error: not implemented` at the call.
  - CHECK and foreign-workspace cases (11): `relation "app.goal_progress_events" does not exist` (`42P01`), as US-04-01-api did before its migration; the migration is IMPLEMENTATION's.
  - `update-goal-progress.int-spec.ts` (5): success, AC-6 (`not implemented` received where `insert failed` is expected), race (`[]` received where one success is expected), 404 and 403 (`not implemented` received).
- `vitest --config vitest.config.e2e.ts test/goals-progress.e2e-spec.ts`: exit 1, 31 of 31 fail. The route does not exist: `404` where `200`, `400`, `409`, `422`, `403` or `401` is expected; the unknown-Goal case receives `route_not_found` where `goal_not_found` is expected; two cases stop at `42P01` on `progressEventsOf`.
- `pnpm --filter @archipelago/api typecheck` and `lint`: exit 0, no warnings. `node scripts/pattern-check.mjs --width`: nothing found. `prettier --check` on the changed files: clean.

## Green on entry

Re-entry only: none.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/goals/presentation/update-goal-progress.request.dto.spec.ts` | `a86063f7602e6e115ffe0b0ccd00b32b456e935b42bb84b3bd78f3d221022821` |
| `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | `d04a5756284c40b087785e4b5e8c3fbf649f2653ac382c2743b94fad56ff6944` |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | `a09e213c76c685cc5983aef5f99e220d931446366392e5e50ba4a0089646b321` |
| `apps/api/src/modules/goals/application/update-goal-progress.int-spec.ts` | `94e8ae3662a1301a661f9481af6a3389a3915e85968c34cb9c12bd5d6cec6944` |
| `apps/api/test/goals-progress.e2e-spec.ts` | `2b332d3d2fa9746fdddd93ae7e09348a5de5340092c1f94f852d5a57eee4940b` |
| `packages/shared/src/validation-vectors/progress.ts` | `27281dbdb7b62587377ce443e239e689e18e524ad0a5946c105e4304e6163044` |
| `packages/shared/src/validation-vectors/index.ts` | `40b8eb6a617884229098d4a1c5145d60b59b338920b5c65de88bf0640da6fa06` |
| `apps/api/test/support/goal-fixtures.ts` | `30b62f86be89bbab5b86967330f7489869ff18650ffb27033bdf8e8aaac5fdf9` |
| `apps/api/test/support/identity-fixtures.ts` | `250663bf5ff90b668eb14014e91928ee56f9a37be7c4bfbdcb70761c45b99fb9` |
| `apps/api/test/support/goal-references-fakes.ts` | `4e176b55f69a93a1db365f9ae6886f47bee8bb3721c8c00151a96e376ca2ac2c` |
| `apps/api/test/support/goal-status-unit.ts` | `469f3cdadd0ee3c5040891d7b46844514b1c8db8573d3b25cb8adeddb7c6ffc0` |
| `apps/api/test/support/goal-transition-unit.ts` | `c457fd67fd7687db58f94e10ff7314ab9c2100b6198a62e7bb6c2f04b35b92db` |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | `5ec86a21e66d3fa7aea9785a33593f6264a80c679221d8df9aadd1af129e380f` |
| `apps/api/src/modules/goals/application/get-goal.spec.ts` | `3e92df4aad8a4a6eb35fd43c21d07a8fe2cb5094b60a8ba78ebfd1af5dffa697` |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | `c7424747a9f0ec94f5508a6525cdfaab5bd80aa884dd3a5a018c8a67109a4502` |
| `apps/api/src/modules/goals/application/list-goals.spec.ts` | `8a28ef0667e799b43f32e7fdae40fb3fca506f78f6d2f3b4a3975a1ff30a6450` |
| `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts` | `8f71118c35fcf4c1fc0656daaf943043c91bf159bb68dc5a52a1913f56ad0862` |
