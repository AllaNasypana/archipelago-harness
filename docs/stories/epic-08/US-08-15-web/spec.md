---
artifact_type: specification
story: US-08-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-28T21:00:06Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T19:41:37Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-28T20:57:22Z, from: HUMAN_ACCEPTANCE, comment: "в списку цілей на графіках (За цілями і Прогрес цілей) назви також повинні поміщатися в один рядок" }
risk: normal
---

# US-08-15-web — Name up to 11 Goals and every planned Goal in Weekly Attention

## Summary

By day and By goal name up to 11 Goals with recorded time instead of eight; from 12 on ten and Other goals,
which never holds a Goal of the Current Plan. The chips of the legend become short: one line per name, cut
when it does not fit. The names in the rows of By goal and Goal progress are on one line too. In a tall card of
a day the day and the total stay in view.

Terms: **n** = the Goals with recorded time in the week (`weeklyAttention`). **p** = those of them that are in
the Current Plan. **Named Goal** = a Goal with its own chip, segment and row. **Place** = its place in the
order of the api, from 1.

## Acceptance criteria

- **AC-1** Given a week with n ≤ 11, then each Goal with time has its own chip, colour, segment, line in the
  card of a day and row in By goal, and there is no Other goals. The colours of places 1 to 8 are those of
  today; places 9, 10 and 11 are brown, navy and burgundy. _(WR-AC-57, FR-041, D77 (1), D-08-22 item 1, C1)_
- **AC-2** Given n ≥ 12 and p ≤ 10, then the first ten Goals of the api's order are named: those of the
  Current Plan, then the Goals outside it with the most time. All others are one Other goals, last and grey,
  with the sum of their minutes, in By day and By goal. Without a confirmed plan p is 0 and the ten are the
  Goals with the most time. _(WR-AC-57, D77 (1), D-08-22 item 1, D-08-13, D-08-19)_
- **AC-3** Given n ≥ 12 and p > 10, then all p Goals of the Current Plan are named and only the Goals outside
  it are Other goals, also when it is a single one; when there is none, there is no Other goals. From place 12
  on the eleven colours start again from the first; only Other goals is grey. The Current Plan decides also
  while the Original Plan is chosen. _(WR-AC-57, D77 (1), D-08-22 item 1, BR-019, C2)_
- **AC-4** Given a chip, then it is at most 240 px wide at every viewport and never wider than the section. The
  name is on one line and ends with an ellipsis when it does not fit. A name that occurs more than once among
  all n Goals, also one switched off or inside Other goals, has the name of its Project under it, on one line
  and cut in the same way. The accessible name of the chip is the full name and, for a repeated name, the
  full Project; nothing else is added to a cut chip. The card of a day, the name of a day and By goal keep
  "Goal (Project)", in the card and in the name of a day whole. _(epic §5.3 Names, D-08-22 item 4, D-08-19, C3 to C6)_
- **AC-5** Given 12 Goals with long and repeated names at 320 px in `en` and in `uk`, then By day and By goal
  have no horizontal page scroll, and every chip is reached with Tab and switched with Enter and Space. When
  Goals are switched off, every other Goal and Other goals keep their colours in both views; the named Goals do not change.
  _(WR-AC-57, D76, NFR-005, NFR-006, BR-032)_
- **AC-6** Given a card of a day that is taller than its room, and a room that holds the day, the total and at least one
  line of the list, then the day and the total stay in view and do not move, and only the Goals between them
  scroll; the focus stays on the day and Tab goes on to the next day. In a smaller room the total stays in view.
  _(WR-AC-55, NFR-005, C7)_
- **AC-7** Given a row of By goal or of Goal progress, at any width, in `en` and in `uk`, then the name of its Goal is
  on one line and ends with an ellipsis when it does not fit. In By goal the line of a repeated name is
  "Goal (Project)"; in Goal progress the Project stays under the name, on one line and cut in the same way.
  The accessible name of the row is the full text, and nothing else is added to a cut name.
  _(owner, HUMAN_ACCEPTANCE 2026-12-28; C3, C5, C6; NFR-005, NFR-006)_

## Out of scope

