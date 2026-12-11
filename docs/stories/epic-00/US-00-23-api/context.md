---
artifact_type: context
story: US-00-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T08:17:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 63841d71728f }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: a9dd6f552ed6 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/09-attempt-throttling.md, commit: 876a4643c716 }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
---

# US-00-23-api — Context

## Story in one line

`PrismaAttemptCounterRepository.deleteExpired` (module `identity`, EPIC-01) must select its batch
once, in a `MATERIALIZED` CTE with `FOR UPDATE SKIP LOCKED`, so one call never deletes more than
`limit` expired throttle counters. Today the `IN (subquery)` form can be re-run by the planner
and delete more. The fix lives in the adapter only. Throttling behaviour, the port and the caller
stay as they are.

## Sources

The EPIC-04 epic, the PRD and the other ADRs have no rule for this adapter fix. Its only epic
reference is the decision D-04-01.

### docs/stories/epic-04/decisions.md

#### D-04-01 — item 1

> 1. **`deleteExpired` batch bound** (D-03-49): the batch is selected once (a `MATERIALIZED`
>    CTE) → US-00-23-api.

#### D-04-01 — Affects

> - **Affects:** US-00-23-api, US-00-24-web, US-00-25-web, US-00-26-web, US-04-15-ops

### docs/stories/epic-03/decisions.md

#### D-03-49 — Decision

> - **Decision:** `PrismaAttemptCounterRepository.deleteExpired` (EPIC-01) can delete more rows than
>   its `limit`: `DELETE … WHERE id IN (SELECT … LIMIT n FOR UPDATE SKIP LOCKED)` lets PostgreSQL
>   run the subquery more than once under some plans (3 rows for a limit of 2 and 150 for 100 in one
>   `test:int` run of EPIC_REVIEW v3). Only expired rows are deleted, so no data is lost; the batch
>   bound and the test's stability are. Fixed by a `US-00` api story at the start of EPIC-04 that
>   selects the batch once (a `MATERIALIZED` CTE); not fixed in EPIC-03.

#### D-03-49 — Hands off to

> - **Hands off to:** EPIC-04

### docs/product/archipelago-business-requirements.md

#### NFR-008

> - **Requirement:** Server-side rate limiting and progressive slowdown on login, verification resend and reset; no permanent lockout.

#### FR-002 — repeated failures

> - Given repeated failures, then server-side rate limiting/slowdown applies without permanent lockout.

#### NFR-011 — D26

> - **Requirement (cont., D26):** Authentication records that can no longer be used — expired or revoked sessions, consumed, invalidated or expired verification and reset tokens, delivered outbox messages — are deleted 30 days after they stop being usable.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — "Now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

#### Decision — Database "now"

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

## Existing code

