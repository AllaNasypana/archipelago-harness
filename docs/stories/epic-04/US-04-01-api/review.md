---
artifact_type: review
story: US-04-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:04:31Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/implementation.md, version: 1 }
verdict: PASS
---

# US-04-01-api — Review

Paths under `apps/api/`; `weeks/` = `src/modules/weeks/`. Base commit `db63cea`.

## Verdict

PASS — all checks pass, AC-1 to AC-7 each have a passing test, and the diff follows the spec, the plan and patterns §1, §3, §4 and §6. The four findings do not block.

## Checks

| Command                                          | Exit      | Result                                                                                                                                                                                       |
| ------------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0         | up                                                                                                                                                                                           |
| `pnpm --filter @archipelago/api prisma:generate` | 0         | generated                                                                                                                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0         | generated                                                                                                                                                                                    |
| `pnpm format:check`                              | 0         | all files formatted                                                                                                                                                                          |
| `pnpm turbo run lint typecheck test build`       | 0         | 12/12 tasks; api 103 files, web 419 files passed                                                                                                                                             |
| `pnpm --filter @archipelago/api test:int`        | 1, then 0 | 1st run: 555/556; `identity/application/verification-email-requested.handler.int-spec.ts` AC-6 "Test timed out in 5000ms" (Mailpit, not touched by this story). Re-run: 58 files, 556 passed |
| `pnpm --filter @archipelago/api test:e2e`        | 0         | 34 files, 671 passed                                                                                                                                                                         |

## AC coverage

| AC   | Test                                                                                                                                                                                                    | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `week.spec.ts` (`mondayOf`, `timeZoneOfWeek`: before first, later entry, equal week); `week-calendar.spec.ts` `weekOf` over `WEEK_VECTORS`; `week-of.int-spec.ts` (second entry from the test, D-04-10) | yes     |
| AC-2 | `week-lock.spec.ts` (sorted, unique, `tx`, order, empty); `prisma-week-repository.int-spec.ts` creation, idempotence, concurrent first use, locks held, Monday CHECK                                    | yes     |
| AC-3 | `week-lock.spec.ts` (alone, among open, lowest after all locked); int "throws…", "names the finalized week… never reaches the caller step"                                                              | yes     |
| AC-4 | int "makes a FOR UPDATE of the week wait…" (`55P03`, then `WeekFinalizedError` after commit)                                                                                                            | yes     |
| AC-5 | int "waits for an uncommitted finalizer and then throws…"                                                                                                                                               | yes     |
| AC-6 | int Workspace isolation: three cases (one throws / other resolves, no lock on the other row, finalizing the other not blocked)                                                                          | yes     |
| AC-7 | `week.spec.ts` bad dates → `RangeError`; `week-lock.spec.ts` non-Monday before repo; `week-calendar.spec.ts` invalid date before `listOf`, no entry; `week-of.int-spec.ts` no entry                     | yes     |

Test repairs: of the seven hashes in `tests.md`, only `prisma-week-repository.int-spec.ts` differs. The file is untracked, so there is no diff against its TEST_FIRST version. I checked the change by the hash mismatch and by reading the lines `implementation.md` lists: `insertWeek` at l. 108–109 and l. 178, plus comments. These lines are setup only and every assertion is unchanged. The original setup could not pass with any correct implementation: another connection cannot see a row inserted by an uncommitted transaction. First-use creation is still proven by the idempotence and concurrency cases. This is a technical repair and is accepted.

## Findings

| #   | Severity     | Part        | File:line                                                    | Finding                                                                                                                                                                                                                                                          | Fix                                                                                                                                           |
| --- | ------------ | ----------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `weeks/weeks.module.ts:12`                                   | Plan #9 said to update the module comment. It still says "Timezone history per Workspace and "today" (… first slice)", and `implementation.md` reports "Deviations: None" (AGENTS.md §5, comments match behavior).                                               | Say the module also provides week rows, `weekOf` and the `assertOpen` lock                                                                    |
| F2  | non-blocking | Readability | `weeks/application/week-calendar.ts:16`                      | The class comment says "both calls run inside the caller's transaction", but the class now has three methods.                                                                                                                                                    | "every call"                                                                                                                                  |
| F3  | non-blocking | Test        | `weeks/infrastructure/prisma-week-repository.int-spec.ts:53` | `waitForBlockedBackend` polls `pg_locks WHERE NOT granted` across the whole cluster. Any unrelated waiter, for example on the dev database, satisfies it. The final `WeekFinalizedError` assertion still proves AC-5.                                            | Add `AND database = (SELECT oid FROM pg_database WHERE datname = current_database())` or filter on the `app.weeks` relation / `transactionid` |
| F4  | non-blocking | Consistency | `weeks/domain/errors.ts:2`                                   | `WeekFinalizedError` does not extend `Error`, but every other module's domain error does (`goals`, `projects`, `identity`). It has no stack, and `instanceof Error` handling treats it differently. The spec asked for a "plain class", so this is not a defect. | Optional: `extends Error`, keeping `code` and `weekStart`. Decide before US-04-04-api maps it                                                 |

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, new bullet after the payload-free transition bullet:
  > - A mutation of week-owned data calls `WeekLock.assertOpen(workspaceId, weekStarts, tx)` (`weeks` contract) once, for every week it touches (both weeks of a cross-week edit), before it locks or writes its own rows. Lock order: week rows first, ascending `week_start`, then the module's own rows. The call raises `WeekFinalizedError` (`weekStart` = lowest finalized week), which the caller maps to its own `409` (ADR-014, US-04-01-api).
- **P2** — `apps/api/docs/api-patterns.md` §4, edit the Week row in place, column "Delivered / still to come":
  > timezone history and "today": done (US-03-11-api); week rows, finalized state, `weekOf`, `assertOpen` lock: done (US-04-01-api, §1); mark finalized: EPIC-08
  > ADR-014 stays in the "implemented in part" table until EPIC-08 delivers the rest.
- **Module map** — `docs/architecture/module-map.md`, replace the `weeks` row:
  > | `weeks` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, week rows and the `assertOpen` lock; EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04 | ADR-014, ADR-017, D-03-03, D-04-08 |

## For the human

- No manual checks.
- Look at `weeks/infrastructure/prisma-week-repository.ts`: `INSERT … ON CONFLICT DO NOTHING`, then `SELECT … FOR SHARE` for each week, with no pre-read. The AC-5 and AC-4 tests prove it in both orders.
- **Follow-up, EPIC-08 (do not promote, it is internal to `weeks`):** a row created by a week's first use is not committed yet, so a bare `SELECT … FOR UPDATE` cannot see it. "Mark finalized" must first run `INSERT … ON CONFLICT DO NOTHING`, which waits for that insert, and only then take `FOR UPDATE`.
- The migration `20261208105928_add_weeks` is applied only to `archipelago_test`. Apply it to the dev database with `prisma migrate dev` after acceptance.
- FR-046 account deletion must delete `app.weeks` by `workspace_id`, because the FK is `RESTRICT` (ADR-014 Consequences).
- The flaky `verification-email-requested.handler.int-spec.ts` timeout (5 s, Mailpit) passed on the re-run. Watch it if it recurs.
