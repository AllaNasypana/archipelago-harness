---
artifact_type: implementation_report
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T09:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/tests.md, version: 1 }
---

# US-03-09-api — Implementation

## Changes

| File                                                                     | Change                                                                                               | AC         |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ---------- |
| `apps/api/src/modules/goals/application/count-goals-by-project.ts`       | stub replaced: Workspace via `CallerWorkspace` in one Unit of Work, then `countByProject`            | AC-1..3    |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts`    | stub replaced: `GROUP BY project_id` over `app.goals` by `workspace_id`, `COUNT(*)::int`, uuid order | AC-1..3    |
| `apps/api/src/modules/goals/presentation/goal-counts.response.dto.ts`    | new `GoalCountsResponseDto`, `ProjectGoalCountResponseDto`, `from()`                                 | AC-1, AC-5 |
| `apps/api/src/modules/goals/presentation/goals.controller.ts`            | `GET goals/counts` (`countGoals`) declared before `:id`, `SessionGuard`, 200/401 documented          | AC-1..5    |
| `apps/api/src/modules/goals/goals.module.ts`                             | `provide(CountGoalsByProject, ...)`                                                                  | AC-1..5    |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated with `openapi:generate` (additive)                                                       | AC-5       |

`goal-repository.ts` port and the six fakes were already done in TEST_FIRST (tests.md Stubs).

## Deviations from the plan

None. The group key is selected as text alias `project` so `ORDER BY project_id` binds to the uuid column (spec-review F3).

## Green run

- `pnpm --filter @archipelago/api lint typecheck`: exit 0.
- `pnpm --filter @archipelago/api test`: exit 0; 98 files, 1986 passed.
- `pnpm --filter @archipelago/api test:int`: exit 0; 54 files, 512 passed (includes 7 new count tests).
- `pnpm --filter @archipelago/api test:e2e`: exit 0; 34 files, 655 passed (goals-counts, openapi incl. drift check).
- `prettier --check` on `packages/api-client` and `apps/api/src/modules/goals`: clean.
- `pnpm build` not run; `pnpm test` of other packages not run (only api and the generated client changed).

## Test repairs

None.

## Notes for review

- Raw SQL is parameterized (`${workspaceId}::uuid`); no status or archive predicate, so every Goal counts (BR-010, PRJ-BR-012).
- No paging on this aggregate (spec A1 / C2); confirm or overturn at HUMAN_ACCEPTANCE (spec-review F1).
- Generated client changed only additively (`countGoals`, two response types).
