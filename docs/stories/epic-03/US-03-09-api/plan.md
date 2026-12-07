---
artifact_type: implementation_plan
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T08:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec-review.md, version: 1 }
---

# US-03-09-api — Plan

## Approach

One read-only endpoint in `goals`. A new use case `CountGoalsByProject` resolves the caller's
Workspace through `CallerWorkspace` inside the Unit of Work and calls one new port method,
`GoalRepository.countByProject`, implemented as a single `GROUP BY project_id` over `app.goals`
filtered by `workspace_id` (no status or archive predicate, so every Goal counts, BR-010,
PRJ-BR-012). The controller maps the rows to `GoalCountsResponseDto`. No `projects` call, no schema
change, no paging (spec A1, C2). The route is declared before `@Get(':id')` so `counts` is never
parsed as a UUID. This is the smallest shape: no domain entity, no new module dependency.

## Changes

| #   | File (create / modify)                                                                                                                                       | What and why                                                                                                                                                                                                                                                         | AC                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1   | modify `apps/api/src/modules/goals/application/goal-repository.ts`                                                                                           | Export `interface ProjectGoalCount { projectId: string; goalCount: number }`; add port `abstract countByProject(workspaceId: string, tx: TransactionContext): Promise<ProjectGoalCount[]>` (doc: all Goals of the Workspace, one row per Project that has any, by `projectId`) | AC-1, AC-2, AC-3   |
| 2   | create `apps/api/src/modules/goals/application/count-goals-by-project.ts`                                                                                    | `class CountGoalsByProject`; ctor `(UnitOfWork, CallerWorkspace, GoalRepository)`; `execute(command: { userId: string }): Promise<ProjectGoalCount[]>`: in `unitOfWork.run`, `callerWorkspace.of`, then `goals.countByProject`. Doc comment cites FR-013            | AC-1, AC-2, AC-3   |
| 3   | modify `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts`                                                                                 | Implement `countByProject` with `$queryRaw` per spec Persistence; `COUNT(*)::int`; order by the uuid column explicitly (`ORDER BY project_id` would bind to the text alias, spec-review F3), e.g. alias the text column differently; map rows to `ProjectGoalCount`   | AC-1, AC-2, AC-3   |
| 4   | create `apps/api/src/modules/goals/presentation/goal-counts.response.dto.ts`                                                                                 | `ProjectGoalCountResponseDto` (`projectId` uuid, `goalCount` integer `minimum: 1`) and `GoalCountsResponseDto` (`items`, `static from(counts: ProjectGoalCount[]): GoalCountsResponseDto`), `@ApiProperty` as spec Response DTO                                       | AC-1, AC-5         |
| 5   | modify `apps/api/src/modules/goals/presentation/goals.controller.ts`                                                                                         | Inject `countGoalsUseCase`; add `@Get('counts') count(@CurrentPrincipal() principal): Promise<GoalCountsResponseDto>` placed before `@Get(':id')`; `SessionGuard`, `@ApiBearerAuth()`, `operationId: 'countGoals'`, `@ApiOkResponse`, `@ApiUnauthorizedResponse`      | AC-1 – AC-5        |
| 6   | modify `apps/api/src/modules/goals/goals.module.ts`                                                                                                          | `provide(CountGoalsByProject, [UnitOfWork, CallerWorkspace, GoalRepository])`                                                                                                                                                                                        | AC-1 – AC-5        |
| 7   | modify the six `extends GoalRepository` fakes: `get-goal.spec.ts`, `update-goal.spec.ts`, `list-goals.spec.ts`, `create-goal.spec.ts` (all in `application/`), `test/support/goal-transition-unit.ts`, `test/support/goal-status-unit.ts` | Add `countByProject()` rejecting `'unused'` so they still compile against the new abstract method (done by TEST_FIRST/IMPLEMENTATION as the typecheck requires)                                                                                                   | (keeps suite green) |
| 8   | regenerate `apps/api` OpenAPI and `packages/api-client/openapi.json` + generated `src`                                                                       | `pnpm --filter @archipelago/api openapi:generate`; never edited by hand. Web consumption is US-03-09-web                                                                                                                                                             | AC-5               |

## Impact

- Existing Goals routes and behavior unchanged; only `GET /goals/counts` is new. `GET /goals/:id`
  keeps its UUID check (AC-5 route test proves `counts` is not captured).
- Every `GoalRepository` fake gains a stub (row 7); no assertion of an existing test changes.
- `packages/api-client` regenerated: additive (`countGoals`, two response types). Web client use
  is out of scope.
- No dependency change in `GoalsModule` imports; no `projects` import added (D-03-04).
- Spec-review notes: F1 (A1 confirm and promote one line to pattern 10 or ADR-013 note) is for
  HUMAN_ACCEPTANCE; F2 answered by separate matrix rows for route and OpenAPI; F3 handled in row
  3; F4 worded in the matrix.

## Migration (api `app`)

None. No Prisma schema change, no migration, no index (spec Out of scope, R5).

## Decisions

- No new library or pattern. Raw SQL via `$queryRaw` as the other Goals reads.
- ADR-013 not applied to this aggregate: owner answer C2 / assumption A1 (confirmed or overturned
  at HUMAN_ACCEPTANCE; spec-review F1). No ADR is created here.
- No shared vectors (no input, ADR-004 not involved).

## AC → test matrix

| AC   | Test level  | Test file                                                                  | Cases (incl. boundaries)                                                                                                                                                                                                              |
| ---- | ----------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-2, AC-3 | unit        | `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts`   | resolves Workspace via `CallerWorkspace` inside the Unit of Work; passes `workspaceId` and `tx` to the repository; returns rows unchanged; empty repository gives `[]`; no `ProjectReferences` dependency                                |
| AC-1, AC-2, AC-3 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.count.int-spec.ts` | Active, Completed, archived Active, archived Completed all counted; Goals of an archived Project counted; Project without Goals absent; another Workspace's Goals not counted; empty Workspace `[]`; `goalCount` is a number; ordered by `projectId` |
| AC-1, AC-2, AC-3, AC-4 | e2e  | `apps/api/test/goals-counts.e2e-spec.ts`                                   | `200` body shape and counts across statuses and archive flags; Project without Goals absent; second user with no Goals `200` `items: []` (not `403`); foreign Workspace's Goals not counted; no token `401 session_invalid`; bad token `401`; expired session `401 session_expired` (ADR-008 body) |
| AC-5 (route) | e2e     | `apps/api/test/goals-counts.e2e-spec.ts`                                   | `GET /api/v1/goals/counts` answers `200`, not `400` from the `:id` UUID check; `GET /goals/<uuid>` still routes to `getGoal`                                                                                                           |
| AC-5 (document) | e2e  | `apps/api/test/openapi.e2e-spec.ts` (modify)                               | `/api/v1/goals/counts` `get` is `countGoals`, tag `goals`, no parameters, `bearer` security, `200` `GoalCountsResponseDto`, `401` `ApiError`; item `goalCount` minimum 1; generated files show no drift (re-run generate, empty diff)  |

## Checks

- `pnpm --filter @archipelago/api test:int` (new count int-spec; needs `pnpm db:up`)
- `pnpm --filter @archipelago/api test:e2e` (`goals-counts`, `openapi`)
- `pnpm --filter @archipelago/api openapi:generate`, then `git status --short packages/api-client apps/api` shows only the intended additive change and a second run changes nothing
- `pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api`; `pnpm format:check` on changed files
