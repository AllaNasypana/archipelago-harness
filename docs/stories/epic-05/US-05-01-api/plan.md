---
artifact_type: implementation_plan
story: US-05-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T11:28:50Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec-review.md, version: 2 }
---

# US-05-01-api — Plan

## Approach

One domain function `weekOfInstant` in `weeks/domain/week.ts` reuses the owner search of `todayOf`
(extracted to a private `ownerOf`), so "today" and "the week of an instant" can never disagree
(D-05-07). `WeekCalendar.weeksOfInstants` reads the history once and maps that function over the
instants. The Finalized answer is not new code: callers pass the returned Mondays to the existing
`WeekStatus.finalizedOf` (spec AC-5, Out of scope). No endpoint, table, migration, module wiring
or export change: `WeekCalendar` and `WeekRef` are already in `weeks/contracts/index.ts`.

## Changes

| #   | File (create / modify)                                           | What and why                                                                                                                                                                                                                                                                                                                                                                                                                              | AC         |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | modify `apps/api/src/modules/weeks/domain/week.ts`               | Extract the loop of `todayOf` into private `ownerOf(history: readonly TimeZoneEntry[], instant: Date): { entry: TimeZoneEntry; start: bigint }`; throws `NO_ENTRY` when none. `todayOf` calls it, same behavior. Add exported `weekOfInstant(history: readonly TimeZoneEntry[], instant: Date): { weekStart: string; timeZone: string }` = `{ weekStart: weekContaining(instant, owner.entry.timeZone), timeZone: owner.entry.timeZone }` | AC-1, 2, 4 |
| 2   | modify `apps/api/src/modules/weeks/application/week-calendar.ts` | Add `weeksOfInstants(workspaceId: string, instants: readonly Date[], tx: TransactionContext): Promise<WeekRef[]>`: empty list returns `[]` without `listOf`; else one `history.listOf(workspaceId, tx)`, then `instants.map` over `weekOfInstant` (input order, duplicates kept). Import `weekOfInstant`; the doc comment says it differs from `weekOf` only in the gap (D-05-07) and throws as `today`                                   | AC-2, 3, 6 |

Not changed: `weeks.module.ts`, `contracts/index.ts`, `week-status.ts`, `week-repository.ts`,
Prisma schema, OpenAPI, `packages/api-client`, `.oxlintrc.json`, `docs/architecture/module-map.md`
(the module-map line on the `weeks` contract is promoted at HUMAN_ACCEPTANCE, not by this plan).

Test files (written by TEST_FIRST, listed in the matrix): `week.spec.ts` (modify),
`week-calendar.spec.ts` (modify), `weeks/infrastructure/week-of-instant.int-spec.ts` (create).
No new helper in `test/support/`: `insertWeek`, `finalizeWeek`, `weekRowsOf`, `WEEK_VECTORS`,
`createUserWithWorkspace` and `FakeClock` cover it; the second history row is a raw `INSERT`
inline in the int test, as `week-of.int-spec.ts` does (a second use does not exist yet).

## Impact

- Existing tests stay green unchanged: `todayOf with one entry`, `todayOf with two entries`,
  `todayOf without an owning entry` (refactor keeps behavior and the `NO_ENTRY` message); the
  `WeekCalendar.today` and `currentWeek` describes. No existing test expectation changes, so no
  `update` row.
- `todayOf` is called by `today`, `currentWeek` (and through them `get-today`, goals, contributions):
  behavior must not change; this is the only regression risk, covered by the existing specs plus
  the equivalence test.
- Readers (not in this story): US-05-02-api composes `weeksOfInstants` then the `WeekLock`;
  US-05-04-api composes it with `finalizedOf`, each inside its own transaction.
- Spec F6/F7 notes (answered in the matrix): AC-5 int asserts the same `WeekRef` before and after
  `finalizeWeek`; the equivalence runs over `WEEK_VECTORS` and the east/west instants.
- Spec open point on `ownerOf`: it returns the entry with its `start` (one `startOf` call per entry,
  as `todayOf` does today).
- EPIC-09 note (spec Open points): no change here.

## Patterns

