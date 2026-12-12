---
artifact_type: specification
story: US-05-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:22:11Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-12T11:21:31Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-01-api — Tell the week of an instant

## Summary

`WeekCalendar` in the `weeks` contract gains `weeksOfInstants`: for one or many server timestamps of
a Workspace it returns each instant's local Monday and the timezone of the entry that owns it, from
one history read. The Finalized answer reuses `WeekStatus.finalizedOf` with the returned Mondays.
No endpoint, table or migration; the readers are US-05-02-api and US-05-04-api.

## Acceptance criteria

- **AC-1** Given an instant of the caller's Workspace, when `weeksOfInstants` is called, then it
  returns `{ weekStart, timeZone }`: the local Monday of the instant in the zone of the entry that
  owns it (D-03-33) and that zone. Monday 00:00 local belongs to that Monday's week, one
  millisecond before it to the previous week; `UTC`, a zone west and east of UTC, a non-hour
  offset and Kyiv's spring and autumn weeks give the ADR-017 vectors. _(story AC-1; PRG-AC-29,
  BR-017, BR-018, §2.3 rule 1, D-05-07, ADR-017 Tests)_
- **AC-2** Given an instant before the Workspace's first entry, or a Workspace with no entry, then
  the call throws the plain `Error` of `todayOf` (constant message, no zone named), never a
  fallback to the earliest entry; this is an invariant breach (`500`) and it applies even when
  other instants of the same call are valid. _(story AC-1; C1, D-04-17, R8)_
- **AC-3** Given several instants, then one call returns one result per instant in the input order
  (duplicates kept), reading the timezone history once for the Workspace and querying nothing per
  instant; an empty list returns `[]` without reading. _(story AC-2; ADR-014, PRG-AC-29)_
- **AC-4** Given a second history entry effective from a later week (written by the test), then
  every instant before that entry's start — its Monday 00:00 in its **own** zone (D-03-33) — gets
  the same week and zone as with the first entry alone; from that start on the new entry owns the
  instant. Vectors (`east` / `west` histories of `week.spec.ts`):
  | History | Instant | `weekStart` | `timeZone` |
  | --- | --- | --- | --- |
  | east: New York from 2026-10-26, Kyiv from 2026-11-02 | `2026-11-01T21:59:59.999Z` | `2026-10-26` | `America/New_York` |
  | east | `2026-11-01T22:00:00Z` | `2026-11-02` | `Europe/Kyiv` |
  | west: Kyiv from 2026-10-26, New York from 2026-11-02 | `2026-11-02T02:00:00Z` | `2026-11-02` | `Europe/Kyiv` |
  | west | `2026-11-02T04:59:59.999Z` | `2026-11-02` | `Europe/Kyiv` |
  | west | `2026-11-02T05:00:00Z` | `2026-11-02` | `America/New_York` |

  The west gap instant `2026-11-02T02:00:00Z` equals `currentWeek` at that instant (D-05-07).
  _(story AC-3; §2.3 rule 6, PRG-AC-29, D-03-33, D-05-03, D-05-07)_
- **AC-5** Given a week whose `finalized_at` is set by the test, then `WeekStatus.finalizedOf`
  called with the returned `weekStart`s lists exactly the Mondays of finalized weeks; a week with
  no row or an open row is open; the pair of calls takes no lock on `app.weeks` (another
  connection can lock the row while the caller's transaction is still open) and creates no
  `app.weeks` row; setting `finalized_at` changes no answer of `weeksOfInstants`. _(story AC-4;
  PRG-AC-30, §2.3 rule 7, D-05-03, BR-017)_
- **AC-6** Given any call, then it runs inside the caller's `TransactionContext` and reads only the
  given Workspace's history (a second Workspace's entries never affect the answer); no `Temporal`
  type, `Clock` read or REST endpoint is involved. _(story AC-1, AC-2; NFR-002, ADR-011, ADR-017
  Boundary, ADR-014)_

## Out of scope

- REST endpoint, OpenAPI, BFF, new table or migration (context R11); the readers US-05-02-api (lock)
  and US-05-04-api (history page).
- Changing `weekOf`, `today`, `currentWeek`, `dayBounds` or D-04-17's fallback for a local date.
- Writing a second entry or finalizing a week in product code (EPIC-09, EPIC-08; D-05-03).
- A combined "week and finalized" read: AC-5 reuses `finalizedOf` (no second query shape). Callers
  compose `weeksOfInstants` then `finalizedOf` in their own transaction.
- ADR-020 formatting of the instant (web); ADR-006's `Clock` (not used: the caller passes instants).

## Design — api

### Contract

| Item      | Content                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| Operation | `WeekCalendar.weeksOfInstants(workspaceId: string, instants: readonly Date[], tx: TransactionContext): Promise<WeekRef[]>` |
| Result    | `WeekRef { weekStart: 'YYYY-MM-DD', timeZone: IANA }`, existing type, already exported from `weeks/contracts/index.ts`     |
| Exports   | none added: `WeekCalendar` and `WeekRef` are exported; `WeekStatus.finalizedOf` unchanged                                  |
| Wiring    | `weeks.module.ts` unchanged: `WeekCalendar` already gets `Clock` and `TimeZoneHistoryRepository`                           |

### Domain rule (module `weeks`, `domain/week.ts`)

