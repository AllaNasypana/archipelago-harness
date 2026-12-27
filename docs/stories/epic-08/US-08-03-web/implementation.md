---
artifact_type: implementation_report
story: US-08-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T13:44:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
---

# US-08-03-web — Implementation

Paths are under `apps/web/`; **V/** = `src/features/reflections/components/reflection-view/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/lib/utils/deviation-tone.ts`; `src/components/ui/comparison-table/{deviation-tone.ts (deleted),index.tsx}` | `deviationTone` moved unchanged, imported from `lib/utils` | AC-1 |
| `src/features/i18n/utils/format-number.ts`, `index.ts` | `formatWholePercentagePoints`; it shares a private helper with `formatPercentagePoints`, whose output is unchanged | AC-1 |
| `src/features/i18n/messages/en.json`, `uk.json` | `reflections.week.goalProgress.*` (added by TEST_FIRST, unchanged) | AC-1, AC-3 |
| `src/lib/api/version-attention.ts` | `GoalFields` and `toGoalFields` taken out of `toGoal`; same accepted values | AC-5 |
| `src/lib/api/get-week-review.ts` | `progress` required, parsed before the no-plan return; a missing or malformed list fails the whole read | AC-1, AC-3, AC-5 |
| `src/features/reflections/constants.ts` | `GOAL_PROGRESS_TITLE_ID` | AC-1 |
| `V/goal-progress-section.tsx` | The section: table, or the one line for an empty list (Server Component) | AC-1, AC-3, AC-4 |
| `V/week-content.tsx` | Renders it last in both branches, outside the version pills | AC-1, AC-2, AC-3 |
| `src/features/reflections/components/week-review-fallback/index.tsx` | Two section skeletons | AC-6 |

All TEST_FIRST stubs are removed.

## Deviations from the plan

None.

## Green run

Run after the last code edit, from the repository root.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 791 files, 14491 tests passed, 0 failed; lint 0 errors, 3 warnings, none in this story's files |
| `pnpm --filter @archipelago/web test:int` | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser reflection-week no-horizontal-scroll` (running `pnpm dev`; Chromium, Firefox, WebKit) | 213 passed |
| `pnpm build` | exit 0 |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |
| `node scripts/pattern-check.mjs` | 6 §9 lines, all covered by an exception (Notes for review) |

The test file hashes equal those of `tests.md`.

## Test repairs

None.

## Notes for review

- `apps/web/src/features/reflections/components/reflection-view/goal-progress-section.tsx`: the six §9 lines of `pattern-check` (lines 48, 51, 54, 57, 73, 76) are the cell classes of a data table, also used in `components/ui/comparison-table`. Exception of `09-styles.md` (data table, US-03-04-web): "Column widths, paddings and hide classes stay in the table's JSX". The same classes keep the columns aligned with the comparison above (spec → Design).
- No manual check is deferred.
- For acceptance (not changed here): the whole-pp style in `10-localization.md`; the `reflections` row of the web features in the module map.