| What | Why |
| --- | --- |
| Goal progress except its names on one line and the width of their column (AC-7): its Goals, their order and values, the drawing, the headings of the columns, the legend (FR-041, second half; epic §5.3; R7) | US-08-14-web. It has no Other goals, chips or Goal colours |
| The order of the Goals, the minutes, which Goals have time (D-08-13, epic §5.3 Data) | given by the api; the web never sorts |
| When the section is shown (WR-AC-54), the cells and "–" of By goal (WR-AC-56), the axis, bar widths and grid steps (R10) | delivered, unchanged |
| A tooltip on a cut chip or a cut name of a row; a key that scrolls the card; the Project under the name in the card or in By goal | decided against (C6, C7, C3) |
| 3:1 of every Goal colour on the card | not required (R8): the chips and By goal always name the Goals |
| Pass in real Safari | US-08-01-ops (D-08-01 item 4) |

## Design — web

### Route

`/[locale]/reflection?week=<Monday>`, unchanged. No new route, search param, redirect or Next.js API; the
Server and Client parts stay as they are.

### Which Goals are named

All when n ≤ 11, else the first max(10, p) of the api's list. The planned Goals are first in it (D-08-13), so
the cut never puts one into Other goals.

| n | p | Named | Other goals |
| --- | --- | --- | --- |
| 11 | any | 11 | none |
| 12 | 0 (also: no plan) to 10 | 10 | 2 Goals |
| 12 | 11 | 11 | 1 Goal |
| 12 | 12 | 12 | none |
| 14 | 12 | 12 | 2 Goals |

p counts only planned Goals with time (R2). A Goal that only the Original Plan has is outside the plan.

### Components

In `features/reflections/`; `RV` = `components/reflection-view/`. No new file is needed.

| Role | File | Change |
| --- | --- | --- |
| component | `RV/week-content.tsx` | gives the Goal IDs of `current.goals` to the section, an empty list when `current` is `null`; never those of the chosen version |
| component | `RV/weekly-attention-section.tsx` | new prop `plannedGoalIds: string[]`, passed to `toAttentionSeries` |
| util | `utils/week-chart.ts` | `toWeekSeries(goals, plannedGoalIds)` cuts by the rule above; `OWN_SERIES` goes. `toAttentionSeries(locale, goals, plannedGoalIds)` also sets `name`, `project` and `color`. `repeatedNameIds` is unchanged and still gets all n Goals (C4) |
| util | `utils/goal-table.ts` | a row carries `color` in place of `position` |
| constants | `constants.ts` | `SERIES_COLORS` holds the eleven Goal colours only; `OTHER_SERIES_COLOR` is the grey |
| component | `RV/series-dot.tsx` | prop `color: SeriesColor` in place of `series` |
| component | `RV/week-chart-drawing.tsx`, `RV/goal-grid.tsx` | take the colour from the view they draw |
| component | `RV/goal-grid.tsx`, `RV/progress-table.tsx` | the text of a row header is one cut line; in `progress-table.tsx` the name gets an element of its own, and the column of the name its width from 1024 px |
| component | `RV/week-filter.tsx` | the chip shows `name` and, under it, `project` |
| component | `RV/week-day.tsx` | the day and the total stay in view while the card scrolls; the dot takes the colour of its row |
| style | `src/styles/filter-chip-variants.ts` | the width limit, and what the Project line needs to follow the hover and the press of the chip; used by this legend only |
| style | `src/styles/theme.css` | the three tokens below |

Types in `types.ts`:

| Type | Fields |
| --- | --- |
| `SeriesColor`, new | `fill: string`, `dot: string` (as an entry of `SERIES_COLORS` today) |
| `AttentionSeries` | `key`, `label` ("Goal (Project)" for a repeated name, else the name), `name`, `project: string \| null` (only for a repeated name), `color: SeriesColor`, `minutes` |
| `WeekChartView.series` | `SeriesColor[]` in place of the labels, which nothing draws |
| `WeekChartDay.rows` | `series` (the place in the list, from 0), `color`, `label`, `time` |
| `GoalTable.rows` | `color` in place of `position` |

- The colour is chosen once, in `toAttentionSeries`: a named Goal by (place − 1) modulo eleven, Other goals by
  what it is. No component looks a colour up by an index.
- Colours repeat from place 12 on, so no React key and no comparison uses a colour. `WeekDay` keeps its key
  `series`.
- Other goals has `name` and `label` = `otherGoals` and `project: null`.
- `useWeekFilter`, `WeekChart`, `WeekChartSegment`, `FilterChip`, `ProgressTrack`, `toProgressRows` and `ProgressRow` do not change.

