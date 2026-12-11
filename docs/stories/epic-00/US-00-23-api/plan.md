---
artifact_type: implementation_plan
story: US-00-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T08:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/spec-review.md, version: 1 }
---

# US-00-23-api — Plan

## Approach

One adapter method changes: `deleteExpired` in `PrismaAttemptCounterRepository` (module `identity`,
`infrastructure/`). Its `IN (subquery)` becomes the spec's `WITH due AS MATERIALIZED (... ORDER BY
expires_at LIMIT ... FOR UPDATE SKIP LOCKED) DELETE ... USING due` (spec "Statement"), so the
selection runs once and `LIMIT` and the locks bound the exact set that is deleted. Port, caller
(`AttemptThrottle`), fake, schema and migrations are not touched. All tests are integration tests
in the existing int-spec (context R5); the existing helpers (`insertAt`, `insertExpiredCounters`,
`counterRow`, `counterRowCount`, `holdTransaction`) cover every case, so no new helper is needed.

## Changes

| #   | File (create / modify)                                                                                          | What and why                                                                                                                                                                                                                                            | AC                |
| --- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | modify `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.ts`                      | `deleteExpired(policy: string, now: Date, limit: number, tx: TransactionContext): Promise<number>` (signature unchanged): `$executeRaw` with the spec's CTE statement, all values as parameters, no SQL `now()`. Doc comment keeps the `SKIP LOCKED` reason and adds why the CTE is `MATERIALIZED` (batch selected once; `IN (subquery)` can be re-run under some plans and overrun the limit, D-03-49) | AC-1, AC-2, AC-3  |
| 2   | modify `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts`            | In `describe('deleteExpired (C4)')`: add the cases of the AC → test matrix; keep the existing ones as they are                                                                                                                                         | AC-1..AC-3        |

Order: #2 first at TEST_FIRST (it must fail where it can), then #1.

## Impact

- Behaviour change: only the batch bound (never more than `limit` rows per call). Order, eligibility
  (`policy`, `expires_at <= now`), return value and `SKIP LOCKED` semantics stay.
- `AttemptThrottle` unit tests and the fake are unaffected; no expectation of an existing test
  changes (no `update` rows). Existing int cases "deletes at most the limit, oldest expiry first",
  "removes many expired rows in batches of the limit", the boundary, other-policy and "skips a row
  another transaction has locked" cases stay unchanged and must stay green (AC-4).
- AC-4 (spec-review F1): proven by the existing suites staying green plus REVIEW checking that
  `git diff` touches only files #1 and #2 (no port, fake, `schema.prisma`, migration).
- Spec F3 / Open point 2: `holdTransaction` is enough for AC-3. `work(tx)` runs `deleteExpired` and
  the transaction stays open until `release()`, so the deleted rows stay locked.
- Spec F2 / Open point 1 (decision): `SET LOCAL` runs inside `app.unitOfWork.run` via
  `prismaClientOf(tx).$executeRaw` (the handle the adapter itself uses; the pool client `db()` would
  be another connection and `SET LOCAL` would not reach the statement). Both scenarios (3 rows /
  limit 2; 150 rows / limit 100) run forced; TEST_FIRST records in `tests.md` which one, if any,
  fails on the old statement (C1).

## Patterns

| §   | Topic                                           | How the plan follows it (Changes #)                                                                                                                                                  |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 09  | attempt throttling (cleanup, `SKIP LOCKED`)     | Cleanup stays one bounded `DELETE ... SKIP LOCKED` per call in its own Unit of Work; throttle curve untouched. The pattern wording is a Promote at HUMAN_ACCEPTANCE, not edited here (R8): #1 |
| 01  | unit of work                                    | The adapter uses `prismaClientOf(tx)`; tests run through `app.unitOfWork.run`, locks held through the existing `holdTransaction`: #1, #2                                             |
| 03  | tests                                           | Integration level, real DB, existing helpers and `test/support` fixtures; no new fixture, no inline duplicate of `insertExpiredCounters`: #2                                        |
| —   | ADR-006                                         | `now` and `limit` are parameters; the SQL never calls `now()`: #1                                                                                                                    |
| —   | module boundaries (`apps/api/AGENTS.md`)        | Change stays in `identity/infrastructure/`; imports only `prismaClientOf`, already imported: #1, #2                                                                                 |

## Migration

None. No Prisma schema or migration change. The statement uses the existing index
`(policy, expires_at)` on `app.throttle_counters`; `MATERIALIZED` needs PostgreSQL >= 12 (repo runs 18.6, R4).

## Decisions

- Raw SQL CTE with `MATERIALIZED` + `FOR UPDATE SKIP LOCKED`, as D-03-49 decides; the same family of
  statement as `claimDue` in `outbox-records.ts` (reference only, not edited). No new library, no ADR.
- Forced-plan test uses `SET LOCAL enable_hashjoin = off` and `enable_mergejoin = off` (C1); they
  end with the transaction, so no other test is affected.
- No `FOR UPDATE OF` / index hint: out of the spec.

## AC → test matrix

| AC    | Test level  | Test file                                                                                         | Cases (incl. boundaries)                                                                                                                                                                                                      |
| ----- | ----------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | integration | apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts        | existing: 3 rows limit 2 → `2`, oldest first; 150 rows limit 100 → `100`, 50 left. New: second call after the 150/100 batch returns `50` (at most `n`) and leaves 0 rows; second call after 3/limit 2 returns `1`, oldest-next |
| AC-1a | integration | same file                                                                                         | in `unitOfWork.run`: `SET LOCAL` hash and merge joins off, then 3 rows limit 2 → exactly `2`; same for 150 rows limit 100 → exactly `100` and 50 left. Must fail on the old statement where reproducible, else recorded in `tests.md` |
| AC-2  | integration | same file                                                                                         | existing: `expires_at = now` deleted, `now + 1 ms` kept; other policy untouched. New: 3 expired + 1 live, limit 100 → `3`, live row survives                                                                                   |
| AC-3  | integration | same file                                                                                         | `holdTransaction` runs a first `deleteExpired` (5 expired, limit 2) and stays open; second `deleteExpired` (limit 100) raced against `sleep(3_000)` returns `3` at once, not "waited"; `counterRow` shows the first batch's rows not deleted by the second (still present while held); after `release()` + `done` the sum `2 + 3` equals the 5 expired and 0 rows remain. Existing "skips a row another transaction has locked" stays |
| AC-4  | integration + review | existing suites: same int-spec, `attempt-throttle` unit specs                                | all existing cases green and unchanged; REVIEW checks `git diff` scope (Impact)                                                                                                                                               |

Note on AC-3 sum: the second call must run while the first transaction is open; rows the first
selected are locked and skipped, so only the other 3 are deleted. The first's 2 become deleted at commit.

## Checks

- `pnpm --filter @archipelago/api test:int -- prisma-attempt-counter-repository` (needs `pnpm db:up`).
- `pnpm --filter @archipelago/api test` (unit: `AttemptThrottle` unchanged), lint, typecheck.
- `git diff --stat` shows only files #1 and #2 (plus story artifacts).
