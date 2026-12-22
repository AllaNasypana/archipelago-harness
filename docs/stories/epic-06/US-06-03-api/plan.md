---
artifact_type: implementation_plan
story: US-06-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T17:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-03-api — Plan

## Approach

Two read use cases in `focus` (`GetWeeklyPlan`, `ListEligibleGoals`) over one new port method
`WeeklyPlanRepository.findCurrent` and one new `goals` contract method `eligibleForPlan`, which asks
a new `projects` contract method `activeOf`. A `WeeklyPlanAssembler` (week zone from `WeekCalendar.weekOf`,
live names and flags from `GoalReferences.summariesOf`, totals from `planTotalsOf`) is shared by the
read and by `ConfirmFirstPlan`, so both answer with one `WeeklyPlanRead` and one
`WeeklyPlanResponseDto` (D-06-12, D-06-13). The eligible list copies the Goals List recipe
(keyset `(priority, name uk-x-icu, id)`, `limit + 1`, cursor tuple, `Page`) with `focus`'s own cursor
copy. No schema change, no lock, no write. This is the smallest shape: no new table, no copy of
names, no second DTO.

## Changes

Order: `projects` → `goals` → `focus`. Paths under `apps/api/src/modules/`. Columns: # · file · what · AC.

1. modify `projects/application/project-repository.ts`: port `findActive(workspaceId: string, tx): Promise<{ id: string; name: string; priority: Priority }[]>`; Active = `archived_at IS NULL`, unpaged. AC-4
2. modify `projects/infrastructure/prisma-project-repository.ts`: `findActive` by `$queryRaw` (`id::text`, `name`, `priority` via `priorityFromColumn`), `WHERE workspace_id = … AND archived_at IS NULL`. AC-4, AC-5
3. modify `projects/application/project-references.ts`: `activeOf(ref: { caller: { userId; workspaceId } }, tx): Promise<{ id; name; priority: Priority }[]>` over `findActive`, no lock; `contracts/index.ts` unchanged. AC-4
4. modify `goals/application/goal-repository.ts`: port `eligibleIn(query: { workspaceId; projectIds: string[]; after: GoalCursor | null; take: number }, tx): Promise<{ id; name; priority: Priority; projectId }[]>` (`GoalCursor` is the existing `{ priority, name, id }`). AC-4
5. modify `goals/infrastructure/prisma-goal-repository.ts`: `eligibleIn` as `list` (l. 310–332): `workspace_id`, `project_id = ANY(…::uuid[])`, `status = 'active'`, `archived_at IS NULL`, expanded-`OR` keyset, `ORDER BY priority, name COLLATE "uk-x-icu", id`, `LIMIT take`. AC-4, AC-5
6. modify `goals/application/goal-references.ts`: `export type EligibleGoal = { goalId; name; priority: Priority; project: { id; name; priority: Priority } }`; `eligibleForPlan(ref: { caller: Caller; take: number; after: GoalCursor | null }, tx): Promise<EligibleGoal[]>`: `projects.activeOf`, `[]` with no repository call when none, else `eligibleIn`, attach each Project. AC-4
7. modify `goals/contracts/index.ts`: also export `type EligibleGoal`. AC-4
8. modify `focus/application/weekly-plan-repository.ts`: port `findCurrent(query: { workspaceId; weekStart }, tx): Promise<StoredPlan | null>`; Current version's Goals in `position` order, never writes. AC-1, AC-2
9. modify `focus/infrastructure/prisma-weekly-plan-repository.ts`: `findCurrent`, one `$queryRaw` joining `weekly_plans` (`version` = version `number`), `weekly_plan_version_goals`, `weekly_plan_goal_positions`; `to_char(week_start,'YYYY-MM-DD')` (pattern 06); `ORDER BY position`; no row → `null`, else folded into `StoredPlan` (a version has 1–5 Goals, BR-019). AC-1, 2, 5
10. create `focus/application/weekly-plan-assembler.ts`: types `PlanGoalRow`, `WeeklyPlanRead` (spec Domain rules); `WeeklyPlanAssembler(weeks: WeekCalendar, goals: GoalReferences)`, `assemble(input: { caller: Caller; weekStart: string; stored: StoredPlan | null }, tx): Promise<WeeklyPlanRead>`: `weekOf` always, `summariesOf` only with a plan, live merge, `planTotalsOf`. AC-1, 2, 3
11. create `focus/application/get-weekly-plan.ts`: `GetWeeklyPlan(unitOfWork, callerWorkspace, plans, assembler)`, `execute(c: { userId; week }): Promise<WeeklyPlanRead>`, one `UnitOfWork.run`, no `assertOpen`. AC-1, 2, 3, 5
12. modify `focus/application/confirm-first-plan.ts`: drop `ConfirmedPlan`; `WeeklyPlanAssembler` as last constructor argument; returns `Promise<WeeklyPlanRead>` from `assemble({ caller, weekStart: week, stored }, tx)` after `createFirst` (same transaction, lock order unchanged). AC-2, 3
13. create `focus/application/eligible-goal-cursor.ts`: `formatEligibleGoalCursor(item: EligibleGoal): string`, `parseEligibleGoalCursor(raw): { priority: Priority; name: string; id: string } | null`; `focus`'s own copy of `goal-cursor.ts`. AC-4, 6
14. create `focus/application/list-eligible-goals.ts`: `ListEligibleGoals(unitOfWork, callerWorkspace, goalReferences)`, `execute(c: { userId; limit; after }): Promise<Page<EligibleGoal>>`; `take = limit + 1`, `nextCursor` only when a row follows. AC-4, 5
15. create `focus/presentation/eligible-goal-cursor.validator.ts`: `IsEligibleGoalCursor()`, registered as `invalidCursor`. AC-6
16. create `focus/presentation/eligible-goals.query.dto.ts`: `EligibleGoalsQueryDto { limit?; cursor? }` as `ListGoalsQueryDto`. AC-4, 6
17. create `focus/presentation/eligible-goal.response.dto.ts`: `EligibleGoalProjectResponseDto`, `EligibleGoalResponseDto`, `EligibleGoalPageResponseDto extends pageOf(…, 'EligibleGoalPageResponseDto')` with `static from(page: Page<EligibleGoal>)`; priority `enum: PRIORITIES`. AC-4
18. modify `focus/presentation/weekly-plan.response.dto.ts`: reshape per spec (`WeeklyPlanResponseDto`, `WeeklyPlanVersionResponseDto`, `WeeklyPlanGoalResponseDto` with live fields, `WeeklyPlanProjectResponseDto`); `from(read: WeeklyPlanRead)`; `originalVersion` 1; `plan` `@ApiProperty({ type: () => …, nullable: true })`. AC-1, 2, 3
19. modify `focus/presentation/focus.controller.ts`: inject both use cases; `getWeeklyPlan` (`@Get('plans/:week')`) and `listEligibleGoals` (`@Get('eligible-goals')`) with `SessionGuard`, `@Header('Cache-Control','no-store')`, `NO_STORE`, 200/400/401 (spec Endpoints); POST maps through the new `from`. AC-1..6
20. modify `focus/focus.module.ts`: `provide` `WeeklyPlanAssembler [WeekCalendar, GoalReferences]`, `GetWeeklyPlan [UnitOfWork, CallerWorkspace, WeeklyPlanRepository, WeeklyPlanAssembler]`, `ListEligibleGoals [UnitOfWork, CallerWorkspace, GoalReferences]`; `ConfirmFirstPlan` gains the assembler. all
21. regenerate `packages/api-client` (`pnpm --filter @archipelago/api openapi:generate`), never by hand. contract

