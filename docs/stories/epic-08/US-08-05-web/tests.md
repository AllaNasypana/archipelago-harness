---
artifact_type: test_report
story: US-08-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T16:49:26Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
---

# US-08-05-web — Tests

Paths are under `apps/web/`. `RF` = `src/features/reflections/`, `RV` = `RF/components/reflection-view/`,
`SEC` = `RV/weekly-attention-section.spec.tsx`, `GATE` = `RV/week-review-gate.spec.tsx`,
`WA` = `e2e/weekly-attention.browser-spec.ts`, `RW` = `e2e/reflection-week.browser-spec.ts`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `RF/utils/goal-table.spec.ts` | `cellStep` vectors and 0; `toGoalTable`: weekday heads `en`/`uk`, rows with minutes, "–", names and scale, four digits grouped | unit |
| AC-1, 4 | `RF/utils/goal-table.spec.ts` | fits the scale again when Other goals is switched off | unit |
| AC-2 | `RF/utils/goal-table.spec.ts` | keeps the position of a series when an earlier one is off | unit |
| AC-1 | SEC | "By goal": table in `en`/`uk` with heads, cells, names, roles, pills, description and By day back; open card closed; scale; 1440 in `en`/`uk` | component |
| AC-2 | SEC | "filter": removes and restores with focus; days' names; repeated name; carried over both views | component |
| AC-3 | SEC | "Select all": disabled and inert; shows all, keeps focus | component |
| AC-4 | SEC | "Other goals": one row and chip, nine and ten Goals | component |
| AC-6 | SEC | "with every series off", both views | component |
| AC-2 | SEC | "series (AC-3)": legend cases read the chips | component, update |
| all (helper) | SEC | `show` takes the day buttons by weekday name | component, update |
| AC-2, 3, 5 | GATE | "Weekly Attention filter": rest of the page unchanged; new data; each row of spec → State; focus on a moved chip; marks without a chip (kept and removed); after a failed re-read and one without time | component |
| AC-2 | GATE | "keeps its days and legend when the Original is chosen": seven days and one chip | component, update |
| AC-2 | `RF/utils/week-chart.spec.ts` | "without a series": axis, totals, names, rows; empty day | unit |
| AC-2 | `RF/utils/week-chart.spec.ts` | "toWeekChartView labels" read from `toAttentionSeries` | unit, update |
| AC-2 | `src/components/ui/filter-chip/index.spec.tsx` | toggle button, `aria-pressed`, one `onClick` | component |
| AC-1 | `src/styles/theme.spec.ts` | "grid step contrast" | unit, update (guard) |
| AC-1 | WA | each cell in its step; name above its cells only below 640 px (768, 640, 639) | browser |
| AC-2 | WA | keeps the colour of each series when one is switched off | browser |
| AC-5 | WA | keeps view and filter over a re-read, not in the URL nor over a reload | browser |
| AC-2, 3 | WA | reaches the pills, Select all and the chips by keyboard | browser |
| AC-7 | WA | fits 320 px in both views and with a filter (`en`, `uk`) | browser |
| AC-2 | WA | "colour … in the bar and in the legend", "keeps the place…", "fits 320 px with 2 / 9 Goals": chips for the legend | browser, update |
| AC-2, 3 | WA | "opens and closes each day by keyboard": pills before Monday, Select all and the chip after Sunday | browser, update |
| AC-2, 3 | RW | the two keyboard tests: `tabThroughDays` passes pills, days, Select all, chips | browser, update |
| all (helper) | WA | `days` takes the day buttons by weekday name; `openWeek` also returns the Goal ids | browser, update |
| AC-1, 2, 3, 6 | `src/features/i18n/utils/messages.spec.ts` | key parity (existing, unchanged) | unit |

## Stubs

Files created or touched only so tests compile (removed or filled by IMPLEMENTATION).

| File | Stub |
| --- | --- |
| `RF/types.ts` | `AttentionWeekday`, `AttentionSeries`, `FilteredSeries`, `GoalTable` as in the plan |
| `RF/utils/goal-table.ts` | `cellStep`, `toGoalTable` throw `not implemented` |
| `RF/utils/week-chart.ts` | `toWeekdays`, `toAttentionSeries` throw; `toWeekChartView` is **not** changed |
| `src/components/ui/filter-chip/index.tsx` | `FilterChip` throws |
| `src/features/i18n/messages/en.json`, `uk.json` | the seven keys of spec → Strings, with their final texts (browser specs locate by them) |

