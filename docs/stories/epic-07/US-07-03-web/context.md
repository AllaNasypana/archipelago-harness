---
artifact_type: context
story: US-07-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T16:40:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 40e11f8c284a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
  - { path: docs/architecture/module-map.md, commit: b7d90680ec4f }
---

# US-07-03-web — Context

## Story in one line

Under the Attention Comparison the Dashboard gains a read-only Focus Goals table: every Goal of the
chosen plan version with its Project, Priority, state, time in the selected week, time in all weeks
and manual Progress, each name a link to Goal Details.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-035

> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.

#### FR-036

> - **Acceptance criteria:** All Goals of the selected snapshot incl. Completed/Archived, with Project, status, optional Progress, link to Goal Details. Planned and Actual of a Goal are shown in the attention comparison (FR-035) and are not repeated in this panel (D74). Each Goal also shows the time recorded on it in the selected week and in all weeks (D73).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D70

> - **Decision:** D70 — Tracked Time is shown in the shared locale-aware duration format of ADR-020. Affects FR-038, EPIC-07 §4–§5.

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

#### D74

> - **Decision:** D74 — The Focus Goals panel does not repeat Planned and Actual; they are shown in the attention comparison of FR-035. Affects FR-036, EPIC-07 §5 (no change there).

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decision 9

> 9. Focus Goals includes all Goals in the selected confirmed snapshot, including Completed and Archived.

#### §3 Snapshots and Progress

> - Goal completion/archive changes do not remove a Goal from previously confirmed snapshots. Historical Goal labels/statuses remain viewable subject to authorization.

> - Goal Progress Events and manual progress percentage do not enter attention calculations. Progress changes can trigger a refresh of Goal presentation only.

#### §4 Tracked Time format

> Tracked Time is displayed as a duration in the shared locale-aware format (ADR-020, web-patterns §10; BRD D70): "20 h 30 min" / "20 год 30 хв", a zero part left out, zero → "0 min".

#### §5 Focus Goals and accessibility

> - Focus Goals: all Goals in selected snapshot with Project, status, optional manual Progress (distinct from Actual), and navigation to Goal Details. Each Goal also shows the time recorded on it in the selected week and in all weeks (BRD D73, AD-AC-54).

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current.

#### AD-12

> **AD-12 — Open Goal Details.** Select a Focus Goal → navigate to authorized Goal Details without changing plan snapshot.

#### AD-AC-04, 05, 07

> - **AD-AC-04:** Sections appear in order Summary → Comparison → Goals → Insights, not as mutually exclusive tabs.

> - **AD-AC-05:** All metrics use real persisted data; no invented Dashboard values.

> - **AD-AC-07:** Focus Goal links open Goal Details.

#### AD-AC-18

> - **AD-AC-18:** Progress Events do not alter Actual Attention or Tracked Time.

#### AD-AC-21, 22

> - **AD-AC-21:** Switching baselines updates Planned values, snapshot membership, Focus/Unplanned aggregates, Goal rows, and insights; raw Contributions and Tracked Time remain unchanged.

> - **AD-AC-22:** All Goals in selected confirmed snapshot remain visible, including Completed/Archived.

#### AD-AC-54

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### §10 edge cases 3, 14

> 3. A Goal is Completed or Archived after plan confirmation; keep it in relevant historical snapshot.

> 14. Changes to Progress without Contributions do not change Actual Attention.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-06

> **ONB-06.** Dashboard shows actual persisted state: empty if nothing was created, or the saved Project/Goal/Focus information. No fabricated 33% progress or unsupported overall Project Progress.

### docs/stories/epic-07/decisions.md

#### D-07-01 (points 3, 4)

> 3. Web: the page with its period and cards, then one story per section in page order. The version
>    choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>    Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>    stories that use the link. Then the states without a plan, the Previous Week, the Updated
>    notice.

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>    the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-06

> - **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
>   delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
>   skeleton of the section it delivers, together with that section. No skeleton stands for a section
>   that does not exist yet.

#### D-07-08