### Form

None.

### UI states

| State | What the section shows |
| --- | --- |
| n ≤ 11; n ≥ 12 with p ≤ 10; with p > 10, with and without Goals outside the plan; no plan | by the table above; the same for a pending and a finalized week (R6) |
| A Goal or Other goals switched off | its chip as delivered: dashed, muted, struck through, the dot is empty |
| Every series switched off | `noneSelected`, as delivered |
| The page is read again and the cut changes | the new cut, with the colours of the new places (R4). Marks stay by key: a Goal inside Other goals follows the mark of Other goals and has its own back when it leaves (R5) |
| Loading, load error, week without time | unchanged |

### Design

Mockup: `02-reflection-week.html`, Weekly Attention: By day, By goal, goal filtered out. README → EPIC-08 →
Weekly Attention, corrections of 2026-12-28, and C1 to C7 win over its eight colours and its wrapping names.

New tokens after `--chart-8`, each with its `--color-*` utility:

| Token | Value | Place |
| --- | --- | --- |
| `--chart-9` | `#5c3b1e` | 9, brown |
| `--chart-10` | `#123f8c` | 10, navy |
| `--chart-11` | `#8a1250` | 11, burgundy |

They were checked for colour-vision deficiency before the owner accepted them (clarification Q1), as the README
asks. `--chart-1` to `--chart-8` and `--chart-other` keep their values.

| Part | Rule |
| --- | --- |
| Chip width | border box at most the smaller of 240 px and the width of the group of chips |
| Chip text | a column that may shrink: the name, under it the Project. Each is one line with `truncate`; the cut is on the text, not on the button, so the focus ring is whole |
| Project line | `text-xs`; `muted-foreground` at rest, `foreground` while the chip is hovered and while it is pressed (§9a). `.data-table-meta` does not fit: it wraps and has no pressed state |
| Chip height | one or two lines; chips in one line of the legend are equally tall, dot and text centred, as delivered |
| Card of a day | the card keeps its width and height limit and is the only element that scrolls, at every height; the list has no scroll of its own. The day sticks to the top edge of the card and the total to the bottom edge, both on `--card`, and the Goals pass behind them. The space above the day and below the total belongs to these two, not to the card, or they would move at the first scroll. A card that fits looks as today |
| Scroll of a tall card | a wheel or a swipe anywhere on it, also over the list, scrolls the card. Past either end the scroll stays in the card: the page does not move and the card stays open. Radix closes the card on a scroll of an element that holds the day (`handleScroll` in `@radix-ui/react-tooltip`); the card does not hold it |
| Room too small for AC-6 (a very low viewport) | the same rules, no second mode: the card stays inside the viewport and the total stays in view. When the day and the total do not both fit, the total lies over the day. The Goals may then not be readable in the card; By goal has their times |
| By goal below and from 640 px | the change of display and the explicit roles of `GoalGrid` stay (README → Foundations → Tables, Mobile) |
| Colours | orange `--chart-2` stays a Goal colour and never means an error (NFR-007) |
| Names in the card of a day | wrap with `wrap-anywhere`, never cut |
| Names in the rows of By goal and Goal progress | one line with `truncate`, on the text and not on the cell; the dot of By goal keeps its size. By the owner's decision this replaces, for these row headers only, the `wrap-anywhere` of §9 and "`wrap-anywhere`, never cut" of US-08-14-web (Design → Name). A cut line cannot widen the page either |
| Project in Goal progress | keeps `.data-table-meta`, with `truncate` |
| Column of the name in Goal progress | from a viewport of 1024 px on its text has at least 240 px, the width of the widest chip, so that a usual name is whole; the track keeps its scale and the room for both percents (US-08-14-web, Design → Room). From 640 px to there the column is as delivered |
| Column of the name in By goal | unchanged: it takes what the seven days leave |

No new shared class, `style` prop or hex value in a component (§9).

### Strings

No new or changed key. Reused under `reflections.week.weeklyAttention`: `otherGoals` ("Other goals" / «Інші
цілі»), `goalInProject` ("{goal} ({project})" in both), `goalTime`, `dayName`. Names of Goals and Projects are
shown as written (BR-032).

### BFF and data

