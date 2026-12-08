---
artifact_type: specification
story: US-04-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T10:44:29Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-08T10:43:59Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-01-api — Keep each week open or finalized under one lock

## Summary

`weeks` (ADR-014) gains the week row `(workspace_id, week_start)` with `finalized_at`, the contract operation "the week of a local date" and the contract operation "assert these weeks are open". The second creates missing rows, takes a shared row lock in ascending order inside the caller's transaction and raises `WeekFinalizedError` for a finalized week. No endpoint, no Finalize action. The first consumer is US-04-04-api (D-04-12 item 3).

## Acceptance criteria

- **AC-1** Given a Workspace with a timezone history and a local date `YYYY-MM-DD`, when `weekOf` is called, then it answers `{ weekStart, timeZone }`: `weekStart` is the Monday on or before the date, `timeZone` is that of the entry with the greatest `effective_from_week` ≤ `weekStart`; a week before the first entry takes the earliest entry's timezone; a later entry (from a later Monday) never changes an earlier week's answer. _(BR-018, D22, CON-AC-21, CON-AC-22, D-03-33, D-04-17, C1)_
- **AC-2** Given one or more Mondays and no finalized week, when `assertOpen` is called in a transaction, then it resolves; a missing row is created, every row is locked `FOR SHARE` in ascending `week_start` (duplicates removed, input order irrelevant), and the locks stay until the caller's transaction ends; two concurrent transactions that first use the same new week both resolve (no unique violation). _(ADR-014 → Finalized state and the lock, CON-AC-12, C3)_
- **AC-3** Given a week with `finalized_at` set, when `assertOpen` includes it (alone or with open weeks), then it throws `WeekFinalizedError` (`code = 'week_finalized'`, `weekStart` of the lowest finalized week) before the caller writes anything; the module maps no HTTP status. _(BR-015, CON-AC-17, CON-AC-12, C2)_
- **AC-4** Mutation first: given a transaction that called `assertOpen` for a week and holds its shared lock, when another connection requests `SELECT … FOR UPDATE` on that row, then it waits until the first transaction ends; an `assertOpen` started after the exclusive transaction set `finalized_at` and committed throws `WeekFinalizedError`. _(CON-AC-41, NFR-003, EPIC-04 §4 item 9, ADR-014 "neither side can slip", D-04-10)_
- **AC-5** Finalizer first: given an existing open week row and another connection that holds `FOR UPDATE` on it and has set `finalized_at` without committing, when `assertOpen` is called for that week, then the call is still pending while the finalizer is open and, once the finalizer commits, throws `WeekFinalizedError` (it never resolves on the pre-commit value). _(CON-AC-41, NFR-003, EPIC-04 §4 item 9, ADR-014 "neither side can slip", D-04-10)_
- **AC-6** Given two Workspaces with the same `week_start`, one finalized, when each asserts that week open, then the finalized one throws and the other resolves; no query reads or locks a row of another Workspace. _(NFR-002, ADR-011)_
- **AC-7** Given invalid input, then it fails as a programming or invariant error, not a domain error: a `weekStart` that is not a valid `YYYY-MM-DD` Monday (`assertOpen`) or a date that is not a valid `YYYY-MM-DD` (`weekOf`) throws before any query; a Workspace with no timezone entry makes `weekOf` throw (surfaces as `500`, like `today`). _(C1, D-04-17)_

## Out of scope

- Any HTTP endpoint and the reads of today, the current week or a date's week (US-04-02-api, D-04-08).
- "Mark a week finalized" and the Finalize workflow (EPIC-08); `finalized_at` is set only by tests (D-04-10).
- A second timezone-history entry written by the product (EPIC-09); tests write it (D-04-10). The boundary rule after a timezone change (D-04-14) stays with EPIC-09.
- Whether Create accepts a date before registration, the `409` code of "Week finalized" and any Contribution code (US-04-04-api).
- BR-013 "Today" and "not in the future" (US-04-02-api, US-04-04-api); `todayOf` and `startHistory` are unchanged.
- Removal of week rows on account deletion (FR-046, ADR-014 Consequences): no deletion flow exists; its story handles `app.weeks` by `workspace_id`.
- Promotions (api-patterns §4 Week row, lock-order rule in pattern 01, module map `weeks` row): at HUMAN_ACCEPTANCE (R11).

## Design — api

### Contract