| What                                                                                      | Where                                                                                        | Use                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deleteExpired(policy, now, limit, tx): Promise<number>`, `$executeRaw`                   | `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.ts`          | the only file to change. Today it is `DELETE … WHERE id IN (SELECT id … WHERE policy AND expires_at <= now ORDER BY expires_at LIMIT n FOR UPDATE SKIP LOCKED)`. Its doc comment explains `SKIP LOCKED`                                                                                                 |
| Port `AttemptCounterRepository.deleteExpired`                                             | `apps/api/src/modules/identity/application/attempt-counter-repository.ts`                    | the contract is unchanged: "Removes up to `limit` rows of `policy` with `expiresAt <= now`; returns how many."                                                                                                                                                                                          |
| Caller `AttemptThrottle.deleteExpired(policy, now)`, `CLEANUP_BATCH = 100`                | `apps/api/src/modules/identity/application/attempt-throttle.ts`                              | unchanged. It runs in its own Unit of Work after the reserve commits and swallows errors (pattern 09)                                                                                                                                                                                                   |
| `FakeAttemptCounterRepository.deleteExpired`                                              | `apps/api/test/support/identity-fakes.ts`                                                    | unchanged (records calls, returns 0)                                                                                                                                                                                                                                                                    |
| Int tests `describe('deleteExpired (C4)')`                                                | `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts` | the "at most the limit, oldest expiry first" (3 rows, limit 2) and "in batches of the limit" (150, limit 100) tests are the flaky ones. They already assert exact counts. They also hold the boundary (`expires_at = now`), other-policy and skip-a-locked-row cases, plus the `holdTransaction` helper |
| `insertCounter`, `insertExpiredCounters(n, now, policy)`, `counterRow`, `counterRowCount` | `apps/api/test/support/throttle-fixtures.ts`                                                 | fixtures for the new tests                                                                                                                                                                                                                                                                              |
| CTE with `LIMIT … FOR UPDATE SKIP LOCKED` joined by `UPDATE … FROM due`                   | `apps/api/src/infrastructure/outbox/outbox-records.ts` `claimDue`                            | in-repo precedent for the statement shape (reference only, not in scope)                                                                                                                                                                                                                                |
| Table `app.throttle_counters`, index `(policy, expires_at)`                               | `apps/api/prisma/schema.prisma` `ThrottleCounter`                                            | no schema change, no migration                                                                                                                                                                                                                                                                          |

## Answered by the repository

| #   | Question                                                | Answer                                                                                                                                                                                                           | Source                                                                       |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| R1  | Does NFR-011's 30-day delay apply to throttle counters? | No. D26 names sessions, tokens and outbox messages, not counters. A counter is deletable once `expires_at <= now`, and that stays unchanged. NFR-011 binds here only as "a live counter is never deleted" (AC-2) | NFR-011 D26; pattern 09 (cleanup); US-01-12-api spec, Persistence            |
| R2  | Which rows are "the next ones" (AC-1)?                  | The next-oldest. Batch order stays `ORDER BY expires_at`                                                                                                                                                         | existing int test "deletes at most the limit, oldest expiry first"           |
| R3  | Where does `now` come from?                             | From the caller (`Clock`), as a parameter. The SQL never uses `now()`                                                                                                                                            | ADR-006; adapter doc comment; pattern 09                                     |
| R4  | Is `MATERIALIZED` available?                            | Yes. PostgreSQL is `postgres:18.6-alpine`, and `AS MATERIALIZED` exists since PostgreSQL 12                                                                                                                      | `infra/docker/docker-compose.yml`                                            |
| R5  | Test level?                                             | Integration only, in the existing int-spec. It is an adapter change with no business rule: the port, the fake, `AttemptThrottle` and its unit tests are untouched                                                | pattern 03; AGENTS.md §6                                                     |
| R6  | How is AC-3 (two concurrent cleanups) staged?           | `holdTransaction` keeps a first `deleteExpired` open with its rows locked. A second `deleteExpired` must return without waiting, delete only other rows, and the two counts sum to the expired rows              | int-spec helpers; existing "skips a row another transaction has locked" test |
| R7  | Does the throttle behaviour change (NFR-008)?           | No. Reserve, release, clear and the curve are untouched. Only the cleanup statement changes                                                                                                                      | story Notes; pattern 09                                                      |
| R8  | Does pattern 09 change?                                 | Its line "Cleanup of expired rows is one `DELETE … FOR UPDATE SKIP LOCKED LIMIT 100`" may get the words "batch selected once in a `MATERIALIZED` CTE" at HUMAN_ACCEPTANCE (Promote). The story does not edit it  | api-patterns "Adding to the patterns"                                        |

## Questions for the human

### Q1 [acceptance] — non-blocking

- **Question:** The overrun depends on the plan PostgreSQL picks (D-03-49), so a plain test may
  pass with the old SQL too. Should AC-1 also be proven with the plan forced to the nested-loop
  shape that re-runs the subquery (for example `SET LOCAL enable_hashjoin = off`,
  `enable_mergejoin = off` inside the test transaction), so that the test fails on the old
  statement?
- **Why it matters:** without it, TEST_FIRST may not be able to show a failing test for AC-1, and
  the fix would be proven only by the statement shape and repeated runs.
- **Recommended:** yes, if TEST_FIRST can reproduce the overrun that way. If it cannot, keep the
  exact-count assertions (n, then the remainder on a second call) and accept that the change is
  proven by review of the statement. In both cases AC-3 is tested as in R6.

## Needs an ADR

None.

## Drift

None.
