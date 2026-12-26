---
artifact_type: implementation_plan
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T09:08:30Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-04-api — Implementation plan

## Approach

The one minutes read behind `WeekAttention.of` becomes finer: it groups by Goal and day instead of by
Goal. `analytics` first adds the rows up per Goal, so `weekAttentionOf` and all its figures stay as they
are, and passes the rows on as `dayMinutes`. `GetWeekReview` builds `weeklyAttention` in memory from the
attention it already has and the seven dates that `weeks` gives. This is the simplest way to meet AC-2:
one statement feeds the cells and the Tracked Time, so no snapshot, lock or second read is needed. No
endpoint, table, migration, module dependency or library is added.

## Changes

Paths under `apps/api/src/modules/` unless they start at the repository root. The implementor works in
this order.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `weeks/domain/week.ts` (modify) | `weekDaysOf(weekStart: string): string[]`: Monday to Sunday, `YYYY-MM-DD`; `assertMonday` first, as `weekEndOf` | AC-1 |
| 2 | `weeks/application/week-calendar.ts` (modify) | `weekDaysOf(weekStart: string): string[]`, synchronous, delegates to #1 as `weekEndOf` does. `contracts/index.ts` exports the class already | AC-1 |
| 3 | `contributions/application/contribution-repository.ts` (modify) | Abstract `minutesByGoalAndDay(query: { workspaceId: string; from: string; before: string }, tx: TransactionContext): Promise<{ goalId: string; date: string; minutes: number }[]>` replaces `minutesByGoal` | AC-1, 4 |
| 4 | `contributions/application/contribution-minutes.ts` (modify) | `type GoalDayMinutes = { goalId: string; date: string; minutes: number }`; `byGoalAndDay(query, tx): Promise<GoalDayMinutes[]>`, same query as #3, replaces `byGoal`. `GoalMinutes` and `allTimeByGoal` stay; the class comment names the day | AC-1, 2 |
| 5 | `contributions/contracts/index.ts` (modify) | Also exports the type `GoalDayMinutes` | AC-1 |
| 6 | `contributions/infrastructure/prisma-contribution-repository.ts` (modify) | #3 as one `$queryRaw` in place of `minutesByGoal`: same `WHERE`, grouped by `goal_id` and the `date` column, date out through `to_char`, the sum as a `Number`. No order | AC-1, 4 |
| 7 | `analytics/domain/week-attention.ts` (modify) | `minutesPerGoalOf(rows: readonly MinutesRow[]): MinutesRow[]`: one row per Goal with the sum of its rows. `weekAttentionOf` is not changed | AC-2 |
| 8 | `analytics/application/week-attention.ts` (modify) | Calls `byGoalAndDay` once with the range of today, gives `minutesPerGoalOf(rows)` to `weekAttentionOf`, answers the rows as `WeekAttentionRead.dayMinutes: GoalDayMinutes[]` (type comment: no order, no row for a day without time) | AC-2, 5 |
| 9 | `reflections/domain/weekly-attention.ts` (create) | Two pure functions, no import of a contract. `goalsWithTimeOf<T extends { goalId: string; minutes: number }>(attention: { goals: T[]; current: { goals: T[]; unplannedGoals: T[] } \| null }): T[]`, the order of spec → Domain rules; `daysOf(goalId: string, dates: string[], rows: { goalId: string; date: string; minutes: number }[]): { date: string; minutes: number }[]`, one cell per date given | AC-1, 3, 4 |
| 10 | `reflections/application/get-week-review.ts` (modify) | New last constructor parameter `calendar: WeekCalendar`. `type WeekReviewGoalDaysRead = ReviewedGoal & { days: { date: string; minutes: number }[] }`; `WeekReviewRead.weeklyAttention: WeekReviewGoalDaysRead[]`. Built from `attention` and `calendar.weekDaysOf(week)` with #9 in a small helper without `await`; the order of the reads does not change | AC-1–4 |
| 11 | `reflections/presentation/week-review.response.dto.ts` (modify) | `WeekReviewDayResponseDto` (`date`, `minutes`), `WeekReviewGoalDaysResponseDto extends OmitType(AttentionGoalResponseDto, ['minutes'])` with `days`, and `WeekReviewResponseDto.weeklyAttention`: fields and bounds of spec → Response DTO. `date` is decorated as `PastWeekResponseDto.weekStart` is (`format: 'date'`). Mapped with `liveGoalOf` and named `days` fields, never by spreading the read | AC-1 |
| 12 | `reflections/presentation/reflections.controller.ts` (modify) | The `@ApiOperation` description also names the time by Goal and day. Nothing else | contract |
| 13 | `reflections/reflections.module.ts` (modify) | `GetWeekReview` also gets `WeekCalendar`; `WeeksModule` is imported already | all |
| 14 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `openapi:generate`; never edited by hand | contract |

