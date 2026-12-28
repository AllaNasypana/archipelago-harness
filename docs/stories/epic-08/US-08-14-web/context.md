---
artifact_type: context
story: US-08-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T17:40:47Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: cd085e09bdc0 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ff3d77a80b4d }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
---

# US-08-14-web — Context

## Story in one line

The progress review of a past week becomes the third view of Weekly Attention, a drawn line per Goal
from Start to End with its Change, and the Goal Progress table leaves the week page.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Progress Event, Current Plan

> | Progress Event | Immutable record of one successful Progress change (previous %, new %, server timestamp, note) | Contribution | S5 §2.2 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### FR-041

>   - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.

>   - Given the toggle is switched, then the Progress Review Goal set does not change.

>   - Given a past week with recorded time, then Weekly Attention names every Goal while they are at most 11, and ten and "Other goals" from 12 on, never a Goal of the Current Plan among "Other goals"; its third view, Goal progress, shows Start, End and Change of every Goal of the Current Plan and of every Goal with a Contribution or a Progress Event in the week, and the week page has no Goal Progress table (D77).

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: the Focus Goals of the Current Plan and the Goals with Contributions or Progress Events in the week (D77; until 2026-12-28 the deduplicated union of Original and Current Focus Goals); without a plan, Goals with Contributions or Progress Events in the week.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### D77 (2), (3), (4)

> (2) **Goal progress** is a third view of the section, next to By day and By goal, and the Goal Progress table of the week page is removed: a line per Goal from its Start to its End with the Change in percentage points; a fall is drawn in red and keeps its minus sign. Start, End and Change are those of BR-030. (3) **Its Goal set** is the Goals of the Current Plan and the Goals with a Contribution or a Progress Event in the week; a Goal that is only in the Original Plan and has neither is no longer reviewed. The view shows every Goal of the set by name, with no "Other goals", and the filter of the Goals does not act on it. (4) A week with no recorded time shows no Weekly Attention, as before, and therefore no progress of the week either.

#### D76

> A filter chooses the Goals shown and acts on this section only, with Select all.

> The chosen view is not kept in the URL. The section is not shown for a week with no recorded time.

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

#### §5.2

> - **Start:** last Progress Event timestamp strictly before week start; default 0% when no earlier event exists. Week start and week end are the instants of §4 (D-03-33, D-05-07).
> - **End:** last Progress Event timestamp strictly before week end (exclusive); if there is no event within the week, carry forward the start value.

> - **Change:** End − Start in pp, including negative values.

> - The display is historical: a Goal's current progress today must not overwrite its historical week-end value.

> - With a confirmed plan, review the Goals of the **Current Plan** and the Goals with Contributions or Progress Events in that week, without duplicates (BRD D77); changing the attention-comparison toggle must not change this set. A Goal that is only in the Original Plan and has neither is not reviewed.

> - With no confirmed plan, include Goals with Contributions or Progress Events in that week; do not add all user Goals without relevant activity.

> - Completed/Archived Goals already present in an applicable historical plan remain visible in the review.

> - The review is shown as the **Goal progress** view of Weekly Attention (§5.3), not as a table of its own (BRD D77). A week with no recorded time shows no Weekly Attention and therefore no progress review.

#### §5.3

> A section of the week page between the summary and the attention comparison, for a Pending and for a Finalized week. It shows how the recorded time of the week fell on its days.

> - **Filter:** a chip per Goal is the legend and switches the Goal on or off in this section only; **Select all** shows every Goal again. The summary, the attention comparison and the Progress Review always count every Goal.

> - **Goal progress** (the third view, BRD D77): a line per Goal from its Start to its End (§5.2) with the Change in pp; a fall is drawn in red and keeps its minus sign. It shows every Goal of §5.2 by name, with no Other goals; the filter does not act on it and is not shown with it.

> - **Names:** in the legend the name of a Goal stays on one line and is cut with an ellipsis; a name that occurs more than once among the Goals shown has the name of its Project under it.

> - The chosen view and the filter are not kept in the URL.

> - A week with no recorded time does not show the section.

> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### WR-AC-11…16

> | WR-AC-11 | Start Progress is the last event before week start, or 0% if none. |
> | WR-AC-12 | End Progress is the last event before the exclusive week end, carrying forward the start value if no event occurs during the week. |
> | WR-AC-13 | Weekly Progress Change equals End − Start in pp. |
> | WR-AC-14 | Negative weekly Progress Change is supported. |
> | WR-AC-15 | With a confirmed plan, Progress Review includes the Goals of the Current Plan and the Goals with Contributions or Progress Events during the week (BRD D77). |
> | WR-AC-16 | Without a confirmed plan, Progress Review includes Goals with Contributions or Progress Events during the week. |

