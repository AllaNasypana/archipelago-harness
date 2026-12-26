---
artifact_type: test_report
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T09:17:01Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-04-api — Tests

## Tests

Paths under `apps/api/`. "new" = added cases; "update" = existing file or cases changed.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/modules/weeks/domain/week.spec.ts` | `weekDaysOf`: seven dates across a month end, a year end, Feb 29, the last week; RangeError for a Tuesday | unit, new |
| AC-1 | `src/modules/reflections/domain/weekly-attention.spec.ts` | `daysOf`: a cell per date in the order given, 0 without a row, own Goal only | unit, new |
| AC-3 | same | `goalsWithTimeOf`: Current Plan order, then the rest; order kept without a plan (2 cases) | unit, new |
| AC-2 | `src/modules/analytics/domain/week-attention.spec.ts` | `minutesPerGoalOf`: rows of a Goal add up; no rows give none | unit, new |
| AC-2 | `src/modules/reflections/application/get-week-review.spec.ts` | "gives the Tracked Time, the Goal totals and the days of weeklyAttention from the rows of one minutes read" | unit, new |
| AC-2, AC-4 | same | "reads neither week rows nor minutes…" (plus a positive control: an accepted read asks once), "reads the Workspace, history, clock…", "does not read the minutes until…"; fake answers `byGoalAndDay`, passes `calendar` | unit, update |
| AC-2, AC-5 | `src/modules/analytics/application/week-attention.spec.ts` | the cases on the minutes read now assert `byGoalAndDay`; the empty read has `dayMinutes: []` | unit, update |
| AC-5 | `src/modules/analytics/application/get-dashboard.spec.ts` | "does not read the minutes of a previous week until…" on `byGoalAndDay`; rows carry a date | unit, update |
| AC-5 | `src/modules/analytics/presentation/week-attention.response.dto.spec.ts` | setup only: `read()` has a `dayMinutes` row, so the exact-keys case shows it does not leak | unit, update |
| setup | `src/modules/contributions/application/{create,update,delete}-contribution.spec.ts`, `list-contributions.spec.ts`, `get-contribution-total.spec.ts` | fake renames `minutesByGoal` to `minutesByGoalAndDay`; no expectation changes | unit, update |
| AC-1, AC-4 | `src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` | new: two days and two Goals are separate rows. Updated: the sum, empty week, range edges (4), Goal states and other Workspace cases use `minutesByGoalAndDay` and rows with `date` | int, new + update |
| AC-4, AC-5 | `src/modules/analytics/application/get-week-attention.int-spec.ts` | other-Workspace case has `dayMinutes: []`; contract case asserts its four rows, without order | int, update |
| AC-1, 2, 3 | `test/reflections-week-review.e2e-spec.ts` | "gives the seven cells of each Goal with time, the Current Plan order first…" | e2e, new |
| AC-1 | same | "gives the cells of a finalized week" | e2e, new |
| AC-3 | same | "orders the Goals without a plan by most minutes, equal ones by Goal ID" | e2e, new |
| AC-4 | same | "gives no Goal for a week with a plan and no time" | e2e, new |
| AC-1, AC-4, AC-5 | same | "answers the whole review…" adds `weeklyAttention` (a, b, c); "answers zero Tracked Time…" and "takes no plan… from another Workspace" add `weeklyAttention: []` | e2e, update |
| AC-1 | `test/openapi.e2e-spec.ts` | "describes the time by Goal and day of the week review…" | e2e, new |

Spec rows covered by existing, unchanged cases: the two order cases of `week-attention.spec.ts`
(domain), the Dashboard and week-attention e2e cases (AC-5), the add/edit/delete case (WR-AC-17).

## Stubs

| File | Stub (throws `not implemented`) |
| --- | --- |
| `src/modules/weeks/domain/week.ts` | `weekDaysOf` |
| `src/modules/analytics/domain/week-attention.ts` | `minutesPerGoalOf` |
| `src/modules/reflections/domain/weekly-attention.ts` (new) | `goalsWithTimeOf`, `daysOf` |
| `src/modules/contributions/application/contribution-repository.ts` | abstract `minutesByGoalAndDay` |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.ts` | `minutesByGoalAndDay` |
| `src/modules/contributions/application/contribution-minutes.ts`, `contracts/index.ts` | type `GoalDayMinutes` and its export (no stub body) |

Old `byGoal` / `minutesByGoal` stay in place; IMPLEMENTATION removes them.

