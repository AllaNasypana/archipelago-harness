---
artifact_type: implementation_plan
story: US-08-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T21:04:11Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-02-api — Implementation plan

## Approach

`reflections` gets one more use case, `GetWeekReview`, behind `GET /reflections/weeks/{week}`. It
checks the week with the existing `WeekCalendar.pastWeeks`, reads the time of finalization, then asks
`WeekAttention.of` for the figures and adds each deviation with the `deviationOf` of `analytics`.
`analytics` only publishes what it already has: the function, three response classes and their mapping.
This is the simplest way: no new formula, repository, table, library or `weeks` operation. The one new
class besides the use case, `ReviewableWeek`, exists because US-08-06-api and US-08-08-api refuse the
same weeks (spec, Domain rules).

## Changes

Paths under `apps/api/src/modules/` unless they start at the repository root. The implementor works in
this order.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `reflections/domain/errors.ts` (create) | `class WeekNotReviewableError { readonly code = 'week_not_reviewable' }`, a plain class as `WeekFinalizedError` in `weeks/domain/errors.ts` | AC-4 |
| 2 | `analytics/presentation/week-attention.response.dto.ts` (modify) | Export the existing `goalOf(goal: AttentionGoalRead)`, private today; `plannedGoalOf` and `versionOf` are exported already. Nothing else changes | AC-1 |
| 3 | `analytics/contracts/index.ts` (modify) | Also exports `deviationOf` (stays in `domain/dashboard.ts`); the types `AttentionPlannedGoalRead` and `VersionAttentionRead`; the classes `AttentionGoalResponseDto`, `AttentionPlannedGoalResponseDto`, `VersionAttentionResponseDto`; the mappers `goalOf`, `plannedGoalOf`, `versionOf` | AC-1 |
| 4 | `reflections/application/reviewable-week.ts` (create) | `class ReviewableWeek`, constructor `(calendar: WeekCalendar)`; `of(ref: { workspaceId: string; week: string }, tx: TransactionContext): Promise<{ weekStart: string; weekEnd: string; timeZone: string }>`. `pastWeeks` with `before` = `weekAfter(week, 1)` and `take: 1`; answers that week when its `weekStart` is the asked one, else throws #1. `week` is a Monday up to `LAST_WEEK_START` (#6) | AC-4, 5 |
| 5 | `reflections/application/get-week-review.ts` (create) | `class GetWeekReview`, constructor `(unitOfWork, callerWorkspace, reviewableWeek, weekStatus, attention)`; `execute(query: { userId: string; week: string }): Promise<WeekReviewRead>`. The five steps of spec → Contracts and modules, awaited in that order in one Unit of Work. Types below the table | AC-1–5 |
| 6 | `reflections/presentation/week-review.params.dto.ts` (create) | `WeekReviewParamsDto { week: string }` with `IsMonday` and `IsCalendarDate`, both `{ max: LAST_WEEK_START }`; same shape as `WeekAttentionParamsDto` | AC-4 |
| 7 | `reflections/presentation/week-review.response.dto.ts` (create) | Four classes, below the table; `WeekReviewResponseDto.from(read: WeekReviewRead): WeekReviewResponseDto` builds on `PastWeekResponseDto.from` and the mappers of #3 | AC-1, 2 |
| 8 | `reflections/presentation/reflections.controller.ts` (modify) | Second constructor parameter `GetWeekReview`; `@Get('weeks/:week') getWeekReview(principal, params: WeekReviewParamsDto): Promise<WeekReviewResponseDto>` with guard, `no-store` and OpenAPI as `listPastWeeks`. `WeekNotReviewableError` becomes `ApiErrorException(400, 'validation_failed', { week: [error.code] })`; any other error is rethrown unchanged | AC-1, 4 |
| 9 | `reflections/reflections.module.ts` (modify) | Imports `AnalyticsModule`, which already exports `WeekAttention`; provides `ReviewableWeek` over `[WeekCalendar]` and `GetWeekReview` over `[UnitOfWork, CallerWorkspace, ReviewableWeek, WeekStatus, WeekAttention]`. Exports nothing | all |
| 10 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `openapi:generate`; never edited by hand | contract |

Types of #5, exported for #7:

- `ReviewVersionRead = Omit<VersionAttentionRead, 'goals'> & { goals: (AttentionPlannedGoalRead & { deviation: number | null })[] }`
- `WeekReviewRead = PastWeekItem & { attention: Pick<WeekAttentionRead, 'trackedMinutes' | 'goals'> & { original: ReviewVersionRead | null; current: ReviewVersionRead | null } }`;
  `PastWeekItem` is the one of `list-past-weeks.ts`.

Classes of #7; the names are used by no other module, and OpenAPI keys schemas by class name. The
model is `analytics/presentation/dashboard.response.dto.ts`:

