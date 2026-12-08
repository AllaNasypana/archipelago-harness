---
artifact_type: implementation_report
story: US-04-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:01:11Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/tests.md, version: 1 }
---

# US-04-01-api — Implementation

Paths under `apps/api/`; `weeks/` = `src/modules/weeks/`.

## Changes

| File                                                    | Change                                                                                                                                       | AC      |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `weeks/domain/week.ts`                                  | `mondayOf` (strict `YYYY-MM-DD`, `overflow: 'reject'`), `assertMonday`, `timeZoneOfWeek` replace stubs                                       | AC-1, 7 |
| `weeks/application/week-calendar.ts`                    | `weekOf` implemented                                                                                                                         | AC-1, 7 |
| `weeks/application/week-lock.ts`                        | `assertOpen`: validate, dedupe, sort, empty no-op, `lockShared`, throw lowest finalized after all are locked                                 | AC-2, 3 |
| `weeks/infrastructure/prisma-week-repository.ts`        | per week ascending: `INSERT … ON CONFLICT DO NOTHING`, `SELECT … FOR SHARE`; no pre-read; row missing → `Error`                              | AC-2–6  |
| `prisma/schema.prisma`                                  | `WeekRecord` (`@@map("weeks")`), `Workspace.weeks`                                                                                           | AC-2, 6 |
| `prisma/migrations/20261208105928_add_weeks/`           | generated `--create-only`, plus Monday CHECK `weeks_week_start_monday_check`; additive, no backfill; applied to `archipelago_test` only      | AC-2    |
| Prisma client                                           | regenerated (`prisma:generate`)                                                                                                              | —       |

`errors.ts`, `week-repository.ts`, `weeks.module.ts`, `contracts/index.ts` and both fixtures were already final from TEST_FIRST; unchanged.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/api test`: exit 0, 103 files, 2147 passed (was 59 failed).
- `test:int src/modules/weeks`: exit 0, 26 passed (16 failed before). Full `test:int`: 58 files, 556 passed.
- `test:e2e`: exit 0, 34 files, 671 passed.
- `lint` (oxlint): clean. `typecheck`: clean. `prettier --check` on `weeks/` and `test/support/`: clean.
- No stub remains in `weeks/` (grep `not implemented`, `Stub`).
- Not run: `pnpm build`, dev-database migration (the human applies it after acceptance).

## Test repairs

| Test file                                                    | What changed                                                                                                                                                                      | Why it is technical |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `weeks/infrastructure/prisma-week-repository.int-spec.ts`    | In "keeps the locks until the caller transaction ends (AC-2)" and "makes a FOR UPDATE … wait (AC-4)": `insertWeek(workspaceId, …)` added at the start for the weeks the test locks. | Setup. Both tests used a new week; a row inserted inside the uncommitted transaction is invisible to the second connection, so its `FOR UPDATE` matched 0 rows and returned instead of waiting (`55P03`). Pre-inserting the open row makes the lock observable. Assertions, cases and expectations are unchanged. |

## Notes for review

- Consequence of the repair, for EPIC-08: on a week's first use the row is uncommitted, so a finalizer's bare `SELECT … FOR UPDATE` would see no row. A finalizer must itself `INSERT … ON CONFLICT DO NOTHING` first (this waits for the uncommitted insert, then the `FOR UPDATE` serializes). Worth noting in the promoted lock-order rule; no story code is affected.
- AC-5 relies on `FOR SHARE` re-reading the committed row after a finalizer's `FOR UPDATE`; the pending-poll helper in the test (`pg_locks`, any ungranted lock) is serial-run only.
- `mondayOf` rejects anything but exactly `YYYY-MM-DD` (Temporal alone also accepts other ISO forms).
- The test-database migration was applied by the test run; the migration file was not redone.