Until IMPLEMENTATION, `tsc --noEmit` reports one error: `week-chart.spec.ts` calls `toWeekChartView`
with the four planned arguments (TS2554). No other type error.

## Red run

`pnpm test` (`vitest run`, JSON reporter): 14616 tests, 14556 passed, **60 failed**, all of this story:

| Tests | Fail at |
| --- | --- |
| `goal-table.spec.ts`: `cellStep` (11) | the stub `cellStep` |
| `goal-table.spec.ts`: `toGoalTable` (7); `week-chart.spec.ts`: labels (7), without a series (2) | the stub `toAttentionSeries` |
| `filter-chip/index.spec.tsx` (2) | the stub `FilterChip` |
| SEC "series": two legend cases | no group "Goals shown" |
| SEC new describes (16) | no button "By goal" / "By day" (`uk`: "За цілями" / "За днями"), "Select all" or chip "Read books" |
| GATE "keeps its days and legend" | no group "Goals shown" |
| GATE "filter" (12) | no button "By goal", "Read books" or "A" |

`playwright test weekly-attention reflection-week` (Chromium, Firefox, WebKit; running `pnpm dev`,
under `caffeinate -d -u`): exit 1, 24 passed, **48 failed** = 16 tests × 3 engines, after their data
was seeded:

| Tests | Fail at |
| --- | --- |
| WA: steps, 640 px layout, re-read, keyboard path, 320 px `en`/`uk` (new) | no button "By goal" / "За цілями" visible |
| WA: colour kept (new), bar and legend | group "Goals shown" has 0 buttons (expected 3 / 9) |
| WA: keeps the place | no group "Goals shown" |
| WA: keyboard of the days; RW: two keyboard tests | no button "By day" focused / visible |
| WA: fits 320 px, 2 and 9 Goals, `en`/`uk` | group of chips has 0 buttons |

Not observable while red: the browser assertions after the first missing control (cell surfaces,
boxes, colours, the Tab order, one line inside a cell, and that the ninth seeded Goal is the one with
1,440 in the Other goals row, which follows US-08-04-api's order: plan Goals, then most minutes).

Green on entry by design: `theme.spec.ts` "grid step contrast" (5 pairs; the plan's guard on existing
tokens), and the unchanged day and drawing tests that only use the updated `days` / `show` helpers.

The AC-7 helper "nothing wider than its box" was probed on the By day view that exists today (same
seed, 320 px, `en`/`uk`, three engines; temporary spec, removed): 6 passed.

`eslint` on the changed files and `pattern-check --gate`: nothing found.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/features/reflections/utils/goal-table.spec.ts` | `1b34e17b688be8c89cb8a4a8d307d77fe6871b773c44c0f70e99451bf87295ce` |
| `src/features/reflections/utils/week-chart.spec.ts` | `9df7d3aad265b5dde100858188130a798083653ef1de82fcceb3b40680921203` |
| `src/components/ui/filter-chip/index.spec.tsx` | `5f4adf1a4c87a1d216a7492065b290909ba7f1dae99badb1de9d19a6d1327c0b` |
| `src/features/reflections/components/reflection-view/weekly-attention-section.spec.tsx` | `3583364bc53ec34b1ce265f99281acde63bd1e0e29f5463f52a3f02123fcee15` |
| `src/features/reflections/components/reflection-view/week-review-gate.spec.tsx` | `333bdecd387bf752bbda7d2c1c76296bc7adf7dc29b78f6eef9fe84fccd0e47a` |
| `src/styles/theme.spec.ts` | `4e87c2e891ecfb5be20cafea08260160a028342996e47dbc6aebad359dd5df8c` |
| `e2e/weekly-attention.browser-spec.ts` | `46b6c65f9f3c094867d78248b5e35e84396f374d6fc996f2c3b30325a2746768` |
| `e2e/reflection-week.browser-spec.ts` | `32f01c4b7eefa33683b2252852aef78700d04553450447f6b1e06a95ecdd9d9f` |