## Impact

- **Breaking contract** of `POST /focus/plans/{week}`: `201` body moves `version`, `confirmedAt`,
  `goals`, totals under `plan`, adds `timeZone`; rows gain `name`, `completed`, `archived`,
  `project`. No web caller exists yet (US-06-03-web follows). `ConfirmedPlan` is removed; the grep in
  spec-review finds no other user.
- Existing tests whose **expectation** changes are `update` rows below: `confirm-first-plan.spec.ts`,
  `confirm-first-plan.int-spec.ts` (two cases), `focus-plans.e2e-spec.ts` (`201` keys),
  `openapi.e2e-spec.ts` (the confirm case).
- Setup only (no expectation change): `confirm-first-plan.spec.ts` / `.int-spec.ts` `beforeEach`
  builds `WeeklyPlanAssembler`; unit fakes of `GoalRepository` / `ProjectRepository` are cast
  (`as unknown as`) in the existing specs, so the new abstract methods need no edit there.
- Behavior that must not change: confirm lock order (`assertOpen` → `lockForPlan` → insert),
  `409 stale_write`, the Goals List and the Projects List, every other `goals`/`projects` method.
- `GET` of an unplanned week writes nothing and never calls `assertOpen` (R1); the `weeks` row is
  not created (`weekOf` only).