| Item         | Content                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New function | `weekOfInstant(history: readonly TimeZoneEntry[], instant: Date): { weekStart: string; timeZone: string }`                                                                          |
| Rule         | owner = entry whose `startOf` is the latest ≤ instant (D-03-33); `timeZone` = owner's zone; `weekStart` = `weekContaining(instant, timeZone)`; no owner throws the `NO_ENTRY` Error |
| Reuse        | extract the owner search of `todayOf` into one private `ownerOf(history, instant)`; `todayOf` and `weekOfInstant` both use it, `todayOf` behavior unchanged                         |
| Equivalence  | `weekOfInstant(h, now).weekStart` equals `mondayOf(todayOf(h, now))` for every instant (the `currentWeek` guarantee of D-05-07)                                                     |
| Differs from | `timeZoneOfWeek` (ADR-014 "greatest ≤ W") only in the west gap; not used here                                                                                                       |
| Application  | `weeksOfInstants` calls `history.listOf` once (empty `instants`: no call, `[]`), then maps `weekOfInstant` over the instants                                                        |

### Other sections

| Section        | Content                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints      | none                                                                                                                                                   |
| Request DTO    | none; the caller passes `Date`s it took from its own server `Clock` (ADR-006); the contract does not validate them (an invalid `Date` is a caller bug) |
| Response DTO   | `WeekRef[]` as above; no Prisma type, no `Temporal`                                                                                                    |
| Errors         | plain `Error` `weeks: no timezone entry for the instant` (500) per AC-2; no HTTP error is defined here; ADR-008 mapping is the readers' concern        |
| Authorization  | none in `weeks`: the caller resolves `workspaceId` through `CallerWorkspace` (ADR-011) and passes it; `weeks` never reads it from a request            |
| Persistence    | none: reads `workspace_time_zones` via `TimeZoneHistoryRepository.listOf` and `weeks` via the existing `finalizedAmong`; no schema change              |
| Side effects   | none                                                                                                                                                   |
| Shared vectors | none: no validation rule mirrored by a web form                                                                                                        |

### Tests (levels per api-patterns / 03-tests)

| Level         | File                                                           | Content                                                                                                                                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit (domain) | `weeks/domain/week.spec.ts`, new `describe('weekOfInstant …')` | AC-1: `WEEK_VECTORS` (reuse `test/support/week-vectors.ts`), Monday 00:00 ± 1 ms; AC-2: before first entry, empty history; AC-4: the five vectors above, each instant before the new entry's start equal to the answer of the first entry alone, order of entries irrelevant; equivalence with `todayOf` |
| unit (app)    | `weeks/application/week-calendar.spec.ts`, new `describe`      | AC-3: one `listOf` call for N instants, order, duplicates, empty list no read; AC-2 throw; AC-6 workspace and `tx` passed to `listOf`, clock not read (pattern of `WeekCalendar.weekOf` tests there)                                                                                                     |
| integration   | `weeks/infrastructure/week-of-instant.int-spec.ts`             | pattern of `week-of.int-spec.ts`: AC-4 second `workspace_time_zones` row by raw `INSERT`; AC-5 `insertWeek(..., true)` then `weeksOfInstants` + `finalizedOf`, `weekRowsOf` unchanged (no row created); AC-5 no lock (below); AC-6 second Workspace unaffected                                          |

- **AC-5 "no lock"** is checked in the int file with the pattern of `keeps the locks until the
  caller transaction ends (AC-2)` in `prisma-week-repository.int-spec.ts`, inverted: inside
  `unitOfWork.run`, after `weeksOfInstants` and `finalizedOf` for a seeded week, a second
  connection with `SET lock_timeout = '300ms'` runs `SELECT 1 FROM app.weeks … FOR UPDATE` on that
  week's row and resolves (no `55P03`). `WeekStatus`'s own no-lock unit check stays the existing
  `week-status.spec.ts` fake, whose `lockShared` rejects.
- **Query count** (checklist item "the number of queries per call") is proven at unit level: one
  `listOf` call per `weeksOfInstants` call, and `listOf` is one query (context R5); an int count
  adds no evidence.

## Open points

- Planning: `ownerOf` may return the entry with its `startOf` or only the entry; either keeps
  `todayOf`'s existing tests green (`todayOf with two entries`, `todayOf without an owning entry`).
- Readers that pass a page of Events call `weeksOfInstants` once and `finalizedOf` once; the
  index alignment of the result is the contract they rely on (AC-3).
- For EPIC-09 (review F4): under D-03-33 an east entry written inside its own overlap window
  re-buckets Events already recorded there (BR-018, §2.3 rule 6); EPIC-09 must not write an entry
  whose start has already passed. No change here.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | AC-4 now limits "keeps week and zone" to instants before the new entry's Monday 00:00 in its own zone, and lists the east vectors (`21:59:59.999Z` → 2026-10-26 / New York, `22:00:00Z` → 2026-11-02 / Kyiv) and the west boundary pair beside the gap vector; the domain test row uses them. |
| F2 | AC-5 names the check: an inverted `lock_timeout` int test (another connection locks the week row while the caller's transaction is open); `WeekStatus` keeps its existing `week-status.spec.ts` check. |
| F3 | Query count kept at unit level, with the reason under Tests. |
| F4 | Noted for EPIC-09 under Open points; no AC change. |
| F5 | Each AC cites its story AC. |
