---
artifact_type: specification
story: US-05-08-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T13:39:09Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T13:27:18Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-12T13:36:28Z, from: HUMAN_SPEC_APPROVAL, comment: '1-4 (notes of the in-session review: skip the disable when nothing to delete; local lock_timeout; check-2 rule for test support; F7 accepted)' }
---

# US-05-08-api — Refuse any change of a Progress Event in the database

## Summary

One new hand-written migration adds a trigger function and two triggers on
`app.goal_progress_events`: every `UPDATE`, `DELETE` and `TRUNCATE` of the table fails with a fixed
`SQLSTATE` and a constant message, so no code path can rewrite a user's progress history. The
progress write of US-05-02-api (one `INSERT`) is untouched. The shared test cleanup gets past the
row trigger only through one test-support helper that disables it inside a single transaction,
and only when it has Events to delete.

## Acceptance criteria

- **AC-1** Given a recorded Event, when an `UPDATE` of it runs as `app_user` — a same-value write
  (`SET note = note`) or a changed value (`new_progress`, `occurred_at`, `id`) — then the statement
  fails with `SQLSTATE 23001` and the UPDATE message (below), and the row deep-equals its
  snapshot. _(story AC-1; BR-017; PRG-AC-16, 30, 33; D-05-09; C1)_
- **AC-2** Given a recorded Event, when a `DELETE` of it runs (by `id`, and by `workspace_id`),
  then the statement fails with `23001` and the DELETE message (below), and the row remains,
  deep-equal. _(story AC-2; BR-017; PRG-AC-16; D-05-09; C1)_
- **AC-3** Given the migration is applied, then `PATCH /api/v1/goals/:id/progress` still appends
  exactly one Event per successful change: the unit, int and e2e tests of US-05-02-api (Tests →
  regression set) pass with no edit to those files. _(story AC-3; PRG-AC-12, 17)_
- **AC-4** Given Events in two Workspaces, when the test-support helper `deleteProgressEventsOf`
  runs for one Workspace, then that Workspace's Events are gone, the other's remain, and the row
  trigger is enabled again. With no Events to delete (or no IDs) it touches no trigger. When it
  fails — a lock wait past its `lock_timeout`, or any error after the disable — it rejects with
  the original error, both triggers are enabled (`pg_trigger.tgenabled = 'O'`) and no Event is
  removed. `cleanIdentity()` leaves no Event, Goal or Workspace of its tracked users in
  `archipelago_test`. Security points → Bypass checks 1 and 2 print nothing beyond what they
  allow. _(story AC-4; D-05-09, D-05-10, D-05-11; pattern §3)_
- **AC-5** Given recorded Events, when `TRUNCATE app.goal_progress_events` runs, then it fails with
  `23001` and the TRUNCATE message (below), and every row remains (count and rows unchanged).
  _(story AC-5; BR-017; PRG-AC-16; D-05-11; C1)_

The three messages, exact (`TG_OP` in the constant frame, Persistence → Error):

- UPDATE: `app.goal_progress_events is append-only: UPDATE refused`
- DELETE: `app.goal_progress_events is append-only: DELETE refused`
- TRUNCATE: `app.goal_progress_events is append-only: TRUNCATE refused`

## Out of scope

- Any way past the triggers for `apps/api/src`, account deletion included (FR-046, BR-029, epic
  §2.3 rule 2): the EPIC-09 story chooses it and amends D-05-09 (D-05-10).
- A migration-owner role separate from the runtime role: needs an ADR (root §3.12); the triggers
  guard against faulty code, not a hostile `app_user` (story Notes; clarification Out of scope).
- A mapped HTTP error for a refusal: no route updates or deletes Events; one reaching a route is
  `500 internal_error`, logged by class and code only (ADR-008, ADR-007, R7).
- Any change to the port, use case, DTOs, OpenAPI or `schema.prisma` (R3, R9).
- Editing the DONE US-05-02-api `spec.md`: its Out of scope line on a database rule is superseded
  by D-05-09 (context → Drift).

## Design — api

### Endpoints, DTOs, errors, authorization

None changed; `packages/api-client` unchanged. NFR-002 and ADR-011 still hold through
US-05-02-api; the cleanup is scoped by `workspace_id` (AC-4).

### Domain rules (module `goals`, enforced by the database)

