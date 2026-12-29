---
artifact_type: context
story: US-08-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T14:01:19Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: docs/architecture/module-map.md, commit: 88e14cb28bc2 }
---

# US-08-04-web — Context

## Story in one line

The week page of Reflection gains the section Weekly Attention, By day: a Recharts stacked bar per
day of the recorded time by Goal, with the times of a day on demand and a legend, drawn from
`weeklyAttention`, which the page's one api read already carries.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-041

> - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).

#### D76

> - **Decision:** D76 — The week page of Reflection shows **Weekly Attention** between the summary and the attention comparison, for a pending and for a finalized week: the time recorded in the week by day and Goal. A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered; at most eight Goals have their own colour, the rest are shown together as "Other goals". The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight. Affects FR-041, EPIC-08 (§5.3, WR-AC-54…57).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### BR-008 (Goal names)

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (the date in the timezone of the current week, BR-013; D47) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/product/Archipelago_PRD_v1.2.md

#### §13 Charts

> | Charts | Legends and labels; distinguish series by more than color. |

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §5.3 Weekly Attention

> A section of the week page between the summary and the attention comparison, for a Pending and for a Finalized week. It shows how the recorded time of the week fell on its days.
>
> - **Data:** the minutes of the week's Contributions by Goal and by day. A day is the date of the Contribution (ADR-006), Monday to Sunday of the week; the Goals are those with recorded time in the week, in the order of the Current Plan and then the Goals outside it.
> - **By day** (the view the page opens with): one stacked bar per day, one segment per Goal, the axis in hours. The times of a day by Goal and their total are shown for the day under the pointer or the keyboard focus.
> - **By goal:** a grid of Goals and days with the minutes of each cell, also shown as a step of one hue; a day without time reads "–". It is the table view of the same data, so nothing is told by colour alone.
> - **Filter:** a chip per Goal is the legend and switches the Goal on or off in this section only; **Select all** shows every Goal again. The summary, the attention comparison and the Progress Review always count every Goal.
> - **Colours:** a Goal keeps its colour whatever is filtered. At most eight Goals have a colour of their own; further Goals are shown together as **Other goals**.
> - The chosen view and the filter are not kept in the URL.
> - A week with no recorded time does not show the section.
> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### WR-AC-54, 55, 57

> | WR-AC-54 | The week page of a past week with recorded time shows Weekly Attention between the summary and the attention comparison, for a Pending and for a Finalized week; a week with no recorded time does not show it. |
> | WR-AC-55 | By day shows one stacked bar per day of the week with a segment per Goal; the sum of a day's segments is the time of the Contributions dated that day, and the sum of all days is the Tracked Time of the week. The times of a day by Goal and their total can be read with the pointer and with the keyboard. |

> | WR-AC-57 | Switching a Goal off removes it from both views and changes nothing else on the page; the other Goals keep their colours; Select all shows every Goal again. More than eight Goals: the ninth and further ones are shown together as Other goals. |

#### §10.1

> - Do not fabricate analytics: use actual saved data, or clearly show unavailable/empty states.

#### §12 Weekly Attention

> - **Weekly Attention (§5.3)** needs the minutes of a week by Goal and by day, which no read returns yet: the story that builds it adds that read through the `contributions` contract. The web draws it with **Recharts**, a new dependency of `apps/web` approved by the owner on 2026-12-25 (the version is pinned by the story that adds it); the colours and the mark rules are in the design README → EPIC-08.

#### Mobile gate

> Responsive web, no native app. Reflection (review, answers, Finalize) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>    pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
>   Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
>   approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
>   were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
>   (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
>   Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
>   US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
>   US-08-10-api then shrinks to tests.

#### D-08-04

> - **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
>   weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
>   starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
>   update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4). The runbook
>   uses it for past weeks, where earlier passes made their data through the application only
>   (US-07-01-ops AC-4) or by the owner's own SQL; the data are still made through the application
>   first and only then moved. The owner approves that departure with this decision.

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
>   new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
>   epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
>   carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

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

### docs/design/README.md

#### EPIC-08 — One page, no tabs

> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
>   Attention, Attention Comparison, Goal Progress, Your Reflection, the finalization. The boards' tabs (Plan &
>   Results / Reflection / Summary) and the History tab (A7) are not drawn.

#### EPIC-08 — Weekly Attention

> - **Weekly Attention** (BRD D76, EPIC-08 §5.3, WR-AC-54…57; owner, 2026-12-25). A section between the cards and the Attention Comparison with two views of the time recorded
>   in the week by day and Goal: **By day**, a stacked bar per day with a segment per Goal and a
>   tooltip with the day's times; **By goal**, a grid of Goals and days with the minutes of each
>   cell, also as a step of one hue. The chips under it are the legend and a filter of this
>   section only, with Select all. Drawn in the product with Recharts. Eight Goal colours in a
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

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-006-date-time-handling.md

#### Calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-014-weeks-module.md

#### Web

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

#### Named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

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

## Existing code

Paths are under `apps/web/` unless they start with `packages/`.

| What | Where | Use |
| --- | --- | --- |
| `weeklyAttention` of `GET /reflections/weeks/{week}`: `{ goalId, name, completed, archived, project, days: 7 × { date, minutes } }[]`, `[]` without time | US-08-04-api spec; `WeekReviewGoalDaysResponseDto`, `WeekReviewDayResponseDto` in `packages/api-client/src/generated/types.gen.ts` | consume; no new endpoint, error, vector set or BFF route |
| `getWeekReview`, `toWeekReview`, `WeekReview` | `src/lib/api/get-week-review.ts` | extend: the mapper drops `weeklyAttention` today; a missing or malformed part fails the whole read (Load error), as `progress` does |
| `toGoalFields`, `isCount` | `src/lib/api/version-attention.ts`, `body-checks.ts` | reuse for the item and its minutes |
| `WeekContent` | `src/features/reflections/components/reflection-view/week-content.tsx` | place the section here; Server Component, synchronous. Without a plan it goes between `SummaryCards` and `NoPlanComparison` |
| `WeekSections` (client) | same folder, `week-sections.tsx` | renders the cards **and** the comparison of the chosen version as one block: the section needs a slot between them and must not depend on Original / Current |
| `WeekReviewFallback` → `SummarySkeleton sections={2}` | `components/week-review-fallback/` | the loaded page now has one more section; the mockup's skeleton has three |
| `GoalProgressSection`, `GOAL_PROGRESS_TITLE_ID` | same folder; `src/features/reflections/constants.ts` | the model of a section: `card section-card`, `h2.section-title`, `aria-labelledby` |
| `formatDuration`, `formatWeekdayShort`, `formatWeekdayLong`, `formatMessage` | `src/features/i18n` | axis, bars, tooltip; 0 → "0 min" / "0 хв" |
| `reflections.week` messages; a "Total" text exists in `en.json` | `src/features/i18n/messages/{en,uk}.json` | new keys go beside `goalProgress` |
| `Tooltip*` (Radix, dark), `useTapTooltip` | `src/components/ui/tooltip/`, `rounding-info/` | the tap / focus / Escape behaviour is solved there; the mockup's day tooltip is a light card with rows, not this look |
| Tokens and their contrast spec | `src/styles/theme.css`, `theme.spec.ts` | add the chart tokens to `:root` and `@theme inline` |
| `week-review.ts` fixture; `get-week-review.spec.ts`, `week-review-gate.spec.tsx`, `index.spec.tsx` | `src/test/fixtures/`, `src/lib/api/`, `reflection-view/` | they change with the shape of the review |
| Tab-order check "opens a past week and compares its versions with the keyboard" and "reaches the contributions of a week without a plan by keyboard" | `e2e/reflection-week.browser-spec.ts` | both go from the back link straight to the next control: a focusable chart adds stops there |
| `openWeek`, `expectNoHorizontalScroll`; `pastWeekData`, `dashboardData`, `bffCall` | `e2e/no-horizontal-scroll.browser-spec.ts`, `past-weeks.ts`, `dashboard-data.ts` | seeds one or two Goals with 90 min on one day; several days or nine Goals need `beforeMove` |

Facts about the new dependency, for `PLANNING`:

- Recharts is not installed. The registry gives 3.11.3 today; its peers are `react`, `react-dom`
  (19 allowed) and `react-is`, which `apps/web` does not list. Versions are pinned exactly there.
- `src/test/setup.ts` only stubs `ResizeObserver`, so a chart sized by its container may draw
  nothing in `jsdom`. How Recharts renders on the server, animates by default and handles the
  keyboard was not checked here: read its installed docs or source.
