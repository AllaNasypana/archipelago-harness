---
artifact_type: context
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:36:30Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: fab4bf312b3a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 40e11f8c284a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
---

# US-07-05-web — Context

## Story in one line

The last section of the Dashboard turns the insights the api already derives for each plan version
into sentences in `en` and `uk`, follows the Current / Original choice, and links to Edit Plan or Add
Contribution where the user can act in the current week.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

> | Deviation | Actual % − Planned %, in percentage points (pp) | Relative % change | S7 D8 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-027

> - **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.

> - **Example:** Planned 50%, Actual 40% → −10.0 pp → qualifies.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-037

>   - Given a Goal with Planned 50% and Actual 40.0%, then a deviation insight "−10.0 pp" appears; at 9.99 pp it does not.

>   - Given more than four applicable insights, then only four are shown in the order Missing Activity → Underallocated → Unplanned → deviations.

>   - Given two deviation insights, then the one with the larger absolute deviation comes first, and of two equal ones the Goal with the smaller ID (D55).

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.

>   - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D55

> - **Decision:** D55 — The insight tie-break is approved, no longer a recommendation: absolute deviation descending, then Goal ID ascending. Affects BR-027, FR-037, EPIC-07, PRD §10.

#### D57

> - **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 3, 25, 27, 31

> 3. Sections appear in order: Summary Cards, Attention Comparison, Focus Goals, Insights.

> 25. MVP insights cover Unplanned Attention, Underallocated Plan, Missing Activity, and largest Planned-vs-Actual deviations.

> 27. With No Actual Data, suppress deviation insights; Missing Activity messaging remains possible.

> 31. Display **at most four insights** in this order: Missing Activity → Underallocated Plan → Unplanned Attention → largest absolute deviations.

#### §4 Underallocation

> **Underallocation:** `unallocatedPlannedPct = 100 - sum(plannedPct for goals in selected snapshot)`. A confirmed plan totaling <100% is allowed by EPIC-06 and marked **Needs Review** (a current or future plan with an inactive Goal is marked too, BRD BR-019; its unallocated share is not affected). This is distinct from Unplanned Attention, which is actual time outside selected Focus Goals. Never equate the two.

#### §5 Insights section

> - Insights: up to four rule-based, actionable messages; only render those supported by data.

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current.

#### §5 state Plan without Contributions

> | Confirmed plan + no Contributions | 0 min | No Actual Data | Planned shown; Actual/Δ unavailable | No Actual Data; Missing Activity may appear |

#### §5 CTA eligibility correction

> **CTA eligibility correction (Screen 06):** Show **Add Contribution** only if there is an eligible Goal for contribution creation. **Add Contribution** navigates to `/contributions` with the Add Contribution dialog open; the Dashboard has no dialog of its own (BRD D57). If none exists, guide the user to create a Project/Goal (e.g., **Create First Project** when no Project exists). With a Project and no Goal, the empty state names the Project (when there is one) or the number of Projects and offers **Create First Goal**; there is no Projects panel (BRD D58; A7). The Create Weekly Plan CTA must respect EPIC-06 eligibility; it must not promise a valid plan without selectable Goals.

#### §5 Insights Rules

> 1. **Missing Activity:** Show when a confirmed plan exists but total tracked time is zero; do **not** infer it from Actual < Planned. Do not label a Goal with positive actual minutes as having no activity merely because it underperformed its planned share.

> 2. **Underallocated Plan:** Show only when total Planned Attention of the selected confirmed snapshot is **<100%**. E.g., 40% + 30% + 20% = 90%, so 10% unallocated. A 100% plan must never show this insight.

> 3. **Unplanned Attention:** Show when a confirmed snapshot and positive tracked time exist and unplannedMinutes > 0; compute its share from exact minutes.

> 4. **Deviation Insights:** Only for Goals in selected snapshot with actual data and absolute unrounded deviation ≥10 pp. Rank by largest absolute deviation; display signed direction and both Actual and Planned.

> 5. **Ordering/cap:** Missing Activity, Underallocated Plan, Unplanned Attention, then deviations in descending absolute magnitude; show at most four messages.

> 6. **Tie-breaking:** Deterministic selection is required when equal absolute deviations occur. **Approved rule (BRD D55, BR-027; a recommendation until 2026-12-21):** order by absolute deviation descending, then Goal ID ascending as a stable final tie-breaker. Do not preferentially label a positive or negative deviation as uniquely largest when magnitudes tie without applying the documented rule.