| Rule | Where | IDs |
| --- | --- | --- |
| an Event is never updated, same values included | row trigger, `BEFORE UPDATE … FOR EACH ROW` | BR-017, PRG-AC-16, 17, D-05-09 (R2) |
| an Event is never deleted | row trigger, `BEFORE DELETE … FOR EACH ROW` | BR-017, PRG-AC-16, D-05-09 |
| the table is never truncated | statement trigger, `BEFORE TRUNCATE … FOR EACH STATEMENT` | BR-017, D-05-11 |
| finalized Events stay immutable | the same triggers, every Event | PRG-AC-30, 33; §2.3 rule 2 |
| append is untouched | no `INSERT` trigger | PRG-AC-12, 17 (R3) |
| concurrent writes cannot rewrite history | the refusal holds in every session | NFR-003 |

Stated semantics (clarification checklist):

- A same-value `UPDATE` is refused: a row trigger fires for every targeted row (R2).
- An `ON UPDATE CASCADE` from a change of `goals.id`/`workspace_id` or `workspaces.id` reaches the
  Events as an `UPDATE` and is refused; IDs never change (ADR-005), so nothing is affected (R4).
- A Goal or Workspace delete with Events already fails on `ON DELETE RESTRICT` (R5); unchanged.
- The triggers refuse `app_user` and any other role; they do not stop the table owner from
  disabling them (Security points).

### Persistence — migration `<timestamp>_refuse_goal_progress_event_changes`

Created with `prisma migrate dev --create-only` (empty diff), then written by hand; the file opens
with a comment naming why (Prisma cannot express triggers, as the CHECKs of
`20261212121220_add_goal_progress_events`) and BR-017, D-05-09, D-05-11. Unqualified names resolve
to `app` as in that migration.

- function `goal_progress_events_refuse_change()`: `RETURNS trigger`, `LANGUAGE plpgsql`; body
  only one `RAISE EXCEPTION` with the frame `'app.goal_progress_events is append-only: % refused'`,
  argument `TG_OP`, `USING ERRCODE = 'restrict_violation'`.
- trigger `goal_progress_events_refuse_row_change`: `BEFORE UPDATE OR DELETE … FOR EACH ROW`,
  executes the function.
- trigger `goal_progress_events_refuse_truncate`: `BEFORE TRUNCATE … FOR EACH STATEMENT`,
  executes the function.
- The function always raises; it never `RETURN NULL` (that would skip the row silently) and never
  reads `OLD`/`NEW`.
- Error: `SQLSTATE 23001` (`restrict_violation`, distinct from the FK `23503` and CHECK `23514`
  of the table); message from the closed set `TG_OP` ∈ {`UPDATE`, `DELETE`, `TRUNCATE`}, no row
  value, so no Note can reach an error object (C1, ADR-007, NFR-004).
- No `schema.prisma` change; no data change; no backfill. IMPLEMENTATION runs `prisma migrate dev`
  after the migration and records the command and its no-drift result line in
  `implementation.md` (R9); `globalSetup`'s `migrate deploy` applies it to `archipelago_test`.
- Rollback (if ever needed): a later migration `DROP TRIGGER` ×2 and `DROP FUNCTION`.

### Test cleanup — the only way past the row trigger

New exported helper in `apps/api/test/support/identity-fixtures.ts` (beside `cleanIdentity()`, so
no import cycle with `goal-fixtures.ts`):

`deleteProgressEventsOf(workspaceIds: string[]): Promise<void>`

1. Empty `workspaceIds` → return (no connection, no query).
2. `const client = await db().connect()`; everything below on that one client.
3. `BEGIN`, then `SET LOCAL lock_timeout = '1s'` (local: it ends with the transaction and never
   sticks to the pooled client; below vitest's default test and hook timeouts, so a stuck lock
   fails the suite with `55P03` instead of hanging it).
4. `SELECT EXISTS (… FROM app.goal_progress_events WHERE workspace_id = ANY($1::uuid[]))`; false
   → `COMMIT` and return: no disable, no enable, no `DELETE`.
5. If the row trigger exists on the table (`pg_trigger` lookup by name), disable it:
   `DISABLE TRIGGER goal_progress_events_refuse_row_change` (an `ALTER TABLE` of the table; it
   takes `SHARE ROW EXCLUSIVE`). The guard carries the existing comment form "Guarded only because
   TEST_FIRST of US-05-08-api runs before the migration creates it."
6. `DELETE FROM app.goal_progress_events WHERE workspace_id = ANY($1::uuid[])`.
7. If disabled in 5: `ALTER TABLE … ENABLE TRIGGER goal_progress_events_refuse_row_change`.
8. `COMMIT`; on any error `ROLLBACK` (which also undoes step 5) and rethrow the original error;
   `client.release()` in `finally`, or `client.release(rollbackError)` (destroys the client) when
   the `ROLLBACK` itself fails; the original error is still the one rethrown.

