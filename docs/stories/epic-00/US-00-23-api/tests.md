---
artifact_type: test_report
story: US-00-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T08:47:04Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/plan.md, version: 1 }
feedback:
  - {
      at: 2026-12-08T08:46:15Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'AC-3: додати expect(counterRowCount()).toBe(2) перед held.release() (F2) і викликати release у finally (F3)',
    }
---

# US-00-23-api — Tests

All tests are in `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts`, `describe('deleteExpired (C4)')`, level `integration` (existing helpers; one import added: `prismaClientOf`).

## Tests

| AC    | Test file (int-spec above) | Test name                                                                    | Level                         |
| ----- | -------------------------- | ---------------------------------------------------------------------------- | ----------------------------- |
| AC-1  | same                       | deletes at most the limit, oldest expiry first (existing, kept)              | integration                   |
| AC-1  | same                       | removes many expired rows in batches of the limit (existing, kept)           | integration                   |
| AC-1  | same                       | returns the remainder on a second call after the limit was hit (AC-1)        | integration                   |
| AC-1  | same                       | deletes the next batch of the limit on a second call (AC-1)                  | integration                   |
| AC-1a | same                       | with the nested-loop plan forced > deletes exactly the limit of 3 rows       | integration                   |
| AC-1a | same                       | with the nested-loop plan forced > deletes exactly the limit of 150 rows     | integration                   |
| AC-2  | same                       | deletes all expired rows below the limit and keeps a live one (AC-2)         | integration                   |
| AC-2  | same                       | boundary `expires_at = now` / `now + 1 ms` and other policy (existing, kept) | integration                   |
| AC-3  | same                       | lets a second cleanup take only the rows the first has not selected (AC-3)   | integration (update, round 2) |
| AC-3  | same                       | skips a row another transaction has locked (existing, kept)                  | integration                   |
| AC-4  | existing suites            | no new test; REVIEW checks `git diff` scope (plan Impact)                    | review                        |

## Stubs

None.

## Red run

Command: `pnpm exec vitest run --config ./vitest.config.integration.ts <int-spec>` (and the full `pnpm --filter @archipelago/api test:int`, 56 files, 540 tests). Exit 0: **no new test fails on entry.**

- **C1 / AC-1a: overrun not reproduced.** The forced nested-loop tests (3 rows / limit 2; 150 / limit 100) return exact counts on the old `IN (subquery)` statement. A manual probe (`enable_hashjoin`, `enable_mergejoin`, `enable_material`, `enable_hashagg` off, 150 rows, limit 100, `EXPLAIN` + run, rolled back) gave a Nested Loop over a de-duplicated (`Unique`) subquery, deleting exactly 100. On PostgreSQL 18 the planner evaluates the `IN` subquery once under these settings. Per spec AC-1a, AC-1 rests on the exact-count tests plus review of the statement (`MATERIALIZED` CTE).
- Every other new test also passes on the old statement: the old statement is correct in these scenarios (second call, fewer than limit, concurrent cleanups); they pin the behavior the new statement must keep (regression guards, D-03-49).
- Nothing fails for a wrong reason (no import, setup or syntax error; the `SET LOCAL` runs on the unit-of-work transaction client).

## Green on entry

Round 2 (re-entry from HUMAN_ACCEPTANCE): the updated AC-3 test passes on entry — the production statement already keeps the first batch's 2 rows visible outside its open transaction while the second call deletes the other 3. Run: `pnpm exec vitest run --config ./vitest.config.integration.ts <int-spec>` → 1 file, 23 tests passed, exit 0. `pnpm --filter @archipelago/api typecheck` and `lint` exit 0. No other test changed.

Round 1 (for the record): all new tests above passed on the old statement (see Red run).

## Feedback addressed

| Comment / finding                                       | Change                                                                                                                                                                                |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2 — assert the first batch is still present while held | AC-3 test: `expect(await counterRowCount()).toBe(2)` after `expect(secondDeleted).toBe(3)`, before release (read through the pool, outside the held transaction)                      |
| F3 — release in `finally`                               | The second call and both asserts run in `try`; `finally` calls `held.release()` and awaits `held.done`, so a failing assert no longer leaves the transaction open and hangs the suite |

## Test file hashes

| Test file                                                                                  | SHA-256                                                          |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts | 9ea1016feb49436ef63c5116ca268573f0006ccd10e7455e9766f9fe228dc37f |
