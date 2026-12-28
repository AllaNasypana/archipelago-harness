---
artifact_type: context
story: US-08-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T19:26:52Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 524c81dbf2ce }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 524c81dbf2ce }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
---

# US-08-15-web — Context

## Story in one line

By day and By goal name up to 11 Goals with recorded time instead of eight, from 12 on ten and Other goals,
never a Goal of the Current Plan among them; a chip of the legend keeps its name on one line.

## Sources

### docs/product/archipelago-business-requirements.md

#### D77 (1)

> (1) **Goals shown by name.** With at most 11 Goals with recorded time in the week, each has its own entry and colour. With 12 or more, ten have and the others are shown together as "Other goals". The Goals of the Current Plan come first and are never part of "Other goals": each of them keeps its own entry, also when they are more than ten; the places left up to ten go to the Goals outside the plan with the most time in the week, so "Other goals" holds the Goals with the least time. This replaces "at most eight Goals have their own colour".

#### D76

> A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered;

> The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight.

#### FR-041

>   - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).

>   - Given a past week with recorded time, then Weekly Attention names every Goal while they are at most 11, and ten and "Other goals" from 12 on, never a Goal of the Current Plan among "Other goals"; its third view, Goal progress, shows Start, End and Change of every Goal of the Current Plan and of every Goal with a Contribution or a Progress Event in the week, and the week page has no Goal Progress table (D77).

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/product/Archipelago_PRD_v1.2.md

#### §13 — Charts

> | Charts | Legends and labels; distinguish series by more than color. |

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §5.3

> A section of the week page between the summary and the attention comparison, for a Pending and for a Finalized week. It shows how the recorded time of the week fell on its days.

> - **Data:** the minutes of the week's Contributions by Goal and by day. A day is the date of the Contribution (ADR-006), Monday to Sunday of the week; the Goals are those with recorded time in the week, in the order of the Current Plan and then the Goals outside it.

> - **By day** (the view the page opens with): one stacked bar per day, one segment per Goal, the axis in hours. The times of a day by Goal and their total are shown for the day under the pointer or the keyboard focus.

> - **By goal:** a grid of Goals and days with the minutes of each cell, also shown as a step of one hue; a day without time reads "–". It is the table view of the same data, so nothing is told by colour alone.

> - **Filter:** a chip per Goal is the legend and switches the Goal on or off in this section only; **Select all** shows every Goal again. The summary, the attention comparison and the Progress Review always count every Goal.

> - **Goals shown by name** (BRD D77): with at most 11 Goals each has its own entry and colour; with 12 or more, ten have and the others are shown together as **Other goals**. The Goals of the Current Plan are never part of Other goals: each keeps its own entry, also when they are more than ten; the places left up to ten go to the Goals outside the plan with the most time in the week. A Goal keeps its colour whatever is filtered.

> - **Goal progress** (the third view, BRD D77): a line per Goal from its Start to its End (§5.2) with the Change in pp; a fall is drawn in red and keeps its minus sign. It shows every Goal of §5.2 by name, with no Other goals; the filter does not act on it and is not shown with it.

> - **Names:** in the legend the name of a Goal stays on one line and is cut with an ellipsis; a name that occurs more than once among the Goals shown has the name of its Project under it.

> - The chosen view and the filter are not kept in the URL.
> - A week with no recorded time does not show the section.
> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### WR-AC-54…57

> | WR-AC-54 | The week page of a past week with recorded time shows Weekly Attention between the summary and the attention comparison, for a Pending and for a Finalized week; a week with no recorded time does not show it. |
> | WR-AC-55 | By day shows one stacked bar per day of the week with a segment per Goal; the sum of a day's segments is the time of the Contributions dated that day, and the sum of all days is the Tracked Time of the week. The times of a day by Goal and their total can be read with the pointer and with the keyboard. |
> | WR-AC-56 | By goal shows the same minutes as a grid of Goals and days, each cell with its number; a day without time reads "–". |
> | WR-AC-57 | Switching a Goal off removes it from both views and changes nothing else on the page; the other Goals keep their colours; Select all shows every Goal again. Up to 11 Goals each has its own entry; from 12 on, ten have and the others are shown together as Other goals, never a Goal of the Current Plan among them (BRD D77). |

