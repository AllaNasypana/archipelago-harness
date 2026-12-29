---
artifact_type: implementation_report
story: US-08-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T17:16:41Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-27T17:13:49Z, from: REVIEW, key: implementation_issues }
---

# US-08-05-web — Implementation

## Feedback addressed

Round of 2026-12-27T17:13:49Z, `review.md` v1.

| Finding | Change |
| --- | --- |
| F1 | `RF/utils/goal-table.ts`: the largest cell is `Math.max` of the shown minutes, without the floor of 1. The table is made only while a series is shown (`weekly-attention-content.tsx`), and each has time in the week. No test changed |
| F2, F3 | non-blocking, not taken: F2 is the owner's choice (it would change AC-1), F3 asks for nothing |

## Changes

Paths are under `apps/web/src/`. `RF` = `features/reflections/`, `RV` = `RF/components/reflection-view/`.

| File | Change | AC |
| --- | --- | --- |
| `RF/types.ts` | `AttentionWeekday`, `AttentionSeries`, `FilteredSeries`, `GoalTable`; comment of `WeekChartView` | 1, 2 |
| `RF/constants.ts` | `GOALS_SHOWN_TITLE_ID`, `OTHER_SERIES_KEY`, `CELL_COLORS` | 1, 2, 4 |
| `RF/utils/week-chart.ts` | `toWeekdays`, `toAttentionSeries`; `toWeekChartView` takes messages, weekdays and filtered series, and zeroes a hidden one at its index | 2, 4 |
| `RF/utils/goal-table.ts` | `cellStep`, `toGoalTable` | 1, 4 |
| `RF/hooks/use-week-filter.ts` | view and off keys; `selectAll` does nothing while all are shown | 2, 3, 5, 6 |
| `RV/weekly-attention-content.tsx` (new) | client part: heading with the pills, description, message, grid or chart, filter | 1, 2, 5, 6 |
| `RV/goal-grid.tsx` (new) | the table and its scale | 1, 4, 7 |
| `RV/week-filter.tsx` (new) | Goals shown, Select all, the chips | 2, 3, 4 |
| `RV/weekly-attention-section.tsx` | stays server; hands weekdays and series to the client part | 1, 5 |
| `RV/series-dot.tsx` | `isOff`: the empty dot | 2 |
| `RV/week-legend.tsx` | deleted: the chips are the legend | 2 |
| `components/ui/filter-chip/index.tsx`, `styles/filter-chip-variants.ts` | the toggle chip and its look | 2 |
| `features/i18n/messages/en.json`, `uk.json` | the seven keys (added by TEST_FIRST with final texts) | 1, 2, 3, 6 |

All stubs of `tests.md` are filled. No route, BFF handler, `lib/api`, token or dependency changes.

## Deviations from the plan

None.

## Green run

Run after the last code edit (F1), except the row marked v1, which ran before it.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 796 files, 14616 tests passed; lint 0 errors, 3 warnings, all in files this story does not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web exec playwright test weekly-attention` (Chromium, Firefox, WebKit) | 0 | 57 passed |
| v1: the same with `weekly-attention reflection-week no-horizontal-scroll` | 0 | 270 passed |
| `pnpm --filter @archipelago/web build` | 0 | succeeded |
| `node scripts/pattern-check.mjs`, `--gate` | 0 | nothing found |
| `pnpm exec prettier --check` on `goal-table.ts` (v1: on `apps/web`) | 0 | clean |

The test files have the hashes of `tests.md`. By goal with one chip off was also looked at in Chromium at 320, 768 and 1280 px (temporary spec, removed).

## Test repairs

None.

## Notes for review

- `RV/goal-grid.tsx`, §9 data table: `.data-table` without `.data-table-card`, `.data-table-head` and `.data-table-row` (spec → The table, Shared table classes: tiles inside the section card, no frame, header surface, row rules or row hover).
- `RV/goal-grid.tsx`, design README → Tables: below 640 px the table parts change display, with explicit roles (C1), as the Plan form does.
- For the owner: at 768 px, with the sidebar open, the name column is about 90 px, so a long name takes many lines and breaks inside words (`wrap-anywhere`). This follows spec → The table (the name takes the rest and wraps). At 1280 px and at 320 px names have the full room.
- For the owner: the scale swatches use `rounded-sm` as the mockup does; with the project radius a 16 px swatch looks round.
- The open points of `spec.md` stand unchanged.
