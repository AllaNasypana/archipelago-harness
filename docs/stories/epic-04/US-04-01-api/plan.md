---
artifact_type: implementation_plan
story: US-04-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/spec-review.md, version: 2 }
---

# US-04-01-api — Plan

Paths below are under `apps/api/` and `src/modules/weeks/` is shortened to `weeks/`.

## Approach

Extend `weeks` in place; no new module, library or endpoint. Pure rules go to `domain/week.ts` and `domain/errors.ts`. `WeekCalendar` gains `weekOf`. A new `WeekLock` service validates, dedupes and sorts Mondays and calls a new `WeekRepository` port. Its Prisma adapter runs per week, ascending, in the caller's `tx`: `INSERT … ON CONFLICT DO NOTHING`, then `SELECT … FOR SHARE`. `WeekLock` throws for the lowest finalized week after all rows are locked. A new table `app.weeks` gets a hand-added Monday CHECK, as in the precedent migration. Two services keep the `WeekCalendar` constructor and its specs valid (spec → Contract).

## Changes

| #   | File                                                    | What and why                                                                                                                                                                                                                                                               | AC         |
| --- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | modify `weeks/domain/week.ts`                           | Add `mondayOf(date: string): string`, `assertMonday(weekStart: string): void` (both `RangeError` on bad input), `timeZoneOfWeek(history: readonly TimeZoneEntry[], weekStart: string): string` (F7: next to `todayOf`; string order, no Temporal; empty history → `Error`) | AC-1, 7    |
| 2   | create `weeks/domain/errors.ts`                         | `class WeekFinalizedError { readonly code = 'week_finalized'; constructor(readonly weekStart: string) }`, plain (ADR-008)                                                                                                                                                  | AC-3       |
| 3   | create `weeks/application/week-repository.ts`           | `abstract class WeekRepository { lockShared(workspaceId: string, weekStarts: string[], tx: TransactionContext): Promise<{ weekStart: string; finalized: boolean }[]> }`; input sorted, unique; output same order                                                           | AC-2–6     |
| 4   | modify `weeks/application/week-calendar.ts`             | Add `weekOf(workspaceId: string, date: string, tx: TransactionContext): Promise<WeekRef>` and `interface WeekRef { weekStart: string; timeZone: string }`; constructor unchanged                                                                                           | AC-1, 7    |
| 5   | create `weeks/application/week-lock.ts`                 | `class WeekLock { constructor(repo: WeekRepository); assertOpen(workspaceId: string, weekStarts: readonly string[], tx: TransactionContext): Promise<void> }`: assertMonday, dedupe, sort, empty → return, `lockShared`, throw lowest finalized                            | AC-2, 3, 7 |
| 6   | modify `prisma/schema.prisma`                           | Model `WeekRecord` (`@@map("weeks")`, uuidv7 id, `workspaceId`, `weekStart @db.Date`, `finalizedAt? @db.Timestamptz(3)`, unique `[workspaceId, weekStart]`, `Restrict`); `weeks WeekRecord[]` on `Workspace`; `///` note as `WorkspaceTimeZoneRecord`                      | AC-2, 6    |
| 7   | create `prisma/migrations/<ts>_add_weeks/`              | `prisma migrate dev --create-only --name add_weeks`, then add the CHECK `extract(isodow FROM "week_start") = 1`; no backfill                                                                                                                                               | AC-2       |
| 8   | create `weeks/infrastructure/prisma-week-repository.ts` | `PrismaWeekRepository extends WeekRepository`; sequential raw SQL in `prismaClientOf(tx)`, the spec's pair; no row back → `Error`; no pre-read of `finalized_at` (AC-5); no logs                                                                                           | AC-2–6     |
| 9   | modify `weeks/weeks.module.ts`                          | Provide `WeekRepository` (Prisma adapter) and `provide(WeekLock, [WeekRepository])`; export `WeekLock`; update the comment                                                                                                                                                 | AC-2       |
| 10  | modify `weeks/contracts/index.ts`                       | Re-export `WeekLock`, `WeekFinalizedError`, `type WeekRef`                                                                                                                                                                                                                 | AC-2, 3    |
| 11  | modify `test/support/identity-fixtures.ts`              | `cleanIdentity()` deletes `app.weeks` by `workspace_id` before `workspaces`, guarded by `tableExists('weeks')` (setup only)                                                                                                                                                | cleanup    |
| 12  | create `test/support/week-fixtures.ts`                  | `insertWeek(workspaceId, weekStart, finalized?)`, `weekRowsOf(workspaceId)` (`to_char`), `finalizeWeek(workspaceId, weekStart)`; raw SQL via `db()`                                                                                                                        | AC-3–6     |
| 13  | regenerate Prisma client                                | `pnpm --filter @archipelago/api prisma:generate`; never edited by hand                                                                                                                                                                                                     | —          |

