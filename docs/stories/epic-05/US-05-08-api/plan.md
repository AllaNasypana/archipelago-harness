---
artifact_type: implementation_plan
story: US-05-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T13:44:22Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-08-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-08-api — Implementation plan

## Approach

One hand-written Prisma migration adds the function `goal_progress_events_refuse_change()` and two
triggers on `app.goal_progress_events` (spec → Persistence), so the database refuses every
`UPDATE`, `DELETE` and `TRUNCATE` with `23001` and a constant message. No `src` code changes:
the US-05-02-api write is one `INSERT`, which no trigger touches. The only code that removes
Events, `cleanIdentity()`, switches to a new test-support helper `deleteProgressEventsOf` that
disables the row trigger only inside one transaction on one pooled client (spec → Test cleanup).
This is the simplest way: no port, DTO, OpenAPI or `schema.prisma` change, and the bypass lives in
one function in `test/support/`.

## Changes

| # | File (create / modify) | What and why | AC | Stage |
| --- | --- | --- | --- | --- |
| 1 | `apps/api/test/support/identity-fixtures.ts` (modify) | New export `deleteProgressEventsOf(workspaceIds: string[]): Promise<void>`, steps 1–8 of spec → Test cleanup exactly (one `db().connect()` client, `BEGIN`, `SET LOCAL lock_timeout = '1s'`, `EXISTS` skip, guarded disable of `goal_progress_events_refuse_row_change` by `pg_trigger` lookup, scoped `DELETE`, enable, `COMMIT`; `ROLLBACK` + rethrow original; `release()` / `release(rollbackError)` in `finally`). The guard carries the comment form "Guarded only because TEST_FIRST of US-05-08-api runs before the migration creates it." In `cleanIdentity()` replace only the `db().query('DELETE FROM app.goal_progress_events …')` of lines 419–422 with `await deleteProgressEventsOf(workspaceIds)`, keeping its place and the `tableExists('goal_progress_events')` guard and comments. Lives here, not in `goal-fixtures.ts`: that file imports `db`/`tableExists` from this one (no cycle). | AC-4 | TEST_FIRST |
| 2 | `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` (create) | The int spec of spec → Tests (AC-1, AC-2, AC-4, AC-5 cases below). Setup with `createUserWithWorkspace`, `insertProject`, `insertGoal`; Events inserted by a local raw-`INSERT` helper through `db().query` (no shared fixture: the existing progress int spec may not be edited, AC-3, so there is no second use); raw `pg` errors asserted on `code` and `message`; rows via `progressEventsOf`; trigger state only via `SELECT tgname, tgenabled FROM pg_trigger WHERE tgrelid = 'app.goal_progress_events'::regclass AND NOT tgisinternal`; `afterEach(cleanIdentity)`, `afterAll(closeIdentityDb)` as the sibling int specs. Every extra `db().connect()` client runs `ROLLBACK` and `release()` in `finally`. | AC-1, 2, 4, 5 | TEST_FIRST |
| 3 | `apps/api/prisma/migrations/<timestamp>_refuse_goal_progress_event_changes/migration.sql` (create) | `prisma migrate dev --create-only --name refuse_goal_progress_event_changes` (empty diff), then written by hand per spec → Persistence: header comment (why hand-written, as the CHECKs of `20261212121220_add_goal_progress_events`; BR-017, D-05-09, D-05-11), `CREATE FUNCTION goal_progress_events_refuse_change() RETURNS trigger LANGUAGE plpgsql` whose body is only the `RAISE EXCEPTION` with the frame and `TG_OP` and `USING ERRCODE = 'restrict_violation'`, then `goal_progress_events_refuse_row_change` (`BEFORE UPDATE OR DELETE … FOR EACH ROW`) and `goal_progress_events_refuse_truncate` (`BEFORE TRUNCATE … FOR EACH STATEMENT`), both `EXECUTE FUNCTION`. Unqualified names, as the previous migration (resolve to `app`). | AC-1, 2, 5 | IMPLEMENTATION |

No other file. Not changed: `schema.prisma`, the generated Prisma client (no `prisma:generate`),
`packages/api-client`, any file under `apps/api/src` except #2.

### Rules for #1 and #2 that the Bypass checks enforce (spec → Bypass checks)