- #7 is not optional before `weekAttentionOf`: given several rows of one Goal it would list the Goal
  several times and count only its last day in a version.
- At run time a planned Goal carries `minutes`, `actual` and `plannedAttention` into #10; #11 keeps them out
  of the body.

## Impact

- **Unchanged:** the accepted and refused weeks, E1–E5, `attention`, `progress`, and the answers and schemas
  of `GET /reflections/weeks`, `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention`. The
  last two map named fields, so `dayMinutes` stays inside (AC-5).
- **Removed:** `byGoal` and `minutesByGoal`. `WeekAttention.of` is their only caller under `src`; nothing in
  `scripts` or `test/support` calls them.
- **Queries:** the same number per request as today, one statement in place of one, over the index
  `contributions_workspace_id_date_id_idx`. It returns at most seven rows per Goal with time in the week,
  also for the Dashboard. Building the cells passes the week's rows once per Goal in memory; both are
  bounded by the Contributions of one week (20 on the D67 profile).
- **Transaction:** the same short read under READ COMMITTED, no lock. The status is still read before the
  minutes, so `finalized` comes with final cells.
- **Writes:** none, so no retry, stale-version or half-way case.
- **Generated client:** equal `minItems` and `maxItems` make the pinned generator (0.99.0) emit `days` as a
  tuple of seven `WeekReviewDayResponseDto`, tried here on a sample schema. It is assignable to an array
  and right for the contract; US-08-04-web and US-08-05-web will meet it. In #11 the property stays an
  ordinary array.
