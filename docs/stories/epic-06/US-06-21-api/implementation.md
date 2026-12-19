---
artifact_type: implementation_report
story: US-06-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T09:12:41Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
---

# US-06-21-api — Implementation

## Changes

Paths under `apps/api/src/modules/` unless stated.

| File | Change | AC |
| ---- | ------ | -- |
| `projects/application/project-references.ts` | `stateOf`: `findById` + `assertWorkspaceResource`, no lock | AC-1, AC-5 |
| `goals/application/goal-references.ts` | `unarchivedOfProject`: `stateOf` first, `[]` for an archived Project | AC-1, AC-4, AC-5 |
| `goals/infrastructure/prisma-goal-repository.ts` | `unarchivedOfProject`: one `$queryRaw`, `archived_at IS NULL`, by `id` | AC-1 |
| `focus/infrastructure/prisma-weekly-plan-repository.ts` | `findCurrentContaining`: one `$queryRaw`, Current version, bounds inclusive, per week | AC-1..AC-3 |
| `focus/application/affected-weeks.ts` | `AffectedWeeks.weeksOf`: range, one query, rule `inactiveGoalIdsOf` per week with the week's own bounds | AC-1..AC-4 |
| `focus/application/get-{project-archive,goal-archive,goal-completion}-impact.ts` | the three read use cases, one `unitOfWork.run` each | AC-1..AC-5 |
| `focus/presentation/impact-params.dto.ts`, `impact.response.dto.ts` | UUID params; response DTOs with `from` | AC-1..AC-5 |
| `focus/presentation/focus.controller.ts` | three GET `impact/…` routes; `toApiError` takes the 404 code (`project_not_found` / `goal_not_found`) | AC-1..AC-5 |
| `focus/focus.module.ts` | `provide(...)` of `AffectedWeeks` and the three use cases | AC-1..AC-5 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` | AC-5 |

The stubs of `tests.md` → Stubs are all replaced; none remains.

## Deviations from the plan

- `AffectedWeeks` keeps `GoalReferences` as an unused second constructor parameter (`_goals`): the
  approved tests construct it with four arguments, while the plan (#7) says it fetches no completion
  itself. Dropping it needs a test change (`affected-weeks.spec.ts`); the REVIEW may prefer that.
- Otherwise none.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test` | 0 | 165 files, 3710 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 98 files, 1033 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 56 files, 1343 passed (after the client regeneration; the drift check failed before it) |
| `pnpm --filter @archipelago/api openapi:generate`, `api-client typecheck` | 0 | client holds the 3 operations |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0 | 4 tasks, 0 lint warnings |
| `node scripts/pattern-check.mjs --gate` | 0 | nothing found; `--width` clean |

## Test repairs

None.

## Notes for review

- No schema change, migration, lock or write; the answer reuses `inactiveGoalIdsOf` (D-06-29).
- A week is named only when the rule finds an inactive Goal among the Goals it holds, so a Goal
  completed in its own week stays unnamed; `dayBounds` is read only for a held Completed Goal with a
  recorded completion.
- `GetProjectArchiveImpact` reads completions only for Completed Goals; an archived Project yields no
  Goals, so `goalCount: 0` and no week.
- 403 and 404 are mapped in `FocusController` as in `goals.controller.ts`; the 403 carries no detail.
- Module map rows for the new contract reads are updated at HUMAN_ACCEPTANCE (plan Impact).