- `module-map.md` and pattern indexes: updated at acceptance, not here.

## Patterns

- 01 Unit of Work: each read is one `UnitOfWork.run`, `CallerWorkspace.of` first, no lock; confirm keeps its transaction: #11, #12, #14.
- 03 Tests: fixtures from `test/support/` (`goal-fixtures`, `project-fixtures`, `week-e2e`), no new helper file: matrix.
- 06 Persistence: raw SQL, `week_start` as `to_char` text, `Prisma.sql`, `priorityFromColumn`, no Prisma types out: #2, #5, #9.
- 07 HTTP errors: reads add only `400 validation_failed` and `401`; no `403`/`404`; an invariant breach is a plain `Error`: #10, #19.
- 08 Authentication: `SessionGuard`, `@CurrentPrincipal()`, Workspace from `CallerWorkspace` only: #11, #14, #19.
- 10 Lists: `Page`/`pageOf`, `limit` 1–100 default 100, `limit + 1`, tuple cursor, `invalidCursor`, `uk-x-icu` keyset: #5, #13–#17.
- api AGENTS module boundaries: `focus` → `goals` → `projects` through contracts only; the cursor is `focus`'s copy: #6, #13.

## Migration

None: no model, migration or index change (spec Persistence). The existing indexes cover
`weekly_plans (workspace_id, week_start)`, `(plan_id, number)` and the Goal list keyset scans one Workspace's Goals.

## Decisions

- No new library or pattern. `plan` nullable uses `@ApiProperty({ type: () => Dto, nullable: true })`
  (spec); the openapi e2e proves the emitted `nullable` + `allOf`; if it fails, the implementor
  picks another decorator form that passes it and records it in `implementation.md`.