### docs/stories/epic-08/decisions.md

#### D-08-22 items 1, 4

>   1. The rules are BRD D77 and EPIC-08 §5.2, §5.3. They replace the eight Goals of D-08-13 and D-08-19:
>      every Goal with recorded time is named up to 11; from 12 on ten and Other goals, never a Goal of
>      the Current Plan among them, also when they are more than ten (US-08-15-web).

>   4. In the legend a name stays on one line, cut with an ellipsis, and a repeated name has its Project
>      under it. The owner spoke of the legend; whether the tooltip and the By goal grid change too is
>      asked at the CLARIFICATION of US-08-15-web, with the colours beyond the eight.

#### D-08-19

> - **Decision:** In Weekly Attention a Goal whose name occurs more than once among the Goals of the
>   week shows the name of its Project after its own, wherever the Goal is named (the legend, the
>   tooltip of a day, and the chips and the By goal grid of US-08-05-web); every other Goal shows its
>   name alone. The ninth and further Goals are one item Other goals / «Інші цілі» in every place too:
>   one segment, one legend entry, one tooltip row with their sum, in the grey `#868e96`, a chart
>   token of its own.
> - **Amended:** 2026-12-28 by D-08-22: which Goals are Other goals, and in the legend the Project
>   stands under a repeated name, not after it. The rest stays.

#### D-08-13

> - **Decision:** In the Weekly Attention of a past week the Goals of the Current Plan come first, in
>   plan order; the Goals outside it follow, most minutes in the week first, ties by Goal ID, as the
>   Dashboard's Unplanned Attention orders them. A week without a confirmed plan orders all its Goals
>   that way. The api gives the list in this order; the web keeps it, so the first eight Goals of the
>   list are the ones with a colour of their own.
> - **Amended:** 2026-12-28 by D-08-22: how many Goals have a colour of their own. The order stays.

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

#### Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### HTML mockups — precedence

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The exceptions are the Plan form below 400 px (EPIC-06) and Weekly Attention By
>   goal and Goal progress below 640 px (EPIC-08): their parts change display and each carries
>   its explicit table role.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-08 — Weekly Attention

> - **Weekly Attention** (BRD D76, EPIC-08 §5.3, WR-AC-54…57; owner, 2026-12-25). A section between the cards and the Attention Comparison with two views of the time recorded
>   in the week by day and Goal: **By day**, a stacked bar per day with a segment per Goal and a
>   tooltip with the day's times; **By goal**, a grid of Goals and days with the minutes of each
>   cell, also as a step of one hue. The chips under it are the legend and a filter of this
>   section only, with Select all. Drawn in the product with Recharts. The bars are 24 px wide below a 960 px viewport and 40 px from it on (owner, at the acceptance of US-08-04-web), not the mockup's 28 px. Eight Goal colours in a
>   fixed order, checked for colour-vision deficiency; a Goal keeps its colour when others are
>   filtered; from the ninth Goal on, one grey "Other goals" (changed on 2026-12-28, next item). The grid is blue, not the brand
>   orange, which is a Goal colour. The view is not kept in the URL; the section is not drawn
>   for a week with no recorded time.

#### EPIC-08 — Weekly Attention, corrections of 2026-12-28

> - **Weekly Attention, corrections of 2026-12-28** (owner; BRD D77, EPIC-08 §5.2, §5.3, WR-AC-57, 58).
>   They win over the mockup and over the item above.
>   - Up to 11 Goals each has its own chip and colour; from 12 on, ten have and the rest is one grey
>     "Other goals". The Goals of the Current Plan come first and are never in "Other goals", also
>     when they are more than ten; the places left go to the Goals outside the plan with the most
>     time. The palette therefore needs more than the eight colours above; the story that builds it
>     chooses them and checks them for colour-vision deficiency.
>   - In a chip the name of a Goal stays on one line and is cut with an ellipsis (`truncate`); a
>     name that occurs more than once has the name of its Project under it, in the muted small
>     text, not after it.

