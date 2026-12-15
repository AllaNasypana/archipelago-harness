---
artifact_type: test_report
story: US-05-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T15:45:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-13-api/plan.md, version: 2 }
---

# US-05-13-api — Tests

Paths are under `apps/api/`. T, M, U, E as in plan → matrix.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` (T) | insert / update / delete raise W, leave V, `it.each` over the 8 tables (`memberships` writes a second user's membership; `goal_progress_events`: insert, delete via `deleteProgressEventsOf`, no update) | integration |
| AC-1 | T | project moved W to V raises both; rolled-back write unchanged then committed write raises; no-row writes (`ON CONFLICT DO NOTHING`, no-match UPDATE/DELETE, refused Progress Event UPDATE `23001`) unchanged then a row raises | integration |
| AC-2 | T | every table with `workspace_id` has exactly one enabled deferred row-level trigger (`tgtype` 29), the eight among them; a probe table in a rolled-back transaction is reported alone | integration |
| AC-7 | T | the four-step two-client order: no `40P01`/`55P03`, `deadlock_timeout` < `lock_timeout` (read from `pg_settings`, in ms), revision +2 or more, mid-transaction reads old value | integration |
| AC-5 | `src/modules/workspaces/infrastructure/workspaces-revision-migration.int-spec.ts` (M) | Migration 1 found by suffix (exactly one), run on a TEMP table: every row `0`; column `bigint` NOT NULL default `0`, raw insert gets `0` | integration |
| AC-3 | `src/modules/workspaces/application/get-workspace-revision.spec.ts` (U) | exactly `{ revision }`; `CallerWorkspace` by userId and read in the same `tx`, one run; `MembershipMissingError` propagates, no read | unit |
| AC-3 | `test/workspace-revision.e2e-spec.ts` (E) | 200 `no-store`, only `revision`, equals DB; ignores `?workspaceId=`; `POST /projects` changes it; repeated Archive and repeated same-`requestId` Contribution leave it; OpenAPI op has no parameters or body | e2e |
| AC-4 | E | 401 `session_invalid` (none, garbage, revoked), 401 `session_expired` (absolute limit) | e2e |
| AC-6 | `src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` | `BOTH_ON` gains `goal_progress_events_bump_workspace_revision: 'O'` | integration, update |
| AC-6 | `src/workflows/registration/register-account.int-spec.ts`, `continue-with-google.int-spec.ts` | `revisionOf: async () => '0'` in the `as WorkspaceRepository` fake (setup only, TS2352) | integration, update |
| AC-6 | `test/support/identity-fixtures.ts` | `deleteProgressEventsOf`: `SET CONSTRAINTS ALL IMMEDIATE` after `BEGIN` (support code, plan #14) | support, update |

All other existing suites are the AC-6 regression: they ran green on entry except the four immutability cases that need the trigger.

## Stubs

- `src/modules/workspaces/application/workspace-repository.ts`: `abstract revisionOf(workspaceId, tx): Promise<string>`.
- `src/modules/workspaces/infrastructure/prisma-workspace-repository.ts`: `revisionOf` rejects `not implemented`.
- `src/modules/workspaces/application/get-workspace-revision.ts`: `GetWorkspaceRevision.execute` rejects `not implemented`; IMPLEMENTATION fills it (plan #5-#7).

No controller, module wiring, migration or `schema.prisma` change: e2e and int fail on their absence.

## Red run

- `pnpm --filter @archipelago/api test`: exit 1; 3 failed, 3053 passed. U: all 3 fail on the `not implemented` stub (`resolves.toEqual`, the same-tx read, `toBeInstanceOf(MembershipMissingError)` received `Error: not implemented`).
- `pnpm --filter @archipelago/api test:int`: exit 1; 35 failed. T: 29 fail, the AC-1 and AC-7 ones at the first read of the missing `revision` column (`column "revision" does not exist`), AC-2 fails at `expected [8 tables] to deeply equal []` and `... equal ['revision_probe']`. M: 2 fail (`expected [] to have a length of 1`; column query returns `[]`). Immutability: 4 fail (`triggerStates` lacks the new key).
- `pnpm --filter @archipelago/api test:e2e`: exit 1; 10 failed, all E: 404 received where 200 or 401 is expected; `operationId` undefined.
- `pnpm --filter @archipelago/api lint`, `typecheck`, `node scripts/pattern-check.mjs --gate`: 0 warnings, clean, 0 lines.

Reference check: the planned SQL (column, function, eight deferred row-level constraint triggers) was applied by hand to `archipelago_test` and then reverted by hand, so no migration or table state remains. With it, T and the immutability suite passed (41 of 41), including AC-7 and the cleanup helper. Afterwards the red run above was repeated.

## Deferred manual checks

None: every AC is automated.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | 91cb707ccf45cc677890d2c51ed01e7da6e729359f3ec70384edd68f2a7ae478 |
| `apps/api/src/modules/workspaces/infrastructure/workspaces-revision-migration.int-spec.ts` | 436f800cf9b93ce642a0112c086b281acc297a729b4f662a6cd5e73e644263ba |
| `apps/api/src/modules/workspaces/application/get-workspace-revision.spec.ts` | be412680322e5a489e6630334b818dd680ca17a6db6928649a69c094ac1f4c3a |
| `apps/api/test/workspace-revision.e2e-spec.ts` | e2adf4bbd2d4bad21cc3ae163e9a0bc5cbbec7a384539320287b06fc3c55dda9 |
| `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` | 48151d8702db7ced7a56b0d624cb6c63467da17d29416f09e6cc1690eb2107b1 |
| `apps/api/src/workflows/registration/register-account.int-spec.ts` | e2183e7781cfd5ac50ca2406dbb07ce9f4f6c2de274717367bc96f08bb3894f1 |
| `apps/api/src/workflows/registration/continue-with-google.int-spec.ts` | 8b59a8bd4d176f7c2dd7627b6396c11abb9fb0107a4fcde58e852c60c260759d |
| `apps/api/test/support/identity-fixtures.ts` | feadfa2f857a18cbf7814718003dc3e1f92bcb1e32c23d8b8f3370937a0e3e52 |
