---
artifact_type: test_report
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T12:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/plan.md, version: 1 }
---

# US-03-12-api — Tests

Paths are under `apps/api/`.

## Tests

| AC   | Test file                                                       | Test name (short)                                                                                          | Level |
| ---- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----- |
| 1, 2 | `src/modules/goals/domain/overdue.spec.ts` (new)                | true for past Deadlines (4 cases); false for today, future, null, Completed, archived, both; date boundaries | unit  |
| 1, 2, 3 | `src/modules/goals/application/get-goal.spec.ts` (extended)  | full view with `overdue`; call log `…summaryOf, today, commit`; `today` of the caller Workspace in the same tx; archived Project + past Deadline → true; five false cases; stored status/archived/version kept | unit  |
| 6    | `get-goal.spec.ts`                                              | unknown ID, other Workspace, missing membership → same errors, `today` never called                       | unit  |
| 7    | `get-goal.spec.ts`                                              | rejection of `today` is rethrown, no view                                                                  | unit  |
| 4    | `src/modules/goals/application/get-goal.overdue.spec.ts` (new)  | real `WeekCalendar` + `FakeClock`: Tokyo, New York, Kyiv (both DST changes), −1 min false / +1 min true; Tokyo not UTC midnight | unit  |
| 1    | `test/goals-get.e2e-spec.ts` (extended)                         | overdue true, Active and Archived Project                                                                  | e2e   |
| 2    | `goals-get.e2e-spec.ts`                                         | overdue false, present: today, future, null, Completed, archived, both; existing body gains `overdue: false` | e2e   |
| 3    | `goals-get.e2e-spec.ts`                                         | two reads: row equal before/after, response equals stored status/archived/version                         | e2e   |
| 4    | `goals-get.e2e-spec.ts`                                         | same Goal false at 23:59Z, true at 00:01Z next day                                                         | e2e   |
| 5    | `test/openapi.e2e-spec.ts` (extended)                           | `getGoal` 200 is `GoalReadResponseDto`; `overdue` required boolean; absent from list/details/Goal schemas; list and five mutations keep their refs | e2e   |
| 5    | `test/goals-list.e2e-spec.ts`, `test/goals-archive.e2e-spec.ts` | list item and archive response of a past-Deadline Goal have no `overdue` key                              | e2e   |
| 6    | `goals-get.e2e-spec.ts`                                         | Workspace without timezone entry: foreign Goal 403, unknown ID 404                                        | e2e   |
| 7    | `goals-get.e2e-spec.ts`                                         | Workspace without timezone entry: 500 `internal_error`, no Goal data                                      | e2e   |

Drift check (`openapi.e2e-spec.ts`, committed `packages/api-client/openapi.json`) is green now and turns red after IMPLEMENTATION changes the controller until `openapi:generate` is run (plan #11).

## Stubs

- `src/modules/goals/domain/overdue.ts`: exports `isOverdue(goal, today)` throwing `not implemented`.

Test support changed (plan #7, #8): `test/support/goals-test-module.ts` (`weekCalendar`, passed to `GetGoal` as 5th argument) and `test/support/project-fixtures.ts` (`createUserWithWorkspace({ withTimeZone })`, default inserts a `UTC` entry from 2000-01-03). `GetGoal`, DTO, controller and module are not touched: `tsc` reports 4 errors until they are (5th `GetGoal` argument ×3, `overdue` on `GoalDetailsView`).

## Red run

- `pnpm test src/modules/goals` → exit 1, 28 failed / 458 passed.
  - `overdue.spec.ts` (12): `not implemented` from the stub.
  - `get-goal.overdue.spec.ts` (5): `overdue` missing from the result (no `today`, no flag).
  - `get-goal.spec.ts` (11): `overdue` missing in view; `today` not called (log, workspace, tx); error of `today` not propagated.
- `pnpm --filter @archipelago/api test:e2e` on the four changed files → exit 1, 14 failed / 102 passed.
  - `goals-get` (12): `overdue` is `undefined` (AC-1 ×3, AC-2 ×6, AC-3, AC-4, existing body `toEqual`); AC-7 answers `200`, not `500`.
  - `openapi` (2): `getGoal` still `GoalDetailsResponseDto`; no `GoalReadResponseDto` schema.
- `pnpm test:int src/modules/goals src/modules/projects` → 220 passed (fixture and test-module changes break nothing).

## Green on entry

Regression guards that hold today and must stay true (the code adds no field yet):

- `goals-list.e2e-spec.ts` "no overdue key on an item" and `goals-archive.e2e-spec.ts` "no overdue key" (AC-5, D-03-34).
- `openapi.e2e-spec.ts` "keeps GoalDetailsResponseDto on the list items and the five Goal mutations" (AC-5).
- `get-goal.spec.ts` "reads no today for an unknown ID, another Workspace or a missing membership" (AC-6): `today` is not called now either.
- `goals-get.e2e-spec.ts` "keeps answering 403 and 404 for a Workspace without a timezone entry" (AC-6): no `today` read yet.

## Test file hashes

| Test file                                                         | SHA-256                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/modules/goals/domain/overdue.spec.ts`               | e3a5747a9b754db3f66428e8c65ccf2bfa1819f324be6325fbfd499a4d5e2977 |
| `apps/api/src/modules/goals/application/get-goal.spec.ts`         | 75cf12d0096fc6e1f4ca7b9cd17cf21068824aa0f25c6a6754c16dd287250ae4 |
| `apps/api/src/modules/goals/application/get-goal.overdue.spec.ts` | 0f4f70c0df8289136bc651198c46db2fbf2bfe68ffeab9509ed89b77a725bef1 |
| `apps/api/test/goals-get.e2e-spec.ts`                             | 6b912432ba159c2c41fe48c63613dc1e0bac83ebd3eb644ab58aa89683566412 |
| `apps/api/test/openapi.e2e-spec.ts`                               | 155396c899b797a33f2937fbea85c46ca050ac9edf7349c0a10c02fc4313cc1b |
| `apps/api/test/goals-list.e2e-spec.ts`                            | 0165cd057821c38129fe5389e4045985c35bbfe123dd2fb6204ee94e541825ab |
| `apps/api/test/goals-archive.e2e-spec.ts`                         | 8d6570652017887d0745d0e31373cf29ed3c4452576b90e6d4e9b88431cdfdec |
| `apps/api/test/support/project-fixtures.ts`                       | 50f7b0776f68abbb1624fd48aa35aaa36ebb79394cb495f2b8bcaf5364750c8b |
| `apps/api/test/support/goals-test-module.ts`                      | 53bd17d370c9008873f9ca2953c653a2818ce05901dc18bb8a78ba6156e4e861 |