#### WR-AC-41, 42

> | WR-AC-41 | Progress Review lists each Goal once and does not change the Goal set when the attention comparison toggle changes. |
> | WR-AC-42 | If no Progress Event occurs during the week, End carries forward Start and Change is 0 pp, including when Start is nonzero. |

#### WR-AC-54, 58

> | WR-AC-54 | The week page of a past week with recorded time shows Weekly Attention between the summary and the attention comparison, for a Pending and for a Finalized week; a week with no recorded time does not show it. |

> | WR-AC-58 | Goal progress, the third view of Weekly Attention, shows for every Goal of the Progress Review its Start, End and Change (WR-AC-11…16) as a line from Start to End; a fall is red and keeps its minus sign; every Goal is named, the filter does not act on this view, and the week page has no Goal Progress table (BRD D77). |

#### §10 — Screen 04

> | 04 | `/reflection?week=2026-11-02` | Weekly Reflection | Historical Goal Progress; Start, End, Change — since 2026-12-28 the Goal progress view of Weekly Attention (§5.3), not a table. |

### docs/stories/epic-08/decisions.md

#### D-08-22 items 2, 3

>   2. The progress review covers the Goals of the Current Plan and those with a Contribution or a
>      Progress Event in the week (US-08-14-api). It is the third view of Weekly Attention, Goal
>      progress, and the table is removed (US-08-14-web). A week with no recorded time shows neither.
>   3. The filter chips are not shown with Goal progress. The owner asked for the simpler
>      implementation: the chips are built from the Goals with time and from Other goals, and this view
>      has other Goals and no Other goals.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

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
>   semantics. The two exceptions are the Plan form below 400 px (EPIC-06) and Weekly Attention By
>   goal below 640 px (EPIC-08): their parts change display and each carries its explicit table
>   role.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-08 — One page, no tabs

> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
>   Attention, Attention Comparison, Your Reflection, the finalization (the Goal Progress table
>   between the comparison and Your Reflection was removed on 2026-12-28, BRD D77). The boards' tabs (Plan &
>   Results / Reflection / Summary) and the History tab (A7) are not drawn.

#### EPIC-08 — Weekly Attention, corrections of 2026-12-28

> - **Weekly Attention, corrections of 2026-12-28** (owner; BRD D77, EPIC-08 §5.2, §5.3, WR-AC-57, 58).
>   They win over the mockup and over the item above.

>   - A third view, **Goal progress**, after By day and By goal, replaces the Goal Progress table.
>     One row per Goal: the name (the Project under it for a repeated name) on the left; a track
>     from 0% to 100% with dashed guides at every 25%; a hollow dot at Start and a filled dot at
>     End, joined by a line, each with its percent, one dot when they are equal; the Change in pp
>     on the right. A rise is `text-info` with its line in the same blue, 0 pp is muted, a fall
>     is red (`text-destructive`, line and Change) and keeps its minus sign. A legend names the
>     two dots, Start and End. Every Goal of the view is a row; there is no "Other goals", and
>     the chips are not shown with this view. Not drawn in the mockup: the owner's sketch of
>     2026-12-28 is described here.

## Existing code