- **Check 1** scans every file under `apps/api/src`, #2 included: #2 never contains (any case,
  any whitespace between the words) `disable trigger`, `drop trigger`, `drop function`,
  `replace function` or `session_replication_role` — not in a test title, comment or string.
  Name tests by outcome ("the row trigger is enabled again", "both triggers are on"); avoid the
  verb "disable" next to "trigger" altogether.
- **Check 2** reads each file whole, so its match spans lines: in #1 the word `truncate` never
  appears at all (code, comments, strings). In #2 only the AC-5 statement contains it; the AC-5
  test title says "a whole-table clear" or names `TRUNCATE` only after the table name or behind a
  `;`/backtick — simplest: the title does not contain the word.
- Both commands print what spec → Bypass checks expects on the final tree; TEST_FIRST runs them
  after writing #1 and #2.

## Impact

- **`cleanIdentity()`** (every int and e2e `afterEach`): with Events of the tracked Workspaces it
  now opens one client and runs `ALTER TABLE … DISABLE/ENABLE` around the `DELETE`; with none it
  runs only the `EXISTS` read. Delete order (Events before `goal_transitions`, `goals`, `projects`,
  `workspaces`) and its scope (`workspace_id` of the tracked memberships) are unchanged. A held
  lock now fails the hook with `55P03` after 1 s instead of hanging.
- **US-05-02-api** (AC-3): port, adapter, use case, DTO and their four test files unchanged; the
  `INSERT` path has no trigger. Its AC-6 rollback test rolls back a transaction, no `DELETE`.
- **`ON UPDATE CASCADE`** from `goals`/`workspaces` IDs into Events is now refused (spec → Stated
  semantics, R4); no code changes those IDs (ADR-005).
- **Account deletion** (FR-046, EPIC-09): not possible through `src` until that story amends
  D-05-09 (D-05-10); nothing calls it today.
- **Later stories** US-05-03/04/05-api: clean Events through `cleanIdentity()`; nothing else
  needed (spec → Open points).
- **Spec-review F8**: the AC-4 "skip" test passes at TEST_FIRST only because no trigger exists;
  REVIEW judges it on the final tree, where an `ALTER` under the held lock would fail it.
