---
artifact_type: context
story: US-07-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T13:47:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: ebf3fb4e7353 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 40e11f8c284a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
---

# US-07-02-web — Context

## Story in one line

The Dashboard gets its second section, the Attention Comparison: a table of Planned, Actual and Δ
per Focus Goal with an Unplanned Attention row and a Total, a Current / Original choice that also
drives the Summary Cards, and an Edit Plan / View Plan link in the page header.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The exception holds only while that completion stands: a Goal completed in the week, then reopened and archived afterwards (itself or with its Project), marks the plan (D-06-30). The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.

> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-027

> - **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-035

> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 18, 24, 28–30

> 18. Previous Week without confirmed plan: show No Confirmed Plan and historical Contributions; read-only, no retroactive plan creation.

> 24. Without a confirmed plan, disable comparison toggle and display No Confirmed Plan.

> 28. Navigation: Focus Goal → Goal Details; Edit Plan → Weekly Focus; Review Week → Weekly Reflection, preserving selected week context.

> 29. Focus membership is **relative to the selected snapshot**. A Goal removed from Current but present in Original counts as Unplanned under Current and as Focus under Original. Reclassify its Contributions when toggling baselines.

> 30. Compute summary Focus/Unplanned from exact minutes. If independently rounded row percentages add to 99.9% or 100.1%, explain the discrepancy in a tooltip rather than changing underlying values.

#### §3 plan versions, history

> - **Original Plan** is first confirmed Weekly Plan version; **Current Plan** is latest confirmed version for that week. Both are immutable snapshots under EPIC-06.

> - An unconfirmed carry-forward Draft is **not** a confirmed plan and must not be used as an analytics baseline.

> - Goal completion/archive changes do not remove a Goal from previously confirmed snapshots. Historical Goal labels/statuses remain viewable subject to authorization.

> - A past week is read-only for Weekly Planning even if not finalized. Contribution changes remain possible only under EPIC-04 rules until Reflection finalization.

#### §4 no plan and no data

> **Important:** When no confirmed snapshot exists, Focus/Unplanned are **undefined**, even if Contributions exist; do not label all time Unplanned by default. When a confirmed snapshot exists but trackedMinutes = 0, actual percentages are **No Actual Data**, not zero. When trackedMinutes > 0, a Focus Goal with zero minutes has actual = 0.0%.

#### §4 display

> Tracked Time is displayed as a duration in the shared locale-aware format (ADR-020, web-patterns §10; BRD D70): "20 h 30 min" / "20 год 30 хв", a zero part left out, zero → "0 min". Calculate with unrounded integer minutes and round **only the display** of percentages and percentage-point deviations to one decimal. A share that is not zero and rounds to 0.0% reads **"<0.1%"** (BRD BR-026; the same rule as in Weekly Focus and Reflection — EPIC-06 §12, design README). Display signed deviations (`+15.0 pp`, `−10.0 pp`, `0.0 pp`). A comparison of 50% Planned to 40% Actual is `−10.0 pp`, **not** −20%.

#### §4 rounding

> **Rounding:** Focus and Unplanned summaries are computed directly from precise minute totals; they are complementary before rounding. Independently rounded Goal rows may not sum to the displayed total. Explain with a tooltip: “Percentages are rounded for display; totals are calculated from exact tracked minutes.” Do not distort a Goal's percentage to force the displayed rows to sum to 100.0%.

#### §4 underallocation

> **Underallocation:** `unallocatedPlannedPct = 100 - sum(plannedPct for goals in selected snapshot)`. A confirmed plan totaling <100% is allowed by EPIC-06 and marked **Needs Review** (a current or future plan with an inactive Goal is marked too, BRD BR-019; its unallocated share is not affected). This is distinct from Unplanned Attention, which is actual time outside selected Focus Goals. Never equate the two.

#### §5 layout

> - Attention Comparison: Current Plan (default) / Original Plan toggle; Focus Goal rows with Planned, Actual, and Δ (pp); relevant totals and a rounding explanation tooltip.

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current.

#### §5 states

> | Confirmed plan + Contributions | Sum of all minutes | Computed from selected snapshot | Enabled | Normal Dashboard |