Order: 1–10, 13 after 6–7; 11–12 are test support (TEST_FIRST).

## Impact

- `WeekCalendar` consumers (`goals` `GetGoal`, `workflows/registration`) unchanged: a new method only. `WeekLock` is exported for US-04-04-api.
- Existing tests: no expectation changes; `week.spec.ts` and `week-calendar.spec.ts` only gain cases. A test that builds `WeeksModule` needs the `weeks` table, which `globalSetup` migrates.
- Without #11, FK `RESTRICT` blocks workspace cleanup in every int and e2e test.
- Unchanged: `todayOf` (instant-based, D-03-33), `startHistory`, `workspace_time_zones`.
- oxlint: one folder level per layer, no import of another module, `temporal-polyfill` only in `domain/week.ts`.
- Promotions at HUMAN_ACCEPTANCE, not here: api-patterns §4 Week row, lock-order rule in pattern 01, module map row.

## Patterns

| §      | Topic                | How the plan follows it (Changes #)                                                                                                                                     |
| ------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §1     | Unit of Work         | Both calls take the caller's `tx`; no `run`, no retry, `READ COMMITTED`; week rows locked before the caller's rows: #3, #5, #8                                          |
| §3     | Test levels          | Unit tests without DB for domain, `WeekCalendar`, `WeekLock` (fake repo); int tests for adapter and races; no e2e (no HTTP): matrix                                     |
| §4     | Conventions          | ADR-005 uuidv7 #6; ADR-006 date as raw string #8; ADR-008 plain error #2; ADR-011 `workspace_id` in key and queries #6, #8; ADR-017 Temporal #1                         |
| §6     | Persistence, logging | `WeekRecord` + `@@map`; `week_start` only by raw SQL (`::date`, `to_char`); Monday CHECK; `RESTRICT`; no log calls: #6, #7, #8                                          |
| §8     | Workspace scoping    | The caller passes `workspaceId`; AC-6 proven with two Workspaces; "other Workspace → 403" does not apply (R8): #5, #8                                                   |
| common | helpers              | Searched `src/common/` and the module: no week-row or lock helper; reuse `provide()`, `prismaClientOf`; `FOR SHARE` idiom of `prisma-project-repository.ts:189`: #8, #9 |

## Migration (api `app`)

- `add_weeks`: `CREATE TABLE app.weeks`, unique `(workspace_id, week_start)`, FK `RESTRICT`, Monday CHECK. Additive, no data effect, not destructive.
- Locally: `pnpm --filter @archipelago/api exec prisma migrate dev`, then `prisma:generate`. `archipelago_test` is migrated by `globalSetup`.

## Decisions

- No new library: `temporal-polyfill` 1.0.9 is present; only `week.ts` uses it (ADR-017).
- Two services (`WeekCalendar`, `WeekLock`): smaller constructors, existing specs stay valid.
- Lock: insert-on-conflict then `FOR SHARE`, per week ascending, no pre-read (C3, ADR-014); `FOR SHARE` re-reads the committed row after a finalizer's `FOR UPDATE` (AC-5). No ADR needed.
- Int wiring: `Test.createTestingModule({ imports: [ConfigModule.forRoot(), WeeksModule] })` as in `prisma-time-zone-history-repository.int-spec.ts`; no new test module (one use).
- AC-5 proof: a second connection (`db().connect()`) does `BEGIN`, `FOR UPDATE`, `UPDATE … SET finalized_at`; `assertOpen` starts un-awaited in `unitOfWork.run`; poll `pg_locks` until a backend waits (`granted = false`) with the promise unsettled; then `COMMIT`. Use a `lock_timeout` and a test timeout so a failure cannot hang.

## AC → test matrix

| AC         | Level | Test file                                                          | Cases                                                                                                                                                                                                                                                                                      |
| ---------- | ----- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1, 7    | unit  | `weeks/domain/week.spec.ts` (extend)                               | `mondayOf`: Monday, Sunday, year boundary, `2024-02-29`; bad `2026-02-30`, `2026-13-01`, `x`, empty → `RangeError`; `assertMonday` Tuesday; `timeZoneOfWeek`: one entry, two entries east and west, before first, later entry leaves earlier week, equal week, empty → `Error`             |
| AC-1, 7    | unit  | `weeks/application/week-calendar.spec.ts` (extend)                 | `weekOf` over `WEEK_VECTORS` (New York, Tokyo, Kyiv spring/autumn, UTC, Kathmandu): Monday and zone independent of offset/DST; `tx` passed to `listOf`; before first entry; invalid date throws before `listOf`; no entry throws                                                           |
| AC-2, 3, 7 | unit  | `weeks/application/week-lock.spec.ts` (create)                     | fake repo: sorted, deduplicated call with `tx`; input order irrelevant; empty → repo not called; non-Monday and bad format rejected first; none finalized resolves; finalized alone or among open → error (`code`, `weekStart`); two finalized → lowest; all weeks locked before the throw |
| AC-2       | int   | `weeks/infrastructure/prisma-week-repository.int-spec.ts` (create) | row created on first use; second call idempotent; several weeks ascending; duplicates collapse; two concurrent transactions on one new week both resolve; Monday CHECK rejects a non-Monday raw insert                                                                                     |
| AC-3       | int   | same                                                               | `finalized_at` set by the test → `WeekFinalizedError`; names the finalized week among open ones; the caller's step after the call is not reached                                                                                                                                           |
| AC-4       | int   | same                                                               | tx holds the shared lock → other connection `FOR UPDATE` fails `55P03` under `lock_timeout`, succeeds after commit; after finalization commits, a new `assertOpen` throws                                                                                                                  |
| AC-5       | int   | same                                                               | open row; second connection `FOR UPDATE` + `SET finalized_at`; `assertOpen` pending (`pg_locks.granted = false`, promise unsettled); after `COMMIT` rejects with `WeekFinalizedError`                                                                                                      |
| AC-6       | int   | same                                                               | two Workspaces, same `week_start`, one finalized → one throws, other resolves; row counts per Workspace; one Workspace's lock does not block `FOR UPDATE` on the other's row                                                                                                               |
| AC-1, 7    | int   | `weeks/infrastructure/week-of.int-spec.ts` (create)                | `createUserWithWorkspace()`: a second entry written by the test (D-04-10) does not move a past week; `{ withTimeZone: false }` → `weekOf` throws                                                                                                                                           |

No e2e file: there is no HTTP endpoint (R8). Fixtures #11 and #12 are written by TEST_FIRST.

## Checks

- `pnpm --filter @archipelago/api prisma:generate`, then `pnpm --filter @archipelago/api test:int` alone (pattern 03).
- `pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api`; oxlint passes the `weeks` boundary rules.
- `pnpm --filter @archipelago/api test:e2e` once: the new table and `cleanIdentity()` break nothing.
- The migration file contains the Monday CHECK; no generated file is hand-edited.
