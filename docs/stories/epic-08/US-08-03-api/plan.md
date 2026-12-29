---
artifact_type: implementation_plan
story: US-08-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T06:54:24Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-03-api — Implementation plan

## Approach

`GET /reflections/weeks/{week}` keeps its route and gets one more part, `progress`. `weeks` answers the
asked past week together with its boundaries as instants, `goals` answers two new unlocked reads over
the stored Progress Events, and `GetWeekReview` joins them with the Goals it already has in
`attention`. The set and its order are two one-line pure functions in `reflections/domain`. This is the
simplest way: no table, index, migration, library or endpoint, and the plan, the minutes and the
timezone history are not read a second time.

## Changes

Paths under `apps/api/src/modules/` unless they start at the repository root. The implementor works in
this order.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `weeks/domain/week.ts` (modify) | `weekBoundsOf(history: readonly TimeZoneEntry[], weekStart: string): { start: Date; end: Date }`: spec → Boundaries, from the existing `dayBoundsOf`, `timeZoneOfWeek` and `weekAfter`. The end is the same start rule applied to the next Monday, through one private helper | AC-5 |
| 2 | `weeks/application/week-calendar.ts` (modify) | `interface PastWeek extends WeekRef { weekEnd: string; bounds: { start: Date; end: Date } }`; `pastWeek(workspaceId: string, weekStart: string, tx: TransactionContext): Promise<PastWeek \| null>`. One `listOf`, one `clock.now()`; the range from `pastWeeksOf` with `before` = `weekAfter(weekStart, 1)`, `take: 1`, as `ReviewableWeek` asks today; bounds only for an accepted week. A history without an entry for now still throws (E5), it is not `null` | AC-5 |
| 3 | `weeks/contracts/index.ts` (modify) | Also exports the type `PastWeek` | AC-5 |
| 4 | `goals/application/goal-repository.ts` (modify) | Two abstract methods: `goalIdsWithProgressIn(query: { workspaceId: string; from: Date; before: Date }, tx): Promise<string[]>` and `startAndEndProgressOf(query: { workspaceId: string; goalIds: string[]; from: Date; before: Date }, tx): Promise<{ goalId: string; start: number; end: number }[]>`, the second with one row for every given ID | AC-1, 4 |
| 5 | `goals/application/goal-references.ts` (modify) | `goalIdsWithProgressIn(ref: { caller: Caller; from: Date; before: Date }, tx): Promise<string[]>` and `startAndEndProgressOf(ref: { caller: Caller; goalIds: string[]; from: Date; before: Date }, tx): Promise<ReadonlyMap<string, { start: number; end: number }>>`. Thin: Workspace from `caller`, rows to a map. No branch for an empty list (spec, F1). `contracts/index.ts` exports the class already | AC-1, 4 |
| 6 | `goals/infrastructure/prisma-goal-repository.ts` (modify) | Both reads as one `$queryRaw` each, no lock, in the query shapes of Decisions; instants bound as `progressEventPageOf` binds its cursor. The `0` without an earlier Event is given here and nowhere else | AC-1, 2, 4 |
| 7 | `reflections/domain/goal-progress.ts` (create) | `plannedGoalIdsOf(current: string[], original: string[]): string[]` (AC-3 order), `activeGoalIdsOf(withTime: string[], withEvent: string[]): string[]` (AC-4 order, sorts `withEvent` by ID without changing the argument), `progressChangeOf(progress: { start: number; end: number }): number`. IDs only, no import of a contract | AC-1, 3, 4 |
| 8 | `reflections/application/reviewable-week.ts` (modify) | `of(…): Promise<PastWeek>` through `calendar.pastWeek`; `null` → `WeekNotReviewableError`. Its `pastWeeks` / `weekAfter` calls go | AC-5 |
| 9 | `analytics/presentation/week-attention.response.dto.ts` (modify) | `liveGoalOf(goal: Omit<AttentionGoalRead, 'minutes'>)`: the five live fields split out of `goalOf`, which becomes `liveGoalOf` plus `minutes`. Answers unchanged | AC-1 |
| 10 | `analytics/contracts/index.ts` (modify) | Also exports the type `AttentionGoalRead` and the mapper `liveGoalOf` | AC-1 |
| 11 | `reflections/application/get-week-review.ts` (modify) | New last constructor parameter `goals: GoalReferences`; steps 2–4 of spec → Contracts and modules, after `attention`. Types and notes below the table | AC-1–5 |
| 12 | `reflections/presentation/week-review.response.dto.ts` (modify) | `WeekReviewGoalProgressResponseDto extends OmitType(AttentionGoalResponseDto, ['minutes'])` with `start`, `end` (`integer`, 0 to 100) and `change` (`integer`, −100 to 100); `WeekReviewResponseDto.progress`, required array of it; mapped with `liveGoalOf` and the three numbers, never by spreading the read | AC-1 |
| 13 | `reflections/presentation/reflections.controller.ts` (modify) | `@ApiOperation` description also names the Goals' progress (BR-030). Nothing else | contract |
| 14 | `reflections/reflections.module.ts` (modify) | Imports `GoalsModule`; `GetWeekReview` also gets `GoalReferences` | all |
| 15 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `openapi:generate`; never edited by hand | contract |