`typecheck` is red with 9 errors until IMPLEMENTATION, each a planned change: `minutesByGoal` still
abstract (5 fake repositories), `WeekAttentionRead.dayMinutes` missing (3), `GetWeekReview` takes
6 arguments, not 7 (1). `lint` and `pattern-check --gate` are clean.

## Red run

Run from the repository root, after the last test edit, with the local database up.

| Command | Exit code | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api test` | 1 | 36 failed, 3876 passed |
| `pnpm --filter @archipelago/api test:int` | 1 | 11 failed, 1096 passed |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 8 failed, 1443 passed |

| Failing tests | Where |
| --- | --- |
| unit: `weekDaysOf` (5) | stub throws (the Tuesday case: expected RangeError) |
| unit: `daysOf` (1), `goalsWithTimeOf` (2), `minutesPerGoalOf` (2) | stub throws |
| unit: "gives the Tracked Time… one minutes read" | `this.minutes.byGoal is not a function` (the code still calls the old read) |
| unit, fake swapped: 10 cases of `get-dashboard.spec.ts`, 7 of `week-attention.spec.ts`, the 8 other cases of `get-week-review.spec.ts` that read a week | same TypeError |
| int: 9 minutes cases | stub `minutesByGoalAndDay` throws |
| int: other-Workspace case; contract case | `toEqual` misses `dayMinutes`; `toHaveProperty('dayMinutes')` |
| e2e: 3 updated review cases | `toEqual`: body lacks `weeklyAttention` |
| e2e: 4 new review cases | `weeklyAttention`: expected array → undefined |
| e2e: OpenAPI case | `required` does not include `weeklyAttention` |

The five contribution use-case specs and the response DTO spec pass: their change is setup only.

## Test file hashes

Paths under `apps/api/`.

| Test file | SHA-256 |
| --- | --- |
| `src/modules/analytics/application/get-dashboard.spec.ts` | `9f2acc1ed624939d6b3b19e3156e7a04f47a7c7fccf3fd0856deb542e382fa40` |
| `src/modules/analytics/application/get-week-attention.int-spec.ts` | `f2d6dec463cb6b50962757828ab6abd82b53e3384e9aa219463d7685fd522c71` |
| `src/modules/analytics/application/week-attention.spec.ts` | `c230a8a2bc0bb8e97643836dbbba3ef4ecdb11983bc8e3f66851ad4590bb5112` |
| `src/modules/analytics/domain/week-attention.spec.ts` | `17eb9bda0269df5968aa84b7e9e2ad9505af2b29b6f436bb2f22458e6213b190` |
| `src/modules/analytics/presentation/week-attention.response.dto.spec.ts` | `45c14b34d37051e510e96e563c34117abc039a48335a0528334829c8d68cf990` |
| `src/modules/contributions/application/create-contribution.spec.ts` | `bfddaa8f439830bd2dae66c6ea898805e139b3003e550fe1e06d32d111696230` |
| `src/modules/contributions/application/delete-contribution.spec.ts` | `92f281161bad7ac675efda6ae5d4f9d217160bf0b1e1be81939221096a0febcd` |
| `src/modules/contributions/application/get-contribution-total.spec.ts` | `d75707030ed97d0c992387c68a85caac3c423bb792afabfa9b7eba3ab14adb7c` |
| `src/modules/contributions/application/list-contributions.spec.ts` | `d3991f8017cff6952e9cd10748760e89e1c7fc93765a310cfb5f3d0c32657696` |
| `src/modules/contributions/application/update-contribution.spec.ts` | `5bd1c20911028e304304a8aab928cf104fe0fe48d9ea7fc58d66ce453a01c875` |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` | `db6ef5730c17302aa2fbf68e550a287e3d67c7c1582c66b9752794960145d573` |
| `src/modules/reflections/application/get-week-review.spec.ts` | `77edd7e5d0f9ae419bdd804e6e68bd570d1a537512bc5719ee31f8f2a1f9c94b` |
| `src/modules/weeks/domain/week.spec.ts` | `ef94c41c4b922ec90c7aab689ca92fadff18b95b71c3f313ab44cbf7fac04783` |
| `test/openapi.e2e-spec.ts` | `84bcf0ffd4039abb4e41beb7ddfa97a94e3f65ccabf40281689fbb0297e002ea` |
| `test/reflections-week-review.e2e-spec.ts` | `1db3d655f2de30ea1b0f1ae95ece279fd1ae1480d16e98e6e6d563d1ace4a51a` |
| `src/modules/reflections/domain/weekly-attention.spec.ts` | `0605f0115bb2f91b8f852c288cfc47d737233ce4143ec8d0b7f106c2d398c6f3` |
