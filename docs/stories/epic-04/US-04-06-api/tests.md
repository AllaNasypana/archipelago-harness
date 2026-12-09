---
artifact_type: test_report
story: US-04-06-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-09T20:19:51Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/plan.md, version: 1 }
feedback:
  - { at: 2026-12-09T20:19:14Z, from: IMPLEMENTATION, key: test_gap }
---

# US-04-06-api — Tests

## Tests

| AC              | Test file                                                                                            | Test name (summary)                                                                                                                                                                                                            | Level            |
| --------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| AC-1, AC-4      | `apps/api/src/modules/contributions/application/contribution-filter.spec.ts`                         | current week when no date; to/from/both keep dates, no calendar; no id / projectId / goalId / both / goal not in Project → `[]`                                                                                                | unit             |
| AC-1..AC-4      | `apps/api/src/modules/contributions/application/get-contribution-total.spec.ts`                      | one UoW order; default week as range; to/from/both range; excludeId + goalIds passed; empty Goals → 0/0 with range, repo not called; repo failure passes through                                                               | unit             |
| AC-1..AC-4      | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.total.int-spec.ts` | 30 rows sum/count as numbers; empty 0/0; inclusive bounds; open sides; goalIds; excludeId; unknown/foreign/out-of-range excludeId; other Workspace; finalized week + archived Goal                                             | integration      |
| AC-2, AC-5      | `apps/api/src/modules/contributions/presentation/get-contribution-total.query.dto.spec.ts`           | empty + full query; `dateRangeVectors` accept/reject (ADR-004); `deadlineVectors.reject` on from/to; UUID accept/reject for projectId/goalId/excludeId; limit/cursor/unknown keys                                              | unit             |
| AC-1..AC-6      | `apps/api/test/contributions-total.e2e-spec.ts`                                                      | AC-1 30 rows + week (FakeClock) + to/from alone; AC-2 day total, excludeId, foreign/unknown/outside → 200, malformed → 400; AC-3 POST → UPDATE → DELETE; AC-4 no match, other Project's goal, foreign IDs; AC-5 400s; AC-6 401 | e2e              |
| AC-1 (existing) | `list-contributions.spec.ts`, `create-contribution.spec.ts`                                          | `update`: setup only, a `total()` stub in each fake repository so it still extends the abstract class; no expectation changed                                                                                                  | unit (update)    |
| tests           | `apps/api/test/support/contributions-test-module.ts`                                                 | `update`: exposes `getContributionTotal` (plan #12)                                                                                                                                                                            | support (update) |

No test for the generated client/OpenAPI: `openapi.e2e-spec.ts` is unchanged and goes red when #13 is not regenerated.

## Stubs

- `application/contribution-filter.ts`: `resolveContributionFilter` rejects `not implemented`.
- `application/get-contribution-total.ts`: `GetContributionTotal` (planned constructor), exported `ContributionTotal`, `execute` rejects `not implemented`.
- `presentation/get-contribution-total.query.dto.ts`: empty `GetContributionTotalQueryDto`.
- `application/contribution-repository.ts`: real `ContributionTotalFilter` and abstract `total` (final, not a stub).
- `infrastructure/prisma-contribution-repository.ts`: `total` rejects `not implemented`.
- No controller route, module provider or response DTO stub: the e2e fails with `404 route_not_found`.

## Red run

- `pnpm --filter @archipelago/api typecheck` and `lint`: exit 0.
- `vitest run src/modules/contributions`: exit 1, 92 failed in 3 files (the 3 new unit files); `list-contributions.spec.ts`, `create-contribution.spec.ts` and the other existing files pass.
- `contribution-filter.spec.ts` (9): `not implemented`.
- `get-contribution-total.spec.ts` (12): `not implemented`.
- `get-contribution-total.query.dto.spec.ts` (71): the undecorated stub validates nothing, so accepts return no `from`/`to` and rejects find no `ApiErrorException` / `fieldErrors`.
- `pnpm --filter @archipelago/api test:int` (new file only): exit 1, 9 failed, all `not implemented` from the adapter stub.
- `pnpm --filter @archipelago/api test:e2e test/contributions-total`: exit 1, 27 failed, all `404 route_not_found` where 200/400/401 is expected.

Re-entry (v2): `pnpm --filter @archipelago/api test:int prisma-contribution-repository.total` exit 0, 9 passed; `pnpm --filter @archipelago/api test:e2e test/contributions-total` exit 0, 27 passed (production code exists; see Green on entry).

## Green on entry

Re-entry v2: the four fixed tests pass because IMPLEMENTATION already delivers the behavior; they failed before only because their seed rows broke `contributions_duration_minutes_check` (1..1440).

- int "includes both bounds and excludes the day before and after (AC-1)": 1320 / 3.
- e2e "totals the current week with no date, Sunday in and the next Monday out": 320 / 2.
- e2e "answers `to` alone as { from: null, to }…": 320 / 2.
- e2e "answers `from` alone as { from, to: null }…": 1300 / 2.

## Feedback addressed

| Finding (IMPLEMENTATION `test_gap`)                | Change                                                                                                                                                                        |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| int "includes both bounds…" inserts 4000 and 50000 | rows 03-14 → 1000, 03-15 → 1400; expected 4320 → 1320, count 3 unchanged. Weights 1/20/300/1000/1400 stay distinct, so a wrong bound still changes the sum (1321, 2720, 320). |
| e2e "totals the current week…" inserts 4000        | next-Monday row → 1000; expected 320 unchanged (would be 1320 if counted).                                                                                                    |
| e2e "answers `to` alone" inserts 4000              | 03-11 row → 1000; expected 320 unchanged.                                                                                                                                     |
| e2e "answers `from` alone" inserts 4000            | 2030-01-01 row → 1000; expected 4300 → 1300, count 2 unchanged.                                                                                                               |

No other test changed. The implementor's `seed()` repair in the int file (returns `{ workspaceId, projectId, goalId }`) is kept and is in the new hash.

## Test file hashes

| Test file                                                                                            | SHA-256                                                          |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/modules/contributions/application/contribution-filter.spec.ts`                         | 1ea854d3ea0c41e983aa8ae6a1cbb53fa7aaa2cf82ab3aa92043fa0066ca65cb |
| `apps/api/src/modules/contributions/application/get-contribution-total.spec.ts`                      | ff2fd483c233de191f01c3297a9b0b59ce098f966db3779dbe15cf0bfa54df16 |
| `apps/api/src/modules/contributions/presentation/get-contribution-total.query.dto.spec.ts`           | 5a19fe9b99f0c4e98d009db72541f25d541360eacc48b60fab99d785c1bdd347 |
| `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.total.int-spec.ts` | 49c895f5a4ffc422185eb9ee7c62bbb457fcb94ea1c8f058ee11fe4d726be680 |
| `apps/api/test/contributions-total.e2e-spec.ts`                                                      | 4cfb294c8568942cecec0acde01d912048e686e5d33e5b67635881b700aee47f |
| `apps/api/src/modules/contributions/application/list-contributions.spec.ts`                          | e8901fe0430fe45c71899754161c2225a11832e7523b22a6c699b4f7e528d21c |
| `apps/api/src/modules/contributions/application/create-contribution.spec.ts`                         | 53fffe9403a4ccb841448f6b392810086275b9b341f24521c20299d05305ec87 |
| `apps/api/test/support/contributions-test-module.ts`                                                 | dc130739b1b31e6a4bed8bc61857acbc189385486b792fc2749316ae9a7883e0 |
