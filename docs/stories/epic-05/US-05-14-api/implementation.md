---
artifact_type: implementation_report
story: US-05-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T16:40:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/tests.md, version: 1 }
---

# US-05-14-api — Implementation

## Changes

Paths under `apps/api/src/modules/`.

| File | Change | AC |
| --- | --- | --- |
| `goals/application/goal-references.ts` | `lock` drops `refuseCompleted`, always refuses Completed (after archived checks, before the date check); `lockForExisting` JSDoc; `GoalSummary.completed`, copied by `summariesOf` | AC-1..5 |
| `goals/application/goal-repository.ts` | port `summariesOf` rows carry `completed` | AC-5 |
| `goals/infrastructure/prisma-goal-repository.ts` | `status = 'completed' AS completed` in the existing SELECT | AC-5 |
| `contributions/application/list-contributions.ts` | `ContributionListItem.goal` type adds `completed` | AC-5 |
| `contributions/application/update-contribution.ts`, `delete-contribution.ts` | JSDoc only (D-05-16, D-05-26) | AC-1..3 |
| `contributions/presentation/contribution-page.response.dto.ts` | `ContributionGoalDto.completed` required boolean | AC-5 |
| `contributions/presentation/contributions.controller.ts` | `409` docs of `update` and `remove` list `goal_completed` | AC-1, AC-2 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate` | AC-5 |

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; 132 files, 3057 tests passed; lint 0 warnings.
- `pnpm --filter @archipelago/api test:int`: exit 0; 81 files, 819 passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0; 46 files, 1068 passed.
- `pnpm --filter @archipelago/web prisma:generate`, then `typecheck`: exit 0.
- `pnpm exec prettier --check apps/api/src`: clean. `node scripts/pattern-check.mjs --gate`: clean (last run after the final comment rewrap).

## Test repairs

None.

## Notes for review

- `lockForNew` and `lockForExisting` stay as thin wrappers over the one private `lock`.
- The C1 amendment of BRD, EPIC-04, D-04-20/D-04-31 and the module map is for HUMAN_ACCEPTANCE (Promote list), not done here; add `completed` to the module map `summariesOf` wording (spec-review F3).
- No migration, no schema change; no deferred manual checks.
