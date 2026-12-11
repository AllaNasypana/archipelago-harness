---
artifact_type: specification
story: US-00-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T08:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/clarification.md, version: 1 }
---

# US-00-23-api — Keep deleteExpired within its batch limit

## Summary

`PrismaAttemptCounterRepository.deleteExpired` (module `identity`) selects its batch once, in a
`MATERIALIZED` CTE with `FOR UPDATE SKIP LOCKED`, and deletes only those rows. One call never
deletes more than `limit` expired throttle counters. The change is in the adapter and its
integration tests; the port, the caller, the fake, the schema and the throttle curve are untouched.

## Acceptance criteria

- **AC-1** Given more expired counters than `limit`, when `deleteExpired(policy, now, n)` runs,
  then exactly `n` rows are deleted, the oldest `expires_at` first, and the call returns `n`; a
  second call deletes the next-oldest rows and returns the remainder (at most `n`). _(D-03-49, C1)_
- **AC-1a** Given the planner is forced to the nested-loop shape (`enable_hashjoin = off`,
  `enable_mergejoin = off` in the test transaction), when AC-1's scenario runs, then the count is
  still exactly `n`. This test must fail on the old `IN (subquery)` statement; if TEST_FIRST cannot
  reproduce the overrun, `tests.md` records that and AC-1 rests on the exact-count tests plus review
  of the statement. _(D-03-49, C1)_
- **AC-2** Given fewer expired counters than `limit`, when `deleteExpired` runs, then all of them
  are deleted and their number is returned; a counter with `expires_at` after `now` is never
  deleted, a counter with `expires_at = now` is, and rows of another policy are untouched.
  _(D-03-49, NFR-011, R1)_
- **AC-3** Given a first cleanup holding its selected rows locked in an open transaction, when a
  second `deleteExpired` runs, then it returns without waiting, deletes only rows the first did
  not select, no row is deleted twice, and once the first commits the two counts sum to the number
  of expired rows (when both limits cover them). _(D-03-49, R6)_
- **AC-4** Given the change, then throttling is unchanged: no edit to the port, `AttemptThrottle`,
  the fake, `schema.prisma` or migrations; the existing `describe('deleteExpired (C4)')` and
  throttle tests still pass. _(NFR-008, R7)_

## Out of scope

- Port `AttemptCounterRepository`, `AttemptThrottle` (`CLEANUP_BATCH = 100`), the fake, throttle
  curve (NFR-008), schema/migration (clarification).
- Pattern 09 wording ("batch selected once in a `MATERIALIZED` CTE"): a Promote at
  HUMAN_ACCEPTANCE (context R8).
- NFR-011's 30-day delay: it does not apply to counters; deletable once `expires_at <= now` (R1).
- Other raw SQL of the adapter; `outbox-records.ts` `claimDue` is a reference only.

## Design — api

| Section        | Content                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints      | none                                                                                                                                                                                                                                                                           |
| Request DTO    | none                                                                                                                                                                                                                                                                           |
| Response DTO   | none                                                                                                                                                                                                                                                                           |
| Errors         | none new; a database error propagates as today, and `AttemptThrottle` swallows it (pattern 09)                                                                                                                                                                                 |
| Authorization  | none; internal adapter call from `AttemptThrottle` in its own Unit of Work                                                                                                                                                                                                     |
| Domain rules   | module `identity`. Batch bound `<= limit` (D-03-49, D-04-01 item 1). Only `policy = $1 AND expires_at <= $now` rows are eligible. Order `expires_at` ascending (R2). `now` is a parameter, SQL never calls `now()` (ADR-006, R3)                                                |
| Persistence    | no model, index or migration change; uses index `(policy, expires_at)` on `app.throttle_counters`. Signature unchanged: `deleteExpired(policy: string, now: Date, limit: number, tx: TransactionContext): Promise<number>`                                                      |
| Side effects   | none                                                                                                                                                                                                                                                                           |
| Shared vectors | none (no validation rule mirrored by web)                                                                                                                                                                                                                                      |

### Statement (only file changed: `prisma-attempt-counter-repository.ts`)

Shape (`$executeRaw` tagged template, all values as parameters):

```sql
WITH due AS MATERIALIZED (
  SELECT id FROM app.throttle_counters
  WHERE policy = ${policy} AND expires_at <= ${now}
  ORDER BY expires_at LIMIT ${limit}
  FOR UPDATE SKIP LOCKED)
DELETE FROM app.throttle_counters t USING due WHERE t.id = due.id
```

- `MATERIALIZED` makes the planner evaluate the selection once (PostgreSQL >= 12; the repo runs
  18.6, R4); `LIMIT` and `SKIP LOCKED` therefore bound and lock the same set the `DELETE` removes.
- The return value is the `DELETE` row count (as `$executeRaw` already returns).
- Update the method doc comment: keep the `SKIP LOCKED` reason (no waiting on, or deadlock with, a
  reservation) and add why the CTE is `MATERIALIZED` (the batch is selected once; an `IN (subquery)`
  can be re-run under some plans and overrun the limit, D-03-49).

### Tests (integration only, R5)

All in `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts`,
`describe('deleteExpired (C4)')`, using `insertAt`, `insertExpiredCounters`, `counterRow`,
`counterRowCount`, `holdTransaction`.

| AC    | Test                                                                                                                                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | keep "deletes at most the limit, oldest expiry first" (3 rows, limit 2, exact `2`) and "in batches of the limit" (150, limit 100, exact `100`, 50 left); add a second call that returns the remainder and leaves 0 rows     |
| AC-1a | in one transaction `SET LOCAL enable_hashjoin = off`, `SET LOCAL enable_mergejoin = off`, then the 3-row/limit-2 (and 150/100) scenario with exact counts; must fail on the old statement, else record non-reproduction (C1) |
| AC-2  | keep the boundary (`expires_at = now` deleted, `now + 1 ms` kept) and other-policy tests; add fewer-than-limit: all deleted, count returned, a live row survives                                                           |
| AC-3  | `holdTransaction` runs a first `deleteExpired` with a limit below the expired count and stays open; a second `deleteExpired` (raced against `sleep(3_000)`) returns at once with the other rows; after release the counts sum to the expired total, no row deleted twice |
| AC-4  | existing int and unit suites unchanged and green; `git diff` touches only the adapter and its int-spec                                                                                                                     |

## Open points

- The forced-plan test (AC-1a) may not reproduce the overrun; the outcome is recorded in
  `tests.md` (C1). If a test needs a transaction handle for `SET LOCAL`, it runs through
  `app.unitOfWork.run` and `prismaClientOf(tx)` or the test's `db()` client; PLANNING picks one.
- AC-3's first cleanup holds locks only if its transaction stays open after `DELETE`; PLANNING
  confirms `holdTransaction` is enough for a `deleteExpired` call.
