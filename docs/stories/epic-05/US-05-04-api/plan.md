---
artifact_type: implementation_plan
story: US-05-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-04-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-04-api — Plan

## Approach

One read-only use case `ListGoalProgressEvents` in module `goals`, modelled on `GetGoal` (load,
then `assertWorkspaceResource`, any lifecycle state) and `ListContributions` (`limit + 1`,
`nextCursor` of the last kept row, one `finalizedOf` per page). The port gets one method,
`progressEventPageOf`, whose single CTE + `LEFT JOIN LATERAL` statement returns the page and
`totalCount` in one snapshot (spec C1, owner comment). The week and timezone of each Event come
from one `WeekCalendar.weeksOfInstants` call and the flag from one `WeekStatus.finalizedOf` call;
`goals` does no timezone arithmetic (ADR-017). The cursor is a new `[occurredAt ISO, id]` codec
beside `contribution-cursor.ts`, reusing `encodeCursor`/`decodeCursor`. No migration: the table and
the index `(goal_id, occurred_at DESC, id DESC)` exist. `GET :id/progress-events` has one more path segment than `:id`, so no route ordering is needed.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/src/modules/goals/application/progress-event-cursor.ts` (create) | `type ProgressEventCursor = { occurredAt: Date; id: string }`; `formatProgressEventCursor(item: ProgressEventCursor): string` = `encodeCursor([occurredAt.toISOString(), id])`; `parseProgressEventCursor(raw: string): ProgressEventCursor \| null` — two strings, first an ISO UTC `Z` instant that round-trips through `toISOString()`, second a UUID (spec "Cursor"). Template: `contribution-cursor.ts`. | AC-1, AC-4 |
| 2 | `apps/api/src/modules/goals/application/goal-repository.ts` (modify) | Add `ProgressEventRow = { id; previousProgress; newProgress; note: string \| null; occurredAt: Date }` and abstract `progressEventPageOf(query: { goalId: string; workspaceId: string; after: ProgressEventCursor \| null; take: number }, tx): Promise<{ rows: ProgressEventRow[]; totalCount: number }>` with a doc comment (one statement, one snapshot; empty page still carries the count). Type-only import of the cursor. | AC-1 |
| 3 | `apps/api/src/modules/goals/application/list-goal-progress-events.ts` (create) | `export interface ProgressEventItem extends ProgressEventRow { weekStart: string; timeZone: string; finalized: boolean }`; `export type ProgressEventPage = Page<ProgressEventItem> & { totalCount: number }`; `class ListGoalProgressEvents { constructor(unitOfWork, callerWorkspace, goals: GoalRepository, weekCalendar: WeekCalendar, weekStatus: WeekStatus); execute(command: { userId; goalId; limit: number; after: ProgressEventCursor \| null }): Promise<ProgressEventPage> }`. Steps exactly as spec "Use case" 1–5: `CallerWorkspace.of` → `findById` → `assertWorkspaceResource({ resourceType: 'goal', … })`; one `progressEventPageOf` (`take: limit + 1`); none kept → empty page with `totalCount`, no week call; else one `weeksOfInstants` + one `finalizedOf` over `new Set(weekStarts)`. No `assertOpen`, no lock. Imports `WeekCalendar`/`WeekStatus` from `weeks/contracts` only. | AC-1, 3, 4 |
| 4 | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | Implement `progressEventPageOf` with one `$queryRaw` (CTE `total` + `LEFT JOIN LATERAL` + keyset `(occurred_at, id) < ($after, $id)` only when `after` is set, `ORDER BY occurred_at DESC, id DESC`, `LIMIT take`), both parts filtered by `goal_id` and `workspace_id`. Select `id::text`, `occurred_at`, `count(*)::int`. Map: the single null-Event row (empty page) → `rows: []`; `totalCount` from the first row. The `after`/no-`after` variants use two tagged templates (or `Prisma.sql` fragment) — pick the one the file already uses for `list`. Row-comparison form kept (spec-review F4, owner's choice not required). | AC-1, 2 |
| 5 | `apps/api/src/modules/goals/presentation/goal-progress-event-cursor.validator.ts` (create) | `IsProgressEventCursor(): PropertyDecorator`, registered as `invalidCursor` (mirror of `contribution-cursor.validator.ts`), so `fieldErrors.cursor: ['invalid_cursor']`. | AC-4 |
| 6 | `apps/api/src/modules/goals/presentation/list-goal-progress-events.query.dto.ts` (create) | `ListGoalProgressEventsQueryDto { limit?: number; cursor?: string }`: `limit` as in `list-contributions.query.dto.ts` with Swagger `default: 10`; `cursor` with `@IsOptional() @IsProgressEventCursor()`. No other field. | AC-4 |
| 7 | `apps/api/src/modules/goals/presentation/goal-progress-event.response.dto.ts` (create) | `GoalProgressEventResponseDto` (fields per spec "Response DTOs": `id`, `previousProgress`, `newProgress`, `note`, `occurredAt`, `weekStart`, `timeZone`, `finalized`; `static from(item: ProgressEventItem)`; `occurredAt` as `toISOString()`). `GoalProgressEventPageResponseDto extends pageOf(GoalProgressEventResponseDto, 'GoalProgressEventPageResponseDto')` plus `totalCount: number` (integer, min 0) and `static from(page: ProgressEventPage)`. Template: `goal-page.response.dto.ts`. | AC-2, 3 |
| 8 | `apps/api/src/modules/goals/presentation/goals.controller.ts` (modify) | Inject `ListGoalProgressEvents`; add `@Get(':id/progress-events')` method `listProgressEvents(principal, @Param() params: GoalIdParamDto, @Query() query: ListGoalProgressEventsQueryDto)`: `SessionGuard`, `ApiBearerAuth`, operationId `listGoalProgressEvents`, `ApiOkResponse`, `400/401/403/404` documented as `getGoal`; `limit ?? 10`; `after: query.cursor ? parseProgressEventCursor(query.cursor) : null`; the `getGoal` try/catch mapping `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`. | AC-1, 4 |
| 9 | `apps/api/src/modules/goals/goals.module.ts` (modify) | Import `WeekStatus` from `weeks/contracts`; `provide(ListGoalProgressEvents, [UnitOfWork, CallerWorkspace, GoalRepository, WeekCalendar, WeekStatus])`. `WeeksModule` already exports `WeekStatus` (checked: used by `ContributionsModule`). | AC-1, 3 |
| 10 | `apps/api/test/support/goals-test-module.ts` (modify) | Add `weekStatus: WeekStatus` (`new WeekStatus(new PrismaWeekRepository())`, as `contributions-test-module.ts`) and `listGoalProgressEvents: ListGoalProgressEvents` to `GoalsTestApp` and the returned object. | AC-3 |
| 11 | `apps/api/test/support/goal-fixtures.ts` (modify) | `insertProgressEvent(options: { workspaceId; goalId; previousProgress; newProgress; note?: string \| null; occurredAt: Date; id?: string }): Promise<string>` — raw `INSERT` into `app.goal_progress_events` returning the ID; optional `id` lets a tie test fix the order. | AC-1, 3 |
| 12 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | Run `pnpm --filter @archipelago/api openapi:generate`; never edit by hand. | AC-1–4 |

Tests are written by TEST_FIRST per the matrix (spec "Tests"); row 11 is test support and TEST_FIRST
owns it with the tests. Rows 1–10 are the implementor's.

## Impact

- **New abstract method on `GoalRepository`** breaks typecheck of every subclass fake. Setup-only
  change (a stub `progressEventPageOf() { return Promise.reject(new Error('unused')); }`, as the
  existing stubs there): `src/modules/goals/application/{update-goal-progress,create-goal,update-goal,get-goal,list-goals,count-goals-by-project}.spec.ts`,
  `test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts`. No expectation
  changes; none is an `update` row.
- `GoalsTestApp` gains two members: existing int/e2e tests that spread it are unaffected.
- `GET /goals/:id` and `GET /goals/counts` unchanged; the new path has one more segment, so no
  route clash. The OpenAPI document and generated client gain one operation and two schemas; web
  consumes them in US-05-04-web only.
- The Note is never logged; no log line added (AGENTS.md §7). No outbox, no write, no `app.weeks`
  row, no lock (`WeekStatus.finalizedOf` is unlocked, D-05-03).
- Out of scope, untouched: D-05-08, signed change, a stricter isolation level (pattern 01).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | Unit of Work | Read in one short `unitOfWork.run`; no `assertOpen`/`lockOfChild`; `finalizedOf` for the flag; page and count in one statement under `READ COMMITTED`: #3, #4 |
| 03 | Tests | Pure unit with in-memory fakes, repository and week behaviour in int, HTTP contract in e2e; fixtures in `test/support/`, not in specs: #10, #11, matrix |
| 07 | HTTP errors | `404 goal_not_found` / `403 forbidden` mapped in the controller as `getGoal`; `400 validation_failed` from the pipe; `ApiErrorBody` on Swagger; OpenAPI regenerated: #8, #12 |
| 08 | Authentication | `SessionGuard`; load-then-check before any Event read; Event query also filters `workspace_id`: #3, #4, #8 |
| 10 | Lists | `limit + 1`, `nextCursor` of the last kept row, `id` as last key, keyset not `OFFSET`, cursor codec and validator registered as `invalidCursor`, `pageOf`; `totalCount` is the ADR-013 exception: #1, #3–#7 |
| — | Module map | `goals` calls `weeks` only through `weeks/contracts` (`WeekCalendar`, `WeekStatus`); no import of weeks infrastructure; no other module touched: #3, #9 |

## Migration

None. `app.goal_progress_events` and its index exist (US-05-02-api, US-05-08-api); the raw `INSERT`
in `insertProgressEvent` is allowed because the trigger refuses only `UPDATE`, `DELETE`, `TRUNCATE`.

## Decisions

- No new library, no new ADR. Keyset condition as a row comparison `(occurred_at, id) < (…)`: both
  keys DESC and non-null, so it is exact (spec-review F4); the equal-`occurred_at` int test proves
  it.
- One SQL statement for page + count (not two queries, not `count(*) OVER ()`): the owner's
  consistent-snapshot requirement without raising the isolation level.
- `ProgressEventItem` and `ProgressEventPage` live beside the use case (application), the DTO maps
  them; no Prisma type crosses the layer (apps/api AGENTS "Backend rules").
- Cursor ISO string round-trip check, not a regex alone: rejects `2026-02-30T…`-style dates the
  `Date` parser would normalise.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-4 | unit | `apps/api/src/modules/goals/application/progress-event-cursor.spec.ts` | round trip; not base64url; not an array; wrong length (1, 3); non-ISO date; no `Z`; offset `+02:00`; invalid date `2026-02-30…`; non-string id; non-UUID id |
| AC-4 | unit | `apps/api/src/modules/goals/presentation/list-goal-progress-events.query.dto.spec.ts` | `limit` absent, 1, 100 ok; 0, 101, `"x"`, `1.5` → `limit` error; good cursor ok; `"!"` → `invalid_cursor`; unknown param rejected |
| AC-1 | unit | `apps/api/src/modules/goals/application/list-goal-progress-events.spec.ts` | `take = limit + 1`; `limit + 1` rows → `limit` kept and `nextCursor` of the last kept; exactly `limit` rows → `nextCursor` null; `totalCount` passed through; empty → `items: []`, `nextCursor: null`, count kept, no `weeksOfInstants`/`finalizedOf` call |
| AC-3 | unit | same | one `weeksOfInstants` and one `finalizedOf` per page; each item takes its own `weekStart`, `timeZone`, flag (mixed finalized/open, mixed zones); `occurredAt` order of input to `weeksOfInstants` |
| AC-4 | unit | same | other Workspace → `WorkspaceAccessDeniedError`, none → `WorkspaceResourceNotFoundError`, each with no Event read; Completed, Archived, archived-Project Goal read |
| AC-1, AC-2 | int | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.events.int-spec.ts` | newest first; keyset across pages with equal `occurred_at` (no repeat, no skip, `id` DESC); `take`; `totalCount` of all rows whatever the cursor; Goal with no Event → `rows: []`, `0`; cursor past the last Event → `rows: []`, count > 0; another Goal's and another Workspace's Events excluded from rows and count; row fields (`note: null`, ms precision) |
| AC-1, AC-3 | int | `apps/api/src/modules/goals/application/list-goal-progress-events.int-spec.ts` | real adapters: seeded finalized week (`insertWeek(…, true)`) and an open week in one page; second `workspace_time_zones` entry (`America/New_York` from `2026-11-02`): Event `2026-11-02T02:00:00.000Z` → `2026-11-02`/`UTC`, Event `2026-11-03T12:00:00.000Z` → `America/New_York`; `weekRowsOf` unchanged (no week row); `totalCount` equals all rows on every page |
| AC-1–AC-4 | e2e | `apps/api/test/goals-progress-events.e2e-spec.ts` | new Goal → `200` empty, `totalCount: 0`; 25 Events → pages 10, 10, 5, `totalCount` 25 each, no duplicate; `limit=3`; equal instants ordered by `id` DESC; real `PATCH …/progress` then read shows the new Event first; save between pages (12 seeded, page 1, append later Event, follow `nextCursor`: page 2 = 2 oldest, 12 seeded once each, new Event on neither, `totalCount` 12 then 13); item fields and `note: null`; finalized + open Events in one answer; Completed, Archived, archived-Project Goal → `200`; another Workspace's Goal → `403 forbidden`; unknown ID → `404 goal_not_found`; no session → `401`; `cursor=!!`, `limit=0`, `limit=101` → `400 validation_failed` with `fieldErrors`; cleanup `cleanIdentity()` |
| AC-1–AC-4 | e2e | `apps/api/test/openapi.e2e-spec.ts` (existing, unchanged) | passes with the regenerated document: operation `listGoalProgressEvents`, both new schemas |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git status` shows only
  `packages/api-client/openapi.json` and `src/generated` changed (no hand edit).
- `pnpm --filter @archipelago/api test:int` (needs `pnpm db:up`) and
  `pnpm --filter @archipelago/api test:e2e`.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api` and, since `api-client` regenerated,
  `--filter=@archipelago/api-client`.
- `node scripts/pattern-check.mjs --width`.