Notes for #11:

- `WeekReviewGoalProgressRead = Omit<AttentionGoalRead, 'minutes'> & { start: number; end: number; change: number }`;
  `WeekReviewRead` gets `progress: WeekReviewGoalProgressRead[]`.
- `bounds` is taken out of the reviewed week before the rest is spread into the answer.
- The live fields come from `attention` by Goal ID (the planned Goals of both versions, or
  `attention.goals`). Only the IDs missing there, possible only without a plan, go to `summariesOf`; a
  `GoalSummary` names its ID `id`, not `goalId`.
- The progress part is a private method that takes the attention read, the bounds, the caller and `tx`,
  so `execute` stays a list of steps.

## Impact

- **Unchanged:** the accepted and refused weeks, E1–E5, `attention`, and the answers and schemas of
  `GET /reflections/weeks`, `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention`.
  `WeekCalendar.pastWeeks` stays for `ListPastWeeks`; `dayBounds` and its callers in `focus` and `goals`
  are not touched (R3).
- **Module direction:** `reflections` → `goals` is new; `goals` imports neither `reflections` nor
  `analytics`, so there is no cycle (R12).
- **Existing tests, setup only (TEST_FIRST).** Ten fakes extend the abstract `GoalRepository`, not only
  the one the spec names, and `typecheck` fails until each has both methods of #4 (rejecting `unused`, as
  their other methods): in `goals/application/` the specs `update-goal-progress`, `create-goal`,
  `update-goal`, `list-goal-progress-events`, `get-goal`, `list-goals`, `count-goals-by-project`; in
  `apps/api/test/support/` `goal-references-fakes.ts`, `goal-transition-unit.ts`, `goal-status-unit.ts`.
  `get-week-review.spec.ts` passes its `goals` fake, with both reads, as the new argument.
- **Queries:** fixed, as spec → Persistence. The Event-ID read costs one index probe per Goal of the
  Workspace; start and end cost two index reads per reviewed Goal, each within that Goal's own Events.
  At most two values per Goal come back.
- **Transaction:** the same short read under READ COMMITTED, no lock. Progress is awaited after the
  status, so `finalized` comes with final values; `pending` beside values that became final meanwhile is
  accepted (spec, Contracts and modules).
- **Writes:** none, so no retry, stale-version or half-way case.
- **Regressions to watch:** `minutes`, `plannedAttention`, `actual` or `deviation` of an `attention` Goal, or
  `bounds`, leaking into the body; the whole-body e2e case catches both.
- **Web:** nothing in `apps/web` reads this endpoint yet; a new field breaks no caller.
- **At acceptance, not in this diff:** the `reflections`, `goals`, `weeks` and `analytics` rows of the
  module map and the ADR-014 row of `api-patterns.md` §4.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | The one `UnitOfWork.run` of the use case; its `tx` goes to every contract call, and only the adapter opens it: #2, #5, #6, #11 |
