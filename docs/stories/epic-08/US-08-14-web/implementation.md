---
artifact_type: implementation_report
story: US-08-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-28T19:06:30Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T18:55:08Z, from: REVIEW, key: implementation_issues }
---

# US-08-14-web — Implementation

The story is implemented and the package checks are green. Since v2 one file changed,
`RV/progress-percent.tsx`: the percents are centred on the scale in WebKit too (F1).

## Feedback addressed

REVIEW, 2026-12-28T18:55:08Z:

| Finding | Change |
| --- | --- |
| F1 | the box in the `foreignObject` has `h-6`, the height of the SVG in `progress-track.tsx`, in place of `h-full`; the doc comment says why. Measured with a temporary Playwright script outside the repository, from the middle of each percent to the middle of its dot, 8 percents at 320 and 1280 px: 0 px in Chromium, Firefox and WebKit |
| F2 (non-blocking) | no change: a new assertion is TEST_FIRST's |

## Changes

Under `apps/web/src/features/`; `R` = `reflections`, `RV` = `R/components/reflection-view`.

| File | Change | AC |
| --- | --- | --- |
| `i18n/messages/{en,uk}.json` | block `reflections.week.goalProgress` removed (new keys came with TEST_FIRST) | 1, 4 |
| `R/types.ts`, `R/constants.ts` | `AttentionView`; `PROGRESS_GUIDES`, `PROGRESS_TONES`; `GOAL_PROGRESS_TITLE_ID` removed | 1, 2 |
| `R/utils/progress-rows.ts`, `R/utils/week-chart.ts` | `toProgressRows` in place of the stub; `repeatedNameIds` exported | 1, 2, 6 |
| `R/hooks/use-week-filter.ts` | `view` / `showView` | 3, 7 |
| `RV/progress-{table,track,percent,dot}.tsx` | new: table and legend; drawing of a row; a percent; a dot | 1, 2, 5, 6 |
| `RV/weekly-attention-{section,content}.tsx` | `progress` (now required); third pill, description per view, no filter in the view | 1, 3 |
| `RV/week-content.tsx`, `RV/goal-progress-section.tsx` (deleted) | the Goal Progress table goes; `progress` goes to the section | 4 |
| `R/components/week-review-fallback/index.tsx` | `sections={2}` | — |

## Deviations from the plan

- `PROGRESS_GUIDES` is in `R/constants.ts` (§8), beside `PROGRESS_TONES`.
- The End dot also has `stroke-current`, so that both dots have the same size (spec → Design, "Dots").

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; lint 0 errors, 3 warnings in files this story does not touch; 817 files, 15114 tests passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 23 files, 383 passed |
| `pnpm format:check` | exit 0 |
| `pnpm build` | exit 0; 4 of 4 tasks |
| `node scripts/pattern-check.mjs --gate` and without `--gate` | nothing found |
| `caffeinate -d -u pnpm exec playwright test weekly-attention` | exit 0; chromium, firefox, webkit: 99 passed in all |

With `h-6` in place, before Prettier joined the lines of the `cn` call, `weekly-attention`,
`reflection-week.browser`, `reflection-answers` and `no-horizontal-scroll` also ran in the three
engines: exit 0, 393 passed. The other browser specs were not run. The test files match `tests.md` → Test file hashes.

## Test repairs

None.

## Notes for review

- `RV/progress-percent.tsx`: the room of a percent is `48` there (`foreignObject` width and
  `translate`) and `px-12` in `progress-track.tsx`; a change needs both.
  The same holds for the height, `h-6` in both files.
- At acceptance: the points of spec → Open points (design README, §9 bullet, module map).