Published from `weeks/contracts/index.ts` (only these may be imported by other modules). Both take the caller's `tx` (pattern 01); `workspaceId` comes from the caller (R7). Calendar dates and Mondays are `YYYY-MM-DD` strings, timezones IANA names; no `Temporal` type crosses the boundary (ADR-017).

| Operation    | Signature                                                                                    | Notes                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `weekOf`     | `WeekCalendar.weekOf(workspaceId: string, date: string, tx): Promise<WeekRef>`               | `WeekRef = { weekStart: string; timeZone: string }`; added to the existing service        |
| `assertOpen` | `WeekLock.assertOpen(workspaceId: string, weekStarts: readonly string[], tx): Promise<void>` | new service `WeekLock`; empty list is a no-op; call once per mutation before its own rows |

Contract exports: `WeekCalendar`, `WeekLock`, `WeekFinalizedError`, type `WeekRef`. Two services because `WeekCalendar` needs only the history (its constructor stays `(clock, history)`, existing specs stay valid) and `WeekLock` needs only the week repository.

### Domain (`weeks/domain/`)

| Item                                         | Content                                                                                                                                                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mondayOf(date): string` (`week.ts`)         | Monday on or before the date, calendar arithmetic, timezone-independent (R1); invalid date → `RangeError`                                                                                                |
| `timeZoneOfWeek(history, weekStart): string` | greatest `effectiveFromWeek` ≤ `weekStart`, else the earliest entry's zone (D-04-17); empty history → `Error('weeks: no timezone entry for the week')`; separate from `todayOf` (instant-based, D-03-33) |
| `assertMonday(weekStart)` (`week.ts`)        | valid `YYYY-MM-DD` whose `mondayOf` is itself, else `RangeError`                                                                                                                                         |
| `WeekFinalizedError` (`errors.ts`)           | plain class, `readonly code = 'week_finalized'`, `readonly weekStart: string` (ADR-008); no NestJS or HTTP import                                                                                        |

`temporal-polyfill` stays in `week.ts` only (ADR-017; oxlint boundary). Existing `weekContaining`, `todayOf` unchanged.

### Application and infrastructure

| File                                       | Role                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `application/week-calendar.ts`             | add `weekOf`: `mondayOf(date)`, `history.listOf`, `timeZoneOfWeek`; returns `WeekRef`                                                                                                                                                                                                                                                                                           |
| `application/week-repository.ts`           | abstract `WeekRepository.lockShared(workspaceId, weekStarts: string[], tx): Promise<{ weekStart: string; finalized: boolean }[]>` — input already sorted and unique; output in the same order                                                                                                                                                                                   |
| `application/week-lock.ts`                 | `WeekLock(repo)`: validate each Monday (`assertMonday`), dedupe, sort ascending, `lockShared`, then throw `WeekFinalizedError` for the lowest finalized week; locks all weeks first, so the order never depends on data                                                                                                                                                         |
| `infrastructure/prisma-week-repository.ts` | per week, sequentially in the given order, raw SQL in `tx` (pattern 06): `INSERT INTO app.weeks (workspace_id, week_start) VALUES (…::uuid, …::date) ON CONFLICT (workspace_id, week_start) DO NOTHING`, then `SELECT finalized_at IS NOT NULL AS finalized FROM app.weeks WHERE workspace_id = … AND week_start = …::date FOR SHARE`; no row back → `Error` (invariant breach) |
| `weeks.module.ts`                          | provide `WeekRepository` (`PrismaWeekRepository`) and `provide(WeekLock, [WeekRepository])`; export `WeekLock` besides `WeekCalendar`                                                                                                                                                                                                                                           |

Under `READ COMMITTED` a second concurrent `INSERT … ON CONFLICT DO NOTHING` waits for the first transaction, then the `SELECT` sees the committed row; a `FOR SHARE` that meets a row locked `FOR UPDATE` waits and then re-reads the committed version, so `finalized` is never taken from a value read before the lock (AC-5) — no unlocked pre-read of `finalized_at` anywhere; two first uses of one new week serialize briefly (accepted, C3). No retry, no isolation change (pattern 01). Lock order rule (promoted later): week rows first, ascending `week_start`, then the caller's own rows.

### Persistence

New model in the `app` schema, owned by `weeks`, `@@map("weeks")`, name `WeekRecord` (like `WorkspaceTimeZoneRecord`):

| Column         | Type / constraint                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `id`           | `uuid` PK `uuidv7()` (ADR-005)                                                                             |
| `workspace_id` | `uuid NOT NULL` FK `app.workspaces` `ON DELETE RESTRICT` (ADR-011)                                         |
| `week_start`   | `date NOT NULL`, `CHECK (extract(isodow FROM week_start) = 1)` in the migration; raw SQL only (pattern 06) |
| `finalized_at` | `timestamptz(3)` null (open while null); never written by module code in this story                        |

Unique `(workspace_id, week_start)` is the conflict target and the lookup index. `Workspace` gains the back-relation `weeks WeekRecord[]` (as `timeZones` for `WorkspaceTimeZoneRecord`, pattern 06). Generated migration `add_weeks` plus the hand-added Monday CHECK, as in `20261204105503_add_weeks_workspace_time_zones`; no backfill (rows are created on first use). Regenerate the Prisma client.

### Errors

| Failure                         | Type                                    | Status                                                           |
| ------------------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| A touched week is finalized     | `WeekFinalizedError` (`week_finalized`) | none; caller maps to its `409`                                   |
| Invalid date or non-Monday      | `RangeError`                            | programming error; if unhandled, `500` through the global filter |
| No timezone entry / row missing | `Error`                                 | `500` through the global filter                                  |

### Authorization

None here: no endpoint, no resource read by ID. The caller resolves `workspaceId` (R7). Isolation: `workspace_id` is in every query and in the unique key (AC-6, NFR-002); ADR-011's "other Workspace → 403" test does not apply (R8).

### Side effects, shared vectors, logging

No outbox event, no email, no validation vectors (no DTO). The module logs nothing.

### Tests (for plan and TEST_FIRST)

- **Unit** (`*.spec.ts`, no DB; reuse `WEEK_VECTORS`, ADR-017 Tests): `mondayOf` (Monday, Sunday, year boundary, leap day); `timeZoneOfWeek` (one entry, two entries both directions, week before the first entry, a later entry leaves an earlier week unchanged); `WeekCalendar.weekOf` with a fake history, across Kyiv spring and autumn change, a zone west and east of UTC, `UTC`, a non-hour offset — these prove `weekStart` and `timeZone` do not depend on the zone's offset or DST (R1); instant handling (ADR-017 → Tests) stays proven by the existing `week.spec.ts`; `WeekLock` with a fake repository (sorted and deduplicated call, empty no-op, non-Monday rejected before the repository, lowest finalized week reported). AC-1, 2, 3, 7.
- **Integration** (`*.int-spec.ts`, DB): creation on first use and idempotent second call; two concurrent transactions on one new week both resolve; finalized (`finalized_at` set by the test) → `WeekFinalizedError` with nothing written by the caller's step; a second connection `FOR UPDATE` waits for the mutation's commit (precedent `prisma-project-repository.find-for-share.int-spec.ts`), then a later `assertOpen` throws (AC-4); reverse order (AC-5): a second connection `BEGIN`, `SELECT … FOR UPDATE`, `UPDATE … SET finalized_at`, then `assertOpen` is started without awaiting, shown pending before the finalizer's `COMMIT` by polling until a backend waits on that lock (`pg_locks.granted = false`) while the promise is unsettled, and rejects with `WeekFinalizedError` after it; two Workspaces with the same `week_start` (AC-6); a second timezone entry written by the test does not move a past week (D-04-10). AC-2 to AC-6.
- **Fixtures:** `cleanIdentity()` (`test/support/identity-fixtures.ts`) deletes `app.weeks` before `workspaces` (guarded by `tableExists`), else FK `RESTRICT` breaks cleanup.

## Open points

- A finalized week does not stop locking the remaining weeks first; this costs nothing and keeps the order data-independent. Callers needing the offending week read `error.weekStart`.

## Feedback addressed

- F1 (blocking): new AC-5 (finalizer first → pending, then `WeekFinalizedError` after commit), its int test, the lock note under Application; isolation and invalid input renumbered AC-6, AC-7.
- F2: open point on merging the services dropped.
- F3: Tests → Unit says what the zone vectors prove; ADR-017 → Tests met by `week.spec.ts`.
- F4: `RangeError` row → `500` through the global filter if unhandled.
- F5: `Workspace` back-relation `weeks WeekRecord[]` listed.
- F6: `assertOpen` in the Contract table; "an `assertOpen`" in AC-4.
