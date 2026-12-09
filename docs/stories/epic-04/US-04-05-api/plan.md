---
artifact_type: implementation_plan
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T19:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec-review.md, version: 1 }
---

# US-04-05-api — Plan

## Approach

One read-only `ListContributions` use case in one Unit of Work (pattern 01), mirroring `ListGoals`:
resolve the Workspace, pick the range (new `WeekCalendar.currentWeek` when neither date is given),
turn `projectId`/`goalId` into a Goal-ID set through a new `goals` contract read, run one keyset
SQL on `(date, id)` with `limit + 1`, then enrich the page with one Goal read, one Project read
(`ProjectReferences.summariesOf`) and one unlocked `weeks` finalized read (F2: three enrichment
queries per page). Week arithmetic stays in `weeks` (ADR-017); Goal and Project reads stay behind
contracts (epic §11). The query DTO follows `ListGoalsQueryDto`; the pair rule is one validator on
`from` and `to`. One index-only migration, no column, no new module.

## Changes

Paths under `apps/api/` unless stated. Order: domain → application → infrastructure → presentation.

| # | File | What and why | AC |
|---|---|---|---|
| 1 | `src/modules/weeks/application/week-repository.ts` (modify) | port `abstract finalizedAmong(workspaceId: string, weekStarts: string[], tx): Promise<string[]>`: unlocked, creates no row, returns the `week_start`s with `finalized_at` set | 2 |
| 2 | `src/modules/weeks/infrastructure/prisma-week-repository.ts` (modify) | implement it: one raw `SELECT` with `week_start = ANY(…::date[]) AND finalized_at IS NOT NULL`, `to_char` date; empty input → `[]` without a query | 2 |
| 3 | `src/modules/weeks/application/week-status.ts` (create) | `class WeekStatus { constructor(weeks: WeekRepository); finalizedOf(ref: { workspaceId: string; dates: string[] }, tx): Promise<ReadonlySet<string>> }`: distinct `mondayOf` of the dates, `finalizedAmong`, returns the dates whose Monday is finalized; empty → empty set | 2 |
| 4 | `src/modules/weeks/application/week-calendar.ts` (modify) | `currentWeek(workspaceId, tx): Promise<{ weekStart: string; weekEnd: string }>` = `mondayOf(today)` and `weekEndOf` of it; throws when no entry owns now | 1 |
| 5 | `src/modules/weeks/contracts/index.ts`, `src/modules/weeks/weeks.module.ts` (modify) | export `WeekStatus`; provide `provide(WeekStatus, [WeekRepository])` and export it | 2 |
| 6 | `src/modules/goals/application/goal-repository.ts` (modify) | ports `idsOfProject(projectId: string, workspaceId: string, tx): Promise<string[]>` and `summariesOf(goalIds: string[], workspaceId: string, tx): Promise<{ id; name; archived; projectId }[]>`: Goal columns only, no lock, any archive state or status, Workspace-scoped | 3, 5 |
| 7 | `src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | implement both, raw SQL with bound parameters (`= ANY(…::uuid[])`); no read of `app.projects` (F1) | 2, 3, 5 |
| 8 | `src/modules/goals/application/goal-references.ts`, `src/modules/goals/contracts/index.ts` (modify) | `idsOfProject({ projectId, caller }, tx): Promise<string[]>`; `summariesOf({ goalIds, caller }, tx): Promise<ReadonlyMap<string, GoalSummary>>`, `GoalSummary = { id, name, archived, project: { id, name, archived } }` composed from #6 plus one `ProjectReferences.summariesOf` (F1); empty input → empty map; missing or foreign ID → plain `Error` (500); export type `GoalSummary` | 2, 3, 5 |
| 9 | `src/modules/contributions/application/contribution-cursor.ts` (create) | `type ContributionCursor = { date: string; id: string }`; `formatContributionCursor(item: { date: string; id: string }): string`; `parseContributionCursor(raw: string): ContributionCursor \| null` (`null` unless `[calendar date, UUID]`; model `goal-cursor.ts`, date check is a local pure test of `YYYY-MM-DD` shape and range) | 1, 4 |
| 10 | `src/modules/contributions/application/contribution-repository.ts` (modify) | `ContributionListFilter = { workspaceId; from: string \| null; to: string \| null; goalIds: string[] \| null; after: ContributionCursor \| null; take: number }`; `abstract list(filter, tx): Promise<StoredContribution[]>` | 1, 3 |
| 11 | `src/modules/contributions/application/list-contributions.ts` (create) | `class ListContributions { constructor(unitOfWork, callerWorkspace, contributions, goals: GoalReferences, calendar: WeekCalendar, weekStatus: WeekStatus); execute(command: { userId; from; to; projectId; goalId; limit; after }): Promise<Page<ContributionListItem>> }`: spec "Domain rules and flow" steps 1–6; exports `ContributionListItem` (spec item fields) | 1–5 |
| 12 | `src/modules/contributions/infrastructure/prisma-contribution-repository.ts` (modify) | implement `list` per spec Persistence: raw SQL, optional terms as `Prisma.sql` fragments with bound parameters, `ORDER BY date DESC, id DESC LIMIT take`, `to_char` date, reuse `toStored` | 1, 3, 6 |
| 13 | `prisma/schema.prisma` (modify) | `model Contribution`: `@@index([workspaceId, date(sort: Desc), id(sort: Desc)], map: "contributions_workspace_id_date_id_idx")` | 1 |
| 14 | `prisma/migrations/<ts>_add_contributions_list_index/migration.sql` (create) | index only (see Migration) | 1 |
| 15 | `src/modules/contributions/presentation/contribution-cursor.validator.ts` (create) | `IsContributionCursor(): PropertyDecorator`, registered `invalidCursor` (shape of `IsGoalCursor`) | 4 |
| 16 | `src/modules/contributions/presentation/date-range.validator.ts` (create) | `IsDateRangeOrdered(): PropertyDecorator`, registered `dateRangeOrder`; passes when `from` or `to` is absent or not a calendar-shaped string, else needs `from <= to` (string compare); on both fields | 4 |
| 17 | `src/modules/contributions/presentation/list-contributions.query.dto.ts` (create) | `ListContributionsQueryDto` per spec table (`digitsToNumber` for `limit`, Swagger `@ApiPropertyOptional`, default 25 documented) | 3, 4 |
| 18 | `src/modules/contributions/presentation/contribution-page.response.dto.ts` (create) | `ContributionGoalDto`, `ContributionProjectDto`, `ContributionListItemDto`, `ContributionPageResponseDto extends pageOf(ContributionListItemDto, 'ContributionPageResponseDto')` with `static from(page: Page<ContributionListItem>)` | 2 |
| 19 | `src/modules/contributions/presentation/contributions.controller.ts` (modify) | `@Get()` `list`: `operationId 'listContributions'`, `SessionGuard`, `ApiOkResponse`, 400/401 `ApiErrorBody`; `limit ?? 25`; `after = cursor ? parseContributionCursor(cursor) : null`; errors via `toApiError`; inject `ListContributions` | 1–6 |
| 20 | `src/modules/contributions/contributions.module.ts` (modify) | `provide(ListContributions, [UnitOfWork, CallerWorkspace, ContributionRepository, GoalReferences, WeekCalendar, WeekStatus])` | 1 |
| 21 | `packages/shared/src/validation-vectors/date-range.ts` (create), `index.ts` (modify) | `DateRangeVector`, `DateRangeVectorSet`, `dateRangeVectors` = spec "Shared vectors" 8 accept / 4 reject, comment names D-04-02, D-04-25; re-export (written at TEST_FIRST, ADR-004) | 4 |
| 22 | `packages/api-client/openapi.json` and the generated client | regenerate with `pnpm --filter @archipelago/api openapi:generate`; never hand-edited | 1–6 |

The module-map edit is the `HUMAN_ACCEPTANCE` promotion (F3); the implementor lists the new contract
operations in `implementation.md`.

## Impact

- Abstract port methods need a throwing stub in each fake (setup only, TEST_FIRST adds them):
  `FakeGoalRepository` in `update-goal.spec.ts`, `create-goal.spec.ts`, `get-goal.spec.ts`,
  `count-goals-by-project.spec.ts`, `list-goals.spec.ts`, `test/support/goal-transition-unit.ts`,
  `goal-references-fakes.ts`, `goal-status-unit.ts`; `FakeWeekRepository` (`week-lock.spec.ts`);
  `FakeContributionRepository` (`create-contribution.spec.ts`).
- `test/support/contributions-test-module.ts` gains `weekStatus` and `listContributions`;
  `test/support/contribution-fixtures.ts` gains `insertContribution({ workspaceId, goalId, date, … })`.
- Unchanged: Create and `ContributionResponseDto`, `WeekLock`, `lockFor*`, `refOf`, `GET /weeks/today`
  (`currentWeek` shares `mondayOf`/`weekEndOf`).
- An empty page reads Contributions only; foreign or unknown filters give an empty Goal-ID set, so
  no `403`/`404` path exists.
- Existing tests whose expectation changes: none.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 01 | Unit of Work | one read-only `unitOfWork.run`, Workspace from `CallerWorkspace`, no lock: #11, #20 |
| 03 | Tests | unit with fakes, int for adapters, e2e over HTTP; helpers in `test/support/`: Impact, matrix |
| 06 | Persistence | raw SQL for `date` (`to_char`, `::date`), bound parameters, no `OFFSET`, index-only migration: #2, #7, #12–#14 |
| 07 | HTTP errors | `calendar_date`, `date_range_order`, `is_uuid`, `is_int`/`min`/`max`, `invalid_cursor`; 400/401 `ApiErrorBody`: #15–#19 |
| 08 | Authentication | `SessionGuard`, `@CurrentPrincipal()`, no Workspace from the client: #19 |
| 10 | Lists | keyset `(date, id)`, `limit + 1`, `Page`/`pageOf`, cursor parsed before SQL, no `totalCount`: #9–#12, #18 |
| module-map, ADR-017 | Boundaries | `contributions` imports only `goals`, `weeks`, `workspaces`, `identity` contracts; `goals` reads no `projects` table; no timezone arithmetic outside `weeks`: #3, #4, #8, #11 |

## Migration (api `app`)

`schema.prisma` index (#13); `prisma migrate dev --create-only --name add_contributions_list_index`,
then check that `migration.sql` holds only `CREATE INDEX "contributions_workspace_id_date_id_idx" ON
"contributions"("workspace_id", "date" DESC, "id" DESC);`. No data change, not destructive. Applied
locally and to the test database as `20261208215408_add_contributions` was; `prisma:generate` after.

## Decisions

- **Goal summaries composed, not joined (F1):** `GoalReferences.summariesOf` = `GoalRepository` Goal
  read + `ProjectReferences.summariesOf`; a SQL join on `projects` would read another module's table.
- **`WeekStatus` is its own contract class:** `WeekLock` locks and creates rows, `WeekCalendar` is
  calendar only.
- **`projectId` = Goal-ID set** from `idsOfProject`, no `project_id` column (A3).
- **Default range in the use case**, not the DTO: it needs `weeks` and the Workspace.
- No library, no ADR (context "Needs an ADR: None").

## AC → test matrix

Fixtures: `createUserWithWorkspace()`, `insertProject`/`insertGoal`/`insertWeek`, `FakeClock` at
`2026-03-18T12:00Z` (Wednesday; week 2026-03-16 to 2026-03-22).

| AC | Level | Test file | Cases |
|---|---|---|---|
| 4 | vectors | `packages/shared/src/validation-vectors/date-range.ts` | the set of #21; hash in `tests.md` |
| 3, 4 | unit | `src/modules/contributions/presentation/list-contributions.query.dto.spec.ts` | iterates `dateRangeVectors` both sides (reject → `date_range_order` under `from` and `to`, accept → none); bad `from`/`to` format → `calendar_date` only, no pair code; `2026-02-30`; full-width and Arabic-Indic digits; `projectId`/`goalId` not UUID → `is_uuid`; `limit` 0, 101, `abc`, 1.5, empty → `is_int`/`min`/`max`; `limit` 1 and 100 ok; bad `cursor` → `invalid_cursor`; unknown key → `whitelist_validation`; repeated key rejected; all absent ok; `from`/`to` after today ok |
| 1, 4 | unit | `src/modules/contributions/application/contribution-cursor.spec.ts` | round trip; not base64url JSON; length 1 and 3; non-date, `2026-02-30`; non-UUID id; number instead of string |
| 1–5 | unit | `src/modules/contributions/application/list-contributions.spec.ts` | neither date → `currentWeek` range; `from` only, `to` only, both → no `currentWeek`; `take = limit + 1`; `nextCursor` only when `limit + 1` rows, cursor of last kept row; exactly `limit` rows → null; no rows → empty, no Goal/week reads; `projectId` → `idsOfProject`; `goalId` in Project set → `[goalId]`; not in set → empty, no `list`; empty Project set → empty, no `list`; `goalId` alone → `[goalId]`, no `idsOfProject`; neither → `goalIds: null`; one `summariesOf` with distinct Goal IDs, one `finalizedOf` with distinct dates; `weekFinalized` per row; item fields incl. `version`; one `unitOfWork.run` |
| 1 | unit | `src/modules/weeks/application/week-calendar.spec.ts` (add) | `currentWeek` on Wednesday; Sunday 23:59 and Monday 00:00 in a non-UTC week timezone; week after a timezone change; no entry → throws |
| 2 | unit | `src/modules/weeks/application/week-status.spec.ts` | empty → empty set, no repository call; two dates of one week → one Monday queried; finalized → both dates; open and no-row week → absent |
| 2 | integration | `src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` (add) | `finalizedAmong`: finalized returned; open and missing not; other Workspace's week not; creates no row; empty input |
| 2, 5 | unit | `src/modules/goals/application/goal-references.spec.ts` (add) | `idsOfProject` delegates with the caller's Workspace; `summariesOf` empty → empty map, no query; one Goal read + one Project read with distinct Project IDs; missing Goal ID → `Error`; no lock call |
| 2, 3, 5 | integration | `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` (add) | `idsOfProject`: all Goals incl. archived and Completed; foreign and unknown Project → `[]`; `summariesOf`: name, archived, `projectId`; other Workspace's Goal absent |
| 1, 3, 6 | integration | `src/modules/contributions/infrastructure/prisma-contribution-repository.list.int-spec.ts` (create) | order `date` desc then `id` desc; keyset across a date tie, all pages no repeat or gap; `from` and `to` inclusive (row on each bound); either alone; `goalIds` set and `null`; combined filters; `take`; other Workspace never returned; `date` is a string; index `contributions_workspace_id_date_id_idx` in `pg_indexes` |
| 1–6 | e2e | `test/contributions-list.e2e-spec.ts` (create) | AC-1 default week only (Sunday before, Monday after excluded), 26 rows → `nextCursor`, page 2 rest with null, `limit=5`, no `totalCount`; AC-2 item shape, archived Goal/Project, `version`, `weekFinalized` true for a seeded finalized week, false for open and no-row; AC-3 each filter alone and combined, `to` alone reaches old rows, future `to` ok; AC-4 `from` > `to` → `date_range_order` under both, one case per malformed field/code, unknown key; AC-5 `goalId` of another Project, unknown and foreign `projectId`/`goalId` → 200 empty; AC-6 other Workspace's rows never listed, never `403`, no or stale session → `401`; Completed Goal and archived Project still listed |
| 1–6 | e2e | `test/openapi.e2e-spec.ts` (add) | `GET /api/v1/contributions`: `listContributions`, query parameters, 200 `ContributionPageResponseDto`, 400/401 `ApiError`; committed `openapi.json` equals the generated document |

## Checks

- `pnpm --filter @archipelago/api openapi:generate` leaves no diff (OpenAPI and client consistent).
- `pnpm db:up`, then `pnpm --filter @archipelago/api test:int` and `test:e2e`; `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm format:check` (the shared package included).
- Dependency check: `contributions` imports no `application/` or `infrastructure/` of `goals`,
  `weeks`, `projects`; `goals` imports no `projects` internals.
