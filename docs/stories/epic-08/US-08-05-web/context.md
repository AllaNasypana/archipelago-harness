---
artifact_type: context
story: US-08-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T16:01:09Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: c50304409d65 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
---

# US-08-05-web — Context

## Story in one line

Weekly Attention gets its second view, a table of Goals and days with the minutes of each cell, and
its legend becomes a filter that switches Goals off in this section only.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-041

> - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).

#### D76

> - **Decision:** D76 — The week page of Reflection shows **Weekly Attention** between the summary and the attention comparison, for a pending and for a finalized week: the time recorded in the week by day and Goal. A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered; at most eight Goals have their own colour, the rest are shown together as "Other goals". The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight. Affects FR-041, EPIC-08 (§5.3, WR-AC-54…57).

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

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

> - **Colours:** a Goal keeps its colour whatever is filtered. At most eight Goals have a colour of their own; further Goals are shown together as **Other goals**.

> - The chosen view and the filter are not kept in the URL.

> - A week with no recorded time does not show the section.

> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### WR-AC-54…57

> | WR-AC-54 | The week page of a past week with recorded time shows Weekly Attention between the summary and the attention comparison, for a Pending and for a Finalized week; a week with no recorded time does not show it. |
> | WR-AC-55 | By day shows one stacked bar per day of the week with a segment per Goal; the sum of a day's segments is the time of the Contributions dated that day, and the sum of all days is the Tracked Time of the week. The times of a day by Goal and their total can be read with the pointer and with the keyboard. |
> | WR-AC-56 | By goal shows the same minutes as a grid of Goals and days, each cell with its number; a day without time reads "–". |
> | WR-AC-57 | Switching a Goal off removes it from both views and changes nothing else on the page; the other Goals keep their colours; Select all shows every Goal again. More than eight Goals: the ninth and further ones are shown together as Other goals. |

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>    pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
> by whole weeks, on a local database only, never as an endpoint and never in the production build.
> `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-13

> - **Decision:** In the Weekly Attention of a past week the Goals of the Current Plan come first, in
>   plan order; the Goals outside it follow, most minutes in the week first, ties by Goal ID, as the
>   Dashboard's Unplanned Attention orders them. A week without a confirmed plan orders all its Goals
>   that way. The api gives the list in this order; the web keeps it, so the first eight Goals of the
>   list are the ones with a colour of their own.

#### D-08-19

> - **Decision:** In Weekly Attention a Goal whose name occurs more than once among the Goals of the
>   week shows the name of its Project after its own, wherever the Goal is named (the legend, the
>   tooltip of a day, and the chips and the By goal grid of US-08-05-web); every other Goal shows its
>   name alone. The ninth and further Goals are one item Other goals / «Інші цілі» in every place too:
>   one segment, one legend entry, one tooltip row with their sum, in the grey `#868e96`, a chart
>   token of its own.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

#### Locale tags

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.
>   _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_

#### Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Server and client

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_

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
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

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
>   filtered; from the ninth Goal on, one grey "Other goals". The grid is blue, not the brand
>   orange, which is a Goal colour. The view is not kept in the URL; the section is not drawn
>   for a week with no recorded time.

#### EPIC-08 — chart colours

> The chart colours are not theme tokens yet: the eight Goal colours, in this order, are
> `#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`, `#6a4ce2`, `#ec4647`; the
> grid steps are `#cce3fd`, `#9dc8f7`, `#6aabf1`, `#2370cd`, `#0f4a96` (white text on the last
> two). Four of the Goal colours are below 3:1 on white, which is why the By goal grid and the
> chips always name the Goals. The story that builds the chart adds them to `theme.css`.

## Existing code

