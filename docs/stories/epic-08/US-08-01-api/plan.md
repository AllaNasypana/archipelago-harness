---
artifact_type: implementation_plan
story: US-08-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T19:47:46Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec-review.md, version: 2 }
---

# US-08-01-api — Implementation plan

## Approach

`weeks` computes a page of past weeks with one pure function over the timezone history and the
instant, and gives the time of finalization of the weeks it is asked about. The new module
`reflections` adds one use case that joins the two in one Unit of Work, derives `pending` /
`finalized`, and serves `GET /reflections/weeks` with the shared page and cursor helpers. The weeks
are never read from a table, so there is no migration and no repository in `reflections`. The
existing read of finalized weeks is widened by one column instead of being copied (F5). This is the
simplest way: one endpoint, one use case, two contract methods, no new abstraction or library.

## Changes

Paths under `apps/api/src/` unless they start at the repository root. The implementor works in this
order.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `modules/weeks/domain/week.ts` (modify) | New `pastWeeksOf(history: readonly TimeZoneEntry[], now: Date, page: { before: string \| null; take: number }): { weeks: { weekStart: string; weekEnd: string; timeZone: string }[]; firstWeekEnd: string }`. `todayOf` runs first (its constant error on an empty history), then `firstWeekOf`. Start at the earlier of `before` and the current Monday, then step back with `weekAfter(week, -1)` while the week is later than the first week and fewer than `take` are collected. Reuses `mondayOf`, `weekEndOf`, `timeZoneOfWeek` | AC-1, 2, 3, 4, 7 |
| 2 | `modules/reflections/domain/reflection-status.ts` (create) | `REFLECTION_STATUSES = ['pending', 'finalized'] as const`, `type ReflectionStatus`, `reflectionStatusOf(finalizedAt: Date \| null): ReflectionStatus` | AC-2 |
| 3 | `modules/weeks/application/week-repository.ts` (modify) | `finalizedAmong` keeps its name and parameters and returns `Promise<{ weekStart: string; finalizedAt: Date }[]>` | AC-2 |
| 4 | `modules/weeks/application/week-status.ts` (modify) | New `finalizedAtOf(ref: { workspaceId: string; weekStarts: string[] }, tx): Promise<ReadonlyMap<string, Date>>`; an empty list answers an empty map before the repository. `finalizedOf` answers from it: same signature and result, one repository call at most, none for no dates. The class comment also names `reflections` | AC-2 |
| 5 | `modules/weeks/application/week-calendar.ts` (modify) | New `pastWeeks(workspaceId: string, page: { before: string \| null; take: number }, tx): Promise<PastWeeks>`: one `history.listOf`, one `clock.now`, then #1. Exported `interface PastWeeks { weeks: (WeekRef & { weekEnd: string })[]; firstWeekEnd: string }` | AC-1, 3, 7 |
| 6 | `modules/reflections/application/past-week-cursor.ts` (create) | `formatPastWeekCursor(weekStart: string): string` and `parsePastWeekCursor(raw: string): string \| null`: exactly one string that passes `isCalendarDate` (`src/common`) and `isMonday` (`weeks/contracts`); no `LAST_WEEK_START` bound (C2) | AC-6, 7 |
| 7 | `modules/reflections/application/list-past-weeks.ts` (create) | `ListPastWeeks(unitOfWork, callerWorkspace, calendar, weekStatus)`; `execute({ userId: string; limit: number; before: string \| null }): Promise<PastWeekPage>`; `PastWeekItem { weekStart, weekEnd, timeZone, status, finalizedAt: Date \| null }`; `PastWeekPage = Page<PastWeekItem> & { firstWeekEnd: string }`. One Unit of Work: Workspace, `pastWeeks` with `take = limit + 1`, `finalizedAtOf` for the kept weeks | AC-1–4, 7 |
| 8 | `modules/weeks/infrastructure/prisma-week-repository.ts` (modify) | `finalizedAmong` also selects `finalized_at` and maps the rows; filter, raw SQL and `to_char` unchanged | AC-2 |
| 9 | `modules/reflections/presentation/past-week-cursor.validator.ts` (create) | `IsPastWeekCursor(): PropertyDecorator`, registered as `invalidCursor`, over #6 | AC-6 |
| 10 | `modules/reflections/presentation/list-past-weeks.query.dto.ts` (create) | `ListPastWeeksQueryDto { limit?: number; cursor?: string }` (spec, Request DTO); `default: 25` only documented here | AC-6 |
| 11 | `modules/reflections/presentation/past-week.response.dto.ts` (create) | `PastWeekResponseDto` and `PastWeekPageResponseDto extends pageOf(…)` with `firstWeekEnd`, each with a static `from` (spec, Response DTO); `finalizedAt` goes out through `toISOString()`. Model: `goals/presentation/goal-progress-event.response.dto.ts` | AC-2, 3 |
| 12 | `modules/reflections/presentation/reflections.controller.ts` (create) | `ReflectionsController`, `@Controller('reflections')`, `@Get('weeks')`: `SessionGuard`, `Cache-Control: no-store`, `operationId: listPastWeeks`, `200` / `400` / `401` documented; default 25 and the parsed cursor passed on. No error mapping: no domain error can reach it | AC-1, 6, 7 |
| 13 | `modules/reflections/reflections.module.ts` (create) | Imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`; `provide(ListPastWeeks, [UnitOfWork, CallerWorkspace, WeekCalendar, WeekStatus])`; exports nothing | all |
| 14 | `app.module.ts` (modify) | Registers `ReflectionsModule` after `AnalyticsModule` | all |
| 15 | `modules/reflections/{domain,application,presentation}/.gitkeep` (delete) | The folders have files now; `contracts/` and `infrastructure/` keep theirs (nothing to publish or persist yet) | — |
| 16 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `openapi:generate`; never edited by hand | contract |

`weeks/contracts/index.ts` does not change: `WeekCalendar`, `WeekStatus` and `isMonday` are exported
already, and no other module names the `PastWeeks` type.

## Impact

- **`finalizedOf` keeps its contract.** `contributions`, `goals`, `focus` and `analytics` call it:
  same query count, one more column per row. Their tests must stay green unchanged; `WeekLock` and `lockShared`
  are not touched.
- **Setup only, expectations unchanged:** the `FakeWeekRepository` of `week-status.spec.ts` returns
  the new row shape, that of `week-lock.spec.ts` the new type. TEST_FIRST changes both; the
  `finalizedOf` unit cases are then red until #3 and #4 exist.
- **Test support:** `insertWeek` (`test/support/week-fixtures.ts`) writes the database `now()`.
  TEST_FIRST adds an optional explicit `finalizedAt: Date` after the present parameters; the default
  behaviour stays, since many suites call it.
- **Existing endpoints and generated types** do not change; the OpenAPI change only adds.
- **Queries:** fixed at three per request: Workspace, timezone history, week rows of the page (none
  for an empty page). At most 101 weeks are computed and 100 rows read through the unique index
  `(workspace_id, week_start)`. The history grows only with timezone changes.
- **Transaction:** one short read, no lock, no row created. A week finalized during the read is
  answered `pending` or `finalized`; both were true during the request, and status and time come from
  one column.
- **Writes:** none, so no retry, stale-version or half-way case.
- **Between two pages** the current week may end or the timezone change. The cursor is a Monday and
  the next page only goes back from it, so no week is repeated or skipped; the newly past week shows
  on the next first page.
- **Regression to watch:** a `500` for an account without a timezone entry must stay the constant
  invariant error (#1, order of the two calls).
- **At acceptance, not in this diff:** the `reflections` and `weeks` rows of the module map, the Week
  row of api-patterns §4, and the owner's choice on the `finalizedOf` line of pattern 01 (F4).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | The read runs in one short `UnitOfWork.run` and passes `tx` on; the finalized state comes from `WeekStatus`, unlocked, no `assertOpen`: #4, #5, #7 |
| 3 | Tests | Unit without a database; PostgreSQL only in the `int-spec` and `test/*.e2e-spec.ts`; explicit timezone entries through `weekCaller` |
| 4 | Conventions | ADR-006 (dates as `YYYY-MM-DD` strings, instant as `Date`, `Clock`), ADR-014 and ADR-017 (`Temporal` only in #1): #1, #5, #11 |
| 6 | Persistence | `week_start` through `to_char`, raw SQL in the adapter only; no log call; no table or column, so `move-test-account-back` is unchanged: #8 |
| 7 | HTTP and errors | `digitsToNumber` for `limit`, global pipe and filter, `no-store`, client regenerated: #10, #12, #16. `status` is not nullable, so the nullable-enum rule does not apply: #11 |
| 8 | Authentication | `SessionGuard` and `CurrentPrincipal` from the `identity` contracts, `CallerWorkspace.of` inside the Unit of Work; nothing is loaded by ID, so no `assertWorkspaceResource`: #7, #12, #13 |
| 10 | Lists | `pageOf`, shared cursor codec, module-owned parser, `invalidCursor`, `limit + 1`, default in the controller: #6, #7, #9–#12. No SQL keyset and no `id` in the tuple: the rows come from the calendar, and the Monday is unique in the Workspace, so it is the whole sort key (spec, Request DTO; R5) |

## Migration

None: no schema change.

## Decisions

| Decision | Choice and reason |
| --- | --- |
| F5: one repository read or two | One. `finalizedAmong` returns the time too. A second read would repeat the same filter, guard and integration cases for one column. The price is two changed expectations in one integration file |
| Where the empty-list guard stands | In `WeekStatus.finalizedAtOf`, so both public methods share it. The guard already in the adapter stays: an existing case covers it |
| `NO_STORE` and `SESSION_CODES` in the controller | Local constants, as in the `weeks`, `focus`, `analytics` and `workspaces` controllers. Sharing them would touch four modules the story does not need |
| Library or ADR | None |

## AC → test matrix

New files: `modules/reflections/application/list-past-weeks.spec.ts`,
`modules/reflections/presentation/list-past-weeks.query.dto.spec.ts`,
`apps/api/test/reflections-weeks.e2e-spec.ts` ("e2e file" below). Levels are those of the spec. A case
listed at two levels has a different guarantee at each: the rule in the unit test, its wiring over
HTTP.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | e2e | e2e file | several past weeks without any week row: exactly the expected Mondays, newest first, current week absent |
| AC-1, AC-3 | e2e | e2e file | 26 past weeks, no `limit`: 25 items and a cursor, then the oldest week and `null`; the same `firstWeekEnd` on both pages |
| AC-1 | e2e | e2e file | `limit=2`: the two newest and a cursor; the same `limit` with that cursor: the next weeks |
| AC-1 | unit | `list-past-weeks.spec.ts` | page walk by `nextCursor` gives every week once; exactly `limit` weeks left → `null`; one more than `limit` → a cursor |
| AC-1 (Persistence) | unit | `list-past-weeks.spec.ts` | real `WeekCalendar` and `WeekStatus` (`weekReadSetup` plus a counting `WeekRepository`): a page of several weeks reads the Workspace, history, `Clock` and week rows once each; an empty page reads the first three once, the week rows never |
| AC-1, AC-3 | unit | `modules/weeks/domain/week.spec.ts` | zone other than UTC: no week at the last millisecond of the first Sunday, the first week at the next Monday 00:00 |
| AC-2 | e2e | e2e file | whole item of a finalized week (seeded instant with non-zero milliseconds comes back equal), of an open row and of a missing row (`pending`, `null`) |
| AC-2 | unit | `week.spec.ts` | timezone change: weeks before it keep the old zone, from its week on the new one |
| AC-2 | integration | update `modules/weeks/infrastructure/prisma-week-repository.int-spec.ts`, block `finalizedAmong` | "answers the finalized weeks only…": `[W1]` becomes one row with `weekStart` W1 and the exact seeded instant. "answers each week as YYYY-MM-DD…": `[W3]` becomes one row with W3 and its own instant. The cases for another Workspace, no row created and no weeks keep their expectations |
| AC-3 | e2e | e2e file | account in its first week: exactly `{ items: [], nextCursor: null, firstWeekEnd }` with that Sunday |
| AC-4 | e2e | e2e file | a Contribution in one week before the first week and a finalized row in another: the list ends at the first week |
| AC-4 | e2e | e2e file | another user with an earlier first week and a finalized week W: the caller's list does not reach further back and shows W `pending` |
| AC-5 | e2e | e2e file | the list shows a `pending` past week; then, for the current week, first plan `201`, Contribution `201`, progress update `200` |
| AC-6 | unit | `list-past-weeks.query.dto.spec.ts` | `limit`: `1` and `100` pass; `0` → `min`; `101` → `max`; `abc`, `1.5`, `-1`, empty, repeated → contains `is_int` |
| AC-6 | unit | `list-past-weeks.query.dto.spec.ts` | `cursor`: an ordinary Monday, `0001-01-01`, `9999-12-27` pass; empty, repeated, undecodable, no array, two values, a number, `2026-02-30`, a Tuesday → exactly `invalid_cursor` |
| AC-6 | unit | `list-past-weeks.query.dto.spec.ts` | unknown key `workspaceId` → `whitelist_validation`; no query passes |
| AC-6 | e2e | e2e file | `limit=101` and the cursor of a Tuesday: `400 validation_failed` with their `fieldErrors` |
| AC-7 | unit | `week.spec.ts` | `before` = current Monday, a later Monday, `9999-12-27`: starts at the week before the current one |
| AC-7 | unit | `week.spec.ts` | `before` = first Monday, an earlier Monday, `0001-01-01`: no week, `firstWeekEnd` given |
| AC-7 | e2e | e2e file | cursor of a future Monday: `200` with the first page; of the first Monday: `200`, empty `items`, `null`, `firstWeekEnd` |
| E5 | e2e | e2e file | no token, garbage token: `401 session_invalid`; `session_expired` stays with `test/session-guard.e2e-spec.ts` |
| E6 | e2e | e2e file | Workspace without a timezone entry: `500 internal_error` |
| Header | e2e | e2e file | the `200` has `Cache-Control: no-store` |
| Contract | e2e | `apps/api/test/openapi.e2e-spec.ts` (new case) | `listPastWeeks`: optional `limit` (1–100, default 25) and `cursor`; `200` with `no-store`, `400`, `401`; `status` has two values; `finalizedAt` nullable; `firstWeekEnd` required |

No separate cursor spec and no new `week-calendar.spec.ts` or `week-status.spec.ts` case: the DTO spec
and the use case spec run that code. No `403` row: nothing is read or changed by ID (spec,
Authorization). No manual check.

Seeding: `weekCaller` with explicit entries, never the default history from 2000-01-03; move the
`FakeClock` before signing in (pattern 03).

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`; the first two one after the other:

- `pnpm --filter @archipelago/api test:int`
- `pnpm --filter @archipelago/api test:e2e` (includes the OpenAPI drift test)
- `pnpm --filter @archipelago/api openapi:generate` changes nothing more in `packages/api-client`
- `pnpm typecheck` and `pnpm build` over all packages: `apps/web` compiles against the regenerated types
