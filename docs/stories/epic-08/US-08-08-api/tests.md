---
artifact_type: test_report
story: US-08-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T11:39:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
---

# US-08-08-api — Tests

## Tests

**INT** = `apps/api/src/workflows/week-finalization/week-finalization.int-spec.ts`, **E2E** = `apps/api/test/reflections-week-finalize.e2e-spec.ts`, **OAPI** = `apps/api/test/openapi.e2e-spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | E2E | answers the finalized week as the overview gives it and keeps its answers | e2e |
| AC-1 | E2E | changes no Goal, Progress Event, Contribution, plan or answers row | e2e |
| AC-1 (C2) | E2E | does not read a JSON body that is sent | e2e |
| AC-1 | INT | stores and answers the time read once the exclusive lock is held | integration |
| AC-2, E2, E3 | E2E | refuses %s and stores nothing (current week, future week, before the first one with a Contribution, no date, Tuesday) | e2e |
| AC-2 (E3 before state) | E2E | refuses a finalized week before the first one as not reviewable and keeps its row | e2e |
| AC-2 | `apps/api/src/modules/reflections/application/reviewable-week.spec.ts` | refuses %s (AC-4) — existing, unchanged, green | unit |
| AC-3 | E2E | finalizes a bare week with an older one still pending, then the older one | e2e |
| AC-4 | E2E | answers a repeat with the first status and time and writes nothing | e2e |
| AC-4 | INT | gives two calls at once the first time, with %s (week row there; no week row yet) | integration |
| AC-4 | OAPI | writes a week only by the plan, answers and finalize operations, so none reopens it | e2e |
| AC-5 | INT | rolls a failure after the mark back and finalizes on the next call, with %s (no week row before; an open week row before) | integration |
| AC-1, NFR-002 | E2E | finalizes only the caller's week | e2e |
| E1 | E2E | answers 401 session_invalid before the week is validated, with %s (no token, garbage token) | e2e |
| E1 | `apps/api/test/session-guard.e2e-spec.ts` | lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4) — existing, unchanged, green | e2e |
| E4, AC-5 | E2E | answers 500 internal_error for a Workspace without a timezone entry and stores nothing | e2e |
| AC-1, AC-4 (contract) | OAPI | describes finalizing a week: a required week, no body, 200 PastWeekResponseDto, 400 and 401 ApiError | e2e |

Changed support and existing files (no case or expectation of an existing test changed):

| AC | Test file | Change | Level |
| --- | --- | --- | --- |
| all | `apps/api/test/support/week-fixtures.ts` | new `weekTimesOf`; `insertWeek` comment corrected (T1) | update, support |
| AC-4 | `apps/api/test/support/lock-wait.ts` | new: `track`, `expectWaiting`, moved from the race spec (T2) | support |
| AC-4 | `apps/api/src/modules/reflections/application/save-week-answers.race.int-spec.ts` | imports the two helpers; keeps `waitsForLock` for one case (T2) | update, setup only |
| — | `apps/api/test/support/week-use-case-fakes.ts`, `save-week-answers.spec.ts`, `week-lock.spec.ts`, `week-status.spec.ts` | the two new repository methods, rejecting as "unused" (T3) | update, setup only |

## Stubs

Each method rejects with `not implemented`.

| File | Stub |
| --- | --- |
| `apps/api/src/modules/weeks/application/week-finalization.ts` | `WeekFinalization(weeks, clock)`: `lock`, `mark` |
| `apps/api/src/workflows/week-finalization/finalize-week.ts` | `FinalizeWeek(unitOfWork, callerWorkspace, reviewableWeek, weekFinalization)`: `execute`; imports `PastWeekItem` and `ReviewableWeek` from their application paths until `reflections/contracts` exists |
| `apps/api/src/modules/weeks/infrastructure/prisma-week-repository.ts` | `lockForFinalization`, `markFinalized` (added to the existing class) |

Not stubbed: the abstract methods of `WeekRepository`, `reflections/contracts`, the controller, the
modules, `AppModule`, `packages/api-client`.

## Red run

After `pnpm db:up`, from `apps/api`, one after the other.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm test` | 0 | 180 files, 3993 passed |
| `pnpm test:int` | 1 | 5 failed (all in INT), 1116 passed |
| `pnpm test:e2e` | 1 | 17 failed (15 E2E, 2 OAPI), 1479 passed |
| `pnpm lint`, `pnpm typecheck` | 0 | no findings |
| `node scripts/pattern-check.mjs --gate` (root) | 0 | nothing to fix |

| Failing test | Where it fails |
| --- | --- |
| INT: time read under the lock | `expectWaiting`: "the rival must not end first", true → expected false (the stub rejected at once) |
| INT: two calls at once (2 cases) | stub call: `Error: not implemented` from `execute` |
| INT: failure after the mark (2 cases) | `rejects.toBe`: `not implemented` → expected `failed after the mark` |
| E2E: overview item; no other row; body not read; bare week; repeat; only the caller's week | status 404 → expected 200 |
| E2E: refuses %s (5 cases); finalized week before the first one | status 404 → expected 400 |
| E2E: no token; garbage token | status 404 → expected 401 |
| E2E: no timezone entry | status 404 → expected 500 |
| OAPI: finalize contract | `operationId` undefined → `finalizeWeek` |
| OAPI: writing operations | 3 operations → 4 (finalize missing) |

The OpenAPI drift and generated-types checks are green now; they fail once the route exists until
`packages/api-client` is regenerated (plan #12).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/workflows/week-finalization/week-finalization.int-spec.ts | d69806d3a298fe14ce0da5d556821a06fb8c93357d7035e7d4807b041b2d3f3e |
| apps/api/test/reflections-week-finalize.e2e-spec.ts | e77dce1c6fadb666ee7e8e15e2970beaf50b90026758d1c24dcdf7e4dfe92f22 |
| apps/api/test/openapi.e2e-spec.ts | 1d464d98b7e8ea30c749c30d6dd9edb8dce672741ff1650a42b3965df675642a |
| apps/api/test/support/week-fixtures.ts | 1b387c5b2d1c27ceeedf041aadb9f526d9ea60cf136f0bf9123af3c257424499 |
| apps/api/test/support/lock-wait.ts | c755c3b81a97598b5e8f7567fb47331eac0031c388032ca595a5f9d61ae5c0fa |
| apps/api/test/support/week-use-case-fakes.ts | 522435382d198cfeb742f672c91e54c2fb2d63c1947e084c1002f7b407d04e15 |
| apps/api/src/modules/reflections/application/save-week-answers.race.int-spec.ts | 1c90d74bb773351782d278d69861341bf524cae6fdd866468ee17fc27896ac0c |
| apps/api/src/modules/reflections/application/save-week-answers.spec.ts | 2d5a44fe9dec095251f125ff6a2b1d263fb8b6d8c4af353c7a87dc30a08c8363 |
| apps/api/src/modules/weeks/application/week-lock.spec.ts | e2efb883243f7dec256130e46fcbcef794f33cba6f907b2894fd72cbca69e336 |
| apps/api/src/modules/weeks/application/week-status.spec.ts | 71f19aae082b1784ade3c98c77b09ce306af3a8a16dd706344c843f22a1c41d2 |