- `eligibleForPlan`'s `after` is the inline tuple `{ priority: Priority; name: string; id: string }`
  (#6), which `GoalCursor` already matches inside `goals`; `focus` declares the same tuple in #13
  and imports no `goals` application file.
- Eligible Projects pass as an array to `eligibleIn` (spec Open points); a keyset by Project is the
  follow-up if a Workspace outgrows it.
- No ADR needed: contract methods follow the `lockForPlan` precedent; ADR-004 does not apply (no
  mirrored rule).

## AC → test matrix

Paths under `apps/api/`; `m/` = `src/modules/`. `update`/`extend` = existing file.

- AC-1, 2, 3, 5 · unit · `m/focus/application/get-weekly-plan.spec.ts`: `findCurrent` null → `plan: null` + zone, `summariesOf` not called; stored plan merged with live summaries, stored allocation kept; totals `[40,30,20]` → 90/10/true, `[100]` → 100/0/false; Workspace reaches both calls.
- AC-2 · unit · `update m/focus/application/confirm-first-plan.spec.ts`: returns the assembled `WeeklyPlanRead`; order unchanged to `createFirst`, then the assembler.
- AC-4 · unit · `m/focus/application/list-eligible-goals.spec.ts`: `take = limit + 1`; row beyond → `nextCursor` of last kept; none → `null`; `[]` → empty page.
- AC-6 · unit · `m/focus/application/eligible-goal-cursor.spec.ts`: round trip; wrong length; priority 0 / 4 / 1.5; control char; non-UUID id; Unicode name.
- AC-6 · unit · `m/focus/presentation/eligible-goals.query.dto.spec.ts`: `limit` 1, 100 pass; 0, 101, 1.5, `abc` fail; bad `cursor` → `invalid_cursor`.
- AC-1, 2 · unit · `m/focus/presentation/weekly-plan.response.dto.spec.ts`: `plan: null`; `confirmedAt` ISO with ms, `originalVersion` 1, exact keys.
- AC-4 · unit · `extend m/goals/application/goal-references.spec.ts`: `eligibleForPlan` asks `activeOf`; `[]` with no repository call when none; passes IDs, `after`, `take`; attaches Project.
- AC-4, 5 · unit · `extend m/projects/application/project-references.spec.ts`: `activeOf` passes the caller's Workspace, returns `{ id, name, priority }`.
- AC-1, 2, 5 · int · `extend m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts`: `findCurrent` of `[c, a, b]` → order, text `weekStart`, version, `confirmedAt`; no plan → `null`; other Workspace same Monday → `null`; version 2 by SQL dropping a Goal → only its Goals, stored allocations.
- AC-2, 3 · int · `update m/focus/application/confirm-first-plan.int-spec.ts`: `beforeEach` builds the assembler (real `WeekCalendar`, `GoalReferences`); "stores the plan…" expects `WeeklyPlanRead` (zone `UTC`, version 1, live names, flags false, project, totals); "does not refuse an archived Goal…" expects `plan.version` 1, `archived` and `project.archived` true; others kept.
- AC-1, 3 · int · `m/focus/application/get-weekly-plan.int-spec.ts`: Completed, archived, archived-Project Goal: live flags, stored allocations, rows unchanged; no plan → `plan: null`, four plan tables and `weeks` unchanged for a past, the current and a far-future Monday.
- AC-4, 5 · int · `m/goals/infrastructure/prisma-goal-repository.eligible.int-spec.ts`: Active vs archived vs Completed; Goal of an unlisted Project; other Workspace; order (priority, `uk-x-icu` name, id); keyset page 1 + 2 = unpaged.
- AC-4, 5 · int · `m/projects/infrastructure/prisma-project-repository.find-active.int-spec.ts`: Active of the Workspace with priority; archived and foreign excluded.
- AC-4 · int · `extend m/goals/application/goal-references.int-spec.ts`: `eligibleForPlan` end to end with an archived Project.
- AC-1..6 · e2e · `test/focus-plan-read.e2e-spec.ts`: plan read: no plan exact keys + `no-store` + tables unchanged; confirmed `[c, a, b]`, live names, flags, totals; Completed / archived / archived-Project; `Europe/Kyiv` zone with and without plan; other Workspace → `plan: null`; `401`; `400` `week` codes. Eligible: `no-store`, only eligible, order, `Page`, `limit`/`cursor` paging, in-plan Goal still listed, other Workspace empty, `401`, `400` `limit`/`cursor`.
- AC-2 · e2e · `update test/focus-plans.e2e-spec.ts`: `201` keys `plan`, `timeZone`, `weekStart`; plan and row keys under them; other cases stay.
- contract, AC-1, 4, 6 · e2e · `update test/openapi.e2e-spec.ts`: confirm case with the new `required` sets (spec Tests); `plan` `nullable: true` referring to `WeeklyPlanVersionResponseDto`; `getWeeklyPlan`; `listEligibleGoals` and `EligibleGoal*` required sets; `no-store` on both; drift check stays.

No `manual, deferred` row: every AC has an automated test.

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client`
  shows only the expected schema changes; the drift check in `openapi.e2e-spec.ts` passes.
- `pnpm --filter @archipelago/api test:int` and `test:e2e` (need `pnpm db:up`).
- `pnpm turbo run lint typecheck test --filter=@archipelago/api` and `pnpm build`; `node scripts/pattern-check.mjs --gate`.
- Architecture check: no import from `goals`/`projects` internals in `focus` (`grep -rn "modules/goals/\(application\|infrastructure\|domain\)" apps/api/src/modules/focus`).