| Class | Built from |
| --- | --- |
| `WeekReviewPlannedGoalResponseDto` | extends `AttentionPlannedGoalResponseDto`; adds `deviation`, nullable number |
| `WeekReviewVersionResponseDto` | extends `OmitType(VersionAttentionResponseDto, ['goals'])`; `goals` of the class above. `unplannedGoals` is inherited, so it has no `deviation` |
| `WeekReviewAttentionResponseDto` | `trackedMinutes`, `goals: AttentionGoalResponseDto[]`, `original` and `current` (`type: () => X, nullable: true`) |
| `WeekReviewResponseDto` | extends `PastWeekResponseDto`; adds the required `attention` |

## Impact

- **Unchanged:** answers and OpenAPI schemas of `GET /reflections/weeks`,
  `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention`; #2 and #3 add exports only.
  `WeekAttention`, `weeks`, `focus` and `contributions` are not touched. `app.module.ts` registers
  both modules already.
- **Module direction:** `reflections` → `analytics`, decided in the module map; `analytics` imports
  nothing of `reflections`, so there is no cycle.
- **Existing tests:** no expectation changes, so the matrix has no `update` row. No test constructs
  `ReflectionsController`.
- **Test support (setup only, TEST_FIRST):** `finalizeWeek` in `apps/api/test/support/week-fixtures.ts`
  gets an optional third parameter `finalizedAt?: Date`, default the database `now()` as today.
  Confirming a plan creates the week row, so `insertWeek` would collide with it. Suites of `focus`,
  `weeks`, `goals` and `analytics` call the helper; its default must not change.
- **Queries:** a fixed number, whatever the number of Goals and past weeks: Workspace, timezone history,
  week row, minutes by Goal, plan versions, and the Goal summaries of `GoalReferences.summariesOf`
  (none without a Goal). One history read and one `Clock` read: `WeekAttention.of` takes the week #4
  resolved, so no `weekOf` or `positionOf` call is added. The answer grows with the Goals of one week.
- **Transaction:** one short read under READ COMMITTED; no lock, no week row created. The status is
  awaited before the minutes, so `finalized` always comes with the final minutes. `pending` beside
  minutes that became final meanwhile is accepted (spec, step 3 before step 4).
- **Writes:** none, so no retry, stale-version or half-way case.
- **Regression to watch:** a `500` for a Workspace without a timezone entry must not be turned into
  the `400` of #8.
- **At acceptance, not in this diff:** the `reflections` and `analytics` rows of the module map.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One short `UnitOfWork.run`, the same `tx` for every contract call; the finalized state is read through `WeekStatus`, unlocked, without `assertOpen`: #4, #5 |
| 3 | Tests | Unit cases without a database; PostgreSQL only in `test/*.e2e-spec.ts`; explicit timezone entries through `weekCaller` |
| 4 | Conventions | ADR-006 (dates as strings, instant as `Date` until the DTO), ADR-011, ADR-014 and ADR-017 (no date arithmetic outside `weeks`: `weekAfter` of the contract): #4, #5, #7 |
| 7 | HTTP and errors | `IsMonday` and `IsCalendarDate` from their homes, own params DTO, domain error mapped in `presentation/`, nullable nested object as `type: () => X, nullable: true`, client regenerated: #6, #7, #8, #10 |
| 8 | Authentication | `SessionGuard` and `CurrentPrincipal` from the `identity` contracts, `CallerWorkspace.of` inside the Unit of Work; nothing is loaded by ID, so no `assertWorkspaceResource`: #5, #8 |

§6 and §10 do not bind: no table, raw query or log call, and no list.

## Migration

None: no schema change.

## Decisions