#### EPIC-08 — chart colours

> The chart colours are tokens in `theme.css`: the eight Goal colours, in this order, are
> `#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`, `#6a4ce2`, `#ec4647`; the
> grid steps are `#cce3fd`, `#9dc8f7`, `#6aabf1`, `#2370cd`, `#0f4a96` (white text on the last
> two). Four of the Goal colours are below 3:1 on white, which is why the By goal grid and the
> chips always name the Goals.

## Existing code

Paths are under `apps/web/`; `F` = `src/features/reflections/`, `RV` = `F/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| `weeklyAttention` of `GET /reflections/weeks/{week}`, typed `WeekGoalDays[]`: Goals with time only, the planned ones first, then most minutes first | `src/lib/api/get-week-review.ts` | already read and checked; no new endpoint, BFF route, error or vector set |
| `current.goals` of the same read (`goalId`), `current: null` without a plan | same | the only place that says which Goals are in the Current Plan |
| `WeekContent` → `WeeklyAttentionSection` (server) → `WeeklyAttentionContent` (client) | `RV/week-content.tsx`, `weekly-attention-section.tsx`, `-content.tsx` | `WeekContent` holds the plan; the section gets only `goals` and `progress` today |
| `toWeekSeries`, `OWN_SERIES = 8`, `toAttentionSeries`, `toWeekChartView`, `repeatedNameIds` | `F/utils/week-chart.ts` | the cut into own series and Other goals; the labels; the names compared as in ADR-015 |
| `toGoalTable` (`position` = the colour), `GoalGrid` | `F/utils/goal-table.ts`, `RV/goal-grid.tsx` | By goal |
| `SERIES_COLORS` (eight, then Other goals), `OTHER_SERIES_KEY` | `F/constants.ts` | read by index in `week-chart-drawing.tsx` and `series-dot.tsx` |
| `--chart-1` … `--chart-8`, `--chart-other` and their `--color-*` | `src/styles/theme.css` | the palette to extend; used by this feature only |
| `WeekFilter`, `FilterChip`, `filterChipVariants` | `RV/week-filter.tsx`, `src/components/ui/filter-chip/`, `src/styles/filter-chip-variants.ts` | the chips: `max-w-full`, `rounded-full`, name in `min-w-0 wrap-anywhere`; used only here |
| `WeekDay` | `RV/week-day.tsx` | the card of a day (`w-48 sm:w-56`) and the accessible name of the day |
| `useWeekFilter` | `F/hooks/use-week-filter.ts` | view and switched-off keys; nothing to change |
| `ProgressTable` | `RV/progress-table.tsx` | the Project under a repeated name as `.data-table-meta block`; the model for "under" |
| `goalInProject` "{goal} ({project})", `otherGoals` "Other goals" / «Інші цілі» | `src/features/i18n/messages/{en,uk}.json` | no new string is needed by the recommended answers |
| `weekGoalDays`, `weekDays`, `weekReview`, `currentVersion` | `src/test/fixtures/week-review.ts` | `currentVersion()` plans `goal-1` and `goal-2` only |
| `openWeek({ goals, times, locale })` | `e2e/weekly-attention.browser-spec.ts` | a past week with any number of Goals; only Goal 0 is planned. More than ten planned Goals need a plan of their own through `pastWeekData` (`beforeMove`, `e2e/past-weeks.ts`) |

Traps for `SPECIFICATION` and `PLANNING`:

- **How many have a name.** n Goals with time, p of them in the Current Plan: all when n ≤ 11, else the first
  max(10, p) of the api's list. p counts only planned Goals **with time**. The web keeps the order and never sorts.
- **Always the Current Plan,** also while the pill Original is chosen: the section stands outside that choice.
- **Other goals has no fixed place any more.** Its grey is index 8 of `SERIES_COLORS` today; it can now stand
  after 10, 11 or more series. Drawing, dots and grid must know it by what it is, not by its index.
- **One label for every place.** `AttentionSeries.label` is one string, "Goal (Project)", used by the chip, the
  card, the grid and the day's accessible name. The chip needs the name and the Project apart.
- **Accessible name of a chip:** the full name and the Project, separated; two inline parts would run together.
- **Muted text on a hovered chip.** The chip turns to `--muted` on hover and `--pressed` on press, where
  `muted-foreground` is below 4.5:1 (§9a). The Project line has to switch to `foreground` there.
  `.data-table-meta` does so only inside a `group`, and it wraps (`wrap-anywhere`) instead of being cut.
- **A longer card.** The card of a day has a row per named Goal with time, at most nine today, then the total as
  its last line. The whole card scrolls inside when it is too tall (`overflow-y-auto`), and the focus stays on the
  day, so by the code no key scrolls it (not tried in a browser). See Q6.
- **A cut name has `scrollWidth > clientWidth`** by design, so two browser helpers fail on it (next table).

Existing tests the story makes wrong:

| File | What |
| --- | --- |
| `F/utils/week-chart.spec.ts` | 9 and 10 Goals "shows the ninth and further ones as one last series"; "names the Project when the other Goal is inside Other goals" (ten Goals, no Other goals any more) |
| `F/utils/goal-table.spec.ts` | "fits the scale again when Other goals is switched off" (nine Goals) |
| `RV/weekly-attention-section.spec.tsx` | "has nine entries for ten Goals", "has one row Other goals, last", the block "Other goals (US-08-05-web AC-4)"; the chip looked up as "Read (Home)", by the chosen chip name |
| `RV/week-review-gate.spec.tsx` | the filter tests that build Other goals from `...eight` and one more Goal |
| `src/styles/theme.spec.ts` | the list of chart tokens grows |
| `e2e/weekly-attention.browser-spec.ts` | `COLORS` (Other goals ninth); "gives each series its colour in the bar and in the legend"; "fits 320 px with 9 Goals" (`expectNothingCutOff` on the chips); "fits 320 px in both views and with a filter" (nine Goals with Other goals, `expectNothingWiderThanItsBox`) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Can Other goals hold a single Goal? | Yes: 12 Goals with time, 11 of them planned, leave one outside, and it is Other goals. Only its sum is shown, not its name | D77 (1); AC-3 |
| R2 | Does a planned Goal without time count or get a chip? | No; it is in Goal progress only | §5.3 Data; story Notes |
| R3 | Which Goals are named without a confirmed plan? | The first ten of the api's list, which orders them by minutes | D-08-13; AC-2 |
| R4 | Does a colour belong to a Goal for good? | It follows the Goal's place in the api's list, so no filter changes it. A page re-read that changes the order may | delivered (US-08-05-web); D-08-13 |
| R5 | What happens to a switched-off Goal that moves into or out of Other goals on a re-read? | As delivered: marks are kept by Goal ID, Other goals has its own; a Goal inside it follows the mark of Other goals and gets its own back when it leaves | `useWeekFilter` and its tests |
| R6 | A finalized week? | The same section and the same counting for both statuses | WR-AC-54 |
| R7 | Does Goal progress change? | No: every Goal by name, no colours of Goals, no chips | §5.3; dependency spec |
| R8 | Must every Goal colour reach 3:1 on the card? | Not required: four of the eight do not, and the chips and By goal always name the Goals. Colour is never the only sign | README, chart colours; PRD §13 |
| R9 | Where do new colours live? | As tokens in `theme.css` with their utility colour, listed in `theme.spec.ts`; no hex in a component | web-patterns §9, §9a |
| R10 | Do the axis, the bar widths and the grid steps change? | No | README, Weekly Attention |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Which three colours do the ninth, tenth and eleventh Goal get?
- **Why it matters:** AC-1 needs eleven; the palette has eight. They become tokens, and the README asks that they
  are checked for colour-vision deficiency.
- **Recommended:** Three dark ones after the eight, which do not move: 9 brown `#5c3b1e`, 10 navy `#123f8c`,
  11 burgundy `#8a1250`. The existing eight are bright, so lightness tells the new ones apart where hue does
  not. Measured for this packet (OKLab distance × 100, the smallest of normal vision and simulated full
  protanopia, deuteranopia and tritanopia): each new colour is at least 6.7 from every other colour and the
  grey, while the closest approved pair is at 3.6; neighbours in the stack (8–9, 9–10, 10–11, 11–grey) are at
  least 10.7 apart. On white they have 9:1 or more. How they look together is for you to judge.

