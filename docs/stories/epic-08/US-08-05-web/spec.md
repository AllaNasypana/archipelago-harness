---
artifact_type: specification
story: US-08-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T16:14:45Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-27T16:13:39Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-05-web — Read the week by Goal and choose the Goals shown

## Summary

Weekly Attention gets a second view, By goal: a table of Goals and days with the minutes of each cell.
Its legend becomes a row of chips that switch Goals off and on in this section only, with Select all.
No endpoint, request or api field changes.

Terms: **series** = one Goal with its own colour, or Other goals. **Shown** = its chip is on.
**Off mark** = the remembered "switched off" of one Goal, or of Other goals.

## Feedback addressed

Round of 2026-12-27T16:13:39Z, `spec-review.md` v1.

| Finding | Change |
| --- | --- |
| F1 | Tests: four rows added, "AC-1: open card", "AC-2: filter over the views", "AC-5: focus" and "AC-3: marks without a chip". UI states says how a card can still be open when the view changes |
| F2 | AC-5 is limited to a re-read after which the section is still on the page; Open points names the other case beside C3 |
| F3 | not a change of design: Open points now names both directions for the owner |
| F4 | Open points: the second exception, to the shared table classes, is named for acceptance |
| F5 | Open points: the note on five digits covers both sizes |
| F6 | non-blocking, not taken: the design is unchanged; `aria-pressed` tells the state of the pressed chip |

## Acceptance criteria

- **AC-1** Given Weekly Attention, when By goal is chosen, then a table named by the section heading
  stands in place of the chart: a column per day, Monday to Sunday, and a row per shown series in the
  order of the api. A cell shows its minutes as a number and as one of five blue steps of the largest
  cell shown; a day without time reads "–" and has no step. A scale from "0 min" to the largest cell
  stands under it. Below 640 px the name of a series stands above its seven cells; the table keeps its
  table roles at every width. By day brings the chart back. _(WR-AC-56; NFR-005; C1, C2; R1, R2, R8, R10)_
- **AC-2** Given a chip per series, when a shown one is pressed, then the series leaves both views:
  its segments, its row, and its part of the axis, of each day's total, name and card, and of the
  scale. The other series keep their colours and labels. The summary cards, the Attention Comparison
  and Goal Progress do not change. A second press brings it back in its place. The focus stays on the
  chip. _(WR-AC-57; FR-041; R3, R5, R9)_
- **AC-3** Given a series switched off, when Select all is pressed, then every series is shown and the
  focus stays on Select all. While all are shown it is disabled, remains a Tab stop and does nothing.
  _(WR-AC-57; R7)_
- **AC-4** Given nine or more Goals, then the ninth and further ones are one row and one chip Other
  goals, last and grey, in both views; its cells are the sums per day, take the same steps and count
  for the largest cell. Its chip switches them off and on together. _(WR-AC-57; D-08-19; C2; R10, R11)_
- **AC-5** Given a chosen view or filter, then the URL does not change and a background re-read after
  which the section is still on the page keeps both: an off mark follows its Goal wherever it moves in
  the order, a Goal new to the week is shown, and Other goals keeps its own mark whichever Goals are in
  it. A reload opens By day with every series shown. _(epic §5.3; C3; R12)_
- **AC-6** Given every series switched off, then "No goal is selected." stands in place of the chart or
  of the table and its scale; the view pills, the chips and Select all (enabled) stay. _(R4)_
- **AC-7** Given a 320 px viewport, in `en` and in `uk`, then both views, the chips and the message of
  AC-6 are inside the viewport, a cell of four digits ("1,440") is on one line inside its cell, and the
  page has no horizontal scroll. _(NFR-006; BR-032; BR-012; C1)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| A total row or column, links or badges in the table | clarification, Out of scope (R13) |
| The view or the filter in the URL, or kept across a reload | epic §5.3, AC-5 |
| When the section is shown; the bars, the day control and its card as such (WR-AC-54, 55; D-08-13 order) | delivered by US-08-04-web and US-08-04-api; only what the filter changes in them is here |
| Opening a day by focus alone (epic §5.3) | owner's choice in US-08-04-web: Enter, Space or a tap |
| The pass in real Safari (D-08-01 item 4) | US-08-01-ops |
| Editing `docs/design/README.md` and the module map | at acceptance (Open points) |

