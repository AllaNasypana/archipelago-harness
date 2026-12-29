---
artifact_type: specification
story: US-08-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-27T15:31:25Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-27T14:13:44Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-27T15:27:51Z, from: HUMAN_ACCEPTANCE, comment: "bars 40 px wide from 960 px, 24 px below" }
  - { at: 2026-12-27T15:30:58Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-04-web — Show the recorded time of a past week by day

## Summary

The week page of Reflection gains the section Weekly Attention: a stacked bar per day of the week with
a segment per Goal, a legend, and the times of a day on demand, with the pointer, by tap and by
keyboard. It draws `weeklyAttention`, which the page's one read already carries. The story adds
Recharts and the chart colours to `apps/web`.

Terms: **series** = one Goal with its own colour, or Other goals. **Day** = one of the seven controls
over the plot. **Card** = the panel with the times of a day.

## Feedback addressed

| Finding (SPEC_REVIEW) | Change |
| --- | --- |
| F8 | Tests, row "AC-1: bar width": a page opened at 960 px shows 40 px, and one opened at 959 px shows 24 px, each before any resize; the steps 959 → 960 → 959 px on the open page stay. AC-1 and the design are unchanged |

## Acceptance criteria

- **AC-1** Given a past week with recorded time, pending or finalized, with or without a plan, when its
  page is shown, then the section Weekly Attention stands between the summary cards and the Attention
  Comparison (or the block that replaces it without a plan). It has one stacked bar per day, Monday to
  Sunday, with a segment for each series with time that day, in the order of the api from the bottom
  up, over an axis in whole hours. The segments of a day add up to its total. The bars are
  24 px wide in a viewport below 960 px and 40 px wide from 960 px on. Choosing Original or Current
  changes nothing in the section. A week whose `weeklyAttention` is `[]` has no such section.
  _(FR-041; WR-AC-54, 55; D76; D-08-13; R1, R2, R5)_
- **AC-2** Given the section, then each of the seven days is a Tab stop, in the order of the week,
  whose name says the day, its total and the time of each series with time that day. The card with the
  same times and the total is shown while the day is under the pointer, or once it is opened with
  Enter, Space or a tap; Escape, a second press or tap, or a tap elsewhere closes it, and Escape leaves
  the focus on the day. Focus alone opens nothing. A day without time is a stop too: its name and card
  have the day and the total "0 min" only. _(WR-AC-55; NFR-005; C1; A1, A2; R6, R7)_
- **AC-3** Given up to eight Goals with time, then each has the colour of its position in the approved
  order and a legend entry with its name. Given nine or more, then the ninth and further ones are one
  series Other goals, last and grey: one segment per day, one legend entry, one row of the card with
  their sum, one item of the day's name. A Goal whose name repeats among all Goals of the week is named
  with its Project in the legend, the card and the day's name; any other Goal by its name alone.
  _(WR-AC-57; NFR-005; PRD §13; D-08-19; C2; R3)_
- **AC-4** Given a 320 px viewport, in `en` and in `uk`, then the seven bars, their weekdays, the axis
  labels (each on one line), the legend and an open card are inside the viewport and readable, and the
  page has no horizontal scroll. _(NFR-006; BR-032)_
- **AC-5** Given an answer whose `weeklyAttention` is missing or malformed, then the page shows its Load
  error, not a week without the section. _(epic §10.1; D-08-11; R13)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The view By goal, the By day / By goal pills, Goals shown, the filter chips, Select all; the use of the grid colours (WR-AC-56, rest of WR-AC-57) | US-08-05-web. The legend here is a list, not controls (R4) |
| Opening a day by focus alone, as epic §5.3 words it ("under the pointer or the keyboard focus") | refined by the owner in C1: Enter or Space opens the day. WR-AC-55 is met: the name of the focused day already has every time |
| Arrow keys between the days; a row per Goal beyond the eighth | clarification, Out of scope |
| Names and states kept for a finalized week (D-08-02) | US-08-10-api; the web shows what the read gives (R10) |
| The version a confirmation is checked against (D-08-05) | US-08-09-api and its web story |
| State badges and links of a Goal in this section | not in the mockup; the comparison and Goal Progress have them |
| The pass in real Safari (D-08-01 item 4) | US-08-01-ops |

## Design — web

### Route and data

`/[locale]/reflection?week=<Monday>`, unchanged. No new BFF route, request, endpoint or error code: the
section draws the answer `WeekReviewGate` already reads (D-08-11).

`src/lib/api/get-week-review.ts`: `WeekReview` gains `weeklyAttention: WeekGoalDays[]`, where
`WeekGoalDays = GoalFields & { days: { date: string; minutes: number }[] }`.

- An item passes when `toGoalFields` accepts it and `days` has exactly seven entries, each with a
  `YYYY-MM-DD` `date` (`isDateShape`) and a `minutes` that `isCount` accepts. One bad item, or a
  `weeklyAttention` that is no array, fails the whole read (`unexpectedFailure`), as `progress` does.
- The mapper keeps the order and compares no sum with `trackedMinutes`.

### Components

| Part | Role |
| --- | --- |
| `WeekContent` (existing, server) | builds the section once, when `weeklyAttention` is not empty. Without a plan it stands between `SummaryCards` and `NoPlanComparison`; with one it goes to `WeekSections` |
| `WeekSections` (existing, client) | takes the section as a `ReactNode` and renders it between `shown.summary` and `ComparisonSection`. The same node for both versions, so it neither changes nor remounts |
| Weekly Attention section (new, server) | `section.card.section-card` named by its `h2.section-title` (its id in `constants.ts`), the description line, the chart, the legend |
| Chart (new, client) | the Recharts drawing and the seven days over one plot |
| Day (new, client) | one button with its card |
| Legend (new) | `ul` named "Goals" / "Цілі", no visible heading (C2); per series a decorative colour dot and the name |
| `WeekReviewFallback` (existing) | `SummarySkeleton sections={3}` |

New files sit flat in `components/reflection-view/` (§8: one owner); state in a hook, calculations in
`utils/`. Names are for `PLANNING`.

### Pure functions

| Function | Rule |
| --- | --- |
| Series | Goals 1 to 8 of the list keep their place and take colours 1 to 8. The rest, also a single ninth, are one series Other goals whose minutes per day are their sum. Never sorted by the web |
| Goal label | the name, or `{goal} ({project})` when another Goal of the whole list, also one inside Other goals, has an equal name. Equal as BR-008 and BR-007 (D29) compare names: `toLowerCase()`, then the apostrophe variants of ADR-015 (`’`, `ʼ`, `‘`, `` ` ``) read as `'`; the api already gives the stored form. For display only: it chooses a label. It is not the uniqueness key and decides no duplicate, which ADR-015 leaves to the api; the compared form is never shown or sent |
| Day | `date` of the api, the total, and the series with minutes above 0 in series order (Other goals last) |
| Axis | `hours = max(1, ceil(longest day / 60))`, `step = ceil(hours / 4)`, `top = ceil(hours / step) · step`, labels from 0 to `top` by `step` |

Axis vectors, longest day in minutes → labels in hours: 1 → 0, 1; 60 → 0, 1; 61 → 0, 1, 2;
240 → 0, 1, 2, 3, 4; 241 → 0, 2, 4, 6; 540 → 0, 3, 6, 9; 1440 → 0, 6, 12, 18, 24.

The web adds minutes only; it computes no share, date or week (R9, ADR-014).

### The drawing

| Topic | Decision |
| --- | --- |
| Dependencies | `recharts` `3.11.3` and its peer `react-is` `19.3.0` (the version of `react`), both pinned exactly |
| Size | the width of the card; a plot 208 px high with the weekdays under it. The height is reserved in the markup: Recharts draws no SVG on the server, so the drawing appears after hydration without moving the page |
| Axis | labels `formatDuration(hour · 60)` ("2 h" / "2 год"), the zero as `formatInteger(0)` ("0") as in the mockup; horizontal grid lines in `--border`, the zero line in `--input`. The axis is 48 px wide (mockup 44), to give "24 год" one line |
| Weekdays | `formatWeekdayShort` of the api's `date`, all seven always shown |
| Bars | 24 px wide in a viewport below 960 px, 40 px from 960 px on (owner, at acceptance; the mockup's 28 px from `sm` is not taken). The width follows the viewport when it changes on the open page. It is the only size of the chart that changes there: plot height, axis, days, gap and card stay; a 2 px gap between segments; every segment with time shows at least 2 px of its colour besides the gap, so 1 minute is seen on a 24 h axis; no segment for a series without time that day |
| Motion | none: `isAnimationActive={false}` (§9a, R8). The default draws no bar at first |
| Accessibility | `accessibilityLayer={false}` and `aria-hidden` on the drawing. The default makes the SVG a Tab stop with `role="application"` |
| Recharts parts not used | its Tooltip and Legend: the days and the legend are HTML |

Checked against 3.11.3 in `jsdom` and on the server: a chart with a fixed size draws its bars in
`jsdom`, one in `ResponsiveContainer` draws nothing there, with or without `initialDimension`. A fixed
`minPointSize` also draws a sliver for `0` and for a missing value, and its function form gets the
cumulative value of the stack, so the minutes of the cell are looked up by the index.

### The day control and its card

- Seven `<button type="button">` in one row over the plot, equal in width and as high as the plot, so
  each covers its bar. They lie behind the drawing, which takes no pointer events: the hover and
  pressed surfaces show behind the bars. States from `Button variant="ghost"` with `focus-ring` (§9a).
- Target size at 320 px: 320 − 32 (page) − 2 (border) − 48 (card padding) − 48 (axis) = 190 px, 27 px per
  day (WCAG 2.5.8 asks for 24).
- The card uses the Radix parts of `components/ui/tooltip`, controlled, without an opening delay. They
  give Escape also when the pointer opened the card, a press elsewhere, and a card the pointer can move
  onto (WCAG 1.4.13). Leaving the day with Tab closes its card.
- One state for the chart: the open day, or none. The last opened day wins, also when the pointer rests
  on one day and Enter opens another; a close request of a day counts only while that day is the open
  one. Radix alone does not give this: a press that sets a controlled `open` sends no open event.
- `useTapTooltip` as it is does not fit: it opens on focus, and then Enter would close. The day needs
  the same press handling without the opening on focus; `PLANNING` decides how to share it.
- A press on a day whose card the pointer has opened closes it (the second press of C1).
- Look: `popoverSurface` instead of the dark tooltip, 12 rem wide (14 rem from `sm`), never higher than
  the space available (it scrolls then). It opens above the day and is moved to stay in the viewport;
  the mockup's place beside the day does not fit 320 px.
- Content: `formatWeekdayLong` as its first line; a row per series with time that day (decorative dot,
  label with `wrap-anywhere`, `formatDuration`); a rule; Total with the day's total.
- The name of the day does not change with its card and already has every time, so nothing depends on the
  card being announced.

### Accessible name of a day

`{day}: {total}. {goals}`, and `{day}: {total}` without time. `goals` is `formatList` of
`{goal}: {time}` in the order of the card, with the labels of Pure functions.

| | `en` | `uk` |
| --- | --- | --- |
| Two series | "Wednesday: 3 h. Read books: 2 h and Ship the app: 1 h" | "середа: 3 год. Read books: 2 год і Ship the app: 1 год" |
| Repeated name, Other goals | "Friday: 1 h 30 min. Read (Work): 1 h and Other goals: 30 min" | "пʼятниця: 1 год 30 хв. Read (Work): 1 год і Інші цілі: 30 хв" |
| No time | "Sunday: 0 min" | "неділя: 0 хв" |

The weekday is the formatter's text as it is; tests take it from `formatWeekdayLong`. The server section
formats every text (weekdays, durations, labels, names of the days, axis labels) and passes it to the
chart, so the browser formats nothing again (ADR-020, Server and client).

### Colours

New tokens in `theme.css`, in `:root` and in `@theme inline` as `--color-*`:

| Token | Value |
| --- | --- |
| `--chart-1` … `--chart-8` | `#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`, `#6a4ce2`, `#ec4647` |
| `--chart-other` | `#868e96` (its own token, not `--input`; D-08-19) |
| `--chart-step-1` … `--chart-step-5` | `#cce3fd`, `#9dc8f7`, `#6aabf1`, `#2370cd`, `#0f4a96`; used by US-08-05-web (R12) |

- Segments take `var(--chart-n)` of `:root`; the dots take `bg-chart-n` from a map of full class names
  (Tailwind does not see a name put together at run time). No hex, no `style={{}}` (§9).
- Four Goal colours are below 3:1 on white (README). No information rests on them alone: the legend, the
  card and the name of a day always name the Goals. Only `--chart-other` is asserted to reach 3:1.

### UI states

| State | What is shown |
| --- | --- |
| Time, with a plan (one or two versions) | cards, Weekly Attention, comparison, Goal Progress |
| Time, without a plan | cards, Weekly Attention, the no-plan block, Goal Progress |
| No time, with or without a plan | no section, the page as before the story |
| A day under the pointer or opened | its card; the others closed |
| Nine or more Goals | eight Goals and Other goals |
| Loading, Load error | those of the page (R13); three section skeletons |

### Strings

New keys under `reflections.week.weeklyAttention`, in both files:

| Key | `en` | `uk` |
| --- | --- | --- |
| `title` | Weekly Attention | Увага за тиждень |
| `description` | The time recorded on each day of the week, by goal. | Час, записаний у кожен день тижня, за цілями. |
| `otherGoals` | Other goals | Інші цілі |
| `goalInProject` | {goal} ({project}) | {goal} ({project}) |
| `goalTime` | {goal}: {time} | {goal}: {time} |
| `dayName` | {day}: {total}. {goals} | {day}: {total}. {goals} |
| `emptyDayName` | {day}: {total} | {day}: {total} |

Reused: `focus.plan.total` ("Total" / "Усього") and `goals.list.heading` ("Goals" / "Цілі").

### Accessibility

Keyboard path of a week with a plan of two versions: back link → Monday … Sunday (seven stops) → the
version pills → the comparison as today. Without a plan: back link → seven days → the link of the
no-plan block. On a day, Enter or Space opens the card and the focus stays; the same key or Escape
closes it and the focus stays; Tab closes it and goes to the next day.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: section and place | component (`WeekReviewGate`) | with a plan, without a plan, pending and finalized: the region "Weekly Attention" follows the cards and precedes the comparison or the no-plan block; `[]` gives no such region, with a plan and without |
| AC-1: versions | component | choosing Original leaves the names of the days and the legend as they were |
| AC-1: axis | unit | the axis vectors above |
| AC-1: segments | browser | for a week with time of two Goals on one day and of one on another: the number of segments of each day, their colours and order from the bottom, none on the other days, and heights in the proportion of the minutes within 3 px, with segments well above the minimum; a segment of 1 minute beside a long one is visible |
| AC-1: bar width | browser | a page opened in a viewport of 960 px has every segment 40 px wide before any resize. A page opened at 959 px has them 24 px wide before any resize, 40 px once resized to 960 px, and 24 px again back at 959 px. All within 0.5 px; at both widths each segment lies inside its day |
| AC-1: drawing appears | browser | the legend and the heading of the Attention Comparison have the same place on the page before the drawing is there (the script files of the page held back) and after it |
| AC-2: names | component, `en` and `uk` | seven buttons in the order Monday to Sunday with the exact names, a day without time included |
| AC-2: card | component | Enter and Space on the focused day each open the card with the day, its rows in order and the total, and the same key closes it; a touch press opens it and a second one closes it; a mouse press closes a card that hover opened; Escape and a press elsewhere close it; Tab from a day with its card open focuses the next day and leaves no card shown; focus alone opens none; with the pointer on one day, Enter on another leaves only the second card open; the card of a day without time has only the day and the total |
| AC-2: pointer | browser | hover shows the card, it stays while the pointer moves onto it, Escape closes it with the pointer still there |
| AC-2: keyboard | browser, three engines | the path of Accessibility: where the focus is after each Tab, Enter, Space and Escape, and that the drawing is no stop |
| AC-2: tap | browser (touch) | a tap opens the card, a second tap closes it, a tap elsewhere closes it |
| AC-3: series | unit | 1, 8, 9 and 10 Goals: the order kept, colour by position, the ninth alone already Other goals, its minutes per day the sum of the rest |
| AC-3: labels | unit | a repeated name gets the Project on each of its Goals, also when they differ only by case, when they differ only by the apostrophe ("Здоров'я" and "Здоров’я"), and when the other one is inside Other goals; a single name does not |
| AC-3: legend and card | component | with ten Goals the list "Goals" has nine entries, the last Other goals; a card has one row Other goals, last, with the sum; a repeated name shows its Project in the legend, the card and the day's name |
| AC-3: colours | unit (`theme.spec.ts`) | the 14 tokens have the values above and their `--color-*` names; `--chart-other` on `--card` reaches 3:1 |
| AC-4 | browser, 320 px, `en` and `uk` | no horizontal page scroll with two Goals, with nine Goals and a long unbroken name, and with the card of Monday and of Sunday open; one day has 1440 minutes, so the labels go from "0", without a unit, to "24 h" / "24 год"; the card is inside the viewport; every weekday and axis label is inside the section, each axis label on one line |
| AC-4: the other UI states | browser, existing | `no-horizontal-scroll.browser-spec.ts`: "Reflection week of two versions", "… without a plan with time" and "… without time", "… without actual data", "… loading", each at 320 px in both languages; the first two now show the section. The Load error of the page is not changed by the story |
| AC-5 | unit (`getWeekReview`) | `unexpected` for `weeklyAttention` missing or no array, an item without a Goal field, six or eight days, a `date` of another shape, `minutes` negative, fractional or a string; a good answer keeps the order and only the fields of the type. That `unexpected` becomes the Load error is covered by `week-review-gate.spec.tsx`, "WeekReviewGate load error (AC-6)" |
| Loading | component | the week fallback has three section skeletons |
| Strings | unit, existing | `messages.spec.ts` fails on a key of one file only |

## Open points

- For `PLANNING`: how the drawing learns the viewport width. `barSize` of Recharts is a number, not a
  class, and `apps/web` has no media-query hook or 960 px breakpoint yet; `jsdom` has no
  `matchMedia`. The server draws no bar, so the width needs no value in its markup.
- At 960 px a day is about 80 px wide (the content column is 288 px narrower than the viewport, README →
  Mobile; then 50 px of card and 48 px of axis), so a 40 px bar fits its day.
- Existing checks that change with the story: in `e2e/reflection-week.browser-spec.ts` "opens a past week
  and compares its versions with the keyboard" and "reaches the contributions of a week without a plan by
  keyboard" gain seven stops (A1); the `weekReview` fixture and the bodies of `get-week-review.spec.ts`
  gain `weeklyAttention`.
- The browser data (`pastWeekData`) has 90 minutes on one day. More Goals and Projects are made in
  `beforeMove` through the application (D-08-04). A day still ahead takes no time, so time on several days
  is added after the move, when all seven are past (as "shows a Contribution added later and keeps the
  Original chosen" does); the check then does not depend on the weekday it runs on.
- Recharts wraps axis text by the measured width, which `jsdom` cannot show; the 320 px check covers it.
- A segment raised to the 2 px minimum pushes up the ones above it, so a day with many tiny segments may
  pass its true height by a few pixels; the name and the card have the exact times.
- For `PLANNING`: a card taller than the free space cannot be scrolled from the keyboard (F5), and Radix
  sets `aria-describedby` on the day while its card is open, so its times may be read twice (F6).
- At acceptance: the `reflections` row of the module map; epic §5.3 "or the keyboard focus" may be aligned
  with C1 by the owner.