- **Regressions to watch:** a Goal with time on several days listed twice or undercounted (#7);
  `minutes`, `actual`, `plannedAttention` or `deviation` in an item of `weeklyAttention`.
- **Web:** nothing in `apps/web` reads this endpoint yet; a new field breaks no caller.
- **At acceptance, not in this diff:** the `contributions`, `weeks`, `analytics` and `reflections` rows of the
  module map and the Week row of `api-patterns.md` §4.

Existing tests that need only new setup (TEST_FIRST):

- `FakeContributionRepository` in five specs of `contributions/application/` (`create-`, `update-` and
  `delete-contribution`, `list-contributions`, `get-contribution-total`): `minutesByGoal` becomes
  `minutesByGoalAndDay`, still rejecting `unused`.
- The minutes fakes of `week-attention.spec.ts`, `get-dashboard.spec.ts` and `get-week-review.spec.ts` answer
  `byGoalAndDay`, each row with a date of the week. In `get-dashboard.spec.ts` `contributed` becomes
  `GoalDayMinutes[]`; `allTime` stays `GoalMinutes[]`.
- `get-week-review.spec.ts` passes the real `calendar` of its `setup` as the new last argument.
- `analytics/presentation/week-attention.response.dto.spec.ts`: `read()` gets a `dayMinutes` with one row,
  not empty, so its exact-keys case also shows that the rows do not leak (AC-5).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `UnitOfWork.run`; its `tx` goes to the contract calls and only the adapter opens it. READ COMMITTED is why there is one statement: #6, #8, #10 |
| 3 | Tests | Pure rules and use cases without a database; SQL in the `*.int-spec.ts`; wiring in `test/*.e2e-spec.ts` |
| 4 | Conventions | ADR-006 (a day is a `YYYY-MM-DD` string), ADR-011 (the read filters by `workspace_id`), ADR-014 and ADR-017 (the dates come from `weeks`, `Temporal` stays in its domain): #1, #2, #6, #10 |
| 6 | Persistence | Raw SQL with `::date` in and `to_char` out, never a `Date`; no model, table or log call: #6 |
| 7 | HTTP and errors | New class names no other module uses, error mapping untouched, client regenerated and committed: #11, #12, #14 |
| 8 | Authentication | Guard and `CallerWorkspace` as today; no resource is loaded by an ID from the request: #10 |

## Migration

None: no schema change and no index.

## Decisions

| Decision | Choice and reason |
| --- | --- |
| Where the rows are added up per Goal | `analytics/domain`, in front of `weekAttentionOf` (spec → Domain rules). Making `weekAttentionOf` accept several rows per Goal would touch the one formula of BR-024 |
| Generic, structural types in #9 | `reflections/domain` then imports no contract, whose index also exports NestJS response classes; same choice as `goal-progress.ts` |
| No order in the SQL | No reader needs one: the order of Goals comes from `weekAttentionOf`, that of days from `weekDaysOf` |
| Library or ADR | None |

The spec review has no finding to answer.

## AC → test matrix

Paths under `apps/api/`; "e2e file" = `test/reflections-week-review.e2e-spec.ts`; "int file" =
`src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts`. Levels
are those of the spec.

New cases:

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | unit | `src/modules/weeks/domain/week.spec.ts` (new `describe`) | `weekDaysOf`: the seven literal dates across a month end, a year end, 29 February and for `9999-12-20`; a Tuesday throws `RangeError` |
| AC-1 | unit | `src/modules/reflections/domain/weekly-attention.spec.ts` (create) | `daysOf`: `0` for a date without a row; the order of the dates given with rows in another order; another Goal's row on the same date not taken |
| AC-1 | integration | int file | two days of a Goal are two rows with their dates; two Goals on one day are two rows |
| AC-1, 2, 3 | e2e | e2e file | with a plan, a new case with the seed below: literal `weeklyAttention`, exact item and day fields; the sum of all cells is `attention.trackedMinutes`; each Goal's sum is its `minutes` in `attention.goals`, same set of Goals |
| AC-1 | e2e | e2e file | a `finalized` week with time: status and literal `weeklyAttention` |
| AC-2 | unit | `src/modules/analytics/domain/week-attention.spec.ts` (new `describe`) | `minutesPerGoalOf`: several rows of one Goal, not adjacent, become one with their sum, another Goal keeps its own; no rows give none |
| AC-2 | unit | `src/modules/reflections/application/get-week-review.spec.ts` | one source: the fake answers one Goal on two days and another on one; the minutes read is called once; `trackedMinutes`, `attention.goals` and `weeklyAttention` (seven real dates) all follow those rows |
| AC-3 | unit | `weekly-attention.spec.ts` | `goalsWithTimeOf`: plan order wins over more minutes; a planned Goal with 0 minutes left out; `unplannedGoals` follow in the order given; `current: null` keeps the order of `goals` |
| AC-3 | e2e | e2e file | without a plan: three Goals, two with equal minutes; most minutes first, the equal ones by Goal ID, inserted in the other order |
| AC-4 | e2e | e2e file | a plan and no time: `weeklyAttention` is `[]` |
| Contract | e2e | `test/openapi.e2e-spec.ts` (new case) | `weeklyAttention` a required array; item (`archived`, `completed`, `days`, `goalId`, `name`, `project`) and day (`date`, `minutes`) with exactly these fields, all required, none nullable; `days` with `minItems` and `maxItems` 7; `minutes` an integer, minimum 0, no maximum |

Existing cases whose expectation changes:

| AC | Level | Test file | Case → new expectation |
| --- | --- | --- | --- |
| AC-1 | integration | `update` int file | "sums the minutes of each Goal as a number, one row per Goal (AC-1)" → one row per Goal and day, each with `date: '2026-03-11'`; the sums stay 75 and 15, still a number |
| AC-1 | integration | `update` int file | "counts a Contribution of an archived, a Completed and an archived-Project Goal (AC-1, BR-022)" → each row also has its `date` |
| AC-4 | integration | `update` int file | "counts a Contribution on %s (counted: %s) (AC-1)" (Sunday before, Monday, Sunday, Monday after) and "leaves out the Contributions of another Workspace (AC-5, NFR-002)" → rows also have their `date` |
| AC-2, 5 | e2e | `update` e2e file | "answers the whole review, Original and Current with unrounded shares and deviations (AC-1)" → only `weeklyAttention` is added: a, b, c, each with its minutes on `2026-03-03` and six zeros; d has no time and is absent. Seed and every other value stay |
| AC-4 | e2e | `update` e2e file | "answers zero Tracked Time and null versions without a plan or time, and writes no week row (AC-2)" and "takes no plan, Contribution or finalized state from another Workspace (AC-5)" → the caller's body also has `weeklyAttention: []` |
| AC-2 | unit | `update` `src/modules/analytics/application/week-attention.spec.ts` | "reads the week of the caller Workspace from the week start to the Monday after, in the caller transaction (AC-1, AC-7)" and "reads one week per call and hands the caller transaction, not a new one, to every collaborator (AC-7)" → the same assertions on `byGoalAndDay`; "does not ask for summaries when there are no Contributions and no plan (AC-1)" → the read also has `dayMinutes: []` |
| AC-4 | integration | `update` `src/modules/analytics/application/get-week-attention.int-spec.ts` | "answers null versions, 0 minutes and no goals to a user of another Workspace, …" → the read also has `dayMinutes: []`; "answers through the WeekAttention contract the same value as the use case, …" → `dayMinutes` compared without order, the rest as today |
| AC-5 | unit | `update` `src/modules/analytics/application/get-dashboard.spec.ts` | "does not read the minutes of a previous week until the finalized state has resolved (AC-1)" → the same assertions on `byGoalAndDay` |
| AC-2, order of reads | unit | `update` `get-week-review.spec.ts` | "reads neither week rows nor minutes for a week it refuses (AC-4)", "reads the Workspace, history, clock, week row, minutes, … once each, … (Persistence)" and "does not read the minutes until the finalized state has resolved (AC-1)" → the same assertions on `byGoalAndDay`, same counts |

Existing cases that cover a spec row as they are: `analytics/domain/week-attention.spec.ts`, the two
order cases named in the spec (AC-3); `test/analytics-dashboard.e2e-spec.ts` and
`test/analytics-week-attention.e2e-spec.ts`, the two cases named in the spec (AC-5); e2e file, "shows the
new Actual after a Contribution of a pending week is added, edited and deleted (AC-3)" (WR-AC-17).

Notes for TEST_FIRST:

- Seed of the new case with a plan, week `2026-03-02`, Goals a < b < c < d by ID: version 1 plans d, a, c, b;
  version 2 plans d, a, c. d has 10 minutes on Monday and is Completed after the confirm; a has 10 and 15
  on Tuesday and 5 on Sunday; b has 60 on Wednesday and is archived after the confirm; c has none. Expected
  order: d, a, b. So plan order contradicts both the minutes and the IDs.
- Live fields come from the file's `liveRowsOf`. Write the seven dates as literals, not with `weekDaysOf`.
- The "[]" with a plan is its own assertion: the existing case compares only `body.attention`.
- In the int file, compare rows without order; the `describe` title and the local `byGoal` helper follow
  the new method. The empty-week case and the two `allTimeMinutesByGoal` cases keep their expectations.
- No separate test of the `WeekCalendar.weekDaysOf` delegate or of the response mapping: the
  `GetWeekReview` case over the real calendar and the e2e bodies cover them. No manual check.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`; the first two one after the other:

- `pnpm --filter @archipelago/api test:int`
- `pnpm --filter @archipelago/api test:e2e` (includes the OpenAPI drift test)
- `pnpm --filter @archipelago/api openapi:generate` changes nothing more in `packages/api-client`
- `pnpm typecheck` and `pnpm build` over all packages: `apps/web` compiles against the regenerated types