## Design — web

### Route and data

`/[locale]/reflection?week=<Monday>`, unchanged. `WeekReview.weeklyAttention` is already on the page
(`src/lib/api/get-week-review.ts`). No BFF route, api call, error code, form or session effect. The web
computes no week or date (ADR-014) and only adds minutes.

### State

One hook of the feature holds the view (By day at first) and the off marks (none at first): component
state of the section, as `useComparedVersion` (R12). A mark is held by Goal ID; Other goals has a mark
of its own.

| Event | Outcome |
| --- | --- |
| A marked Goal changes its place among the first eight | it stays off; its colour is that of its new place |
| A marked Goal moves into Other goals | the mark of Other goals alone decides: while Other goals is shown, its sums include this Goal. The Goal's own mark is kept and applies again when it moves out |
| A Goal moves out of a switched-off Other goals | it is shown, unless it has its own mark |
| A Goal is new to the week | shown |
| Other goals or a marked Goal leaves the week and comes back | its mark still applies |
| Select all | removes every mark, also of Goals not on the page |
| Is everything shown? | judged by the series on the page now: a mark without a chip of its own does not enable Select all |

- A re-read is `router.refresh()` (`use-page-reread.ts`), which keeps client `useState`
  (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).
- Chips and rows are keyed by the series (Goal ID, or Other goals), so a focused chip keeps the focus
  when the order changes.

### Components

| Part | Role |
| --- | --- |
| `WeeklyAttentionSection` (existing, server) | keeps its place and props. Makes what no filter changes: the series and the short and long weekday names; hands them to the client part |
| Section content (new, client) | the heading row with the view pills, the description, the chart, table or message, the filter; one call of the state hook |
| `WeekChart`, `WeekChartDrawing`, `WeekDay` (existing) | By day of the shown series; behaviour unchanged |
| By goal table with its scale (new) | see The table |
| Filter (new) | `h3` "Goals shown" with Select all in `.section-heading-row`, then the chips in a `role="group"` named by the `h3`; a top border as in the mockup |
| `components/ui/filter-chip/` (new primitive) | a toggle `<button type="button" aria-pressed>` with `children`; its look in `src/styles/` as `cva` (§9, §9a). It imports no feature |
| `SeriesDot` (existing) | gains the empty form of a switched-off chip |
| `WeekLegend` (existing) | removed: the chips are the legend (epic §5.3) |

Reused: `PillButton` in a `role="group"`, `Button` (`ghost`, `sm`, `keepFocus`), `.section-heading-row`,
`.hint-line` with `Info` and `.line-icon`. Feature parts sit flat in `components/reflection-view/`, state
in `hooks/`, calculations in `utils/` (§8). Names are for `PLANNING`.

**Server and browser** (ADR-020, Server and client): weekday names and series labels are made on the
server and passed as text. Durations, numbers, lists, totals and axis labels depend on the filter, so
the client part makes them with the same functions of `features/i18n`.

### Pure functions

Order: labels, the split into eight and Other goals, and colours come from the whole list of the api;
the filter is applied after that.

| Function | Rule |
| --- | --- |
| Series (`toWeekSeries` today) | also carries its key, label and colour position. The position is the first one in the whole list and is never recomputed for the shown series |
| By day view (`toWeekChartView` today) | totals, axis (`axisHours`), names and cards of the days from the shown series only. A day whose time is all switched off reads as a day without time |
| Largest cell | the greatest minutes of a day among the shown series, Other goals included. At least 1 while a series is shown, because each has time in the week |
| Step | `min(5, floor(minutes × 5 / largest) + 1)` for minutes above 0; none for 0 |

Step vectors, minutes of largest → step: 1 of 100 → 1; 19 → 1; 20 → 2; 39 → 2; 40 → 3; 60 → 4; 79 → 4;
80 → 5; 100 → 5; 1 of 1 → 5. Refit: 60 of 300 (Other goals) → 2; with Other goals off and the largest 60 → 5.