> 7. With no confirmed plan, do not generate insights implying a Planned baseline. With No Actual Data, suppress actual deviation and unplanned-time insights.

#### AD-04, AD-11, AD-13

> **AD-04 — Original Plan vs Actual.** Select Original → use first confirmed snapshot → reclassify Contributions by Original Goal membership → recompute Focus/Unplanned and insights; raw time unchanged.

> **AD-11 — Review Insights.** Evaluate deterministic rules on selected week and snapshot → order by approved priority → show up to four valid insights.

> **AD-13 — Open Weekly Focus.** Select Edit Plan → open `/weekly-focus?week=YYYY-MM-DD` with selected week context; historical planning restrictions still apply.

#### AD-AC, structure and navigation

> - **AD-AC-04:** Sections appear in order Summary → Comparison → Goals → Insights, not as mutually exclusive tabs.

> - **AD-AC-08:** Edit Plan opens Weekly Focus with selected week context and obeys past-week restrictions.

> - **AD-AC-16:** No synthetic Alignment Score is displayed.

#### AD-AC, plan comparison and states

> - **AD-AC-21:** Switching baselines updates Planned values, snapshot membership, Focus/Unplanned aggregates, Goal rows, and insights; raw Contributions and Tracked Time remain unchanged.

> - **AD-AC-29:** Add Contribution CTA appears only with an eligible Goal; otherwise offer relevant Project/Goal onboarding.

> - **AD-AC-30:** Confirmed plan + no Contributions shows Planned but No Actual Data for Actual, Focus/Unplanned, and Δ.

> - **AD-AC-31:** Previous Week without confirmed plan shows historical Contributions and no retrospective Create Plan.

#### AD-AC, insights

> - **AD-AC-35:** Insights use deterministic rule-based logic without AI generation.

> - **AD-AC-36:** Unplanned Attention insight uses positive time outside selected Focus.

> - **AD-AC-37:** Underallocated Plan insight appears only when selected snapshot Planned total <100%.

> - **AD-AC-38:** Missing Activity requires a confirmed plan and zero total tracked time; it is not inferred from underperformance.

> - **AD-AC-39:** Deviation insights require absolute unrounded difference ≥10 pp.

> - **AD-AC-40:** No Actual Data suppresses actual deviation insights; Missing Activity may appear.

> - **AD-AC-41:** Insights use the selected Original/Current baseline and reclassification.

> - **AD-AC-42:** Insights update after relevant data changes.

#### AD-AC, derived

> - **AD-AC-45:** Display no more than four insights, ordered Missing Activity → Underallocated → Unplanned → descending absolute deviations.

> - **AD-AC-46:** Equal absolute deviations resolve through a documented deterministic tie-breaker: absolute deviation descending, then Goal ID ascending (BRD D55).

> - **AD-AC-48:** An underallocated sample/state must use mathematically consistent Planned values (e.g., 40% + 30% + 20% = 90%, unallocated 10%).

> - **AD-AC-51:** Add Contribution on the Dashboard opens `/contributions` with the Add Contribution dialog open; the Dashboard shows no Add Contribution dialog (BRD D57).

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

>    - pure functions and Zod schemas (valid and invalid cases, boundaries);

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, numbers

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
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-07 — Insights section, plan link, baseline

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

> - For a past week the plan link reads **View Plan** instead of Edit Plan.

### docs/stories/epic-07/decisions.md

#### D-07-01

> - **Status:** DECIDED

