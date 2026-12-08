---
artifact_type: test_report
story: US-04-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T12:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/plan.md, version: 1 }
---

# US-04-01-api — Tests

Paths under `apps/api/`; `weeks/` = `src/modules/weeks/`.

## Tests

| AC      | Test file                                         | Test name (summary)                                                                                                                                                              | Level           |
| ------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| AC-1, 7 | `weeks/domain/week.spec.ts`                       | `mondayOf` (Monday, Sunday, year boundary, leap day, bad dates → `RangeError`); `assertMonday`; `timeZoneOfWeek` (one/two entries both ways, before first, later entry, empty)   | unit, `update`  |
| AC-1, 7 | `weeks/application/week-calendar.spec.ts`         | `WeekCalendar.weekOf` over `WEEK_VECTORS`, clock-independent, Workspace and `tx` passed, later entry, before first entry, invalid date before `listOf`, no entry               | unit, `update`  |
| AC-2, 3, 7 | `weeks/application/week-lock.spec.ts`          | `WeekLock`: sorted unique call with `tx`, order irrelevant, empty no-op, none finalized, finalized alone/among open, lowest finalized after all locked, non-Monday before repo | unit            |
| AC-2    | `weeks/infrastructure/prisma-week-repository.int-spec.ts` | row created and idempotent; several weeks; empty list; concurrent first use; locks held to the end of the transaction; Monday CHECK (`23514`)                          | int             |
| AC-3    | same                                              | finalized → `WeekFinalizedError`; lowest/named week among open; caller step not reached                                                                                          | int             |
| AC-4    | same                                              | `FOR UPDATE` fails `55P03` while the mutation holds the lock; later `assertOpen` throws after finalization commits                                                               | int             |
| AC-5    | same                                              | finalizer holds `FOR UPDATE` + uncommitted `finalized_at`; `assertOpen` pending (`pg_locks.granted = false`, unsettled) then rejects after `COMMIT`                              | int             |
| AC-6    | same                                              | same `week_start` in two Workspaces: one throws, other resolves, row counts; no lock on the other Workspace's row; finalizing the other is not blocked                           | int             |
| AC-1, 7 | `weeks/infrastructure/week-of.int-spec.ts`        | stored entry answers; a second entry written by the test (D-04-10) does not move a past week; no entry → throws                                                                  | int             |
| setup   | `test/support/identity-fixtures.ts`               | `cleanIdentity()` deletes `app.weeks` by `workspace_id` before workspaces, guarded by `tableExists('weeks')`                                                                     | fixture, `update` |
| setup   | `test/support/week-fixtures.ts`                   | new: `insertWeek`, `finalizeWeek`, `weekRowsOf`                                                                                                                                  | fixture         |

No e2e file (no HTTP endpoint, plan). No manual checks. No validation vectors (no DTO). Existing cases in `week.spec.ts`, `week-calendar.spec.ts` unchanged.

## Stubs

| File                                                | Stub                                                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `weeks/domain/week.ts`                              | `mondayOf`, `assertMonday`, `timeZoneOfWeek` throw `not implemented`                                  |
| `weeks/domain/errors.ts`                            | `WeekFinalizedError` (final, plain; may stay as is)                                                   |
| `weeks/application/week-repository.ts`              | abstract `WeekRepository.lockShared` (final signature)                                                |
| `weeks/application/week-lock.ts`                    | `WeekLock.assertOpen` rejects `not implemented`                                                       |
| `weeks/application/week-calendar.ts`                | `WeekRef`, `weekOf` rejects `not implemented`                                                         |
| `weeks/infrastructure/prisma-week-repository.ts`    | `lockShared` rejects `not implemented`                                                                |
| `weeks/weeks.module.ts`, `weeks/contracts/index.ts` | `WeekRepository` and `WeekLock` providers, `WeekLock` export; contract re-exports (final wiring)      |

Not stubbed: Prisma model, migration `add_weeks`, Prisma client (IMPLEMENTATION, plan #6, #7, #13).

## Red run

- `pnpm test` (api): exit 1; 59 failed (all new unit cases), 2088 passed (no existing test changed); typecheck, oxlint and prettier clean.
  - `mondayOf`, `assertMonday`, `timeZoneOfWeek`, `weekOf`, `WeekLock` cases: `not implemented` (or wrong error type/message against the stub).
- `pnpm test:int src/modules/weeks`: exit 1; 16 failed, 10 passed (the existing weeks specs).
  - `prisma-week-repository.int-spec.ts` (13): `not implemented` stub, or `relation "app.weeks" does not exist` (fixtures, CHECK test, AC-3, AC-5, AC-6).
  - `week-of.int-spec.ts` (3): `weekOf` stub `not implemented`.
- Both runs fail for missing behavior, not for import or setup errors. The AC-5 test cannot reach its pending assertion until the table and adapter exist; its polling helper (`pg_locks`, any ungranted lock, files run serially) is the part to review once green.

## Green on entry

None.

## Test file hashes

| Test file                                                       | SHA-256                                                            |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/modules/weeks/domain/week.spec.ts`                | d44764038320e452a97003424a4d7d8f3d1fb536d1465fb22c68fcfd05b64e8f |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts`  | c18d4db48ddfe0fbae801e343af4b1c875e87ad17be9b2da38b3d9d3b1c2a4e0 |
| `apps/api/src/modules/weeks/application/week-lock.spec.ts`      | da20a2e9abc45b4c0368c14c7bd53f790db0952867553b7ab07ec898685abf69 |
| `apps/api/src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` | dec33ee06be8c8a28069e6c43e06a1c4a60c6d3fb6b070d692ccbf31e3837d81 |
| `apps/api/src/modules/weeks/infrastructure/week-of.int-spec.ts` | dbf89043f2011e3db8ebd45800ba66030f15f3d3bf34cf32e8565d1613402222 |
| `apps/api/test/support/week-fixtures.ts`                        | 94f2af4a3a394ad3ab362e58da6977e87752c73dd6c51aa48ad2681c15762948 |
| `apps/api/test/support/identity-fixtures.ts`                    | 8118e4621046ca9fbed7c381b498a14eae8100136640e13bdb74e11453a39477 |
