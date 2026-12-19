---
artifact_type: implementation_report
story: US-06-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T21:51:06Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-19T21:51:06Z, from: IMPLEMENTATION, key: rerun }
verdict: PASS
---

# US-06-23-api — Implementation

Verdict: `PASS`. Code unchanged this round; `tests.md` v2 fixed the three int expectations, and all checks are green.

## Changes

Paths under `apps/api/`; `g/` = `src/modules/goals/`.

| File | Change | AC |
| ---- | ------ | -- |
| g/application/goal-repository.ts | `GoalView.archivedWithProject: boolean` | AC-1..4 |
| g/infrastructure/prisma-goal-repository.ts | `GoalRow` + `toGoalView` map `archived_with_project`; selected in `goalColumns`, `findById`, `list`, `create` and `update` RETURNING | AC-1..4 |
| g/presentation/goal.response.dto.ts | `GoalResponseDto.from` copies the 11 base fields by name (Create has no key); `GoalDetailsResponseDto` adds required `archivedWithProject` with its description and sets it in `from` | AC-1..4 |
| `../../packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate`: property only in `GoalDetailsResponseDto` and `GoalReadResponseDto` | OpenAPI |
| g/application/{create-goal,get-goal,get-goal.overdue,goal-cursor,list-goal-progress-events,list-goals,update-goal,update-goal.deadline,update-goal-progress}.spec.ts, test/support/{goal-status-unit,goal-transition-unit}.ts | typed `GoalView` fixtures gain `archivedWithProject: false` (plan #5; setup only) | AC-4 |

`test/support/goal-references-fakes.ts` needed no change (typecheck is clean).

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0 (lint, typecheck, test; unit 166 files, 3718 passed).
- `pnpm --filter @archipelago/api test:int`: exit 0, 101 files, 1059 passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 58 files, 1377 passed.
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines.

## Feedback addressed

Rerun (tests.md v2): the three int tests (create, list, setProgress) now expect `archivedWithProject: false`, matching the spec's Persistence. No code change was needed; the earlier `test_gap` is closed by the green int run.

## Test repairs

None.

## Notes for review

- `archive` (own) and the other transitions leave `archived_with_project` untouched; Restore sets it `false`, so the RETURNING values match AC-4.
- Deferred manual checks: none.