- **Behavior that must not change:** `PATCH /api/v1/goals/:id/progress` status codes and bodies;
  OpenAPI; the CHECK names and codes of the table (`23514`, FK `23503`).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| §3 | Test levels and files | Database behavior proven at int level in `*.int-spec.ts` beside the adapter (#2); runs on `archipelago_test` via `globalSetup`'s `migrate deploy` (#3 reaches it with no step); `fileParallelism: false` keeps the scoped cleanup safe; guard comment in the existing "Guarded only because TEST_FIRST of …" form (#1); nothing a test writes stays: `cleanIdentity()` still removes Events, Goals, Workspaces (#1, #2) |
| §4 | Project-wide conventions | ADR-005: Events get `uuidv7()` ids, `SET id = uuidv7()` case (#2); ADR-007 / NFR-004: constant message, no row value, no log call (#3); ADR-008: a refusal reaching a route is an unmapped `500`, no mapping added; ADR-011: cleanup scoped by `workspace_id` (#1) |
| §6 | Persistence naming and logging | snake_case names prefixed with the table, as the CHECKs (#3); hand-written SQL in a Prisma migration with a comment naming why, the precedent of `20261212121220_add_goal_progress_events` (#3); no Prisma model change |

`src/common/` and `test/support/` were searched: no existing helper runs a transaction on one
pooled client or reads `pg_trigger`; `progressEventsOf`, `insertGoal`, `insertProject`,
`createUserWithWorkspace`, `tableExists`, `db` are reused.

## Migration (`app`)

- Name: `<timestamp>_refuse_goal_progress_event_changes`; content: spec → Persistence (one
  function, two triggers). Not destructive: no table, column or data change, no backfill.
- Create: `pnpm db:up`, then in `apps/api` `pnpm exec prisma migrate dev --create-only --name
  refuse_goal_progress_event_changes` (Prisma reports no schema change, so the file starts empty),
  write the SQL, then `pnpm exec prisma migrate dev` to apply it to the dev database; record the
  command and its no-drift line in `implementation.md` (R9).
- Test database: `globalSetup` runs `prisma migrate deploy` on `archipelago_test`.
- Rollback, if ever needed: a later migration drops both triggers and the function (spec).
- Review: root AGENTS.md §7 — a migration change; the story is `risk: high`, so the human sees
  this plan and the review.

## Decisions

None introduced. `pg` (`Pool.connect`, `PoolClient.release(err)`) is already the test-support
driver; the `SQLSTATE`, messages, trigger names, `lock_timeout` and bypass mechanism are fixed by
the spec (D-05-09, D-05-11, C1, owner notes 1–4). No new dependency, ADR or convention.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | int | `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` | Event 40→60; `SET note = note` (same value); `SET new_progress = 70` (passes CHECKs); `SET occurred_at = now()`; `SET id = uuidv7()` — each `23001` + UPDATE message, row deep-equals snapshot |
| AC-2 | int | same file | `DELETE … WHERE id = $1`; `DELETE … WHERE workspace_id = $1` — `23001` + DELETE message, rows unchanged |
| AC-5 | int | same file | one client: `BEGIN`, `SAVEPOINT`, whole-table clear → `23001` + TRUNCATE message, `ROLLBACK TO`, count and rows unchanged; `ROLLBACK` + `release()` in `finally` |
| AC-4 | int | same file | scope: A and B with Events, helper on `[A]` → A none, B unchanged, raw `DELETE` of B's Event `23001`; stuck lock: second client `LOCK TABLE … IN ROW EXCLUSIVE MODE`, helper on `[A]` → rejects `55P03`, both triggers `'O'`, A's Events remain; skip: under the same lock, helper on `[C]` (no Events) and on `[]` resolve; failure after the row trigger is off: second client `SELECT … FOR UPDATE` on an A Event, helper on `[A]` → rejects `55P03`, both triggers `'O'`, A's Events remain, raw `DELETE` of B's Event `23001`; `cleanIdentity()` → the tracked Workspace's Events, Goals and Workspace row count 0 |
| AC-4 | review check | Bypass checks 1 and 2 (spec) | check 1 prints nothing; check 2 prints only the #2 path. No test reads source files: stated reason, root §8.7 |
| AC-3 | unit (unchanged) | `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | runs unedited |
| AC-3 | int (unchanged) | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | runs unedited on the migrated database: inserts, CHECK refusals, second Event leaves the first unchanged |
| AC-3 | int (unchanged) | `apps/api/src/modules/goals/application/update-goal-progress.int-spec.ts` | runs unedited: rollback, concurrent saves → one Event |
| AC-3 | e2e (unchanged) | `apps/api/test/goals-progress.e2e-spec.ts` | runs unedited: one Event per `200`, none on `400`–`422` |
| AC-3, AC-4 | int + e2e (whole suites) | `pnpm --filter @archipelago/api test:int`, `test:e2e` | every suite's `afterEach(cleanIdentity)` passes through #1 |

No existing test changes its expectation: no `update` row (a grep of `src` and `test` finds no
other `UPDATE`/`DELETE` of Events).

TEST_FIRST expectation (spec → Tests, last paragraph): refusal, stuck-lock and failure tests fail
on "no error thrown" / missing trigger rows; scope, skip and cleanup pass through the guard except
their "still refused" assertions.

## Checks

Beyond `pnpm turbo run lint typecheck test --filter=@archipelago/api`:

1. `pnpm db:up`; `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api
   test:e2e` (one after the other, pattern §3).
2. Bypass checks 1 and 2 from the repository root, the exact commands of spec → Bypass checks;
   expected output as stated there.
3. `git diff --quiet f0ceb95 -- apps/api/src/modules/goals/application/update-goal-progress.spec.ts apps/api/src/modules/goals/application/update-goal-progress.int-spec.ts apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts apps/api/test/goals-progress.e2e-spec.ts`
   exits 0 (AC-3 "no edit").
4. `git diff --stat f0ceb95 -- apps/api/prisma/schema.prisma packages/api-client` is empty.
5. `node scripts/pattern-check.mjs --width` prints nothing.
6. `implementation.md` records `prisma migrate dev` with its no-drift line (R9).
