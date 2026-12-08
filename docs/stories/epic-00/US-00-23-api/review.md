---
artifact_type: review
story: US-00-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T08:49:51Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/tests.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/implementation.md, version: 1 }
verdict: PASS
---

# US-00-23-api — Review

## Verdict

PASS — every check passes, each AC has a passing test (AC-1a recorded as not reproducible, as the
spec allows), the statement matches spec "Statement", and the AC-3 test now carries the
HUMAN_ACCEPTANCE hardening (v1 F2, F3).

## Checks

Base commit `35187d0`. Diff: 2 files (`prisma-attempt-counter-repository.ts` +10/-4, its
int-spec +93); no untracked file under `apps packages infra .github`.

| Command                                          | Exit | Result                                                              |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                           |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                           |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                           |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                           |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 102 files / 2088 tests; web 415 files / 7263 tests |
| `pnpm --filter @archipelago/api test:int`        | 0    | 56 files, 540 tests passed                                          |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 34 files, 671 tests passed                                          |
| SHA-256 of the int-spec vs `tests.md` v2         | —    | `9ea1016f…28dc37f` — identical                                      |

Test hash: the int-spec changed since review v1 by TEST_FIRST round 2 (HUMAN_ACCEPTANCE comment),
not by IMPLEMENTATION; `implementation.md` → Test repairs "None" is consistent. The round-2 change
only adds an assertion (`counterRowCount() === 2` while held) and moves `release`/`done` into
`finally`; nothing loosened or removed.

## AC coverage

| AC    | Test (int-spec, `describe('deleteExpired (C4)')`)                                                                                                                                                                              | Passing      |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| AC-1  | "deletes at most the limit, oldest expiry first"; "…in batches of the limit"; "returns the remainder on a second call…"; "deletes the next batch…"                                                                             | yes          |
| AC-1a | "with the nested-loop plan forced > deletes exactly the limit of 3 / 150 rows" — pass, but also pass on the old statement (tests.md, C1); AC-1 rests on exact counts + review of the statement, which matches spec "Statement" | yes (see F1) |
| AC-2  | "deletes all expired rows below the limit and keeps a live one"; existing boundary (`= now` deleted, `+1 ms` kept) and other-policy tests                                                                                      | yes          |
| AC-3  | "lets a second cleanup take only the rows the first has not selected" (second call 3 without waiting, 2 rows still visible while held, sum 5, 0 left); existing "skips a row another transaction has locked"                   | yes          |
| AC-4  | Diff touches only the adapter and its int-spec (no port, `AttemptThrottle`, fake, `schema.prisma`, migration); all suites green                                                                                                | yes          |

## Findings

| #   | Severity     | Part        | File:line                                   | Finding                                                                                                                                                                                                                                        | Fix                       |
| --- | ------------ | ----------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| F1  | non-blocking | Correctness | int-spec `with the nested-loop plan forced` | AC-1a cannot fail on the old statement on PostgreSQL 18 (tests.md, Red run). Accepted by spec AC-1a/C1; it remains a regression guard. The fix itself is proven by the statement: `MATERIALIZED` CTE → single evaluation, `DELETE … USING due` | none; noted for the human |
| F2  | resolved     | Correctness | int-spec AC-3 test                          | v1: first batch's presence while held not asserted. Now `expect(await counterRowCount()).toBe(2)` before release                                                                                                                               | —                         |
| F3  | resolved     | Readability | int-spec AC-3 test                          | v1: a failing assert left the held transaction open. Now `release()` and `await held.done` run in `finally`                                                                                                                                    | —                         |

Boundaries: change stays in `identity/infrastructure/`, `prismaClientOf(tx)` only (pattern 01); no
SQL `now()`, `now`/`limit`/`policy` are parameters (ADR-006, no injection). Security: no endpoint,
no log, no secret. Pattern 09 cleanup stays one bounded `SKIP LOCKED` delete per call; caller and
curve unchanged (NFR-008). Pattern 03: integration level, existing fixtures, `SET LOCAL` on the
unit-of-work client so it ends with the transaction.

## Promote

- `P1` — `apps/api/docs/patterns/09-attempt-throttling.md`, the line "Cleanup of expired rows…".
  Replace with:
  "- Cleanup of expired rows is one bounded delete after the reserve commits: `WITH due AS MATERIALIZED (SELECT id … ORDER BY expires_at LIMIT 100 FOR UPDATE SKIP LOCKED) DELETE … USING due`, so the batch is selected once and never exceeds the limit (D-03-49, US-00-23-api); its error is swallowed."
  Index row unchanged. Module map: no change (no module, contract or workflow changed).

## For the human

- No manual check in `tests.md`; nothing to run before accepting.
- Your HUMAN_ACCEPTANCE comment (F2, F3) is addressed in the AC-3 test.
- Look at: the statement in `prisma-attempt-counter-repository.ts` `deleteExpired` (the whole fix),
  and the AC-1a tests (F1) — they document the forced plan but did not reproduce the overrun.
- Residual risk: the original overrun (D-03-49) was seen only under a plan not reproduced here, so
  the proof is the `MATERIALIZED` semantics, not a red-to-green test.
