---
artifact_type: implementation_plan
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:55:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec-review.md, version: 1 }
---

# US-03-12-api — Plan

## Approach

One pure domain function `isOverdue` in `goals/domain`, called by `GetGoal` after the scoping assert
and `summaryOf`, with "today" from `WeekCalendar.today(workspaceId, tx)` (`weeks/contracts`) inside the
same Unit of Work. `GetGoal` returns `GoalReadView`; a new `GoalReadResponseDto` extends the details DTO
with `overdue` and is used only by `GET /goals/:id`, so list and mutation schemas stay unchanged (AC-5).
No schema, migration, write or new error: a missing timezone entry is the plain `Error` from `today`,
which the existing pipeline answers `500` (AC-7). Spec-review F1 (fixture without a timezone entry) is
handled in Changes #8; F2 is carried to Impact.

## Changes

| #   | File (create / modify)                                         | What and why                                                                                                                                                                                                                                                | AC                |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | `apps/api/src/modules/goals/domain/overdue.ts` (create)        | `isOverdue(goal: { status: GoalStatus; archived: boolean; deadline: string \| null }, today: string): boolean` per spec "Domain rules"; `YYYY-MM-DD` string comparison, no `Temporal`, no `Date`; imports `GoalStatus` from `goal-filters.ts`.               | AC-1, AC-2        |
| 2   | `apps/api/src/modules/goals/application/goal-repository.ts` (modify) | Add `export type GoalReadView = GoalDetailsView & { overdue: boolean }` next to `GoalDetailsView`.                                                                                                                                                    | AC-1              |
| 3   | `apps/api/src/modules/goals/application/get-goal.ts` (modify)  | Constructor gains `private readonly weekCalendar: WeekCalendar` (last; type-import from `../../weeks/contracts/index.js`). `execute(...): Promise<GoalReadView>`: after `summaryOf`, `today = await this.weekCalendar.today(workspaceId, tx)`, return `{ ...goal, project, overdue: isOverdue(goal, today) }`. Update the doc comment (FR-021, D13). | AC-1..4, 6, 7     |
| 4   | `apps/api/src/modules/goals/presentation/goal.response.dto.ts` (modify) | Add `GoalReadResponseDto extends GoalDetailsResponseDto` with `@ApiProperty() overdue!: boolean` and `static override from(view: GoalReadView): GoalReadResponseDto` (spreads `GoalDetailsResponseDto.from(view)`, adds `overdue`). Other DTOs untouched. | AC-1, 2, 5        |
| 5   | `apps/api/src/modules/goals/presentation/goals.controller.ts` (modify) | `get` handler: `@ApiOkResponse({ type: GoalReadResponseDto })`, return type and `GoalReadResponseDto.from(goal)`. Nothing else in the controller changes (operationId, guard, error mapping).                                                      | AC-1, 5, 6        |
| 6   | `apps/api/src/modules/goals/goals.module.ts` (modify)          | `imports` gains `WeeksModule`; `provide(GetGoal, [..., ProjectReferences, WeekCalendar])` (`WeekCalendar` from `weeks/contracts`). One-way `goals` → `weeks`.                                                                                                | AC-1              |
| 7   | `apps/api/test/support/goals-test-module.ts` (modify)          | `GoalsTestApp` gains `weekCalendar: WeekCalendar`, built `new WeekCalendar(clock, new PrismaTimeZoneHistoryRepository())`; `getGoal` receives it as the last argument. (Same clock as the module, so a fake clock drives "today".)                          | AC-1, 3, 4        |
| 8   | `apps/api/test/support/project-fixtures.ts` (modify)           | `createUserWithWorkspace(options?: { withTimeZone?: boolean })` (default `true`) inserts one `app.workspace_time_zones` row (`UTC`, `effective_from_week` `2000-01-03`, a Monday) so every existing Goal-by-ID read keeps `200`; `false` gives the AC-7 Workspace. `cleanIdentity()` already deletes these rows. | AC-6, 7 (F1)      |
| 9   | `apps/api/test/goals-get.e2e-spec.ts` (modify)                 | Existing `toEqual` body gains `overdue: false`; new cases per matrix. Existing AC labels stay.                                                                                                                                                              | AC-1..3, 5..7     |
| 10  | `apps/api/test/openapi.e2e-spec.ts` (modify)                   | `getGoal` 200 schema is `GoalReadResponseDto` (required boolean `overdue`); list and mutation 200 schemas still `GoalDetailsResponseDto` / `GoalPageResponseDto`.                                                                                            | AC-5              |
| 11  | `packages/api-client` (regenerate)                             | `pnpm --filter @archipelago/api openapi:generate`; never edit by hand. `getGoal` response type gains `overdue: boolean`.                                                                                                                      | AC-5              |

## Impact

- `GetGoal` constructor changes: `get-goal.spec.ts` (new argument, call log gains `today` after
  `summaryOf`, the full-view `toEqual` gains `overdue`) and every call site of `new GetGoal` (only
  `goals-test-module.ts`; int-specs reach it through that module).
- Existing GET-by-ID e2e/int tests rely on #8; other fixtures that create Workspaces by raw SQL are not
  used for reads through `GetGoal` and stay as they are.