Paths are under `apps/web/`; `RV` = `src/features/reflections/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| `progress` of `GET /reflections/weeks/{week}`, typed `WeekGoalProgress[]` (Goal fields, `start`, `end`, `change`) | `src/lib/api/get-week-review.ts` | already read and checked; no new endpoint, BFF route, error or vector set. US-08-14-api changed only its Goals and order |
| `WeeklyAttentionSection` (server), `WeeklyAttentionContent` (client) | `RV/weekly-attention-section.tsx`, `-content.tsx` | the section to extend: title, view pills, a description per view, the view, the chips |
| `useWeekFilter` | `src/features/reflections/hooks/` | the view and the switched-off series, page state |
| `GoalProgressSection`, `GOAL_PROGRESS_TITLE_ID`, `reflections.week.goalProgress.*` | `RV/goal-progress-section.tsx`, `constants.ts`, `messages/{en,uk}.json` | the table to remove, with the texts only it used; `start` / `end` ("Start" / «Початок», "End" / «Кінець») and the title are of use again |
| `WeekContent`, `WeekSections` | `RV/week-content.tsx`, `week-sections.tsx` | `WeekContent` places the table in both branches and draws Weekly Attention only when `weeklyAttention` is not empty; the section stands outside the version choice |
| `repeatedNameIds` (private; names compared as in ADR-015) | `src/features/reflections/utils/week-chart.ts` | the rule for a repeated name; reuse, do not copy |
| `GoalGrid` | `RV/goal-grid.tsx` | a table with explicit roles whose parts stack below 640 px: the model for Q1 |
| `PillButton` in `role="group"` named View | `src/components/ui/pill-button/` | the third pill |
| `formatPercent`, `formatWholePercentagePoints` ("+15 pp", "−10 pp", "0 pp" / "в. п.") | `src/features/i18n` | the values; no new format |
| `contributions.list.columns.goal`, `goals.details.history.columns.progress` / `.change` | `messages/{en,uk}.json` | "Goal" / «Ціль», "Progress" / «Прогрес», "Change" / «Зміна» |
| `--info`, `--destructive`, `--muted-foreground`, `--border` | `src/styles/theme.css` | the colours; `info` and `destructive` on `card` are asserted at 4.5:1 in `theme.spec.ts` |
| `goalProgress`, `weekProgress`, `weekReview`, `weekGoalDays` | `src/test/fixtures/week-review.ts` | fixtures; `weekReview()` has `weeklyAttention: []`, so it shows neither section |
| `pastWeekData` (`beforeMove`), `addTime`, `updateProgress` | `e2e/past-weeks.ts` | weeks with progress; `updateProgress` serves only the first update of a Goal (version 1), so a fall needs a second call with the next version |

Traps for `SPECIFICATION` and `PLANNING`:

- **`deviationTone` gives a fall in orange** and is shared with the Attention Comparison, which keeps
  it. This view needs red for a fall: a tone of its own, not a change of the shared one.
- **No row hover.** `.data-table-row` turns to `--muted` under the pointer, where `destructive` text is
  below 4.5:1 (§9a). `GoalGrid` shows the table without it (§9).
- **No `style` prop (§9),** and a dot stands at any percent from 0 to 100. The position needs another
  way, such as attributes of an SVG. The choice is PLANNING's.
- **The view is a boolean** (`isByGoal`), and the "No goal is selected." branch is judged before it: with
  every chip off, Goal progress would show that line instead of the Goals.
- **A repeated name is judged among the Goals of `progress`,** not among those with time: a Goal with only
  a Progress Event, or a planned one without time, can be the second of the name.
- **The empty text cannot occur any more:** the view exists only with time, and every Goal with time is in
  `progress`. `goalProgress.empty` goes.

Existing tests the story makes wrong:

| File | What |
| --- | --- |
| `RV/goal-progress-section.spec.tsx` | goes with the table |
| `RV/week-review-gate.spec.tsx` | the helper `progress()`, the block "Goal Progress (US-08-03-web)", "leaves the cards, the comparison and Goal Progress as they are", and the order check of Your Reflection |
| `RV/finalized-week.spec.tsx` | "shows the review as the api gives it": the cells of Goal Progress |
| `src/features/reflections/components/week-review-fallback/index.spec.tsx` | three section skeletons (R9) |
| `e2e/reflection-week.browser-spec.ts` | `tabThroughDays` (one more pill), the progress links as stops and as a way to Goal Details, the progress rows under Original |
| `e2e/weekly-attention.browser-spec.ts` | both keyboard paths gain a pill |
| `e2e/reflection-answers.browser-spec.ts` | two tests start their Tab path from the link in Goal Progress |
| `e2e/no-horizontal-scroll.browser-spec.ts` | `expectProgressFits` in the tests of a week; those with `hasTime: false` now show no progress; "Goal Progress shows each value once at every width" |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which Goals, in which order? | The api's list as it comes: the Current Plan in plan order, then the others with time (most minutes first), then those with only a Progress Event. The web neither sorts, filters nor computes the Change | dependency spec AC-1, AC-5; module map `reflections` |
| R2 | One decimal, as BR-026 asks? | No, whole percent and whole pp: progress is a stored integer, not a share of minutes | BR-016; README → EPIC-08; delivered table |
| R3 | What does the third pill say? | "Goal progress", the name the sources give it; «Прогрес цілей», the title of the removed table | D77; README |
| R4 | Does the view outlive a re-read, and what opens after a reload? | It stays over a re-read, with the filter; a reload opens By day with every Goal. After a failed re-read, or one without time, the section starts anew at By day | US-08-05-web C3, AC-5 and its tests |
| R5 | What does the filter do while Goal progress is shown? | Nothing, and it is not lost: By day and By goal come back with the same chips off | AC-3; `useWeekFilter` keeps the marks beside the view |
| R6 | A finalized week? | The same view for both statuses; the api gives the kept names | WR-AC-54; dependency spec AC-4 |
| R7 | A plan without recorded time? | No Weekly Attention and no progress, although the mockup draws the table there | D77 (4); AC-4 |
| R8 | A Completed or archived Goal? | Its row stays. Whether it carries a badge is Q2 | §5.2 |
| R9 | How many section skeletons while the week loads? | Two instead of three: they count the delivered sections of the review | US-08-03-web R11; `WeekReviewFallback` |
| R10 | Is colour the only sign of a fall? | No: the minus sign, the percents and which dot is hollow say it too | NFR-005; README |
| R11 | Do the chips, their names and the colours of Goals change here? | No: 11 Goals, the palette and the cut names are US-08-15-web. By day and By goal stay as they are | D-08-22 item 1, 4 |

## Questions for the human

### Q1 [design] — blocking

- **Question:** How is a row laid out below 640 px, and is the view a table?
- **Why it matters:** The README puts the name on the left, the track in the middle and the Change on the
  right. At 320 px the three do not fit side by side with a long name. NFR-005 asks for a semantic table
  of data, and Foundations → Tables lets only two named tables change their display.
- **Recommended:** One table with the columns Goal, Progress and Change, named by the section heading. From
  640 px the three stand side by side. Below it the name and the Change share the first line and the
  track takes the full width under them, each part with its explicit table role, as By goal does. A screen
  reader reads the Progress cell as "Start 20%, End 35%"; the drawing is hidden from it. At acceptance
  the README names Goal progress beside By goal in that exception.

### Q2 [navigation] — blocking

- **Question:** Does the name stay a link to Goal Details, with the badge Completed or Archived, as in the
  removed table?
- **Why it matters:** The README lists the parts of a row and names neither; By day and By goal have neither.
  Without them the page loses something delivered, and the view has no Tab stop of its own.
- **Recommended:** The name alone, as the README describes the row and as the other two views have it. The
  Attention Comparison under it links every planned Goal and every Goal with time, with the badge of a
  planned one; only a Goal outside the plan with a progress update and no time has no link left on the
  page.

### Q3 [design] — blocking

- **Question:** Where do the two percents stand when Start and End are close or at an end of the track, and
  how does the single dot of equal values look?
- **Why it matters:** At 320 px the track is about 250 px wide, so 40% and 42% are 5 px apart: percents
  above their own dots would overlap, and those at 0% and 100% would leave the track.
- **Recommended:** The lower value stands to the left of its dot and the higher to the right of its dot,
  whichever is Start, with room kept at both ends of the track for "0%" and "100%". Equal values are one
  filled, muted dot with one percent to its right. The dots take the colour of their line; those of the
  legend are muted. The guides at every 25% carry no numbers, since each dot has its percent.

### Q4 [copy]

- **Question:** What does the line under the title say in this view?
- **Why it matters:** The text for a week with a plan names the Original Plan, which is no longer true
  (story, Notes). The text for a week without a plan is still right.
- **Recommended:** One text for both cases, so the view does not depend on the plan:
  - `en`: "The progress of each goal from the start to the end of that week, not its progress today. The
    goals are those of the Current Plan and those with time recorded or progress updated in that week."
  - `uk`: «Прогрес кожної цілі від початку до кінця того тижня, а не її прогрес сьогодні. Це цілі
    поточного плану й цілі, на які того тижня записано час або оновлено прогрес.»

  If a week without a plan should not mention one, its second sentence starts "The goals are those with
  time recorded …" / «Це цілі, на які того тижня записано час …», at the price of two texts.

## Needs an ADR

None.

## Drift

- Epic §8 WR-04, "See union of plan Goals": D77, §5.2 and WR-AC-15 replaced the union on 2026-12-28.
- `docs/design/README.md` → EPIC-08 → Goal Progress still gives a fall as `text-warning-text` and puts Start
  and End under the Goal below 640 px. The corrections of 2026-12-28 win: a fall is red. The Δ of the
  Attention Comparison stays blue and orange.
- The mockup draws the table, also for a week without time, and names the Original Plan. The corrections and
  D77 win.
- BRD D76, "at most eight Goals": D77 (1) replaced it; US-08-15-web delivers that part.

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` with `reflection.js`
  (`weeklyAttention`): **Weekly Attention — By day** and **By goal**, for the section, its pills and the
  place of a view. **04 Historical Goal Progress** shows the table that goes. The Goal progress view is not
  drawn; the README passage above describes it.