> | No confirmed plan + Contributions, current | Sum of all minutes | Unavailable | Disabled | No Weekly Plan; Create Weekly Plan |

> | No plan + no Contributions, current | 0 min | Unavailable | Disabled | Empty Dashboard; Create Weekly Plan; Add Contribution only with eligible Goal |

> | Confirmed plan + no Contributions | 0 min | No Actual Data | Planned shown; Actual/Δ unavailable | No Actual Data; Missing Activity may appear |

> | No confirmed plan, previous | Historical sum | Unavailable | Disabled | No Confirmed Plan; historical Contributions; no Create Plan |

#### AD-04, AD-13

> **AD-04 — Original Plan vs Actual.** Select Original → use first confirmed snapshot → reclassify Contributions by Original Goal membership → recompute Focus/Unplanned and insights; raw time unchanged.

> **AD-13 — Open Weekly Focus.** Select Edit Plan → open `/weekly-focus?week=YYYY-MM-DD` with selected week context; historical planning restrictions still apply.

#### AD-AC-04

> - **AD-AC-04:** Sections appear in order Summary → Comparison → Goals → Insights, not as mutually exclusive tabs.

#### AD-AC-08

> - **AD-AC-08:** Edit Plan opens Weekly Focus with selected week context and obeys past-week restrictions.

#### AD-AC-12

> - **AD-AC-12:** Unplanned Attention includes Contributions to Goals outside the **selected confirmed snapshot**.

#### AD-AC-14

> - **AD-AC-14:** Actual percentages and deviations display one decimal place, with precise-minute computation; a share that is not zero and rounds to 0.0% reads "<0.1%" (BRD BR-026).

#### AD-AC-15

> - **AD-AC-15:** Deviation is Actual − Planned, measured in percentage points.

#### AD-AC-16

> - **AD-AC-16:** No synthetic Alignment Score is displayed.

#### AD-AC-17

> - **AD-AC-17:** A Focus Goal with zero minutes has 0.0% Actual only if total tracked minutes >0.

#### AD-AC-19

> - **AD-AC-19:** Current Plan vs Actual is the default baseline.

#### AD-AC-20

> - **AD-AC-20:** Original Plan vs Actual is selectable.

#### AD-AC-21

> - **AD-AC-21:** Switching baselines updates Planned values, snapshot membership, Focus/Unplanned aggregates, Goal rows, and insights; raw Contributions and Tracked Time remain unchanged.

#### AD-AC-22

> - **AD-AC-22:** All Goals in selected confirmed snapshot remain visible, including Completed/Archived.

#### AD-AC-23

> - **AD-AC-23:** Planned values derive from immutable selected Weekly Plan version.

#### AD-AC-24

> - **AD-AC-24:** Without a confirmed plan, comparison is unavailable.

#### AD-AC-30

> - **AD-AC-30:** Confirmed plan + no Contributions shows Planned but No Actual Data for Actual, Focus/Unplanned, and Δ.

#### AD-AC-43

> - **AD-AC-43:** Switching baseline reclassifies a Goal removed from Current but present in Original as Unplanned under Current and Focus under Original.

#### AD-AC-44

> - **AD-AC-44:** Summary percentages derive from exact minutes; tooltip explains independent display rounding differences.

#### AD-AC-48

> - **AD-AC-48:** An underallocated sample/state must use mathematically consistent Planned values (e.g., 40% + 30% + 20% = 90%, unallocated 10%).

#### §10 edge cases 1–5, 9

> 1. A Goal is in Original but removed from Current; verify that switching comparison changes Focus/Unplanned while total minutes remain constant.

> 2. A Goal was added only in Current; under Original its Contributions count as Unplanned, under Current as Focus.

> 3. A Goal is Completed or Archived after plan confirmation; keep it in relevant historical snapshot.

> 4. A Goal has 0 minutes while another Goal has activity; show 0.0% Actual for that Goal.

> 5. No Contributions anywhere in selected week; do not divide by zero or display 0% Actual.

> 9. Independently rounded Goal shares sum to 99.9% or 100.1%; tooltip explains totals from exact minutes.

#### §11 toggle, failed fetch, semantics

