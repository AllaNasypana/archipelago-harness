---
artifact_type: implementation_report
story: US-08-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T21:28:46Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-15-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
---

# US-08-15-web — Implementation

Paths under `apps/web/`. `F` = `src/features/reflections`, `RV` = `F/components/reflection-view`. AC numbers are the spec's.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/types.ts` | `SeriesColor`; the series, view and table types as the spec lists them | 1–4 |
| `F/constants.ts` | `SERIES_COLORS` holds the eleven Goal colours; new `OTHER_SERIES_COLOR` | 1–3 |
| `F/utils/week-chart.ts` | `toWeekSeries` cuts by n and by the planned Goals with time (11 / 10); `toAttentionSeries` sets `name`, `project`, `color`; the view carries the colours | 1–4 |
| `F/utils/goal-table.ts` | a row carries `color`, not `position` | 1–3 |
| `src/styles/theme.css` | `--chart-9` to `--chart-11` and their utilities | 1 |
| `src/styles/filter-chip-variants.ts` | width at most `min(15rem, 100%)`; `group` | 4 |
| `RV/series-dot.tsx`, `week-chart-drawing.tsx`, `goal-grid.tsx` | the colour comes from the drawn view | 1–3 |
| `RV/week-filter.tsx` | cut name, under it the cut Project of a repeated name | 4, 5 |
| `RV/week-day.tsx` | the card alone scrolls; day and total sticky; `overscroll-contain` | 6 |
| `RV/weekly-attention-section.tsx`, `week-content.tsx` | `plannedGoalIds` from `current.goals`, `[]` without a plan | 2, 3 |
| `RV/goal-grid.tsx` | the name of a row header is one cut line | 7 |
| `RV/progress-table.tsx` | name and Project each one cut line; the name in its own element; Goal column `lg:w-62` | 7 |

## Deviations from the plan

None.

## Green run

All after the last code edit.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 817 files, 15130 tests passed; lint 0 errors, 3 warnings, none in a file of this story |
| `pnpm --filter @archipelago/web test:int` | exit 0; 23 files, 383 passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `caffeinate -d -u pnpm exec playwright test` `weekly-attention`, `reflection-week`, `no-horizontal-scroll` browser specs, three engines | 405 passed, the 12 red AC-7 cases among them |
| `node scripts/pattern-check.mjs` and `--gate` | nothing found |

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `e2e/weekly-attention.browser-spec.ts`, `expectTotalInView` | at the three right-hand sample points (`right - 2`) the hit may also be the card, the total's parent; a comment says why | WebKit's `elementFromPoint` intermittently answers with the scroll container in the hit area of its overlay scrollbar (measured: the outer 1 to 6 px of the total, x 182 to 187 in a card ending at 200), so "320 x 360" failed in 11 to 15 of 15 repeats although no element lay over the total. The card is the total's ancestor, so its background paints under the total: a hit on the card inside the total's box cannot be covering content. That the scrollbar answers is an inference (the total stays 166 px wide, so it takes no layout space). A sibling over the total (day, list line) still fails, as do the other samples and the box assertions |

## Notes for review

- Judge the repair above: it accepts only the card itself, only at the right-hand samples.
- Screenshots of the card after the wheel (WebKit, 320 x 360, a temporary probe, removed; 4 of 15 looked at, 3 with the card hit at `right - 2` and 1 without): no thumb is drawn and "6 h 30 min" is whole. Real Safari is US-08-01-ops.
- `toAttentionSeries` ends the colour lookup with `?? OTHER_SERIES_COLOR`, which never applies (plan → Decisions).
- §9 exception, `RV/goal-grid.tsx` and `RV/progress-table.tsx`: the names in these row headers are cut with `truncate` instead of `wrap-anywhere`, by the owner's decision (spec → Design, "Names in the rows").
- At acceptance (spec → Open points): README chart colours and the module map row `reflections` (web); the README corrections of 2026-12-28 and that row also take the names on one line in the rows of By goal and Goal progress.
