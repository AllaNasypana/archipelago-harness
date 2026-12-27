---
artifact_type: implementation_plan
story: US-08-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T16:35:35Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
---

# US-08-05-web — Plan

Paths are under `apps/web/`. `RF` = `src/features/reflections/`, `RV` = `RF/components/reflection-view/`.

## Approach

The server section keeps its place and hands one new client component what no filter changes: the
series of the whole week (key, label, minutes) and the weekday names. That component holds the view
and the off marks in one hook and derives the chart and the table with pure functions. A switched-off
series is **not removed** from the array: its minutes are zeroed for the By day view. The index stays
the colour, the existing drawing already draws nothing for a zero, and no `Bar` is remounted or
reordered, so `WeekChart`, `WeekChartDrawing`, `WeekDay`, `useOpenDay` and `SERIES_COLORS` do not
change. Leaving By day unmounts `WeekChart`, which closes an open card with no extra code.

## Changes

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `RF/types.ts` | `AttentionWeekday = { date; weekday; title }` (short, long); `AttentionSeries = { key; label; minutes: number[] }`; `FilteredSeries = AttentionSeries & { isShown: boolean }`; `GoalTable = { columns: AttentionWeekday[]; rows: { key; position; label; cells: { step: number; text; name }[] }[]; smallest: string; largest: string }`. Comment of `WeekChartView`: a switched-off series has zero minutes | 1, 2 |
| 2 | modify `RF/constants.ts` | `OTHER_SERIES_KEY` (no Goal ID can equal it); `CELL_COLORS`, by step 0–5: full class names of background and text (spec → The table, Colours of a cell; 0 is the "–" cell) | 1, 4 |
| 3 | modify `RF/utils/week-chart.ts` | `toWeekSeries` and `axisHours` unchanged. New `toWeekdays(locale, goals): AttentionWeekday[]` and `toAttentionSeries(locale, goals): AttentionSeries[]` (the labelling now inside `toWeekChartView`: repeated names judged over the whole list; key = Goal ID or `OTHER_SERIES_KEY`). `toWeekChartView(locale: Locale, messages: Messages, weekdays: AttentionWeekday[], series: FilteredSeries[]): WeekChartView` zeroes the hidden series and keeps their index; it runs in the browser, so it takes the messages and no longer calls `getMessages` | 2, 4 |
| 4 | create `RF/utils/goal-table.ts` | `cellStep(minutes: number, largest: number): number` (spec → Pure functions; 0 = no step); `toGoalTable(locale: Locale, messages: Messages, weekdays: AttentionWeekday[], series: FilteredSeries[]): GoalTable`: rows of the shown series only, `position` = index in the whole list; largest over shown cells; cell name from `emptyDayName` | 1, 4 |
| 5 | create `RF/hooks/use-week-filter.ts` | `useWeekFilter(series: AttentionSeries[])` returns `{ isByGoal, showByGoal(isByGoal: boolean), series: FilteredSeries[], isAllShown, isNoneShown, toggle(key: string), selectAll() }`. State: the view and a set of off keys, never pruned. "All" and "none" are judged by the series passed in. `selectAll` clears every mark but **returns early while all are shown**: `keepFocus` only sets `aria-disabled`, so Enter still calls it and would wipe marks that have no chip | 2, 3, 5, 6 |
| 6 | modify `src/features/i18n/messages/en.json`, `uk.json` | the seven keys of spec → Strings | 1, 2, 3, 6 |
| 7 | create `src/styles/filter-chip-variants.ts` | `filterChipVariants({ pressed })`, `cva`: spec → The chip | 2 |
| 8 | create `src/components/ui/filter-chip/index.tsx` | `FilterChip({ pressed: boolean; onClick: () => void; children: ReactNode })`: `type="button"`, `aria-pressed`, variants of #7; imports no feature | 2 |
| 9 | modify `RV/series-dot.tsx` | optional `isOff`: the empty, bordered dot | 2 |
| 10 | create `RV/goal-grid.tsx` | `GoalGrid({ table: GoalTable })`: the native table with explicit roles and the scale under it (spec → The table). Named by `WEEKLY_ATTENTION_TITLE_ID`. Cell and day header: visible text `aria-hidden`, the name `sr-only`; the cell is `relative` so the hidden text cannot overflow. Below `sm` the parts change display and the "Goal" header is `sr-only` | 1, 4, 7 |
| 11 | create `RV/week-filter.tsx` | `WeekFilter({ series: FilteredSeries[]; isAllShown: boolean; onToggle: (key: string) => void; onSelectAll: () => void })`: `h3` and `Button variant="ghost" size="sm" keepFocus` in `.section-heading-row`, chips (#8 with #9) keyed by `key` in a `role="group"` named by the `h3` | 2, 3, 4 |
| 12 | create `RV/weekly-attention-content.tsx` | `'use client'` `WeeklyAttentionContent({ weekdays; series: AttentionSeries[] })`: one `useWeekFilter`, `useI18n`; the `h2` with the two `PillButton`s in a named group, the description of the view, then the message (`.hint-line`, `Info`, `.line-icon`) or `GoalGrid` or `WeekChart`, then `WeekFilter` | 1, 2, 5, 6 |
| 13 | modify `RV/weekly-attention-section.tsx` | stays server, same props: the `section.card.section-card` with its label, holding #12 with `toWeekdays` and `toAttentionSeries` | 1, 5 |
| 14 | delete `RV/week-legend.tsx` | the chips are the legend (epic §5.3) | 2 |

No route, BFF handler, `lib/api` file, `theme.css` token or dependency changes.

## Impact

- `e2e` and component checks that take every button of the section for a day, or read the list "Goals": see the `update` rows. `no-horizontal-scroll.browser-spec.ts` needs no change.
- `toWeekChartView` has one production caller, #13 today and #12 after.
- **Re-read.** `WeekSections` and `WeekContent` are unchanged: the section keeps its position in the tree, so its state survives. A past week cannot gain or lose a plan (EPIC-06 decision 21, WF-AC-03; the api refuses with `week_in_past`, `focus/domain/planning-range.ts`), so the two branches of `WeekContent` do not swap under a shown section.
- Before hydration the pills and chips are on the page but do nothing; a browser check waits for the drawn bars before it presses one.
- Size: at most nine series and seven days are derived on each render; no request is added.
- `implementation.md` → Notes for review names two exceptions: `goal-grid.tsx` uses `.data-table` without `-card`, `-head`, `-row` (§9; spec → The table, Shared table classes), and it changes the display of table parts below 640 px with explicit roles (C1; design README → Tables).
- For the owner, not for redesign: spec-review F3 (a switched-off Goal counts again inside a shown Other goals) and F6 (the "No goal is selected." line is not announced); five digits in an Other goals cell are wider than the cell (spec → Open points).

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | React Compiler | everything derived in render, no memo, no effect (#5, #12) |
| 8 | File roles | state in a hook (#5), calculations in `utils/` (#3, #4), types and constants in their files (#1, #2), UI only in #10–#13; the primitive in its own folder (#8) |
| 9 | Styles | the chip's look has one home (#7); step classes once (#2); `PillButton`, `.section-heading-row`, `.hint-line`, `.line-icon` reused, no copy found in `src`; no hex, no `style` |
| 9a | Interactive elements | chip states in #7: `focus-ring`, `--muted`, `--pressed`, no layout shift (the border stays 1px); `Button keepFocus` (#11); row header `text-left font-normal`, table named by the heading (#10) |
| 10 | Localization | keys in both files (#6); client code takes messages from `useI18n` and formats through `@/features/i18n` (#3, #4, #12) |
| 12 | Tests | browser data through `openWeek` and `addTime`; locators from the message files |

## Decisions

- No new library, token, project-wide convention or ADR.
- Client state survives the page re-read (`router.refresh()`): `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`.
- #12 is the client boundary; its props are plain serializable data: `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`.
- Weekday names and series labels are formatted on the server; numbers, durations, lists and totals in the client with the same functions (ADR-020, Server and client).

## AC → test matrix

`SEC` = `RV/weekly-attention-section.spec.tsx`, `GATE` = `RV/week-review-gate.spec.tsx`, `WA` = `e2e/weekly-attention.browser-spec.ts`, `RW` = `e2e/reflection-week.browser-spec.ts`. Assertions are those of spec → Tests.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | unit | create `RF/utils/goal-table.spec.ts` | step vectors; 0 → no step; refit with Other goals on and off; cell text, name and scale labels |
| AC-1 | component | SEC | table in `en` and `uk` (name, headers, row order, numbers and "–", cell names, explicit roles, pressed pill, description, By day back); open card closed by the view change; scale; 1440 grouped |
| AC-1 | unit | `src/styles/theme.spec.ts` | add `foreground` on `chart-step-1`…`3`, `primary-foreground` on `4`, `5` at 4.5 (`foreground` on `muted` is already there). A guard that passes before the code |
| AC-1 | browser | WA | backgrounds of a row with five steps and a "–"; layout at 768, 640 and 639 px |
| AC-2 | unit | `RF/utils/week-chart.spec.ts` | without a series: axis, total, name, rows; a day left empty; other positions unchanged |
| AC-2 | unit, `update` | `RF/utils/week-chart.spec.ts` | "toWeekChartView labels": labels read from `toAttentionSeries(...)`; expectations unchanged |
| AC-2 | component | create `src/components/ui/filter-chip/index.spec.tsx` | `type="button"`, `aria-pressed`, one `onClick` per press |
| AC-2 | component | SEC | press: row and names lose the Goal, focus stays, scale fits, second press restores in place; repeated name keeps its Project; filter carried over both views |
| AC-2 | component | GATE | cards, comparison and Goal Progress unchanged by a chip |
| AC-2 | browser | WA | first of three off: segment, row-dot and chip-dot colours of the others unchanged; switched on again: segment order and colours as before |
| AC-2 | component, `update` | SEC | "WeeklyAttentionSection series (AC-3)": the three legend cases read the chips of the group "Goals shown" (same names, order, sums); `show` takes the seven day buttons only, not pills, Select all or chips |
| AC-2 | component, `update` | GATE | "keeps its days and legend when the Original is chosen": seven days and one chip (8 names, as before) |
| AC-2 | browser, `update` | WA | `days` (also used by `segments`, `expectBarWidth`) takes day buttons only; "colour … in the bar and in the legend" reads chip dots; "keeps the place…" measures the chip group; "fits 320 px with … Goals" counts and checks chips for the legend |
| AC-3 | component | SEC | disabled while all shown, keyboard press changes nothing; enabled with one off; press shows all, keeps focus, disables |
| AC-3 | component | GATE | marks without a chip: off Goal moves into Other goals, Select all with another off, the Goal returns shown |
| AC-4 | component | SEC | nine and ten Goals: last row and chip Other goals, sums, chip removes and restores, scale ends at its cell and refits |
| AC-5 | component | GATE | By goal and a mark over new data; each row of spec → State (new order, into Other goals and out, out of a switched-off Other goals, new Goal, away and back); a mark without a chip leaves Select all disabled, and a press then keeps the mark; focus follows a reordered chip; after a failed re-read and one without time, By day with every chip on |
| AC-5 | browser | WA | URL unchanged; added time and window `focus` change a cell, view and filter stay; reload resets |
| AC-6 | component | SEC | both views: message; no day, table or scale; pills and chips stay; other pill keeps the message; Select all restores the view |
| AC-2, AC-3 | browser, three engines | WA | keyboard path of spec → Accessibility in By day, By goal and none shown; Enter and Space on a pill, a chip and Select all keep focus |
| AC-2, AC-3 | browser, `update`, three engines | WA | "opens and closes each day by keyboard": By day, By goal before Monday; after Sunday, Select all and the chip before the comparison |
| AC-2, AC-3 | browser, `update`, three engines | RW | the two keyboard tests: `tabThroughDays` passes the two view pills, the seven days, Select all and every chip before the version pills or the no-plan link |
| AC-7 | browser, three engines | WA | 320 px, `en` and `uk`: By day, By goal, one chip off, all off; nine Goals, long unbroken name, 1440 in a cell of a Goal and of Other goals on one line inside its cell; no horizontal scroll, nothing wider than its box |
| Strings | unit, existing | `src/features/i18n/utils/messages.spec.ts` | key parity |

## Checks

- `pnpm --filter @archipelago/web test:browser` with `pnpm db:up` and `pnpm dev` started; on macOS through `caffeinate -d -u` (web-patterns §12).
- `pnpm --filter @archipelago/web build` (the new client boundary).