> - Prefer query-parameter-driven period state and a separate local Original/Current toggle; changing periods should select Current by default unless explicitly specified by a later product decision.

> - Include loading, permission-denied, and recoverable server-error states; do not misrepresent a failed fetch as No Actual Data.

> - Use semantic tables, accessible focus states, readable status labels, and responsive stacking of cards/sections.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, styles, numbers, rendering

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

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
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

### docs/stories/epic-07/decisions.md

#### D-07-01, items 1, 3, 4

> 1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>    steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>    details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>    `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>    the web's.

> 3. Web: the page with its period and cards, then one story per section in page order. The version
>    choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>    Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>    stories that use the link. Then the states without a plan, the Previous Week, the Updated
>    notice.

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>    the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-02

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.

#### D-07-06

> - **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
>   delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
>   skeleton of the section it delivers, together with that section. No skeleton stands for a section
>   that does not exist yet.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Page header, Actions

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` controls with an accessible name: a link when
>   they navigate, a button when they act on the page (web-patterns §9a). The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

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

#### EPIC-06 — Comparison, Actual percentages

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

> - **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
>   minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
>   the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
>   is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
>   review was withdrawn the same day because it contradicted BR-026.)

#### EPIC-07

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

> - For a past week the plan link reads **View Plan** instead of Edit Plan.

> - Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
>   `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
>   success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.

## Existing code

Paths are under `apps/web/src/` unless they start elsewhere. `wtg/` =
`features/focus/components/week-tab-gate/`.

| What | Where | Use, and what differs |
| --- | --- | --- |
| `GET /api/v1/analytics/dashboard` → both versions with `version`, `goals` (`plannedAttention`, `minutes`, `actual`, `deviation`, state, project), `unplannedGoals`; errors as in the dependency spec | `packages/api-client/src/generated/types.gen.ts` (`DashboardVersionResponseDto`) | types only, no regeneration |
| Adapter `getDashboard`, type `DashboardWeek` | `lib/api/get-dashboard.ts` | extend: it now keeps only the shares and minutes of `current`; `original`, `version`, both Goal lists and `deviation` are dropped |
| Body checks of the same rows | `lib/api/get-week-attention.ts` (`toGoal`, `toPlannedGoal`, `toVersion`, private), `body-checks.ts` | reuse, do not copy; `deviation` is new |
| One read for all gates of a render | `features/analytics/utils/require-dashboard.ts` (`React.cache`) | reuse; no second read |
| Cards, drawn on the server from `current` only; Load error drawn here | `features/analytics/components/summary-gate/`, `utils/summary-shares.ts` | change: the cards follow the choice |
| `PeriodBoundary`, keyed by the period: its content remounts on a period change | `features/analytics/components/period-boundary/` | reuse; state inside it returns to Current |
| Skeleton of the cards | `features/analytics/components/summary-fallback/` | add the skeleton of this section (D-07-06) |
| Page; header without actions; its spec expects exactly one `PeriodBoundary` in the body | `app/[locale]/(protected)/dashboard/page.tsx`, `page.spec.tsx` | change; `PageHeader` has an `actions` slot |
| Delivered comparison: both versions rendered on the server, a client switch shows one | `wtg/comparison-body.tsx`, `comparison-table.tsx`, `week-comparison.tsx`, `hooks/use-compared-version.ts` | model. It has no Δ, no Needs Review, and lists the outside Goals in the Actual cell; the Dashboard mockup lists them under the row's name |
| `ActualCell` | `wtg/actual-cell.tsx` | share by moving, with two differences: it draws a bar (none on the Dashboard, R5) and turns a `null` share into 0.0%, which breaks BR-025 without time |
| `RoundingInfo` + `useTapTooltip` (hover, focus, tap) | `wtg/rounding-info.tsx`, `features/focus/hooks/` | move; its texts are `focus.comparison.aboutRounding` / `rounding`, the same words as the mockup |
| `NeedsReviewBadge` (label as a prop) | `wtg/needs-review-badge.tsx`; used by `plan-version-badges.tsx` and `version-history.tsx` | move |
| `TotalHeaderCell`, `PlanGoalCell`, `GoalStateBadge`, `planGoalState`, `plannedTotalOf` | `wtg/`, `features/focus/{components,utils}/`; also used by `PlanTable`, `GoalStateBadge` by the plan form | move what the Dashboard uses (R12) |
| `weeklyFocusHref(locale, { week, tab })` | `features/focus/utils/weekly-focus-href.ts`; not exported by `index.ts` | reuse for the plan link |
| `PillButton` (`aria-pressed`) | `components/ui/pill-button`, `styles/pill-variants.ts` | reuse; neither has a disabled look |
| `formatShare`, `formatPercent`, `formatDuration`, `formatInteger` | `@/features/i18n` | reuse |
| `formatSignedPercent`: whole percent, ASCII hyphen | `features/i18n/utils/format-number.ts` | not the pp format; see R4 |
| `ButtonLink`, `StateBlock` (`inline`), `.card section-card`, `.section-heading-row`, `.section-title`, `.data-table*` | `components/ui`, `styles/components.css` | reuse |
| Contrast pairs | `styles/theme.spec.ts` | no pair yet for `info` or `warning-text` as text on `card` and on `muted` (row hover), the two Δ colours (§9a) |
| Fixture; browser checks and their data | `test/fixtures/dashboard-week.ts`; `apps/web/e2e/dashboard.browser-spec.ts`, `no-horizontal-scroll.browser-spec.ts`, `dashboard-data.ts` | extend; `dashboardData` makes one plan version of 100%, the pills need a second |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the web compute Actual, Focus, Unplanned or Δ? | No, it formats the api's unrounded values. The Planned total is the sum of stored integers, as on Weekly Focus | D-07-01; ADR-014; `plannedTotalOf` |
| R2 | When are the pills drawn? | When `original.version` differs from `current.version`, also without tracked time; with one version none; without a plan both, disabled | AC-3, AC-4; README EPIC-07; dependency spec |
| R3 | Pill labels? | "Current Plan v2" / "Original Plan v1"; without a plan no number. Weekly Focus keeps its shorter "Current v2" | README EPIC-07; `dashboard.js` → `comparison` |
| R4 | The new number style? | One decimal, sign before a non-zero value, U+2212 as minus, plain spaces, "pp" / «в. п.»; a value that rounds to zero is "0.0 pp" with no sign, muted. "<0.1%" is for shares only | epic §4; ADR-020; pattern 10; `dashboard.js` → `formatPoints` |
| R5 | Bars in the table? | No: only Planned, Actual and Δ | mockup 01, Default note (owner, 2026-12-23) |
| R6 | A plan without time? | The table stays: Planned shown, "—" with the text "No actual data" for Actual and Δ, also in the Unplanned and Total rows; no rounding button, no list of outside Goals. Not the state block of Weekly Focus. Below `sm` the Actual cell says it and the line under the Goal has Planned only | AC-4; BR-025; mockup 05, Plan + No Actual Data |
| R7 | Unplanned row? | Always there; "—" for Planned ("Not planned") and Δ ("Not compared"); outside Goals are listed under the row's name and link to Goal Details, in the api's order; with none, one line says so | AC-2; BR-025; mockup 01, Unplanned Attention |
| R8 | Where is the plan link and when? | An `outline` action in the page header, to the api's `weekStart`; "Edit Plan" for `period: current`, "View Plan" for `previous`, finalized or not. None while loading, on the Load error or without a plan | AC-5; README EPIC-07; `dashboard.js` → `header` |
| R9 | Is the choice in the URL? | No, page state; Current after a period change. It must survive the page's background re-read | epic §11; D-05-18 |
| R10 | A failed read? | The one Load error of the page replaces cards and comparison; no second block | `summary-gate`; epic §11 |
| R11 | Which version do the "Planned (v2)" column and Needs Review follow? | The chosen one | AD-AC-21; `dashboard.js` → `comparison` |
| R12 | Where may shared parts go? | Out of `focus`, never imported from its internals and never copied: UI to `components/ui`, a hook to `src/hooks`, a pure helper to `lib/utils`; PLANNING chooses per part | story Notes; pattern 08 |
| R13 | What is not in this story? | Focus Goals (03-web), insights (05-web), Create Weekly Plan and the Empty Dashboard (06-web), past-week badges, banners and the link to that week's Contributions (07-web), Updated (08-web), Review Week (EPIC-08) | backlog; D-07-02 |
| R14 | Which browser checks? | 320 px in `en` and `uk` for each state of the section; the keyboard path over the plan link, the pills, a Goal link and the rounding button. The BFF cannot plan a past week (BR-020), so View Plan and a Previous Week with a plan are proven in component tests | ADR-021; NFR-005, NFR-006 |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Does Needs Review on the Dashboard follow the total only, or also inactive Goals?
- **Why it matters:** BR-019 (D44) and epic §4 also mark the Current Plan of the current week while
  it holds an inactive Goal; AC-2 and the mockup know only a total below 100%. The Dashboard answer
  has no such flag, and the web cannot derive it: a Goal completed in the plan's own week is exempt,
  and the answer has no completion time. The Original version and past weeks are marked by their
  total in any case. Options: (a) total only; (b) for the current week also read
  `GET /focus/plans/{week}`, which has `needsReview` and its reasons: a second request that can
  start only when the first has given the Monday; (c) add the flag to the Dashboard answer in an
  api story first. With (b) or (c) a plan of 100% is marked too, so the reason must be shown.
- **Recommended:** (a), as an explicit owner decision, because it narrows where the BRD rule is
  shown. The badge stands in the Total row and explains that number; the inactive Goals have their
  own badges in the rows; the full mark with its reasons is on Weekly Focus, one click away, and
  the Comparison tab there shows no mark either.

### Q2 [states] — blocking

- **Question:** What does the section show without a plan until US-07-06-web and US-07-07-web?
- **Why it matters:** The mockup's block has Create Weekly Plan and a link to the week's
  Contributions, which AC-4 does not name. Its text for the current week starts "Time is recorded
  this week", which is false for a new account with 0 min; the Empty Dashboard that replaces the
  section there comes with US-07-06-web.
- **Recommended:** The heading, the two disabled pills and the block with title and text, no link
  or button. Current week: "No weekly plan" with the mockup's text when time is tracked, and "There
  is no confirmed plan to compare with yet." when none is. Previous Week: "No confirmed plan" with
  the mockup's text.

### Q3 [design] — non-blocking

- **Question:** Which state badge does a Goal row show: one, as on Weekly Focus, or Completed and
  Archived together, as the mockup's code can draw?
- **Why it matters:** Weekly Focus shows the first of Project archived, Archived, Completed. AC-1
  says "its Completed or Archived badge". It decides whether the row header cell is shared as is.
- **Recommended:** One, as on Weekly Focus, so a Goal reads the same on both pages.

### Q4 [copy] — non-blocking

- **Question:** Do the section's lines say "that week" on the Previous Week?
- **Why it matters:** The mockup's description ("all the time recorded this week") and its line
  without time ("No time is recorded for this week yet") are the same for both periods.
- **Recommended:** Yes, "that week" / «того тижня», and no "yet", as the owner decided for the
  Tracked Time line (US-07-01-web, C4).

### Q5 [a11y] — non-blocking

- **Question:** Are the disabled pills real disabled buttons or plain text that looks disabled?
- **Why it matters:** The mockup draws a `span` with `aria-disabled`, which has no role; §9a
  wants an action to be a button.
- **Recommended:** Native disabled buttons: announced as unavailable and left out of the Tab order.
  The block under them says why.

## Needs an ADR

None.

## Drift

- AC-2 and mockup 01 against BR-019 (D44) and epic §4 on Needs Review: the BRD is higher (Q1).
- The rounding button stands left of the Total in the mockup, right of it on Weekly Focus. The
  Dashboard follows its mockup; only the button is shared.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`:

| File | States for this story |
| --- | --- |
| `01-dashboard.html` | Default, Original vs Actual, Unplanned Attention, Negative and Positive Deviation, Underallocated Plan, Rounding tooltip, Loading (only the first section block) |
| `05-dashboard-empty.html` | No Weekly Plan + Activity (disabled pills), Plan + No Actual Data |
| `09-dashboard-previous.html` | Not Finalized (View Plan), No Confirmed Plan |
| `dashboard.js` | `header`, `comparison`, `formatPoints`: markup, order and the `en` / `uk` texts |
