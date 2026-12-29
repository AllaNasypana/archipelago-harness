---
artifact_type: test_report
story: US-08-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T19:56:29Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/plan.md, version: 1 }
---

# US-08-01-api — Tests

Paths under `apps/api/`. Short names: **e2e** = `test/reflections-weeks.e2e-spec.ts`, **use case** = `src/modules/reflections/application/list-past-weeks.spec.ts`, **DTO** = `src/modules/reflections/presentation/list-past-weeks.query.dto.spec.ts`, **week** = `src/modules/weeks/domain/week.spec.ts` (block `pastWeeksOf`).

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | e2e | lists every past week, newest first, without any record, and not the current one | e2e |
| AC-1, 3 | e2e | gives 25 weeks by default, then the oldest one, with the same firstWeekEnd | e2e |
| AC-1 | e2e | takes the page size from limit on the first and the next page | e2e |
| AC-1 | use case | gives every past week once when nextCursor is followed; gives no cursor when exactly limit weeks remain; gives a cursor when one week more than limit remains | unit |
| AC-1 (Persistence) | use case | reads the Workspace, history, clock and week rows once each for a page of weeks; reads no week row for an empty page | unit |
| AC-1, 3 | week | lists no week at the last millisecond of the first Sunday…; lists the first week from the next Monday 00:00… | unit, update |
| AC-2 | e2e | answers the whole item of a finalized, an open and a missing week row | e2e |
| AC-2 | week | keeps the old zone before a change and the new one from its week on | unit, update |
| AC-2 | `src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` | answers the finalized weeks only…; answers each week as YYYY-MM-DD for the given weeks only | integration, update |
| AC-2 | `src/modules/weeks/application/week-status.spec.ts` | fake returns the new row shape; expectations unchanged | unit, update |
| — (setup) | `src/modules/weeks/application/week-lock.spec.ts` | fake's `finalizedAmong` type only; expectations unchanged | unit, update |
| AC-3 | e2e | answers an empty list with the end of the first week | e2e |
| AC-4 | e2e | lists no week before the first one, despite a Contribution and a finalized row there | e2e |
| AC-4 | e2e | takes nothing from another Workspace… | e2e |
| AC-5 | e2e | accepts a first plan, a Contribution and a progress update of the current week | e2e |
| AC-6 | DTO | all cases (`limit`, `cursor`, unknown key, no query) | unit |
| AC-6 | e2e | refuses %s with 400 (`limit=101`, a Tuesday cursor) | e2e |
| AC-7 | week | starts at the week before the current one… (3); lists no week and still gives the first week end… (3) | unit, update |
| AC-7 | e2e | answers the first page for the cursor of a future Monday; answers an empty page for the cursor of the first Monday | e2e |
| E5 | e2e | answers 401 session_invalid with no token / a garbage token | e2e |
| E6 | e2e | answers 500 internal_error for a Workspace without a timezone entry | e2e |
| Header | e2e | sets Cache-Control: no-store on the 200 | e2e |
| Contract | `test/openapi.e2e-spec.ts` | describes listing the past weeks… | e2e, update |

Test support: `test/support/week-fixtures.ts` — `insertWeek` takes an optional `finalizedAt` (default unchanged). `test/support/week-use-case-fakes.ts` — new `CountingWeekRepository`.

## Stubs

| File | Stub |
| --- | --- |
| `src/modules/weeks/domain/week.ts` | `pastWeeksOf` throws |
| `src/modules/weeks/application/week-calendar.ts` | `pastWeeks` rejects |
| `src/modules/weeks/application/week-status.ts` | `finalizedAtOf` rejects |
| `src/modules/reflections/application/list-past-weeks.ts` | new: `PastWeekItem`, `PastWeekPage`, `ListPastWeeks.execute` rejects. `status` is an inline union until `domain/reflection-status.ts` exists |
| `src/modules/reflections/presentation/list-past-weeks.query.dto.ts` | new: the two fields, no decorators, constructor throws |

No controller or module stub: the route answers `404`. No `.gitkeep` deleted.

## Red run

After `pnpm db:up`. All exit 1; no other test fails.

| Command (`--filter @archipelago/api`) | Result |
| --- | --- |
| `pnpm … test` | 38 failed, 3827 passed |
| `pnpm … test:int` | 2 failed, 1099 passed |
| `pnpm … test:e2e` | 17 failed, 1406 passed |

| Failing tests | Where it fails |
| --- | --- |
| DTO: all 22 | `not implemented` from the DTO constructor (accept cases: resolves → rejected; refuse cases: `ApiErrorException` expected → `Error`) |
| use case: all 5 | `execute` stub |
| week: all 9 `pastWeeksOf` | `pastWeeksOf` stub |
| week-status: "answers every date of a finalized week…", "uses the Monday of a year-end week" | `['2026-03-16','2026-03-22']` → `[]`; `true` → `false` (production reads the old shape) |
| int: the 2 updated `finalizedAmong` cases | `[{ weekStart, finalizedAt }]` → `['2026-03-09']` / `['2026-03-23']` |
| e2e: all 16 | first status assertion: `200`/`400`/`401`/`500` → `404` |
| openapi: "describes listing the past weeks…" | `operationId` `listPastWeeks` → `undefined` |

- Green in `week-status.spec.ts` by design: no dates, one Monday, open week (behaviour unchanged).
- AC-5 stops at the list's `404`, so its three writes were also run once from a temporary copy without the list call (then deleted): `201`, `201`, `200`.
- `lint` and `pattern-check --gate`: clean. `tsc --noEmit` reports errors only for `FakeWeekRepository` / `CountingWeekRepository`: their `finalizedAmong` has the new return type, resolved by plan change #3.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/reflections/application/list-past-weeks.spec.ts` | `076b0086f2e165d359cf6a80efc1f4ba90ad606b6b1d0cc8c1bf1b64771a5d6f` |
| `apps/api/src/modules/reflections/presentation/list-past-weeks.query.dto.spec.ts` | `6fbe88e14d3f1209842d79ca26241d5a7b458ebc5efba29b92be0aa9fdb38dc8` |
| `apps/api/src/modules/weeks/domain/week.spec.ts` | `91e2988afc7e4d8208e97c50e397934702abfc83b56e24d032ed8627218b6dba` |
| `apps/api/src/modules/weeks/application/week-status.spec.ts` | `590cc60881bb45dc2ca94284ad4a8d06f40158e2129630402b753518414a97dd` |
| `apps/api/src/modules/weeks/application/week-lock.spec.ts` | `547b0b0a9604be7f501f5c2e972ff463089662cf5c1eff0d6371814ba9b5eb3f` |
| `apps/api/src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` | `93389d80b2a8ed2fb0b3128aa62d9ac9ff5b7fd31526e7ef3ec4388981351ac6` |
| `apps/api/test/reflections-weeks.e2e-spec.ts` | `4a5415fc57572663f5335b0925b359e45df7c48a2b6dc5ff7ed65cfe957bb184` |
| `apps/api/test/openapi.e2e-spec.ts` | `eda5c0841cd30762f0766b0f643a43230073197089e1011c4b4ed161b9153396` |
| `apps/api/test/support/week-fixtures.ts` | `83e5ddaab68a75f4e4a2146e33d5c1ffd644f74a46a7d7a3455159f42062bf7f` |
| `apps/api/test/support/week-use-case-fakes.ts` | `c1a3a62af4d19f79329d4e919cbc5b39f08054aec79df1aaa3b4248a7836834c` |