### Q2 [design] — blocking

- **Question:** Which colour do the twelfth and further named Goals get, when more than ten Goals of the plan have
  time?
- **Why it matters:** A plan holds up to 100 Goals (BR-019) and each keeps its own entry (AC-3). D77 promises an
  own colour only up to 11 Goals; so many colours cannot be told apart.
- **Recommended:** The eleven colours start again from the first: the twelfth Goal is blue like the first. Two
  Goals of one colour are then eleven places apart in the stack, and the chips, the card of a day and By goal
  name them. The grey stays for Other goals alone. The other way, one shared colour for all of them, would draw
  neighbouring segments alike.

### Q3 [design] — blocking

- **Question:** Where does the Project of a repeated name stand in the card of a day and in By goal, and among which
  Goals is a name "repeated"?
- **Why it matters:** The owner spoke of the legend only (D-08-22 item 4); D-08-19 has "Goal (Project)" in the other
  places. And epic §5.3 counts repeats "among the Goals shown", D-08-19 "among the Goals of the week", which also
  counts a Goal inside Other goals.
- **Recommended:** The card and By goal keep "Read (Work)": names wrap there and nothing is cut, and the card, which
  can now have eleven rows and more, stays shorter. Repeats are counted among all Goals with time in the week, as
  delivered: a name then does not gain or lose its Project when a Goal is switched off or moves into Other goals.

