---
artifact_type: implementation_plan
story: US-06-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T08:52:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
---

# US-06-21-api — Plan

## Approach

Three read use cases in `focus` gather the after-action facts of the affected Goals through the
existing contract reads (`refOf`, `summariesOf`, `latestCompletionsOf`) plus two small new ones
(`ProjectReferences.stateOf`, `GoalReferences.unarchivedOfProject`) and hand them to one new
helper, `AffectedWeeks`. It asks `WeeklyPlanRepository.findCurrentContaining` (one query, Current
version, range bounds) which weeks hold the Goals, then calls the unchanged `inactiveGoalIdsOf`
(US-06-20-api) per week; a week with a non-empty result is named. Three GET routes in
`FocusController` return small DTOs. No schema change, no write, no lock, no new rule: the answer
cannot drift from the plan read (D-06-29). The 404 for an unknown Project or Goal comes from the
contracts' `assertWorkspaceResource`, mapped in the controller.

## Changes

Paths under `apps/api/src/modules/` unless stated. Order: contracts, domain/application,
infrastructure, presentation, wiring, generated.

| #   | File                                                           | What and why                                      | AC               |
| --- | -------------------------------------------------------------- | ------------------------------------------------- | ---------------- |
| 1   | modify `projects/application/project-references.ts`            | `stateOf` (signature below)                       | AC-1, AC-5       |
| 2   | modify `goals/application/goal-repository.ts`                  | Abstract `unarchivedOfProject`                    | AC-1             |
| 3   | modify `goals/infrastructure/prisma-goal-repository.ts`        | Implement #2                                      | AC-1, AC-5       |
| 4   | modify `goals/application/goal-references.ts`                  | Contract read `unarchivedOfProject`               | AC-1, AC-4, AC-5 |
| 5   | modify `focus/application/weekly-plan-repository.ts`           | Abstract `findCurrentContaining`                  | AC-1..AC-3       |
| 6   | modify `focus/infrastructure/prisma-weekly-plan-repository.ts` | Implement #5, one `$queryRaw`                     | AC-1..AC-3, AC-5 |
| 7   | create `focus/application/affected-weeks.ts`                   | `AffectedWeeks.weeksOf`                           | AC-1..AC-4       |
| 8   | create `focus/application/get-project-archive-impact.ts`       | Use case                                          | AC-1, AC-4, AC-5 |
| 9   | create `focus/application/get-goal-archive-impact.ts`          | Use case                                          | AC-2, AC-4, AC-5 |
| 10  | create `focus/application/get-goal-completion-impact.ts`       | Use case                                          | AC-3, AC-4, AC-5 |
| 11  | create `focus/presentation/impact-params.dto.ts`               | `ImpactProjectParamsDto`, `ImpactGoalParamsDto`   | AC-5             |
| 12  | create `focus/presentation/impact.response.dto.ts`             | Four response DTOs (spec Response DTO)            | AC-1..AC-4       |
| 13  | modify `focus/presentation/focus.controller.ts`                | Three routes, 404 mapping, OpenAPI decorators     | AC-1..AC-5       |
| 14  | modify `focus/focus.module.ts`                                 | `provide(...)` for #7..#10                        | AC-1..AC-5       |
| 15  | regenerate `packages/api-client`                               | `pnpm --filter @archipelago/api openapi:generate` | AC-5             |
| 16  | modify the fakes listed in Impact                              | Stub the new abstract methods                     | —                |

Details:

- **#1** `stateOf(ref: { projectId: string; caller: { userId: string; workspaceId: string } }, tx: TransactionContext): Promise<{ archived: boolean }>`.
  `projects.findById` + `assertWorkspaceResource({ resourceType: 'project', resource: found && {...}, caller })`
  (the shape of `lockForNewChild`, no `FOR SHARE`): unknown → 404, foreign → 403 (ADR-011).
  `ProjectRepository` unchanged. `ProjectReferences` already exported.
- **#2/#3** `unarchivedOfProject(projectId: string, workspaceId: string, tx): Promise<{ id: string; completed: boolean }[]>`:
  Goals with `archived = false`, any status, `workspace_id` filter; the same Prisma style as
  `idsOfProject`/`summariesOf`; `completed` = status `completed`; order by `id` for a stable answer.
