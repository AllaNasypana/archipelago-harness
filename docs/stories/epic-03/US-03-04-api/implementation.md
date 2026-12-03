---
artifact_type: implementation_report
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:45:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/tests.md, version: 1 }
---

# US-03-04-api — Implementation

## Changes

Paths under `apps/api/src/` unless noted. Stubs from `tests.md` are all replaced.

| File | Change | AC |
| --- | --- | --- |
| `modules/goals/domain/goal-filters.ts` | stub marker removed (final constants) | 1, 2, 6 |
| `modules/goals/application/goal-cursor.ts` | `formatGoalCursor`, `parseGoalCursor` (as `project-cursor.ts`) | 3, 6 |
| `modules/goals/application/list-goals.ts` | `ListGoals`: one `run`, `take = limit + 1`, one `summariesOf` over unique IDs, merge, `nextCursor` | 3–5 |
| `modules/goals/application/goal-repository.ts` | doc of `list` (port was already final) | 1–3 |
| `modules/goals/infrastructure/prisma-goal-repository.ts` | `list`: `$queryRaw`, view/status/project/priority fragments, expanded-OR keyset, `uk-x-icu` | 1–3, 5 |
| `modules/projects/application/project-repository.ts` | doc of `findSummaries` | 4 |
| `modules/projects/infrastructure/prisma-project-repository.ts` | `findSummaries`: workspace-filtered `$queryRaw`, `ANY($ids::uuid[])` | 4 |
| `modules/projects/application/project-references.ts` | `summariesOf`: empty → empty map; plain `Error` for a missing ID; no `assertWorkspaceResource` (D1) | 4 |
| `common/digits-to-number.ts` | moved here (D3) | 6 |
| `modules/projects/presentation/list-projects.query.dto.ts` | imports it; behavior unchanged | — |
| `modules/goals/presentation/goal-cursor.validator.ts` | `IsGoalCursor` → `invalid_cursor` | 6 |
| `modules/goals/presentation/list-goals.query.dto.ts` | `ListGoalsQueryDto` (view, status, projectId, priority, limit, cursor) | 1, 2, 6 |
| `modules/goals/presentation/goal-page.response.dto.ts` | `GoalPageResponseDto` | 4 |
| `modules/goals/presentation/goal.response.dto.ts` | `status` uses `GOAL_STATUSES`/`GoalStatus` (OpenAPI unchanged) | — |
| `modules/goals/presentation/goals.controller.ts` | `GET /goals` `listGoals`, defaults `active` / `100`, absent filters → `null` | 1–7 |
| `modules/goals/goals.module.ts` | provides `ListGoals` | 4 |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated with `openapi:generate` | 4, 6 |

## Deviations from the plan

None.

## Green run

Run in `apps/api` unless noted; DB via `pnpm db:up`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm typecheck` | 0 | clean |
| `pnpm lint` | 0 | clean |
| `pnpm test` | 0 | 91 files, 1780 passed (red run: 94 failed) |
| `pnpm test:int` | 0 | 44 files, 451 passed |
| `pnpm test:e2e` (before regenerate) | 1 | 543 passed; only the `openapi.e2e-spec` drift check failed, as planned |
| `pnpm openapi:generate` | 0 | client regenerated |
| `pnpm test:e2e` (after) | 0 | 28 files, 544 passed |
| `pnpm --filter @archipelago/web prisma:generate` + `typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api-client typecheck` | 0 | clean |
| `pnpm format:check` (root) | 0 | all files formatted |

Plan check 4: no `app.projects` in non-test files of `goals/`; no `goals` import in `projects/`.

## Test repairs

None. SHA-256 of `goals-list.e2e-spec.ts` and `list-goals.spec.ts` match `tests.md`.

## Notes for review

- D1: `summariesOf` throws a plain `Error` for a missing or foreign ID (500), never `403`, per the plan; do not change back.
- `findSummaries` returns only rows of the caller's Workspace, so the missing-ID check in `summariesOf` also covers a foreign Project.
- `list` repeats `GoalRow` columns inline instead of a shared select constant (plan said "may"); `findById` and `create` are untouched.
- `GoalStatus` is a TS type in `goal-filters.ts`, separate from Prisma's enum; the DB cast is `::app.goal_status` and int tests pass against it.
- No migration. Module-map `projects` line to promote at HUMAN_ACCEPTANCE (plan, Impact).