| Decision | Choice and reason |
| --- | --- |
| Where the response parts of `analytics` are reused | Through `analytics/contracts`, under their present names, as `projects/contracts` exports `ProjectResponseDto` (spec, Contracts and modules). No copy in `reflections` |
| Two read types more in the contract (#3) | `GetWeekReview` names them; without them it would derive the same shapes from `WeekAttentionRead` by index types, which reads worse |
| A shared "add the deviations" helper for the Dashboard and the review | No. The formula is shared; the rest is one `map`, and the Dashboard adds other fields in the same step |
| `WeekReviewParamsDto` beside the equal DTOs of `analytics` and `focus` | Own class: the validators are the shared part, and another module's `presentation/` is not imported (pattern 07) |
| Confirming a plan in a past week, e2e | A local `confirmIn` as in `analytics-dashboard.e2e-spec.ts`: sign in at the start instant, set the `FakeClock` inside the week, confirm, set it back. No second sign-in is needed. Local copies exist in two suites; moving them to `test/support` would change suites the story does not touch |
| Library or ADR | None |

## AC → test matrix

New files, "e2e file" being the last one:

- `apps/api/src/modules/reflections/application/reviewable-week.spec.ts`
- `apps/api/src/modules/reflections/application/get-week-review.spec.ts`
- `apps/api/src/modules/reflections/presentation/week-review.params.dto.spec.ts`
- `apps/api/test/reflections-week-review.e2e-spec.ts`

Levels are those of the spec. A rule listed at two levels has its bounds in the unit test and its
wiring over HTTP.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | e2e | e2e file | pending week, Original ≠ Current: the whole body with literal unrounded shares and deviations; one `trackedMinutes`; a Goal only in one version is in the other's `unplannedGoals` without `deviation`; planned without minutes → `actual: 0`, `deviation: −plannedAttention`; a Completed and an archived Goal with their state |
| AC-1 | e2e | e2e file | Previous Week: Tracked Time and, per version, Focus, Unplanned, each `actual` and `deviation` equal those of `GET /analytics/dashboard?period=previous`, with a plan and minutes so that no compared value is `null` |
| AC-1 | e2e | e2e file | finalized week with a plan and time: `finalized`, the exact seeded instant with non-zero milliseconds, and the figures |
| AC-1 (header) | e2e | e2e file | the `200` has `Cache-Control: no-store` |
| AC-2 | e2e | e2e file | no plan, with time: both versions `null`, `trackedMinutes` and `goals` given |
| AC-2 | e2e | e2e file | plan, no time: `trackedMinutes: 0`, `plannedAttention` given; `actual`, `deviation`, `focus`, `unplanned` are `null` in both versions |
| AC-2 | e2e | e2e file | neither: `0`, `[]`, `null`, `null`; `weekRowsOf` is empty after the read |
| AC-3 | e2e | e2e file | one pending week with a plan: after create, edit and delete of a Contribution through the api, each next read has the new `trackedMinutes`, `actual`, `deviation`, `focus`, `unplanned` |
| AC-4 (E3) | unit | `reviewable-week.spec.ts` | real `WeekCalendar` (`weekReadSetup`). Accepted, with Sunday and timezone: first week, latest past week, a week between. `WeekNotReviewableError`: current week, next week, `9999-12-20`, week before the first, `0001-01-01` |
| AC-4 | unit | `get-week-review.spec.ts` | a refused week reads neither week rows nor minutes |
| AC-4 (E1, E2) | unit | `week-review.params.dto.spec.ts` | `calendar_date` alone: `2026-02-30`, `2026-3-16`, `tomorrow`, `9999-12-27`; `monday` alone: a Tuesday, a Sunday; `0001-01-01` and `9999-12-20` pass |
| AC-4 (E1–E3) | e2e | e2e file | a non-date, a Tuesday of a reviewable week, the current Monday: `400` with exactly the `fieldErrors` of their Errors row |
| AC-4 (E3) | e2e | e2e file | a week before the first one with a Contribution and a finalized row: E3 |
| AC-5 | e2e | e2e file | second entry from `2026-03-09`, both weeks past at the start instant: weeks `2026-03-02` and `2026-03-09` each have their own `timeZone`, `weekStart`, `weekEnd`; a Contribution on Sunday `2026-03-08` counts only in the first, one on Monday `2026-03-09` only in the second |
| AC-5 | e2e | e2e file | another Workspace with a plan, Contributions and a finalized row for the same Monday: the caller gets `pending`, `0`, `null` versions; the other user's own read shows their figures, so the seed is proven |
| Persistence | unit | `get-week-review.spec.ts` | several Goals in both versions: Workspace, history, `Clock`, week row, minutes, plan and Goal summaries read once each |
| Step 3 before step 4 | unit | `get-week-review.spec.ts` | the minutes are not read until the status has resolved |
| E4 | e2e | e2e file | no token and an invalid token, each with `week` = `tomorrow`: `401 session_invalid`; `session_expired` stays with `test/session-guard.e2e-spec.ts` |
| E5 | e2e | e2e file | Workspace without a timezone entry: `500 internal_error` |
| Contract | e2e | `apps/api/test/openapi.e2e-spec.ts` (new case) | `getWeekReview`: required path parameter `week`; `200` with `no-store`, `400`, `401`; `attention` required; `original`, `current`, `finalizedAt`, `deviation` nullable; the outside Goal schema has no `deviation` |

Notes for TEST_FIRST:

- `get-week-review.spec.ts` uses the real `WeekCalendar`, `WeekStatus` and `WeekAttention` over
  fakes: `weekReadSetup`, `CountingWeekRepository`, and local fakes of `ContributionMinutes`,
  `PlanBaselines` and `GoalReferences` as in `get-dashboard.spec.ts`. With `WeekAttention` itself
  faked, "reads no minutes" and "once each" would prove nothing.
- The ordering case holds `finalizedAmong` back inside the spec; the shared `CountingWeekRepository`
  stays as it is.
- Version 2 of a plan comes from `insertPlanVersion`, minutes from `insertContribution`.
- No separate spec of the response DTO or of the deviation formula: the e2e bodies and
  `analytics/domain/dashboard.spec.ts` cover them. No manual check.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`; the first two one after the other:

- `pnpm --filter @archipelago/api test:int` (the changed `finalizeWeek` helper)
- `pnpm --filter @archipelago/api test:e2e` (includes the OpenAPI drift test)
- `pnpm --filter @archipelago/api openapi:generate` changes nothing more in `packages/api-client`
- `pnpm typecheck` and `pnpm build` over all packages: `apps/web` compiles against the regenerated types