- **#4** `unarchivedOfProject(ref: { projectId: string; caller: Caller }, tx): Promise<{ goalId: string; completed: boolean }[]>`:
  `projects.stateOf` first (404/403 surface), `[]` without a repository call when archived, else #3 with
  `caller.workspaceId`. `GoalReferences` is already exported by `goals/contracts`.
- **#5/#6** `findCurrentContaining(query: { workspaceId: string; goalIds: string[]; fromWeekStart: string; toWeekStart: string }, tx): Promise<{ weekStart: string; goalIds: string[] }[]>`:
  one `$queryRaw` per spec Persistence (plan joined to its `number = p.version` version and
  `weekly_plan_version_goals`; `week_start` between the bounds inclusive; `goal_id = ANY(${goalIds}::uuid[])`;
  `to_char(week_start,'YYYY-MM-DD')`; `array_agg` per week; `ORDER BY week_start`). Mirrors the style of
  `findCurrent`; `goalIds: []` is never sent (#7 skips the call).
- **#7** `class AffectedWeeks { constructor(weeks: WeekCalendar, goals: GoalReferences, plans: WeeklyPlanRepository, range: PlanningRange) }`
  `weeksOf(input: { caller: Caller; goals: InactiveGoalFacts[] }, tx): Promise<{ weeks: { weekStart: string; weekEnd: string }[]; planWeekStarts: string[]; currentWeekStart: string }>`.
  `InactiveGoalFacts` is imported from `focus/domain/needs-review.ts`. Steps as the spec "Application":
  `weeks.currentWeek` → `range.from` → no facts: return empty without the query (still returns
  `currentWeekStart`) → `findCurrentContaining` with the goal IDs and the range bounds → per week:
  `dayBounds(weekStart).start`, `dayBounds(weekEndOf(weekStart)).end` (only when a held Goal is completed with a
  non-null `latestCompletedAt`; otherwise `week: null`) → `inactiveGoalIdsOf({ appliesToWeek: true, week, goals })`;
  non-empty → named. It reads `latestCompletedAt` from the facts it is given; it fetches no completion.
  The two `dayBounds` calls repeat `WeeklyPlanAssembler` in 4 lines: left as is, no shared helper (no
  third use; spec Open point 1).
- **#8** `GetProjectArchiveImpact(unitOfWork, callerWorkspace, goals: GoalReferences, affectedWeeks)`;
  `execute(command: { userId: string; projectId: string }): Promise<{ goalCount: number; weeks: AffectedWeek[] }>`.
  `unarchivedOfProject` → `latestCompletionsOf` for the Completed ones → facts `archived: false`,
  `projectArchived: true`, live `completed`, completion → `weeksOf`; `goalCount` = Goals returned.
- **#9** `GetGoalArchiveImpact(unitOfWork, callerWorkspace, goals, affectedWeeks)`;
  `execute(command: { userId: string; goalId: string }): Promise<{ weeks: AffectedWeek[] }>`.
  `refOf` → `summariesOf` (live `completed`, Project flag) → `latestCompletionsOf` when Completed →
  facts `archived: true`.
- **#10** `GetGoalCompletionImpact(unitOfWork, callerWorkspace, goals, affectedWeeks, clock: Clock)`;
  `execute(command: { userId: string; goalId: string }): Promise<{ weeks: AffectedWeek[]; staysInCurrentWeek: boolean }>`.
  Facts `completed: true`; `latestCompletedAt` = the recorded completion if the Goal is already Completed
  (A1; null when none), else `clock.now()` read once; archive flags live. `staysInCurrentWeek` =
  `planWeekStarts.includes(currentWeekStart)`.
  `AffectedWeek = { weekStart: string; weekEnd: string }`, exported from #7.
- **#11** `@IsUUID()` + `@ApiProperty({ format: 'uuid' })` like `weekly-plan.params.dto.ts`.
- **#12** `AffectedWeekResponseDto` (`weekStart`, `weekEnd`, `format: 'date'`),
  `ProjectArchiveImpactResponseDto` (`goalCount`, `weeks`), `GoalArchiveImpactResponseDto` (`weeks`),
  `GoalCompletionImpactResponseDto` (`weeks`, `staysInCurrentWeek`); each `static from(read)` as
  `expected-attention.response.dto.ts`.
- **#13** Routes and operation IDs per spec Endpoints. Each handler maps `WorkspaceResourceNotFoundError` to
  `ApiErrorException(404, 'project_not_found' | 'goal_not_found')` as `goals.controller.ts` does; 403 and 400
  go through the existing filters. Decorators: `ApiOkResponse` with `NO_STORE`, `ApiBadRequestResponse`,
  `ApiUnauthorizedResponse` (`SESSION_CODES`), `ApiForbiddenResponse`, `ApiNotFoundResponse` (code in the description).
- **#14** `AffectedWeeks`: `[WeekCalendar, GoalReferences, WeeklyPlanRepository, PlanningRange]`; the three
  use cases take `UnitOfWork, CallerWorkspace, GoalReferences, AffectedWeeks` (+ `Clock` for #10). No new
  import in `focus.module.ts`: `projects` is not imported by `focus`.

## Impact

- Additive: no existing route, DTO or response changes; the weeks, plan and goals behavior is unchanged.
- Module direction `focus` → `goals` → `projects` (module map) stays; `focus` imports only
  `goals/contracts`. The module map rows get the new reads at HUMAN_ACCEPTANCE (context Drift).
- `GoalRepository` and `WeeklyPlanRepository` are abstract classes: every subclass must stub the new method
  (setup only, no expectation changes), TEST_FIRST/IMPLEMENTATION updates them (#16):
  - `FakePlans extends WeeklyPlanRepository` in `focus/application/` `get-weekly-plan`,
    `list-weekly-plan-versions`, `get-carry-forward`, `confirm-first-plan`, `save-plan-changes`,
    `plan-baselines` `.spec.ts`.
  - `extends GoalRepository` in `goals/application/` `create-goal`, `update-goal`,
    `update-goal-progress`, `get-goal`, `list-goals`, `list-goal-progress-events`,
    `count-goals-by-project` `.spec.ts`, and `apps/api/test/support/` `goal-references-fakes.ts`,
    `goal-status-unit.ts`, `goal-transition-unit.ts`.
- Tests with an exact list of paths or operations in `apps/api/test/openapi.e2e-spec.ts`: the file is
  extended with new cases (no existing expectation changes; verify none enumerates all focus paths).
- Existing tests whose expectation must change: none.

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                         |
| --- | -------------- | --------------------------------------------------------------------------- |
| 03  | Test levels    | unit and int beside the code, e2e in `test/`; `pnpm test` DB-free: all      |
| 07  | HTTP errors    | 400 `validation_failed`, 404 per route code, bare 403: #11, #13             |
| 08  | Authentication | `SessionGuard`, `CurrentPrincipal`, `no-store`, 401 codes: #13              |
| 10  | Lists          | one bounded object (D40), no `limit`/`cursor`, an aggregate: #12            |
| —   | Backend rules  | layers as AGENTS.md "Structure", no Prisma types across modules: #1..#14    |
| —   | Reuse          | `inactiveGoalIdsOf`, `PlanningRange`, `currentWeek`, `provide()` reused: #7 |

## Migration

None: no schema change, no migration, no lock (spec Persistence). Reads only.

## Decisions

- `AffectedWeeks` is its own class, not a method of `WeeklyPlanAssembler`: the assembler builds a plan
  read from a stored plan; this is a reverse lookup (Goals to weeks).
- One SQL query for all weeks (at most 5), not one `findCurrent` per week.
- `staysInCurrentWeek` is plan membership only, as the story says. `Clock` only in the completion case.
- No new library, no new ADR (ADR-006, -011, -013, -014, -016 §4, -017 are followed).

## AC → test matrix

Paths under `apps/api/`; `src/modules/` is shortened to `m/`.

| AC        | Level | Test file                                                                       | Cases                                                                                |
| --------- | ----- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| AC-1..4   | unit  | `m/focus/application/affected-weeks.spec.ts`                                    | see below (A)                                                                        |
| AC-1,4,5  | unit  | `m/focus/application/get-project-archive-impact.spec.ts`                        | see below (B)                                                                        |
| AC-2,4,5  | unit  | `m/focus/application/get-goal-archive-impact.spec.ts`                           | see below (C)                                                                        |
| AC-3,4,5  | unit  | `m/focus/application/get-goal-completion-impact.spec.ts`                        | see below (D)                                                                        |
| AC-1,5    | unit  | `m/goals/application/goal-references.spec.ts` (extend)                          | `stateOf` first; archived Project → `[]`, no repository call; caller's `workspaceId` |
| AC-4,5    | unit  | `m/projects/application/project-references.spec.ts` (extend)                    | `stateOf`: unknown 404, foreign 403, state, no `findForShare`                        |
| AC-5      | unit  | `m/focus/presentation/impact-params.dto.spec.ts`                                | UUID ok; non-UUID, empty rejected, both DTOs                                         |
| AC-1..4   | unit  | `m/focus/presentation/impact.response.dto.spec.ts`                              | exact keys per DTO; `from` maps weeks; never null                                    |
| AC-1..3,5 | int   | `m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (extend)     | see below (E)                                                                        |
| AC-1,5    | int   | `m/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` (extend) | see below (F)                                                                        |
| AC-1..4   | int   | `m/focus/application/get-action-impact.int-spec.ts`                             | see below (G)                                                                        |
| AC-1..5   | e2e   | `test/focus-impact.e2e-spec.ts`                                                 | see below (H)                                                                        |
| AC-5      | e2e   | `test/openapi.e2e-spec.ts` (extend)                                             | three paths, operation IDs, response properties, uuid params                         |

- **A** Goal in current and 3rd week named in order with `weekEnd`; no plans: none, no `dayBounds`, no
  completion read; completed before the week named (D-06-31); completed in the week not named; reopened then
  archived named (D-06-30); each week in its own zone; bounds = current Monday and +4 weeks; empty facts: no query.
- **B** facts `archived:false`/`projectArchived:true`; `goalCount` counts Goals in no plan; archived Project: 0,
  no weeks; one transaction; caller's Workspace passed; contract 404/403 unchanged.
- **C** facts `archived:true` with live `completed`; completion read only when Completed; no plan: `[]`; 404/403.
- **D** Active Goal: "now" (clock read once), current week exempt; already Completed with completion in the week:
  current not named; before the week: named; none recorded: named; `staysInCurrentWeek` true/false; 404/403.
- **E** Current version only (Goal removed in v2 absent); bounds inclusive; ascending; other Workspace ignored;
  only the asked Goals.
- **F** (also `m/goals/application/goal-references.int-spec.ts`, extend) `unarchivedOfProject` omits archived, keeps Completed, foreign Workspace: none; contract 404/403.
- **G** Project with an Active Goal in the current and a future plan, Completed-this-week Goal (not named),
  completed-before-week Goal (named), Goal in no plan (counted); Goal archive; completion of an Active Goal names
  only the future week; already Completed before the week or with no transition (`insertGoal({ status:
'completed' })`) names the current week too; plan beyond range or of a past week never named; plan, week and Goal
  rows unchanged (`planRowsOf`, `weekRowsOf`).
- **H** bodies, `no-store`, 401, 400, 404 both codes, 403 for a second user without detail; the answer equals
  the weeks where the real archive gives `causesNeedsReview: true` in the plan read; no `version` in bodies.

Fixtures: clock `2026-03-18`, current Monday `2026-03-16`, `UTC`; `insertGoalTransition`
(`test/support/goal-fixtures.ts`), `planRowsOf` (`weekly-plan-fixtures.ts`), `weekRowsOf`
(`week-fixtures.ts`); no new support file unless the e2e needs a shared plan-confirm helper (reuse the
focus e2e helpers first).

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`; `pnpm --filter @archipelago/api test:int`
  then `test:e2e` (one after the other, DB up).
- `pnpm --filter @archipelago/api openapi:generate` leaves `packages/api-client` consistent with the three
  new operations; `pnpm --filter @archipelago/api-client typecheck`.
- `node scripts/pattern-check.mjs --gate`.