>   1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>      steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>      details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>      `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>      the web's.

>   3. Web: the page with its period and cards, then one story per section in page order. The version
>      choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>      Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>      stories that use the link. Then the states without a plan, the Previous Week, the Updated
>      notice.

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-03

> - **Status:** DECIDED

> - **Decision:** The empty states need to know whether there is a Project, its name when there is
>   one, whether there is a Goal and whether one is eligible. The delivered reads of active
>   Projects, Goal counts (archived Goals included) and eligible Goals answer this, so no api story
>   is cut for it. The page reads them only where a state needs them: a current week without a plan,
>   and the Missing Activity link. An eligible Goal is the same for a plan and for a new
>   Contribution: Active, not archived, in an Active Project (BR-014, BR-022).

#### D-07-06

> - **Status:** DECIDED

> - **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
>   delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
>   skeleton of the section it delivers, together with that section. No skeleton stands for a section
>   that does not exist yet.

#### D-07-08

> - **Status:** DECIDED

> - **Decision:** On the Dashboard the Needs Review badge stands in the Total row of the Attention
>   Comparison and is shown only while the Planned total of the chosen version is below 100%. The
>   second reason of BR-019 (D44), an inactive Goal in the Current Plan of the current or a future
>   week, is not shown as Needs Review on the Dashboard: the inactive Goals carry their own badges in
>   the rows, and the full mark with its reasons stays on Weekly Focus. The Dashboard answer needs no
>   flag for it and the web makes no second request.

## Existing code

Paths under `apps/web/src/` unless they start otherwise; `gate/` = `features/analytics/components/dashboard-gate/`.

| What | Where | Use |
| --- | --- | --- |
| `insights` of `DashboardVersionResponseDto` (`GET /api/v1/analytics/dashboard`): union on `kind` — `missing_activity`; `underallocated_plan` `{ unallocated }`; `unplanned_attention` `{ unplanned }`; `deviation` `{ goalId, plannedAttention, actual, deviation }` | `@archipelago/api-client` types; dependency spec → Response DTO | already in display order, at most four, unrounded; consume as given. No new endpoint, error or vector set |
| `getDashboard`, `DashboardVersion`, `toDashboardVersion` | `lib/api/get-dashboard.ts` | extend: today it drops `insights`; type and shape check must cover them |
| `DashboardGate` → `viewOf(version)` | `gate/index.tsx` | server-renders each version's sections; add the Insights section there. Without a plan it returns before the sections, so AC-3's "not rendered" needs no new branch |
| `DashboardVersionView`, `DashboardSections` | `features/analytics/types.ts`, `gate/dashboard-sections.tsx` | add a slot after `focusGoals`; the version choice then covers AC-2 |
| `FocusGoalsSection`, `*_TITLE_ID` | `gate/focus-goals-section.tsx`, `features/analytics/constants.ts` | example of a section card named by its `h2` |
| Goal name of a deviation | `version.goals` by `goalId` | the insight has no name; api guarantees the Goal is in the same version |
| Time outside the plan | `version.unplannedMinutes` | the mockup's duration in the Unplanned text |
| `formatShare`, `formatPercent`, `formatPercentagePoints`, `formatDuration`, `formatMessage` | `@/features/i18n` | Actual and Unplanned; Planned and unallocated; signed deviation; time. "<0.1%" and the real minus are built in |
| `weeklyFocusHref(locale, { week, tab: 'plan' })` | `@/features/focus`; used by `plan-link-gate/index.tsx` | Edit Plan link |
| `addContributionHref(locale)` | `@/features/contributions` | Add Contribution link (US-07-04-web); analytics does not import this feature yet |
| `requireEligibleGoals(locale)` | `@/features/focus` | `null` on failure, redirects on an ended session; follows every page of the read; not wrapped in `React.cache` |
| Labels `focus.plan.edit`, `contributions.add.action` | `features/i18n/messages/{en,uk}.json` | reuse for the two links; insight texts are new keys under `dashboard` |
| `.icon-link`, `.hint-line`, `.line-icon`, `.section-card`, `.section-title` | `styles/components.css` | exist; the tinted icon circle is so far inline in `gate/summary-card.tsx` (`size-10`, mockup insight `size-9`) — pattern 09 on a second use |
| `DashboardFallback` | `features/analytics/components/dashboard-fallback/index.tsx` | draws two section skeletons; add the third (D-07-06) |
| Fixtures and specs that change with the type or the texts | `test/fixtures/dashboard-week.ts`; `lib/api/get-dashboard.spec.ts`; `features/i18n/utils/app-shell-messages.spec.ts` (asserts the whole `dashboard` object); `dashboard-fallback/index.spec.tsx`; `gate/*.spec.tsx` | extend |
| `dashboardData(page, { hasTime, hasPlan, versions })` | `apps/web/e2e/dashboard-data.ts` | one version is always 100%; `hasTime: false` gives Missing Activity with an eligible Goal; `versions: 2` gives Original 60 / 40 at 50% each (deviations ±10) and Current with Unplanned 50% and one deviation −50. No option for an underallocated plan or for no eligible Goal |
| Browser checks of the page | `apps/web/e2e/dashboard.browser-spec.ts`, `no-horizontal-scroll.browser-spec.ts` | extend: Tab path to the insight links, 320 px in `en` and `uk` |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Who picks, orders and caps the insights? | The api; the web renders the list as given and applies no threshold, sort or cap | dependency spec; module map → `analytics` |
| R2 | When is the eligible Goals read made? | Only for the current week with a plan and no tracked time, once for both versions; every other Dashboard makes no second request. It can start only after the Dashboard read, which gives the tracked time | D-07-03; `missing_activity` holds for both versions or for none |
| R3 | What if that read fails? | The insight is shown without the link; the rest of the Dashboard stays, no toast. An ended session redirects as in every gate | `ContributionAddAction`, `ContributionListEmptyGate` (no action when the read failed); `requireEligibleGoals` |
| R4 | No eligible Goal: does another link replace Add Contribution? | No, text only. The Project / Goal onboarding half of AD-AC-29 is the Empty Dashboard's | story AC-4; epic §5 CTA correction ("Screen 06"); D-07-03 → US-07-06-web |
| R5 | Where does Edit Plan lead? | The Plan tab of that week, as Edit Plan in the header; the open form is page state with no URL, although the mockup link opens its edit state | `PlanLinkGate`; AD-13; `weeklyFocusHref` |
| R6 | Does the Goal in a deviation link to Goal Details? | No; the name is plain text, the links are in the two tables above | mockup `dashboard.js` → `insights`; story AC-4 |
| R7 | Form of an insight | List item: decorative icon in a tinted circle, title, one sentence, optional link with an arrow. A deviation title says above or below the plan and names the Goal; its sentence gives Actual, Planned and the signed pp | mockup; README precedence |
| R8 | Do inactive Goals produce an "underallocated" text? | No; only the Planned sum does | D-07-08; Insights Rule 2 |
| R9 | Do the insights follow new data? | Yes, they come with the one Dashboard read, repeated on return to the page and on a revision change | `requireDashboard`; module map → page re-read |

## Questions for the human

None is blocking: each has a recommended answer the specification can start from.

### Q1 [copy] — texts for the Previous Week

- **Question:** The mockup has one text per case, written for the current week: "Nothing stands out
  this week: the recorded time follows the plan." and "The week has a confirmed plan, but no time is
  recorded yet." Do these two get a Previous Week variant?
- **Why it matters:** the section is also drawn for the Previous Week, where "this week" is wrong and
  "yet" promises time that a finalized week cannot get. It adds keys and test cases.
- **Recommended:** yes, `current` / `previous` variants, as `dashboard.comparison.noTime` has. Previous:
  "Nothing stands out that week: the recorded time follows the plan." / "Того тижня нічого не
  вирізнялося: записаний час відповідає плану."; "That week has a confirmed plan, but no time is
  recorded." / "Той тиждень має підтверджений план, але часу не записано."

### Q2 [navigation] — Edit Plan under the Original Plan

- **Question:** In the current week the user looks at the Original Plan, which was underallocated,
  while the Current Plan is not. Does the Original's Underallocated Plan insight still link to Edit
  Plan, which opens the Current version?
- **Why it matters:** the link then leads to a plan where nothing is missing, and an edit never
  changes the Original version. Hiding it adds a condition on the version.
- **Recommended:** keep the link: story AC-4 and the mockup condition it on the current week only, and
  the header offers the same link in both views. Alternative: link only from the Current version.

## Needs an ADR

None.

## Drift

- Mockup Loading draws two section skeletons; D-07-06 (owner, clarification) says each story adds the
  skeleton of its section, so there are three.
- Mockup and its note draw Add Contribution in every current week without time; AD-AC-29 and the story
  require an eligible Goal.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`; texts and markup are in `dashboard.js` →
`insights()`.

| File | States |
| --- | --- |
| `01-dashboard.html` | `insights` (five valid, four shown), `no-insights`, `original`, `unplanned`, `negative`, `positive` (tie), `underallocated`, `loading` |
| `05-dashboard-empty.html` | `no-actual` (Missing Activity with the link) |
| `09-dashboard-previous.html` | Not Finalized, Finalized: no links in the insights |