- `WeeksModule` provides its own `Clock`; in e2e `overrideProvider(Clock)` replaces it too, so the fake
  clock drives "today" there (Deadlines in e2e are chosen relative to `START` = 2026-01-01).
- Unchanged: list, Create, Edit, Archive, Restore, Complete, Reopen responses and OpenAPI (AC-5); errors
  and their order; no DB schema.
- F2: `docs/architecture/module-map.md` line "`goals` (progress) … depend on `weeks`" is widened to
  `goals` at HUMAN_ACCEPTANCE (Promote), not in this story.

## Migration (api `app`)

None. Read-only; no Prisma change. The `workspace_time_zones` table and backfill already exist
(US-03-11-api).

## Decisions

- No new library or pattern. `isOverdue` compares two `YYYY-MM-DD` strings (calendar dates, ADR-006);
  `goals` does no timezone arithmetic (ADR-017) and gets "today" only from the `weeks` contract
  (ADR-014).
- Separate `GoalReadResponseDto` over adding `overdue` to the shared details DTO: keeps the six other
  responses and `WeekCalendar` out of their use cases (D-03-34).
- AC-4 uses the real `WeekCalendar` with a fake `Clock` and an in-memory history built as an object
  typed `ConstructorParameters<typeof WeekCalendar>[1]`, so the spec imports nothing from `weeks`
  internals. No ADR needed.

## AC → test matrix

| AC   | Test level  | Test file                                                          | Cases (incl. boundaries)                                                                                                                                                                                                                  |
| ---- | ----------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit        | `apps/api/src/modules/goals/domain/overdue.spec.ts` (create)       | active + archived false + deadline before today → true; deadline one day before; far past                                                                                                                                                 |
| AC-1 | unit        | `apps/api/src/modules/goals/application/get-goal.spec.ts` (extend) | Project archived (existing `summary`) + past Deadline → `overdue: true`; `today` called with `workspaceId` and the UoW `tx`; call log `…summaryOf, today, uow.commit`; full view `toEqual` with `overdue`                                  |
| AC-1 | e2e         | `apps/api/test/goals-get.e2e-spec.ts` (extend)                     | Active past Deadline → `200`, `overdue: true`; same under an archived Project                                                                                                                                                             |
| AC-2 | unit        | `overdue.spec.ts`                                                  | deadline = today; future; `null`; completed + past; archived + past; completed + archived + past → false                                                                                                                                  |
| AC-2 | e2e         | `goals-get.e2e-spec.ts`                                            | each false case returns `overdue === false` (boolean, key present, never `null`); existing bodies carry `overdue: false`                                                                                                                  |
| AC-3 | e2e         | `goals-get.e2e-spec.ts`                                            | Overdue Goal read twice: `goalRowsOf` equal before/after (status, `archived_at`, `version`); response `status`, `archived`, `version` equal the stored values                                                                              |
| AC-4 | unit        | `apps/api/src/modules/goals/application/get-goal.overdue.spec.ts` (create) | real `WeekCalendar` + `FakeClock` + in-memory history, via `GetGoal`; `Asia/Tokyo` (east) and `America/New_York` (west), instants from `WEEK_VECTORS`; Deadline = local date before midnight: −1 min → false, +1 min → true; also `Europe/Kyiv` across DST (2026-03-29→30) |
| AC-5 | e2e         | `apps/api/test/openapi.e2e-spec.ts`                                | `getGoal` 200 → `GoalReadResponseDto`, `overdue` required boolean; list 200 and the five mutation 200s keep their refs; no `overdue` property in their schemas                                                                           |
| AC-5 | e2e         | `goals-list.e2e-spec.ts`, `goals-archive.e2e-spec.ts` (extend)     | an Overdue Goal's list item and the archive response have no `overdue` key                                                                                                                                                                |
| AC-6 | unit        | `get-goal.spec.ts`                                                 | unknown ID, other Workspace, missing membership → same errors and `today` never called                                                                                                                                                    |
| AC-6 | e2e         | `goals-get.e2e-spec.ts`                                            | other Workspace → `403 forbidden`, unknown ID → `404 goal_not_found` (existing cases stay green, also for a Workspace without a timezone entry)                                                                                          |
| AC-7 | unit        | `get-goal.spec.ts`                                                 | fake `WeekCalendar.today` rejects → `execute` rejects with that error (no fallback, no `overdue`)                                                                                                                                         |
| AC-7 | e2e         | `goals-get.e2e-spec.ts`                                            | Workspace made with `withTimeZone: false` → `500 internal_error`, body has no Goal data                                                                                                                                                   |

## Checks

- `pnpm --filter @archipelago/api test:int` (touches `GetGoal` wiring and fixtures) and
  `pnpm --filter @archipelago/api test:e2e` (needs the test database).
- No dependency-check script exists in the repository; REVIEW confirms by reading imports that
  `goals` → `weeks/contracts` is the only new edge and `weeks` imports nothing from `goals`.
- OpenAPI/client: run `openapi:generate` and confirm `git diff` shows only `overdue` on the
  `getGoal` response type.