No route handler, api call, error or session effect. `weeklyAttention` and `current.goals` are already read and
checked in `lib/api/get-week-review.ts`. The web adds only the minutes of a day and of Other goals; every
number and duration still goes through `features/i18n` (ADR-020).

### Accessibility

| Topic | Rule |
| --- | --- |
| Name of a chip | from its content: the name, a space, the Project ("Read Home"). The space is in the markup, since two adjacent inline texts would run together. No `aria-label`, no `title` |
| State of a chip | `aria-pressed`, dashed border and strike-through, as delivered |
| Name of a day | every named Goal with time on that day and Other goals with their times, and the total, in full; a tall card hides nothing from assistive technology |
| Not by colour alone | the chips, the card and By goal name every series, also where a colour repeats (PRD §13) |
| Name of a row | the full text stays in the row header, so a screen reader reads it whole; no `aria-label`, no `title`. In Goal progress the name and the Project are read apart, as delivered |
| Keyboard | unchanged: the pills, in By day the seven days, Select all (a stop also while it is disabled, as delivered), each chip in order, then out of the section. Enter or Space switches a chip and the focus stays on it |
| Card | opens, stays and closes as delivered; it is no stop between two days and no key scrolls it. By goal is the keyboard way to the remaining rows (C7) |

## Tests

Browser rows are the checks of ADR-021 and D-08-01 item 4.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 to AC-3: the cut | unit, `toWeekSeries` | each row of the table in "Which Goals are named", and n = 1: the named Goals in the given order; Other goals last with the sum per day, or absent. A planned Goal without time does not count |
| AC-1 to AC-3: the colours | unit, `toAttentionSeries` | with n = p = 13: places 1 to 11 have the eleven colours in order, 12 and 13 the first two; Other goals is grey after 10, 11 and 12 named Goals |
| AC-4: name, Project, label | unit, `toAttentionSeries` | a repeated name has `project` and the label "Goal (Project)", also when the other Goal is inside Other goals; every other Goal has `project: null` and its name as label |
| AC-1: the tokens | unit, `theme.spec.ts` | "defines --%s as %s with its utility colour (AC-3)" gets the three new tokens |
| AC-4: contrast of the Project line | unit, existing | `theme.spec.ts`, "%s on %s reaches %s:1 (AC-1)": `muted-foreground` on `card`, `foreground` on `muted` and on `pressed` at 4.5 |
| AC-2: chips, card, By goal | component | with n = 12 and no planned Goal: eleven chips and eleven rows, Other goals last; the card and the name of the day have its sum |
| AC-4: a repeated name | component | the chip is found by "Read Home" and has no `title`; the row header, the line of the card and the accessible name of the day have "Read (Home)"; the same with the other Goal switched off |
| AC-3: the Current Plan decides | component, week page | Current with 11 planned Goals of n = 12: all 11 named and one Other goals; the same chips after Original is chosen, whose own Goal outside the Current Plan stays in Other goals |
| AC-2: no plan | component, week page | n = 12 with `current: null`: ten named and Other goals |
| AC-5: the filter | component | with n = 12, one named Goal off, then Other goals off: the other chips, rows and names stay the same |
| The cut changes on a re-read (R5) | component, week page | a switched-off Goal that moves into Other goals follows its mark and is off again when it leaves; a Goal that leaves a switched-off Other goals is on |
| AC-1, AC-3: the drawing | browser | 12 planned Goals and one outside, all with time on one day: the segments from the bottom up, the chips, the lines of the card and the rows of By goal have the eleven colours, then the first, then grey |
| AC-5: colours under the filter | browser | in that week, with the Goals of places 1 and 11 off: every other segment, chip and row of By goal keeps its colour |
| AC-4: width and cut | browser, 320 and 1280 px | no chip is wider than 240 px or than the group; a 100-character name and a 100-character Project are each on one line, wider than their box and with `text-overflow: ellipsis`; a short name is not cut; the Project is under the name |
| AC-4: colour of the Project line | browser, all three projects | `--muted-foreground` at rest; `--foreground` on hover; `--foreground` on a press without a hover: the mouse button goes down on the chip and, still held, the pointer moves to a place outside every chip. There the chip matches `:active` and not `:hover` |
| AC-5: no horizontal scroll | browser, 320 px, `en` and `uk` | n = 12 with long and repeated names, in By day, in By goal and with a Goal off: `scrollWidth <= clientWidth` of the page, and every chip and row header is inside the section |
| AC-5: keyboard | browser, all three projects, 320 px | in that week Tab reaches every chip in order and then leaves the section; Enter and Space switch a chip and the focus stays |
| AC-6 | browser, all three projects, 320 x 640 px | in that week, every Goal with time on Monday, Monday in the middle of the viewport: the card is inside the viewport and its content is taller than the card. With the pointer over the list the wheel goes to the end and one step further: the day and the total are inside the card and have not moved, the last line is whole between them, the page has not scrolled, the card is open and the focus is on Monday; Tab goes to Tuesday |
| Room too small for AC-6 | browser, all three projects, 320 x 420 px and 320 x 360 px | the same week and place of Monday. At 420 the card shows a part of the list lower than one line, and the wheel turns over that part; at 360 the day and the total do not both fit, and it turns over the card. At both, before and after the wheel goes to the end and one step further, the total is whole inside the card and the viewport, with nothing over it; the page has not scrolled and the card is open |
| AC-7: names of the rows | component | in By goal and in Goal progress the row header contains the full name and, for a repeated name, the full Project, and has no `title`, nor has anything in it |
| AC-7: one line | browser, 320, 640, 768 and 1280 px, `en` and `uk` | in both views a 100-character name without a break is one line, wider than its box and with `text-overflow: ellipsis`, and its box is inside the row header; the same for "Goal (Project)" of a repeated long name in By goal, and for a 100-character Project in Goal progress, which is under the name. "Run" is whole. The page has no horizontal scroll |
| AC-7: a usual name is whole | browser, 1024 and 1280 px, `en` and `uk` | a name of 30 characters in words ("Prepare the spring conference!") is one line and not cut in both views; in Goal progress the name has room for at least 240 px, and the percents are apart and inside the Progress cell |
| AC-7: the track keeps its room | browser, existing | `e2e/weekly-attention.browser-spec.ts`, "places name, track and Change at every width" at 640 and 768 px: the percents are apart and inside the Progress cell |
| Strings: both locales | unit, existing | `messages.spec.ts`, "en and uk have the same keys (AC-5)" |

