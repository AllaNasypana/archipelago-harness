---
artifact_type: implementation_report
story: US-06-23-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T14:43:36Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T14:42:03Z, from: REVIEW, key: implementation_issues }
---

# US-06-23-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `lib/api/get-goal.ts` | `GoalRead` gains `archivedWithProject`; `isGoalReadBody` requires a boolean; `getGoal` copies it | AC-4 |
| `features/goals/types.ts` | `BannerKind` gains `'archived-with-project'` | AC-1 |
| `features/goals/utils/goal-view-state.ts` | `bannerKind` reads `archivedWithProject` for the both-archived row | AC-1, AC-2 |
| `.../goal-details-gate/goal-banner.tsx` | new kind: warning Banner, Project title, new text, link, no id | AC-1 |
| `.../goal-details-gate/goal-state-actions.tsx` | prop `archivedWithProject`; `hasRestore = archived && !archivedWithProject` gates Restore Goal, passed to the hook | AC-1, AC-2 |
| `features/goals/hooks/use-goal-state.ts` | arg `hasRestore`; Restore's still-offered check and effect deps use it; imports `UseGoalStateArgs` | UI state |
| `features/goals/types.ts` | `UseGoalStateArgs` (with `hasRestore`) moved here from the hook (§8) | UI state |
| `.../goal-details-gate/goal-details.tsx` | passes `archivedWithProject` | AC-1 |
| `features/i18n/messages/en.json`, `uk.json` | `goals.details.archivedWithProjectText` | AC-1 |

AC-3: no code (spec R1); the test passes on entry.

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 712 files, 13381 tests passed, 0 failed; lint: 3 warnings, all in files outside the diff.
- `pnpm --filter @archipelago/web test:int` (DB up): exit 0; 22 files, 379 tests passed.
- `node scripts/pattern-check.mjs --gate` and `node scripts/pattern-check.mjs e6c8eaa`: 0 lines.

## Test repairs

| File | What changed | Why technical |
| ---- | ------------ | ------------- |
| `app/api/goals/[id]/route.int-spec.ts` | `nestGoal` fixture gains `archivedWithProject: false` | Mock shape: the NestJS `GoalRead` body now carries the field (AC-4, api spec); the read-back through `getGoal` could not reach its assertions. No expectation changed; PATCH answers ignore the field. |

## Notes for review

- Prettier ran on changed source files only.
- `Goal` / `isGoalBody` are unchanged (spec C2).

## Feedback addressed

| Finding | Change |
| ------- | ------ |
| F1 | `archivedWithProject: false` added to `nestGoal` (Test repairs); `test:int` green |
| F2 | `UseGoalStateArgs` moved to `features/goals/types.ts`; pattern-check clean |