Paths are under `apps/web/`; `RV` = `src/features/reflections/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| `weeklyAttention` of `GET /reflections/weeks/{week}`, typed `WeekGoalDays[]` (Goal fields and 7 × `{ date, minutes }`) | `src/lib/api/get-week-review.ts` | already read and checked; no new endpoint, BFF route, error or vector set |
| `WeeklyAttentionSection` (server) | `RV/weekly-attention-section.tsx` | the section to extend: title, description, `WeekChart`, `WeekLegend` |
| `toWeekChartView`, `toWeekSeries`, `axisHours` | `src/features/reflections/utils/week-chart.ts` | series, labels, totals, ticks and names of the days; see the traps below |
| `WeekChart`, `WeekChartDrawing`, `WeekDay`, `useOpenDay` | `RV/`, `src/features/reflections/hooks/` | the By day view; its behaviour stays |
| `WeekLegend`, the list named "Goals" | `RV/week-legend.tsx` | the chips replace it (§5.3: a chip "is the legend") |
| `SeriesDot`, `SERIES_COLORS` | `RV/series-dot.tsx`, `src/features/reflections/constants.ts` | the colour mark of a chip and of a row; index 8 is Other goals |
| `--chart-step-1` … `5` and their `--color-*` | `src/styles/theme.css`; values asserted in `theme.spec.ts` | the grid steps; nothing uses them yet and their text pairs are not asserted |
| `PillButton`, `role="group"` in `.section-heading-row` | `src/components/ui/pill-button/`, `comparison-section/` | By day / By goal |
| `useComparedVersion` | `src/hooks/` | the model of a choice held as page state |
| `Button` (`ghost`, `sm`, `keepFocus`) | `src/components/ui/button/` | Select all |
| `.hint-line`, `.line-icon`, `.data-table*`, `.numeric` | `src/styles/components.css` | the hint, the table |
| `GoalProgressSection` | `RV/goal-progress-section.tsx` | a table named by its section heading, with `th scope="row"` |
| Plan form: a native table whose parts change display below 400 px, each with its explicit role | `src/features/focus/components/plan-form/` | the model for Q1 |
| `formatInteger`, `formatDuration`, `formatWeekdayShort`, `formatWeekdayLong` | `src/features/i18n` | cells, scale, headers |
| `contributions.list.columns.goal` ("Goal" / "Ціль") | `messages/{en,uk}.json` | the header of the first column |
| `pastWeekData`, `addTime`, `openWeek` | `e2e/past-weeks.ts`, `e2e/weekly-attention.browser-spec.ts` | weeks with several Goals and days |

Traps for `SPECIFICATION` and `PLANNING`:

- **The index is the colour.** `SERIES_COLORS`, `SeriesDot`, `rows[].series` and the drawing take the
  position in the array as the colour. Removing a series shifts the colours after it, so each
  series has to keep its first position.
- **The chart is formatted on the server.** A filter changes the axis, the totals and the names of the
  days in the browser. ADR-020 (Server and client) allows the same functions there.
- **Every button of the section counts as a day in the tests.** The pills, Select all and the chips
  break: `days()` in `e2e/weekly-attention.browser-spec.ts`; `tabThroughDays` in
  `e2e/reflection-week.browser-spec.ts` (both keyboard-path tests, which also gain stops); the days
  helper in `RV/weekly-attention-section.spec.tsx`; `week-review-gate.spec.tsx` near line 482. The checks of
  the list "Goals" (`weekly-attention.browser-spec.ts`, three tests; `weekly-attention-section.spec.tsx`) lose
  their element.
- **Re-reads.** `PageRereadListener` refreshes the page in place, so client state outlives a change of
  the list and its order (Q3).

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What stands in a cell? | The number of minutes ("135"), not a duration. Assistive technology gets the day and the duration ("Monday: 2 h 15 min"; "0 min" where "–" is drawn). A number of four digits is grouped ("1,440") | §5.3, WR-AC-56; `reflection.js` (`cell`); ADR-020 Numbers |
| R2 | Which step has a cell? | Five equal steps of the largest cell shown: step `min(5, floor(minutes / largest × 5) + 1)`. Under the grid a scale runs from "0 min" to the largest cell | `reflection.js` (`heat`); note of By goal |
| R3 | What does the filter do to By day? | The axis is fitted again; the total, the card and the name of a day count only the Goals shown | `reflection.js` (`totals`, `tip`); note of "goal filtered out" |
| R4 | Can every Goal be switched off? | Yes. In place of the chart or the grid: "No goal is selected." / "Не вибрано жодної цілі."; the chips and Select all stay | `reflection.js` (`hint-line`), in its code but in no drawn state |
| R5 | The look of a chip | On: border, colour dot, name. Off: dashed border, name struck through, an empty dot. State by `aria-pressed`. It is a new look, not `pillVariants`, so it gets one home (§9, §9a) | mockup, "goal filtered out" |
| R6 | Where are the controls? | By day / By goal beside the title; under either view a line with "Goals shown" and Select all, then the chips. Tab follows that order | mockup; NFR-005 |
| R7 | Select all disables itself when pressed: where is the focus? | It stays: `Button keepFocus` (`aria-disabled`), so Select all is a Tab stop also while disabled | §9a, Disabled |
| R8 | The name of the table | The heading of the section (`aria-labelledby`), no new string; the mockup's own "Minutes recorded by goal and day" is not used | §9a, D-03-08; Foundations → Tables |
| R9 | Is a repeated name judged among the Goals shown? | No, among all Goals of the week: a label does not change with the filter | D-08-19 |
| R10 | Order of rows and chips; exactly nine Goals | The order of the api. The ninth alone is already Other goals | D-08-13; WR-AC-57 |
| R11 | What is Other goals in the grid and the chips? | One row and one chip, last, with the name "Other goals" / "Інші цілі" and the grey dot; its cells are the sums per day; the chip switches them all | AC-4; D-08-19. Only the tint is open: Q2 |
| R12 | Are the view and the filter URL state (web-patterns §4)? | No: component state, as the compared version. Each starts at By day with every Goal | §5.3; AC-5; §9 (`PillButton`) |
| R13 | A total row or column, links or badges in the grid? | None: not in the mockup | `reflection.js` |
| R14 | Contrast of "–" and of a switched-off chip under the pointer | `muted-foreground` on `--muted` is 4.39:1, below 4.5:1. The rule wins over the mockup: `foreground` text on that surface. The step pairs of the README pass: 7.4:1 or more dark on 1–3, 4.9:1 and 8.6:1 white on 4 and 5 | §9a, Contrast |

Texts the mockup gives: group "View" / "Вигляд"; "By day" / "За днями"; "By goal" / "За цілями";
"Goals shown" / "Показані цілі"; "Select all" / "Вибрати всі"; the line of By goal "The minutes recorded
on each goal on each day of the week." / "Хвилини, записані на кожну ціль у кожен день тижня."

## Questions for the human

### Q1 [design] — blocking

- **Question:** How is the By goal table built below 640 px, where the mockup puts the name of a Goal
  above its seven cells?
- **Why it matters:** The approved mockup draws it with `div` roles. Foundations → Tables asks for a
  native table whose parts keep their table display, and names the Plan form as the one exception. Both
  cannot hold. The width is also tight: at 320 px a cell is about 30 px wide, and four digits ("1,440")
  at the mockup's text size need more. Such a cell is possible, in Other goals too (BR-012: up to 1440 per
  entry, several entries a day).
- **Recommended:** A native table that keeps its display from 640 px and stacks below it as the mockup
  draws, each part with its explicit table role, as the Plan form does: a second, named exception, to be
  written into the README at acceptance. Below 640 px the numbers are smaller, so that four digits fit.
  The alternative without an exception is the name above the cells at every width, which leaves the
  mockup from 640 px on.

### Q2 [design] — blocking

- **Question:** Do the cells of Other goals take the blue steps like the cells of a Goal, and does its
  largest cell set the top of the scale?
- **Why it matters:** The mockup does not draw this row. It holds the sum of several Goals, so it can be
  the largest number and make the cells of the single Goals lighter.
- **Recommended:** Yes to both. One rule for the whole grid: the same number has the same step
  everywhere. When Other goals is switched off, the scale fits the Goals that stay (R2).

### Q3 [states]

- **Question:** The page re-reads itself when its data change elsewhere. Does the filter stay then?
- **Why it matters:** The order of the Goals can change, a Goal can appear, and a Goal can move into or
  out of Other goals. The epic fixes only a reload of the page (AC-5).
- **Recommended:** The view and the filter stay. A switched-off Goal stays off wherever it moves in the
  order, a new Goal is shown, and Other goals keeps its own state, whichever Goals are in it.

## Needs an ADR

None.

## Drift

- `docs/design/README.md` → EPIC-08, "The chart colours are not theme tokens yet": US-08-04-web added
  them to `theme.css`, with the grid steps and the grey of Other goals.
- Epic §5.3, "under the pointer or the keyboard focus": in US-08-04-web the owner made it Enter, Space or
  a tap; focus alone opens no card (its spec, AC-2). By day keeps that.
- The mockup's bars are 28 px wide from `sm`; the README and the code have 24 px, and 40 px from 960 px.

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` with `reflection.js`
  (`weeklyAttention`): **Weekly Attention — By goal** (pills, grid, scale, chips), **Weekly Attention —
  goal filtered out** (By day with one chip off, Select all enabled), **Weekly Attention — By day** (every
  chip on, Select all disabled).