- `cleanIdentity()` replaces its `db().query('DELETE FROM app.goal_progress_events …')` with
  `deleteProgressEventsOf(workspaceIds)`, same place (before `goal_transitions`), same
  `tableExists('goal_progress_events')` guard. No other line changes, so it still passes only the
  Workspace IDs of its tracked users' memberships: the scope proven at the helper holds for it.
- TEST_FIRST writes the helper and the `cleanIdentity()` change (guarded) with the new int spec;
  IMPLEMENTATION writes only the migration.
- Only the named row trigger is disabled: not `ALL` (needs superuser for FK triggers, R6) and not
  the `TRUNCATE` trigger. No `TRUNCATE`, no `session_replication_role` (needs superuser), no
  session setting the trigger reads (would be reachable from `src`, story Notes).

### Security points (for SPEC_REVIEW)

- **Who can disable:** the table owner `app_user` (also the runtime role) and a superuser
  (`01-schemas-and-roles.sh`, R6); accepted: a guard against faulty code only.
- **Window while off:** none outside the helper's transaction: `ALTER TABLE` is transactional, so
  other sessions never see the trigger disabled, and its lock holds their writes to the table
  until the commit, when the trigger is on again; a failure rolls the disable back.
- **Scope of the bypass:** only `workspace_id = ANY(<the test's Workspaces>)`, only when such
  Events exist; files run serially (`fileParallelism: false`, R8); only `archipelago_test`
  (per-worker guard, pattern §3).
- **No hang:** `lock_timeout` bounds every lock wait of the helper (step 3).
- **Unreachable from `src`:** the helper lives in `test/support/` only; proven by Bypass checks.
- **Logs:** no new log call; the error message carries no row value (ADR-007, NFR-004).
- **Text matching (spec-review F7), accepted:** both checks match text, so a statement assembled
  from pieces would slip past them; under the agreed threat model (faulty code, not a hostile
  `app_user`) this is accepted, and REVIEW also reads the diff. The checks stay as they are.

**Bypass checks** (repository root; case-insensitive; each file is read whole, so words split
across lines or by tabs still match). REVIEW runs both on the final tree; IMPLEMENTATION runs
them too and records the output in `implementation.md`.

1. Ways past the refusal — scope: every file under `apps/api/src`, `*.int-spec.ts` and comments
   included; expected output: none.

   ```sh
   perl -0777 -ne 'print "$ARGV: $&\n" while /disable\s+trigger|drop\s+trigger|drop\s+function|replace\s+function|session_replication_role/gi' $(find apps/api/src -type f)
   ```

   The new int spec therefore never writes these words, not even in a comment or a test title; it
   reads trigger state only through `pg_trigger.tgenabled`.