| 3 | Tests | Pure rules and the use case without a database; SQL in one `*.int-spec.ts`; wiring in `test/*.e2e-spec.ts`; Events removed by `cleanIdentity()` |
| 4 | Conventions | ADR-006 (instants as `Date`), ADR-011 (both reads filter by `workspace_id`), ADR-014 (the boundaries come from `weeks`), ADR-017 (`Temporal` stays in `weeks/domain`): #1, #2, #6 |
| 6 | Persistence | No model, table or log call. Raw SQL with bound parameters, as the module's other reads: #6 |
| 7 | HTTP and errors | Response class with a name no other module uses, error mapping untouched, client regenerated and committed: #12, #13, #15 |
| 8 | Authentication | Guard and `CallerWorkspace` as today; no resource is loaded by a client-given ID, so no `assertWorkspaceResource`: #5, #11 |

## Migration

None: no schema change and no index (first row of Decisions).

## Decisions

| Decision | Choice and reason |
| --- | --- |
| Index for "Goals with an Event in the week" (R16) | **None; the query shape makes it unnecessary.** `goalIdsWithProgressIn` starts from `app.goals` of the Workspace and tests `EXISTS` on its Events in `[from, before)`, so the present index `(goal_id, occurred_at, id)` serves it and each Goal comes once. `SELECT DISTINCT goal_id` over `goal_progress_events` by `workspace_id` is not used: it scans the Events of all Workspaces. Measured here on temporary tables, 5,000 Goals (D67: 100 accounts × 50) and 500,000 Events (my assumption, D67 gives no number): 0.5 ms against 17 ms. `goals` itself has no index by Workspace, as for the existing Goal lists; at this size its scan is part of the 0.5 ms |
| Query shape of `startAndEndProgressOf` | From the given IDs, two lateral reads of one row each: `occurred_at` strictly before `from` / `before`, order `occurred_at DESC, id DESC` (R5), filtered by `goal_id` and `workspace_id`. Same data, 50 Goals with 100 Events each: 4 ms. No window function over whole histories |
| F2 of the spec review | Kept: an ID of another Workspace or without Events answers `0` / `0`, with no extra Goal read. The doc comment of #5 says so, since the sibling methods throw |
| Where the five live fields are mapped | `liveGoalOf` split out of `goalOf` (#9), used through the contract. Reusing `goalOf` as it is would need an invented `minutes`; a mapper in `reflections` would be a second copy |
| Domain functions over IDs | The order rules need nothing else, and `reflections/domain` then imports no contract, whose index also exports NestJS response classes |
| Library or ADR | None. ADR-014 already names the boundary operation (R2) |

## AC → test matrix

Paths under `apps/api/`; "e2e file" = `test/reflections-week-review.e2e-spec.ts`; "int file" =
`src/modules/goals/application/goal-references.progress-in-week.int-spec.ts` (create), which calls the
contract over the real adapter through `compileGoalsTestModule`. Levels are those of the spec.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | integration | int file | Events 1 ms before `from`, at `from`, 1 ms before `before`, at `before`: `start` is the first value, `end` the third |
| AC-1 | integration | int file | two Events with one timestamp and given IDs, inserted in either order: the greater ID wins |
| AC-1 | integration | int file | one call, several Goals: own values each; first Event in the week → `start: 0`; no Event → `0` / `0`; another Workspace's Goal with Events → `0` / `0` |
| AC-1, AC-3 | e2e | `update` e2e file, "answers the whole review, Original and Current with unrounded shares and deviations (AC-1)" | The body also has `progress`, in the order a, d, b: a 20 → 35, `change: 15`; d (archived) with its last Event before the week, `change: 0`; b (Completed, only in the Original) 60 → 45, `change: -15`. c, outside both versions with time, also gets an Event in the week and is absent. a also has an Event after the week and another current progress. Exact item fields |
| AC-2 | e2e | e2e file | with a plan: a Goal whose last Event is before the week has `start` = `end` = that value, not `0`, and `change: 0`; a Goal without Events `0`, `0`, `0` |
| AC-3 | unit | `src/modules/reflections/domain/goal-progress.spec.ts` (create) | Current in plan order, then only-Original in its order; common Goals once, ordered differently in the two versions |
| AC-4 | unit | `goal-progress.spec.ts` | Goals with time keep the given order, then Event-only Goals by ID from unsorted IDs; a Goal with both once |
| AC-4 | integration | int file | `goalIdsWithProgressIn`: an Event at `from` counts, one at `before` does not; several Events → once; Completed and archived Goals are given; another Workspace's are not. Compared without order |
| AC-4 | e2e | e2e file | no plan: a Goal with time only, an Event-only Goal and an archived Event-only Goal, with live name, state and Project; a Goal with Events only before and after the week is absent |
| AC-4 | e2e | `update` e2e file, "answers zero Tracked Time and null versions without a plan or time, and writes no week row (AC-2)" | the body also has `progress: []`; still no week row |
| AC-4 | e2e | `update` e2e file, "takes no plan, Contribution or finalized state from another Workspace (AC-5)" | the other user also has an Event in the week; the caller's body has `progress: []`, the other user's own read lists the Goal, so the seed is proven |
| AC-5 | unit | `src/modules/weeks/domain/week.spec.ts` (new `describe`) | `weekBoundsOf`: the literal instants of spec → Tests, "AC-5: Boundaries" (DST week in Kyiv, change east, change west, first week of use); end = start of the next week; agreement with `weekOfInstant` at the start, 1 ms before the end and, except for the first week, 1 ms before the start |
| AC-5 | unit | `src/modules/weeks/application/week-calendar.spec.ts` (new `describe`) | `pastWeek`: Sunday, timezone and bounds from one history and one `Clock` read; `null` for the current week and the week before the first |
| AC-5 | unit | `update` `src/modules/reflections/application/reviewable-week.spec.ts`, "accepts %s with its Sunday and timezone (AC-4, AC-5)" | the exact object also has `bounds`: from Sunday `22:00:00.000Z` before `weekStart` to `weekEnd` `22:00:00.000Z` (Kyiv, winter time, all three weeks) |
| AC-5 | e2e | e2e file | east, then west: the entries, Events and weeks of spec → Tests, "AC-5: east" and "AC-5: west"; each Event is the `change` of week `2026-03-09` and is not in week `2026-03-02` |
| Persistence | unit | `src/modules/reflections/application/get-week-review.spec.ts` | with a plan: history, `Clock`, summaries and start-and-end once each, Event IDs not read. Without a plan: (a) several Event-only Goals: Event IDs and start-and-end once, the second summaries call has only those Goals; (b) every Goal has time: no second summaries call; (c) nothing: Event IDs read, no start-and-end or summaries call |
| Order of reads | unit | `get-week-review.spec.ts` | without a plan, so that both apply: neither progress read is called until the status has resolved |
| Refusal | unit | `get-week-review.spec.ts` | a week that is not reviewable reads no progress |
| Contract | e2e | `test/openapi.e2e-spec.ts` (new case) | `progress` required; its item requires all eight fields, none nullable; `start`, `end` 0 to 100 and `change` −100 to 100 as integers; no `minutes` |

Notes for TEST_FIRST:

- `goal_progress_events` refuses an Event whose new value equals its previous one: seed distinct values.
- In `get-week-review.spec.ts` one `goals` fake serves `WeekAttention` and `GetWeekReview`; only then is a
  second summaries call visible. `setup` needs a way to answer no plan and other minutes.
- The live-field cases compare `name`, `completed`, `archived` and `project` through the file's `liveRowsOf`.
- E2e cases that compare only `body.attention` or use `toMatchObject` keep their expectations.
- No separate test of `progressChangeOf`, `liveGoalOf` or the response class: the e2e bodies cover them.
  No manual check.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`; the first two one after the other:

- `pnpm --filter @archipelago/api test:int`
- `pnpm --filter @archipelago/api test:e2e` (includes the OpenAPI drift test)
- `pnpm --filter @archipelago/api openapi:generate` changes nothing more in `packages/api-client`
- `pnpm typecheck` and `pnpm build` over all packages: `apps/web` compiles against the regenerated types
