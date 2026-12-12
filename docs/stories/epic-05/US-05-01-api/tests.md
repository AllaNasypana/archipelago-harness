---
artifact_type: test_report
story: US-05-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:33:37Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/plan.md, version: 1 }
feedback:
  - { at: 2026-12-12T11:33:06Z, from: IMPLEMENTATION, key: test_gap }
---

# US-05-01-api — Tests

## Tests

All paths under `apps/api/src/modules/weeks/`. No existing test changed (no `update` row).

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1 | domain/week.spec.ts | `weekOfInstant` `it.each(WEEK_VECTORS)` gives monday and zone; one ms before Monday 00:00 is the previous week (UTC, west, east, Kathmandu, Kyiv DST) | unit |
| 1, 4 | domain/week.spec.ts | agrees with `mondayOf(todayOf(...))` over `WEEK_VECTORS` and the east/west instants (D-05-07) | unit |
| 2 | domain/week.spec.ts | constant plain `Error` before the first entry, no fallback; empty history | unit |
| 4 | domain/week.spec.ts | five spec vectors (east, west gap, west boundary pair); instants before the new start equal the first entry alone; entry order irrelevant | unit |
| 2, 3 | application/week-calendar.spec.ts | one invalid instant rejects the whole call; Workspace with no entry rejects | unit |
| 3 | application/week-calendar.spec.ts | input order, duplicates kept, one `listOf` for 3 and for 50 instants; empty list returns `[]` without reading | unit |
| 6 | application/week-calendar.spec.ts | `listed` equals the given workspace and `tx`; second Workspace ignored; `Clock.now` not called | unit |
| 4 | infrastructure/week-of-instant.int-spec.ts | second raw-`INSERT` entry: earlier instants keep week and `UTC`, from its start the new zone; west gap instant equals `currentWeek` (FakeClock) | int |
| 5 | infrastructure/week-of-instant.int-spec.ts | `weeksOfInstants` then `finalizedOf` lists exactly the finalized Monday; row-less and open weeks open | int |
| 5 | infrastructure/week-of-instant.int-spec.ts | no `app.weeks` row created; `finalizeWeek` changes no `WeekRef` | int |
| 5 | infrastructure/week-of-instant.int-spec.ts | no lock: second connection `FOR UPDATE` with `lock_timeout 300ms` resolves inside `unitOfWork.run` | int |
| 6 | infrastructure/week-of-instant.int-spec.ts | second Workspace with another entry leaves the first one's answer unchanged | int |
| 2 | infrastructure/week-of-instant.int-spec.ts | Workspace without entry throws the constant message (500 path) | int |

No manual check is planned.

## Stubs

| File | Stub |
| --- | --- |
| domain/week.ts | exported `weekOfInstant(history, instant)` throws `not implemented` |
| application/week-calendar.ts | `WeekCalendar.weeksOfInstants(workspaceId, instants, tx)` rejects `not implemented` |

IMPLEMENTATION replaces both bodies and extracts `ownerOf` from `todayOf` (plan #1, #2).

## Red run

- `pnpm test` (apps/api): exit 1; 34 failed, 2865 passed. Only the new describes fail.
- `week.spec.ts` (28): every `weekOfInstant` case fails at the stub call (`not implemented`), including the
  AC-2 cases (constant message expected, got `not implemented`).
- `week-calendar.spec.ts` (6): every `weeksOfInstants` case; the two `NO_ENTRY` cases fail on the message
  (expected `weeks: no timezone entry for the instant` → got `not implemented`), the rest at the stub.
- `pnpm test:int src/modules/weeks/infrastructure/week-of-instant.int-spec.ts`: exit 1; 7 failed, 0 passed;
  arrange (fixtures, raw inserts, second connection) runs, failure is the stub call or, for the no-entry
  case, the message mismatch.
- `tsc --noEmit` clean; `oxlint` no warning on the files; `pattern-check --width` nothing to rewrap.

Re-entry (version 2): production code from IMPLEMENTATION is in the working tree, so the tests now
run against the real `weekOfInstant` / `weeksOfInstants`, not the stubs (the Stubs table is history
of version 1; both bodies are filled).

- `pnpm test` (apps/api): exit 0; 126 files, 2899 passed, 0 failed.
- `pnpm lint` (apps/api): no warning; `pattern-check --width`: 0 lines to rewrap; Prettier run on
  `week.spec.ts` only.
- Int file untouched (hash unchanged); IMPLEMENTATION's int run was green (implementation.md).

## Green on entry

| Test | Reason |
| --- | --- |
| `week.spec.ts` > `keeps the first entry answer for every instant before the new entry starts (AC-4)` | Fixed per `test_gap`: the first east instant `2026-10-26T00:00:00Z` lay before the first entry's own start (New York Monday 00:00 EDT = `2026-10-26T04:00:00Z`), so it hit AC-2's `NO_ENTRY`, not AC-4. Replaced by `2026-10-26T04:00:00Z`, the first entry's start (earliest owned instant). Expectation unchanged (answer equals the first entry alone); the west instants were valid (Kyiv Monday 00:00 = `2026-10-25T22:00:00Z`) and are unchanged. Passes because `weekOfInstant` is implemented. |
| every other test of the matrix | Unchanged; green against the implementation (implementation.md, Green run). |

## Feedback addressed

| Issue | Change |
| --- | --- |
| `test_gap` (IMPLEMENTATION): AC-4 test used an instant before the first east entry | East instant `2026-10-26T00:00:00Z` → `2026-10-26T04:00:00Z` in `week.spec.ts`; no other test changed. |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/modules/weeks/domain/week.spec.ts | ec40fb33a3b23464274ce5a60f838f586cb795027d7f42598f6fc2046d26c87c |
| apps/api/src/modules/weeks/application/week-calendar.spec.ts | bc3cd319c80a72f35b43ed571f46128271a889fe97f6508679564ac0b0edeb29 |
| apps/api/src/modules/weeks/infrastructure/week-of-instant.int-spec.ts | 13e10ff5f825ae309b155a1ff5a1a8c36df817925c22fe289e50f93d259610ee |