### Q4 [design] — blocking

- **Question:** How wide may a chip get before its name is cut, and is a long Project name cut too?
- **Why it matters:** "When it does not fit" (AC-4) has no width. Today a chip may be as wide as the section: on a
  wide screen a 100-character name would fill most of a row and hardly ever be cut.
- **Recommended:** At most 240 px at every viewport, and never wider than the section, so that several chips share a
  row and the legend stays short. The Project line is cut on one line in the same way.

### Q5 [a11y] — blocking

- **Question:** How is the full name of a cut chip read?
- **Why it matters:** Two long names with the same beginning look alike in the legend, and since they are not equal,
  no Project tells them apart.
- **Recommended:** Nothing is added to the chip. A screen reader reads the full name from it. On the screen By goal
  shows it whole beside the same colour, the card of a day too, and Goal progress names every Goal with time in
  full, also one switched off. The other way is a tooltip with the full name on hover and keyboard focus; it does
  not help on a touch screen, where a tap switches the Goal off.

### Q6 [a11y] — blocking

- **Question:** When the card of a day is taller than the room it has, how does a keyboard user who sees the screen
  reach its last rows and the total?
- **Why it matters:** WR-AC-55 asks that the times and the total can be read with the keyboard. With eleven Goals
  and more the card overflows more often, and the total, its last line, is the first thing lost. By goal has no
  total of a day.
- **Recommended:** The day and the total stay in view and only the list of Goals scrolls; By goal is the way to the
  remaining rows by keyboard. The other way is to make the list scroll with the arrow keys while the card is open,
  at the price of a key rule of its own.

## Needs an ADR

None.

## Drift

- "Eight Goals" and "from the ninth on" still stand in BRD D76, D-08-13, D-08-19, the README item of 2026-12-25 and its
  chart colours, the module map row `reflections` (web) and the mockup. D77 (1), epic §5.3 and the corrections of
  2026-12-28 win.
- D-08-19 puts the Project after a repeated name everywhere; in the legend D-08-22 item 4 wins, the rest is Q3.
- At acceptance: the README chart colours and the module map row take the new numbers and colours.

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` with `reflection.js` (`weeklyAttention`):
  states **Weekly Attention — By day**, **By goal** and **goal filtered out**, for the section, the card of a day,
  the grid and a switched-off chip. It draws eight colours and names that wrap in a chip; the corrections of
  2026-12-28 win over both.