2. `TRUNCATE` of the table — scope: every file under `apps/api/src` and `apps/api/test`;
   expected output: only
   `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts`
   (the AC-5 test). REVIEW opens it: every `TRUNCATE` statement in it is the AC-5 one, in its
   savepoint.

   ```sh
   perl -0777 -ne 'print "$ARGV\n" if /\btruncate\b[^;`]*goal_progress_events/i' $(find apps/api/src apps/api/test -type f)
   ```

   The rule this enforces, for every file it scans other than the AC-5 spec — the helper, its
   guard comment, `cleanIdentity()` and all other test support included, comments included: the
   word `truncate` never comes before `goal_progress_events` without a `;` or a backtick between
   them. The existing `TRUNCATE app.throttle_counters;` of `test-database.global-setup.ts` is not
   matched.

Both commands, run on base `f0ceb95`, print nothing; on sample text they match `disable⏎ trigger`,
`Drop<TAB>Trigger`, `Session_Replication_Role` and `TRUNCATE ONLY⏎ "app"."goal_progress_events"`.

### Side effects

None: no outbox event, email or log call.

### Shared vectors

None: no validation rule is added or mirrored (ADR-004).

### Tests (pattern §3)

New **int** `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts`
(beside the US-05-02-api progress int spec). Setup: `createUserWithWorkspace`, `insertGoal`, Events
written with a raw `INSERT` through `db().query`; statements run through `db().query` and assert
the raw `pg` error's `code` and `message` (not through Prisma); rows read with `progressEventsOf`;
`afterEach(cleanIdentity)`. A second client (`db().connect()`) that holds a lock always runs
`ROLLBACK` and `release()` in `finally`.

- **AC-1** Event `previous_progress` 40, `new_progress` 60; one test per `UPDATE`:
  `SET note = note`; `SET new_progress = 70` (passes every CHECK); `SET occurred_at = now()`;
  `SET id = uuidv7()` → `23001` + UPDATE message; row deep-equals snapshot.
- **AC-2** `DELETE … WHERE id = $1`; `DELETE … WHERE workspace_id = $1` → `23001` + DELETE
  message; rows unchanged.
- **AC-5** one `db().connect()` client: `BEGIN; SAVEPOINT s; TRUNCATE app.goal_progress_events`
  → `23001` + TRUNCATE message; `ROLLBACK TO s`; row count unchanged; `ROLLBACK` in `finally` (a
  missing trigger can never empty the table).
- **AC-4 scope** Workspaces A and B with Events: `deleteProgressEventsOf([A])` → A has none, B's
  unchanged, a raw `DELETE` of B's Event refused (`23001`).
- **AC-4 stuck lock** a second client `BEGIN` + `LOCK TABLE app.goal_progress_events IN ROW
  EXCLUSIVE MODE` (what an open `INSERT` holds): `deleteProgressEventsOf([A])` rejects with
  `55P03`; both triggers `'O'`; A's Events remain.
- **AC-4 skip** under the same lock: `deleteProgressEventsOf([C])` for a Workspace C with no
  Events resolves (an `ALTER` would have waited and failed), and `deleteProgressEventsOf([])`
  resolves.
- **AC-4 failure after the disable** a second client holds `SELECT … FOR UPDATE` on one of A's
  Events (`ROW SHARE`, no conflict with the disable): the helper's `DELETE` waits past the
  timeout → rejects with `55P03`; both triggers `'O'`; A's Events remain; a raw `DELETE` of B's
  Event is refused.
- **AC-4** after `cleanIdentity()`, the tracked Workspace's Events, Goals and Workspace row are
  gone (count 0).
- **AC-4** review check: Bypass checks 1 and 2 give their expected output (no test reads source
  files: stated reason, root §8.7).

**AC-3 regression set** (run unchanged, files not edited): the four files of context.md →
Existing code, "Tests that write Events" row (the update-goal-progress int spec's rollback test
is a transaction rollback, not a `DELETE`), plus the whole `pnpm --filter @archipelago/api
test:int` and `test:e2e`, whose `afterEach` cleanups now go through the helper.

At TEST_FIRST (no migration yet) the refusal, stuck-lock and failure-after-disable tests fail on
"no error thrown" or a missing trigger row; the scope, skip and cleanup tests pass through the
guard, the "still refused" assertions fail — the right reason.

## Sources coverage

| Source | Met by / out of scope |
| --- | --- |
| BR-017, Domain model Progress Event, epic §1, §2.2, §8 | AC-1, AC-2, AC-5; append untouched (AC-3) |
| BR-029, FR-046, §2.3 rule 2 (account deletion) | Out of scope (D-05-10, EPIC-09) |
| NFR-002, ADR-011 | unchanged routes; cleanup scoped by `workspace_id` (AC-4) |
| NFR-003 | Domain rules table |
| NFR-004, ADR-007 | constant message, no row values, no log call |
| ADR-008 | Out of scope (unmapped → `500`) |
| PRG-AC-12, 16, 17, 30, 33 | AC-1–AC-5 |
| D-05-09 (Decision, Affects), D-05-10, D-05-11, C1 | AC-1–AC-5; Open points |

## Open points

- D-05-09 Affects US-05-03/04/05-api: their tests clean Events through `cleanIdentity()` and need
  nothing else; a test of theirs that must remove Events outside it calls
  `deleteProgressEventsOf`.
- Promotion candidates at HUMAN_ACCEPTANCE (story Notes): the helper pattern for an append-only
  table protected by a trigger → api pattern §3; a hand-written trigger in a Prisma migration
  (named function, `RAISE` with a fixed `SQLSTATE`, no row values) → pattern §6.
- `pnpm db:reset` and `prisma migrate reset` drop the volume or schema: the triggers do not stop them.

## Feedback addressed

- **Note 1** (disable on every cleanup): helper steps 1 and 4 return before any trigger change
  when there are no IDs or no Events; AC-4 and the "skip" test prove it.
- **Note 2** (no `lock_timeout`): step 3 sets `SET LOCAL lock_timeout = '1s'`; the "stuck lock"
  and "failure after the disable" tests (they replace the `22P02` case, which the step-4 check
  now stops before any disable) prove the rejection and the triggers back on.
- **Note 3** (check 2 over test support): Bypass check 2 now states its rule for every scanned
  file, test support and comments included; the check is unchanged.
- **Note 4** (F7): recorded as accepted under Security points; no change to the checks.