> - **Decision:** On the Dashboard the Needs Review badge stands in the Total row of the Attention
>   Comparison and is shown only while the Planned total of the chosen version is below 100%. The
>   second reason of BR-019 (D44), an inactive Goal in the Current Plan of the current or a future
>   week, is not shown as Needs Review on the Dashboard: the inactive Goals carry their own badges in
>   the rows, and the full mark with its reasons stays on Weekly Focus. The Dashboard answer needs no
>   flag for it and the web makes no second request.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> - pure functions and Zod schemas (valid and invalid cases, boundaries);

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, numbers, server and client

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:

> - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>   `document.documentElement.scrollWidth <= clientWidth`;

> - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>   after each step — in all three projects.

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### Precedence of the HTML mockups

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

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-07

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Focus Goals shows Goal, Project, Priority, the time recorded on the Goal in the selected week
>   and in all weeks (BRD D73, AD-AC-54), and Progress. Planned and Actual are not repeated there:
>   they stand in the Attention Comparison directly above (BRD D74, FR-036).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

## Existing code

Paths are under `apps/web/src/` unless they start with `apps/`.

| What | Where | Use |
| --- | --- | --- |
| `GET /api/v1/analytics/dashboard`: `goals[]` of each version has `priority` (P1…P3), `progress` (0–100), `allTimeMinutes`, never `null`, beside `goalId`, `name`, `project`, `completed`, `archived`, `minutes` (the selected week) | dependency spec US-07-02-api; `DashboardFocusGoalResponseDto` in `packages/api-client` | consume; `401` `session_*` as today. No new request, BFF route or vector set |
| `getDashboard`, `DashboardVersion`, `toDashboardVersion` | `lib/api/get-dashboard.ts` (+ spec) | extend: the three fields are dropped today; add them to the type and check them, a wrong shape is the Load error as for the other fields |
| `isCount` | `lib/api/body-checks.ts` | reuse for `allTimeMinutes` |
| Priority and progress checks | inline in `isGoalBody`, `lib/api/get-goal.ts` (local `PRIORITIES`, also local in `get-project.ts` and two `requests/` files); exported `PRIORITIES` in `lib/utils/form-fields.ts` | no shared guard exists; do not add another copy of the list |
| `toVersion`, `AttentionPlannedGoal` | `lib/api/version-attention.ts` | shared with Weekly Focus, whose api answer has none of the three fields: leave unchanged |
| `DashboardGate` → `viewOf` → `DashboardVersionView` → `DashboardSections` | `features/analytics/components/dashboard-gate/`, `features/analytics/types.ts` | the seam: both versions are rendered on the server, `DashboardSections` (client) shows the chosen one; the new part goes after `ComparisonSection` |
| `COMPARISON_TITLE_ID` | `features/analytics/constants.ts` | same shape for the id of the new heading |
| `DashboardFallback` | `features/analytics/components/dashboard-fallback/` (+ spec) | add the section's skeleton (D-07-06) |
| `ComparisonTable` | `dashboard-gate/comparison-table.tsx` | example of a `card data-table-card` table with `md:px-2 lg:px-4` cells that fits at 768 px |
| `GoalTable` | `features/goals/components/goal-table/` | example only (feature internals): Project column from `xl`, progress bar from `lg` |
| `PlanGoalCell` | `components/ui/plan-goal-cell/` | name link, one state badge, Project line and `children`; it always prints the Project line, so it does not fit unchanged beside an `xl` Project column |
| `planGoalState`, `GoalStateBadge` | `lib/utils/plan-goal-state.ts`, `components/ui/goal-state-badge/` | one badge: Project archived, else Archived, else Completed; none for an Active Goal; draws `GoalStatusBadge` for Completed |
| `PriorityBadge`, `ProgressBar` (`size="sm"`, decorative: the percent text carries the value) | `components/ui/` | reuse |
| `formatDuration` (0 → "0 min"), `formatPercent`, `formatInteger`, `formatMessage` | `features/i18n` | reuse |
| `dashboard.*`; `goals.list.columns.project`, `.priority`, `.progress`; `contributions.list.columns.goal` ("Goal") | `features/i18n/messages/en.json`, `uk.json` | reuse column names; new keys go under `dashboard` |
| `dashboardData(page, { hasTime, hasPlan, versions })`, `openTwoVersions` | `apps/web/e2e/dashboard-data.ts`, `dashboard.browser-spec.ts` | with `versions: 2` the second Goal is only in the Original |
| `expectNoHorizontalScroll`, `expectFitsItsCard` | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | reuse; a card hides its overflow, so the page check alone misses a cut-off column |