| §   | Topic                    | How the plan follows it (Changes #)                                                                                                                                                       |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Unit of Work             | `weeksOfInstants` takes the caller's `TransactionContext` and opens none; the int test reads inside `unitOfWork.run`: #2                                                                  |
| 3   | Tests                    | domain/app tests are `*.spec.ts` (no DB); the DB check is `*.int-spec.ts` next to the code; `createUserWithWorkspace()` gives the UTC entry; test data cleaned by `cleanIdentity`: matrix |
| 4   | Conventions: ADR-006/017 | `Date` in, `YYYY-MM-DD` and IANA name out; `Temporal` stays in `domain/week.ts` (only file importing it, `.oxlintrc.json` unchanged): #1, #2                                              |
| 4   | Conventions: ADR-011/014 | `weeks` takes `workspaceId` from the caller, never from a request; depends on no other module: #2                                                                                         |
| —   | Module map / layers      | domain rule in `domain/`, orchestration in `application/`; no `infrastructure/` or `presentation/` file; no import `AGENTS.md` forbids: #1, #2                                            |

Searched for repetition: the owner search exists once (`todayOf`), extracted instead of copied; no
helper for "week of an instant" exists in `src/common/` or the module; `WeekRef` is reused.
Topics 2, 5–10 (config, outbox, persistence naming, HTTP, auth, throttling, lists) do not bind a
Changes row: no env var, side effect, model, endpoint or list.

## Migration

None: no Prisma change, no schema migration, no data effect.

## Decisions

- No library, pattern or ADR is introduced. `finalizedOf` is reused rather than adding a combined
  "week and finalized" read (spec Out of scope): one query shape, callers already hold the
  transaction.
- The unit tests iterate fixed vectors instead of adding a property-test library (spec review F7).
- An invalid `Date` is not validated (spec Request DTO): the caller passes its own `Clock` values.

## AC → test matrix

| AC   | Test level  | Test file                                                             | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---- | ----------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | unit        | apps/api/src/modules/weeks/domain/week.spec.ts                        | `describe('weekOfInstant …')`: `it.each(WEEK_VECTORS)` one entry gives `{ weekStart: monday, timeZone }`; Monday 00:00 local → that Monday; 1 ms before → previous Monday (UTC, west, east, non-hour offset, Kyiv spring and autumn weeks); equivalence `weekOfInstant(h, i).weekStart === mondayOf(todayOf(h, i))` over `WEEK_VECTORS` and the five AC-4 instants (F7)                                                                                                                                                                                   |
| 2    | unit        | apps/api/src/modules/weeks/domain/week.spec.ts                        | instant before the first entry throws `NO_ENTRY`, no fallback to the earliest entry; empty history throws `NO_ENTRY`; the message names no zone                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2, 3 | unit        | apps/api/src/modules/weeks/application/week-calendar.spec.ts          | `describe('WeekCalendar.weeksOfInstants …')`: one invalid instant among valid ones rejects the whole call with `NO_ENTRY`; N instants → `listed.length === 1`; results in input order, duplicates kept; empty list → `[]` and `listed.length === 0`                                                                                                                                                                                                                                                                                                       |
| 4    | unit        | apps/api/src/modules/weeks/domain/week.spec.ts                        | the five vectors: east (New York from 2026-10-26, Kyiv from 2026-11-02): `2026-11-01T21:59:59.999Z` → 2026-10-26 / America/New_York; `2026-11-01T22:00:00Z` → 2026-11-02 / Europe/Kyiv; west (Kyiv from 2026-10-26, New York from 2026-11-02): `2026-11-02T02:00:00Z` → 2026-11-02 / Europe/Kyiv; `…T04:59:59.999Z` → 2026-11-02 / Europe/Kyiv; `…T05:00:00Z` → 2026-11-02 / America/New_York; every instant before the new entry's start equals the answer of the first entry alone; entry order in the history irrelevant (reversed input, same answer) |
| 4    | integration | apps/api/src/modules/weeks/infrastructure/week-of-instant.int-spec.ts | UTC entry from `2000-01-03` plus a raw-`INSERT` second row (`Asia/Tokyo` from a later Monday): instants before it keep week and `UTC`; from its start the new entry owns it; west gap instant equals `calendar.currentWeek` with `FakeClock` at that instant (D-05-07)                                                                                                                                                                                                                                                                                    |
| 5    | integration | same int file                                                         | `insertWeek(ws, monday, true)` for one of two Mondays: `weeksOfInstants` then `finalizedOf` lists exactly the finalized Monday; a Monday with no row and one with an open row are open; `weekRowsOf` unchanged afterwards (no row created); same `WeekRef` before and after `finalizeWeek` (F6); no lock: inside `unitOfWork.run`, after both calls, a second connection with `lock_timeout = '300ms'` runs `SELECT 1 FROM app.weeks … FOR UPDATE` on the seeded row and resolves (no `55P03`)                                                            |
| 6    | unit        | apps/api/src/modules/weeks/application/week-calendar.spec.ts          | `listed[0]` carries the given `workspaceId` and `tx` (and not `OTHER_TX`); a second Workspace's rows never change the answer; `FakeClock` is not read (pattern at `week-calendar.spec.ts:355`)                                                                                                                                                                                                                                                                                                                                                            |
| 6    | integration | same int file                                                         | a second Workspace with a different timezone entry leaves the first Workspace's answer unchanged; runs in the caller's transaction (`unitOfWork.run`)                                                                                                                                                                                                                                                                                                                                                                                                     |

AC-3's "one query" proof is the unit-level `listOf` count; `listOf` is a single query (context R5),
so the int file adds no count.

## Checks

Baseline for `@archipelago/api` (`pnpm turbo run lint typecheck test --filter=@archipelago/api`)
plus:

- `pnpm db:up` then `pnpm --filter @archipelago/api test:int` (the new
  `week-of-instant.int-spec.ts`, and `week-of.int-spec.ts`, `prisma-week-repository.int-spec.ts`
  as regression).
- `node scripts/pattern-check.mjs --width` (comment width 100).
- `pnpm exec prettier --write` on the changed files only.
- `git diff --stat` shows only the two source files and three test files under `apps/api`; no
  change under `prisma/`, `packages/api-client` or any `AGENTS.md`.
