---
artifact_type: implementation_report
story: US-08-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T22:03:15Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/tests.md, version: 1 }
---

# US-08-12-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/api/src/modules/weeks/domain/week.ts` | New pure `isReviewableWeek`: before the current Monday and not before `firstWeekOf` (BR-028, D61) | AC-1, AC-2 |
| `apps/api/src/modules/weeks/application/week-calendar.ts` | `WeekPosition.reviewable`, filled by `positionOf` from the history and `Clock` read it already makes | AC-1, AC-2 |
| `apps/api/src/modules/focus/application/get-week-planning-state.ts` | `WeekPlanningState.reviewable`; the existing spread carries it | AC-1..AC-3 |
| `apps/api/src/modules/focus/presentation/week-planning-state.response.dto.ts` | Required boolean `reviewable`; class comment | AC-3 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | Regenerated with `openapi:generate`; the diff is only `reviewable` | AC-3 |

## Deviations from the plan

- `test:int` was also run whole, although the plan says it is not needed: the shape of
  `WeekPosition`, published through `weeks/contracts`, changed (Skill, How 10).

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0 | 180 files, 4005 tests passed |
| `pnpm --filter @archipelago/api test:e2e` (after `shared build`, `db:up`) | 0 | 67 files, 1575 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 passed |
| `pnpm turbo run typecheck test --filter=@archipelago/web` | 0 | 772 files, 14318 passed |
| `node scripts/pattern-check.mjs --gate` and `--width` | 0 | 0 lines to fix |

## Test repairs

None. The four test files match the hashes in `tests.md`.

## Notes for review

- `isReviewableWeek` states the BR-028 bounds a second time beside `pastWeeksOf` (plan →
  Decisions); the "as Reflection does" cases in `week-calendar.spec.ts` hold the two together.
- Other callers of `positionOf` read named fields only, so their responses do not change.
- For `HUMAN_ACCEPTANCE` (spec → Open points): the `weeks` and `focus` rows of
  `docs/architecture/module-map.md` should mention `reviewable`; not edited here.