### The table

| Topic | Decision |
| --- | --- |
| Markup | a native `table`, `aria-labelledby` the section heading; `th scope="col"` for "Goal" and each day, `th scope="row"` for a series. Every part has its explicit role: `table`, `rowgroup`, `row`, `columnheader`, `rowheader`, `cell` (C1, as the Plan form) |
| From 640 px (`sm`) | parts keep their table `display`. Seven equal day columns 44 px wide, 4 px between cells; the name takes the rest and wraps. Narrowest at a 768 px viewport, where the sidebar leaves about 430 px in the card |
| Below 640 px | each row is a grid of seven equal columns, 4 px apart. The row of weekdays stays visible on top, its "Goal" header is `sr-only`; the name of a series spans the seven columns above its cells |
| Day header | visible `formatWeekdayShort`; its accessible name is `formatWeekdayLong` |
| Row header | `SeriesDot` and the label with `wrap-anywhere`, `text-left font-normal` (§9a wins over the mockup's medium weight) |
| Cell | 36 px high, rounded, centred, `tabular-nums`, one line. Visible: `formatInteger` of the minutes, or "–". Accessible name: the day and the duration, "Monday: 2 h 15 min"; "Monday: 0 min" where "–" is drawn |
| Size of the numbers | `text-sm` from 640 px; `text-xs tracking-tighter` below. At 320 px a cell is (320 − 32 − 2 − 48 − 24) / 7 = 30.6 px. Measured in Chromium with Geist 500: "1,440" is 28.9 px and the `uk` "1 440" 29.3 px; without the tighter tracking 31.9 and 32.3 px |
| Colours of a cell | `--chart-step-1` … `3` with `foreground` text, `4` and `5` with `primary-foreground` (white); "–" is `foreground` on `--muted` (R14) |
| Shared table classes (§9) | `.data-table` only. Not `.data-table-card`, `-head` and `-row`: the approved mockup draws tiles inside the section card, without frame, header surface, row rules or row hover, and a hover surface would compete with the steps |
| Scale | right-aligned under the table: `formatDuration(0)`, six decorative swatches (`--muted`, then the five steps; `aria-hidden`), `formatDuration(largest)` |

### The chip

| State | Look |
| --- | --- |
| Shown, `aria-pressed="true"` | solid `--input` border on `--card`, the colour dot, the label in `foreground` |
| Off, `aria-pressed="false"` | dashed `--input` border, an empty dot, the label struck through in `muted-foreground` |
| Hover, pressed | `--muted`, `--pressed`; the label of an off chip turns `foreground` (R14) |
| Focus | `focus-ring` |

At least 32 px high, never wider than the row; a long label wraps (`wrap-anywhere`). The accessible name
is the label alone and is the same in both states. The label of a repeated name has its Project, judged
among all Goals of the week (D-08-19, R9).

### UI states

| State | What is shown |
| --- | --- |
| Opening | By day, every chip on, Select all disabled |
| By goal | the table and the scale, with the description of that view |
| Some series off | the chosen view without them, axis or scale fitted again; Select all enabled |
| Every series off | the message in `.hint-line`, with the description of the chosen view; no chart, table or scale. The pills still change the view |
| Changing the view | the filter stays. An open day card is closed, and By day comes back with none open. A press on the pill, or Tab from the opened day, closes the card before that; the case left is a card opened by hover while the pill is pressed by keyboard |
| Re-read of the page, the section still on it | view and filter stay (State) |
| Loading; Load error; a week without time | those of the page, unchanged. After a failed re-read, or one that finds no time, the section is gone; when it returns it opens By day with every series shown |

### Design

Mockup: `02-reflection-week.html`, states "Weekly Attention — By goal", "— goal filtered out" and
"— By day". README corrections: EPIC-08 (Weekly Attention), Foundations → Tables (with exception C1) and
Mobile. Light theme only (NFR-007). No new token: the grid steps and `--chart-other` exist in `theme.css`.

### Strings

New keys under `reflections.week.weeklyAttention`, in both files:

| Key | `en` | `uk` |
| --- | --- | --- |
| `viewGroup` | View | Вигляд |
| `byDay` | By day | За днями |
| `byGoal` | By goal | За цілями |
| `descriptionByGoal` | The minutes recorded on each goal on each day of the week. | Хвилини, записані на кожну ціль у кожен день тижня. |
| `goalsShown` | Goals shown | Показані цілі |
| `selectAll` | Select all | Вибрати всі |
| `noneSelected` | No goal is selected. | Не вибрано жодної цілі. |

Reused: `description` (By day), `otherGoals`, `goalInProject`, `goalTime`, `dayName`; `emptyDayName`
("{day}: {total}") also as the name of a cell; `contributions.list.columns.goal` ("Goal" / "Ціль").
Names of Goals and Projects are never translated (BR-032).

### Accessibility

Tab order, after the back link of the page; every control is a stop in visual order:

| State | Stops |
| --- | --- |
| By day | By day → By goal → Monday … Sunday → Select all → each chip → the first control after the section |
| By goal, or no series shown | By day → By goal → Select all → each chip → the first control after the section |

- Select all is a stop also while disabled. The cells are no stops and have no arrow keys (NFR-005).
- Enter or Space on a pill, a chip or an enabled Select all acts and leaves the focus on it.
- Nothing rests on colour: a cell has its number, a chip and a row the name, an off chip
  `aria-pressed`, the strike and the dashed border (NFR-005; PRD §13).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: table | component, `en` and `uk` | By goal gives a table named "Weekly Attention", with the headers Goal and seven long weekdays, a row per Goal in the api's order, the visible number or "–" of each cell, its accessible name, and the explicit roles; the chart's days are gone and By day brings them back; the pressed pill and the description follow the view |
| AC-1: open card | component | with a day's card opened by hover, Enter on the focused By goal leaves no card; By day, again by keyboard, shows the days with no card open |
| AC-1: steps | unit | the step vectors and the refit above; none for 0 |
| AC-1: scale | component | "0 min" and the largest cell as a duration |
| AC-1: grouping | component | 1440 reads "1,440" in `en` and "1 440" in `uk` (any space) |
| AC-1: the drawn steps | browser | the background of the cells of one row that has the five steps and a "–" |
| AC-1: contrast | unit (`theme.spec.ts`) | the five step and text pairs, and `foreground` on `--muted`, reach 4.5:1 |
| AC-1: layout | browser | at 640 px and 768 px the name and the cells of a row are side by side, all inside the section; at 639 px the name is above its seven cells, which are on one line |
| AC-2: By day | unit | without a series: the axis, the total, name and rows of each day; a day left without time has the name of an empty day; the positions of the others are unchanged |
| AC-2: both views | component | a press on a chip sets `aria-pressed` to false, removes the row and the Goal from the names of the days, keeps the focus; the scale fits again; a second press restores it in its place. A repeated name keeps its Project when the other one is off |
| AC-2: filter over the views | component | a series switched off in By day has no row in By goal; a second one switched off there is, with the first, missing from the names of the days back in By day; both chips stay off throughout |
| AC-2: colours | browser | with the first of three Goals off, the segments, the row dots and the chip dots of the others have the colours they had |
| AC-2: the rest of the page | component (`WeekReviewGate`) | the texts of the cards, the comparison and Goal Progress are the same before and after |
| AC-3 | component | `aria-disabled` while all are shown, and a press by keyboard then changes nothing; enabled with one off; a press shows all, keeps the focus and disables it |
| AC-3: marks without a chip | component (`WeekReviewGate`) | a switched-off Goal moves into Other goals by a re-read; with another series off, Select all is pressed; after a re-read that gives the Goal its own chip again, the chip is on and its row is shown |
| AC-4 | component | with nine and with ten Goals: the last row and the last chip are Other goals, its cells the sums; its chip removes and restores the row and its part of the days' names; the scale ends at its largest cell and fits again when it is off |
| AC-5: re-read | component (`WeekReviewGate`) | By goal and a switched-off Goal stay over new data; each row of State: a new order, into Other goals and out again, out of a switched-off Other goals, a new Goal, away and back. A mark without a chip leaves Select all disabled |
| AC-5: focus | component (`WeekReviewGate`) | the chip of the first Goal has the focus; after a re-read that puts this Goal last, the same chip, now last, has it |
| AC-5: page | browser | after By goal and a chip the URL is unchanged; time added by a BFF call and a window `focus` change a cell and keep the view and the filter; a reload shows By day with every chip on |
| AC-5: section gone | component (`WeekReviewGate`) | after a failed re-read, and after one without time, the next success opens By day with every chip on |
| AC-6 | component, both views | the message; no day, table or scale; pills and chips stay, the other pill keeps the message, Select all is enabled and restores the chosen view |
| Accessibility: keyboard path | browser, three engines | the focus after each Tab in both rows of the table above, and after Enter and Space on a pill, a chip and Select all |
| AC-7 | browser, three engines, 320 px, `en` and `uk` | no horizontal page scroll, and nothing wider than its box, in By day, By goal, By goal with one chip off, and every chip off; with nine Goals, a long unbroken name, and 1440 minutes in one cell of a Goal and in one of Other goals: the text of each is on one line and inside its cell |
| Chip | component (`filter-chip`) | `type="button"`, `aria-pressed`, one `onClick` per press |
| Strings | unit, existing | `messages.spec.ts` fails on a key of one file only |

## Open points

- For the owner's eye: C3 does not spell out a switched-off Goal that moves into a shown Other goals. The
  spec lets Other goals decide, because its Goals are switched "off and on together" (AC-4) and it
  "keeps its own state, whichever Goals are in it"; the Goal is off again once it has its own chip. For the
  same reason a Goal hidden only through Other goals is shown once it moves out.
- For the owner's eye: C3 says "Only a reload resets". A background re-read that fails, or finds no time in
  the week, takes the section off the page; when it returns, it opens By day with every series shown. After a
  failed re-read the compared version starts again too ("replaces a shown week, which opens at Current after
  the next success (AC-6)" in `week-review-gate.spec.tsx`). Keeping the choice would need state outside the
  section.
- C1 promises four digits. Other goals can hold five (over 166 hours on one day). Such a
  number is wider than its cell at both sizes: 35.7 px in 30.6 px at 320 px, and about 46 px in 44 px from
  640 px on. The page does not scroll.
- Existing checks that take every button of the section for a day: `tabThroughDays` in
  `e2e/reflection-week.browser-spec.ts` (its two keyboard tests also gain stops), `days` in
  `e2e/weekly-attention.browser-spec.ts`, the `show` helper of `weekly-attention-section.spec.tsx`, and
  "keeps its days and legend when the Original is chosen (AC-1)" in `week-review-gate.spec.tsx`.
- Existing checks that read the list "Goals": in `e2e/weekly-attention.browser-spec.ts` "gives each series
  its colour in the bar and in the legend (AC-3)", "keeps the place of what is under the plot when the
  drawing appears (AC-1)" and "fits 320 px with … Goals"; in `weekly-attention-section.spec.tsx` the
  legend tests of "WeeklyAttentionSection series (AC-3)". What they prove moves to the chips.
- `WeekChartView.series`, `WeekChartDay.minutes` and `SERIES_COLORS` use one index as place and colour;
  `PLANNING` decides how a shown series keeps its position there.
- An off chip's row leaves the table above the chips, so the chips move up under the pointer. The mockup
  has them there; the focus stays on the chip.
- At acceptance: `docs/design/README.md` gets the second exception in Foundations → Tables (C1) and loses
  "The chart colours are not theme tokens yet"; web-patterns §9, data table, gets the exception this table
  makes: `.data-table` without `.data-table-card`, `.data-table-head` and `.data-table-row` (reason: The
  table, Shared table classes), which `implementation.md` also names for `REVIEW`; the `reflections` row of
  the module map; web-patterns §9 for the filter chip, if another feature is to use it.