Existing checks this story touches: the `get-dashboard`, `dashboard-gate`, `dashboard-sections` and
`dashboard-fallback` specs. The browser specs scope their links to the comparison table by its name;
a Goal name now appears as a link in two tables of the page.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | In which order are the rows? | The order the api gives, which is the plan order; the web does not sort | mockup note 03; module map, `focus` |
| R2 | Does an Active Goal have a badge? | No, only an inactive one | mockup `focusGoals`; `planGoalState` |
| R3 | What does the week's time read when the whole week has no time? | "0 min": it is a duration. The "—" of the comparison is for shares | AD-AC-54; D73 |
| R4 | What is the week column called for the Previous Week? | "This week" for `period=current`, "That week" for `previous`; the all-week column is "All time" | mockup note 03 and `focusGoals` |
| R5 | Does the explaining line change with the period? | Yes, two variants: the mockup text says "this week" in both, the delivered comparison has `description.current` and `.previous` | `dashboard.comparison.description` |
| R6 | What is the heading? | "Focus Goals (v‹n›)" with the number of the chosen version; it names the table | mockup `focusGoals`; README → Tables |
| R7 | Does the section keep its own version choice? | No, it follows the pills of the comparison: page state, Current after a period change | `DashboardSections`; module map, `analytics` |
| R8 | What is drawn while loading? | One more section card in `DashboardFallback` | D-07-06; mockup `skeletonPage` |
| R9 | Is a guard needed for AC-5? | No: `DashboardGate` returns the no-plan view before the sections | `dashboard-gate/index.tsx` |
| R10 | Is Needs Review shown here? | No, only in the Total row of the comparison | D-07-08 |
| R11 | Is the Previous Week in scope? | Yes for this section, since the page already reads it; its status badge and banner are not | story AC-2; US-07-07-web |
| R12 | Does a change of data refresh the section? | Yes, through the delivered page re-read; nothing to add | module map, "page re-read on return" |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Where does a Goal's Priority stand on a narrow screen, and from which width do the
  Priority column and the progress bar appear?
- **Why it matters:** AC-1 asks for the Priority of every Goal, but the mockup hides that column below
  `md` and puts the value nowhere, while README → Mobile shows a hidden column's value under the
  name. At `md` the mockup's fixed columns (Priority 96, two times 112 each, Progress 160) already
  take 480 px, the whole content column README gives for a 768 px viewport, so no room is left for
  the Goal name. 768 px is not among the widths the mockups were checked at.
- **Options:** (a) below `lg` the Priority badge stands under the name beside the Project, and the
  Priority column and the progress bar appear from `lg`; (b) as the mockup, with Priority under the
  name below `md` and narrower columns at `md`; (c) as the mockup, no Priority below `md`.
- **Recommended:** (a). No value is lost at any width, and the Goals list shows its bar from `lg`
  too. The rest stays as drawn: Project a line under the name below `xl`, the two times as lines
  below `sm`, the Progress percentage always. With a browser check at 320 and 768 px.

### Q2 [design] — non-blocking

- **Question:** Which badge does a Goal get that is both Completed and archived, or whose Project is
  archived?
- **Why it matters:** the mockup draws Completed and Archived side by side and has no badge for an
  archived Project. The delivered Attention Comparison directly above shows one badge for the same
  Goal: Project archived, else Archived, else Completed. BR-010 calls status and archive independent.
- **Recommended:** the one badge of the comparison, so the same Goal reads the same in both tables.

## Needs an ADR

None.

## Drift

- Epic §6, flow AD-05 (in the story's `epic_refs`) still lists Planned/Actual among what the panel
  shows. BRD FR-036 and D74, epic §5 and the design README say they are not repeated: those win.
- Mockup `focusGoals`: the explaining line says "this week" for the Previous Week too (R5).

## Mockups (web)

| File under `docs/design/mockups/epic-07-alignment-dashboard/` | States |
| --- | --- |
| `01-dashboard.html` | Default, Original vs Actual, Focus Goals Overview (Completed, Archived), Loading |
| `09-dashboard-previous.html` | Not Finalized: only the Focus Goals section ("That week") |
| `dashboard.js` | `focusGoals`: markup, column widths and the `en` / `uk` texts; `skeletonPage` |