- `node scripts/pattern-check.mjs --gate` rejects `style={{` in a component (§9).
- No CSP is configured in `next.config.ts`.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | When is the section not drawn? | When `weeklyAttention` is `[]`; the api makes that the same as 0 tracked minutes. Planned or not, pending or finalized makes no difference | WR-AC-54; US-08-04-api AC-2, AC-4 |
| R2 | Order of the segments, the legend and the colours | The order of the api, never sorted by the web; colour 1 to 8 by position; the first Goal is at the bottom of the bar | D-08-13; `reflection.js` (`flex-col-reverse`) |
| R3 | Exactly nine Goals? | The ninth alone is already Other goals | §5.3, WR-AC-57 |
| R4 | Are By day / By goal, Goals shown and Select all drawn now? | No: they have nothing to do before US-08-05-web. The legend is a plain list under the chart, not buttons | story Notes; US-08-05-web |
| R5 | The axis | From 0 in whole hours, at most five labels, topped at the first step at or above the longest day and never below 1 h; labels as durations ("2 h" / "2 год") | `reflection.js` (`hours`, `step`, `ticks`) |
| R6 | Names of the days | Short weekday under the bar, long weekday in the tooltip, formatted from the api's `date`; the web computes no date | mockup; ADR-014 Web, ADR-020 |
| R7 | A day without time | No bar; its tooltip has the day and Total "0 min", with no Goal rows. Goals without time that day are left out of every tooltip | `reflection.js` (`tip`) |
| R8 | May the bars grow in or the tooltip slide? | No: nothing animates size or position | web-patterns §9a, Motion |
| R9 | What do the sums count? | The cells of the api only. The web adds them per day and for Other goals; it computes no share | WR-AC-55; US-08-04-api Out of scope |
| R10 | Names and states of a finalized week | The web shows what the read gives; the api keeps them | D-08-02 |
| R11 | Texts the mockup gives | Title "Weekly Attention" / "Увага за тиждень"; line "The time recorded on each day of the week, by goal." / "Час, записаний у кожен день тижня, за цілями."; "Total" / "Усього" | `reflection.js` |
| R12 | Is the grid colour set used now? | No, but this story adds all tokens to `theme.css` | story Notes; README chart colours |
| R13 | Loading and Load error | Those of the page; the section has none of its own | D-08-11; `WeekReviewGate` |

## Questions for the human

### Q1 [a11y] — blocking

- **Question:** How is a day reached without a mouse: (A) each of the seven days is a stop of Tab, or
  (B) the chart is one stop and the arrow keys move between the days? In both, a tap opens a day, a
  second tap or a tap elsewhere closes it, and Escape closes it.
- **Why it matters:** AC-2 and WR-AC-55 ask for the keyboard and an announcement but not the way. It
  decides the markup, what a screen reader says, the browser checks and the Tab order of the page.
- **Recommended:** A. §9a says everything works with Tab, Enter and Space; B needs an exception to it.
  Each day is a control whose name says the day, its total and the time of each Goal, so nothing
  depends on the tooltip being announced. The cost is seven stops before the comparison.

### Q2 [a11y] — blocking

- **Question:** Two Goals of different Projects may have the same name (BR-008). How do the legend and
  the tooltip tell them apart?
- **Why it matters:** The mockup shows the name only, so two such Goals differ by colour alone, which
  NFR-005 and PRD §13 forbid. The By goal table, the README's other answer to weak colours, comes only
  with US-08-05-web and would have the same two names.
- **Recommended:** Add the Project name after the Goal name only where the name occurs more than once
  among the Goals of the week; every other Goal looks as in the mockup.

### Q3 [acceptance] — blocking

- **Question:** With more than eight Goals, does the tooltip of a day show one row Other goals with
  their sum, or a row for each of them?
- **Why it matters:** WR-AC-55 says the times "by Goal" can be read, WR-AC-57 that the ninth and
  further ones "are shown together". The mockup draws neither.
- **Recommended:** One row with the sum, last, as the segment and the legend show it. With a
  confirmed plan the week's time of each Goal stays readable in the Attention Comparison; without a
  plan the page has no other place for it until the By goal view, which groups them too.

### Q4 [design]

- **Question:** Which grey is Other goals? The README gives eight colours and no value for it.
- **Why it matters:** It becomes a token in `theme.css` with an expectation in `theme.spec.ts`.
- **Recommended:** `#868e96`, the grey of the field border: 3.32:1 on white, so it reaches 3:1, in a
  chart token of its own.

### Q5 [copy]

- **Question:** Are these texts right: "Other goals" / "Інші цілі", and "Goals" / "Цілі" as the name of
  the legend for a screen reader, with no visible heading?
- **Why it matters:** The mockup has no text for Other goals, and its heading "Goals shown" belongs to
  the filter of US-08-05-web.
- **Recommended:** Yes, both.

## Needs an ADR

None. Recharts is approved by the owner (epic §12, story Notes).

## Drift

- `US-08-04-api` spec, AC-1 and Out of scope ("live here for both statuses") vs D-08-02 as delivered by
  US-08-10-api: a finalized week answers the names and states kept at its finalization. The shape is
  the same, so the web does not change.

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` with `reflection.js`
  (`weeklyAttention`): **02 Pending Week — Review** (the place of the section), **Weekly Attention —
  By day** (the tooltip of Wednesday), **Plan + No Actual Data** (no section), **15 No Weekly Plan** (the
  section without a plan). The pills, Goals shown and Select all are drawn there but belong to
  US-08-05-web. The mockup draws the bars in HTML: a 2 px gap between segments, 24 px wide bars
  (28 px from `sm`), a plot 208 px high.