No manual check is deferred by this story.

## Feedback addressed

HUMAN_ACCEPTANCE, 2026-12-28T20:57:22Z:

| Comment | Change |
| --- | --- |
| The names in the lists of Goals of By goal and Goal progress must fit on one line too | AC-7, with its rows in Components, Design, Accessibility and Tests. AC-4 keeps "whole" for the card and the name of a day only; Goal progress leaves Out of scope for its names alone. The comment does not name the card of a day, so its names still wrap |

## Open points

- **Data.** `openWeek` of `e2e/weekly-attention.browser-spec.ts` plans only Goal 0 and makes every Goal in one
  Project. Twelve planned Goals need a plan of their own, made before the account is moved (D-08-04; `beforeMove` of
  `pastWeekData`, `hasPlan: false`); repeated names need a second Project.
- **Existing tests** the story makes wrong are listed in `context.md` → Existing code. The tests of
  `goal-table.spec.ts` that read `position` join them, and so does every
  spec that calls `toWeekSeries` or `toAttentionSeries` or renders `WeeklyAttentionSection`, for the new argument or prop. `expectNothingWiderThanItsBox` looks at every element,
  so it must leave out the two cut texts of a chip and the cut texts in the row headers of By goal and Goal progress,
  and nothing else. For AC-7 this concerns "fits 320 px in both views and with a filter, 12 Goals", "places name,
  track and Change at every width" and "has no horizontal scroll in Goal progress at 320 px".
- **For the owner, with AC-7.** (1) C6 counted on By goal and Goal progress to show a cut name in full. On the screen
  of this section only the card of a day now does, and only for a Goal with time; a screen reader still reads every name
  in full. (2) In By goal the seven days leave the name little room while the sidebar is open just above 768 px: by the
  widths in the code about 60 px, so usual names are cut there. (3) A cut in By goal hides the end of
  "Goal (Project)", so first the Project; the chip under the table shows it on its own line, beside the same colour.
  Putting it under the name, as in Goal progress, would change C3.
- **At acceptance:** the README chart colours and the module map row `reflections` (web) take the eleven colours,
  the restart from place 12 and the new numbers. The README corrections of 2026-12-28 and the module map row also
  take the names on one line in the rows of By goal and Goal progress.
