---
artifact_type: context
story: US-06-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T10:21:38Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 747590da5643 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
---

# US-06-11-web — Context

## Story in one line

The Comparison tab of `/weekly-focus?week=<Monday>&tab=comparison` reads the week's attention from
`GET /analytics/weeks/{week}/attention` (US-06-11-api) and shows one table for the compared
version — Current by default, Original by a pill (page state) — with each Focus Goal's Planned
(whole %) and Actual (one decimal from exact minutes, "<0.1%" for a tiny non-zero share, time
under it), an Unplanned Attention row that is always present and lists the outside Goals, and a
Total with the rounding Tooltip; No Actual Data when nothing is tracked, an empty block without a
confirmed plan, and Planned as a line under the Goal below `sm` (FR-033, BR-024…026, WF-AC-36…38,
40).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — attention terms

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

#### Glossary — missing-data states

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### FR-033

> - **Acceptance criteria:**
>   - Given a confirmed plan and logged time, then Original vs Actual and Current vs Actual are shown, with Unplanned Attention as a separate row.
>   - Given no Contributions in the week, then "No Actual Data" is shown instead of 0%.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — failures and inline status

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005 — requirement, Tables

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.


### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decisions 26, 27; §2.3 decision 29

> 26. Actual Attention for a Goal is its Contribution duration divided by all Contribution duration in the selected week, multiplied by 100.
> 27. Contributions outside the selected Weekly Focus appear as **Unplanned Attention** and remain included in the denominator.

> 29. If the week has zero Contributions, display **No Activity / No Actual Data**, not a misleading 0% for each Goal.

#### §3 Order of Focus Goals, Actual and Unplanned Attention

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

> | Actual Attention | Contribution-duration share across all recorded work for the selected week. |

> | Unplanned Attention | Actual share of Contributions attributed to Goals outside the selected plan version. |

#### §4.5 Actual and Unplanned Attention

> - For selected week W, `totalMinutes(W) = sum(durationMinutes of all eligible Contributions dated in W)`.
> - For Goal G, `actualPct(G, W) = 100 * minutes(G, W) / totalMinutes(W)` when `totalMinutes(W) > 0`.
> - For comparison against plan version V, `unplannedPct(V, W) = 100 * minutes(for Goals not in V, W) / totalMinutes(W)`.
> - Include all Contributions in the denominator, even if the Goal is outside the Focus. The `Unplanned Attention` grouping is relative to the version being compared (Original or Current), so its membership may differ across comparisons.
> - If `totalMinutes(W) = 0`, show `No Activity / No Actual Data`; percentages are undefined and should not be shown as 0%.
> - Contributions may be created/edited/deleted only under EPIC-04 rules; permitted changes recompute Actual without creating plan versions. Progress Events (EPIC-05) do not affect Actual.
> - Percentage display rounding must preserve underlying precision; the displayed sum may require a documented rounding strategy. Never mutate raw Contribution durations to force a visual 100%.

#### WF-08

> ### WF-08 — Compare Planned and Actual
> 1. Open Comparison for a week with Contributions.
> 2. Show Original vs Actual and Current vs Actual.
> 3. Include Unplanned Attention for work outside the compared version.
> 4. If no Contributions exist, show No Actual Data instead of 0%.

#### WF-AC-36, 37, 38, 40

> - **WF-AC-36:** Actual Attention uses all Contributions for the selected week; zero total duration displays No Actual Data.

> - **WF-AC-37:** Actual Attention per Goal equals its Contribution duration divided by all weekly Contribution duration.

> - **WF-AC-38:** Contributions outside the compared Weekly Focus version appear as Unplanned Attention.

> - **WF-AC-40:** Original vs Actual and Current vs Actual comparisons are available.

#### §7 states 12, 13; tabs

> | 12 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Original vs Current vs Actual | Distinct Original/Current allocations and Contribution-derived Actual; include Unplanned Attention. |
> | 13 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Unplanned Attention | Outside-Focus work shown separately, included in Actual denominator. |

> Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only.

#### §8 One owner; comparison queries

> - **One owner of the attention calculation.** Actual, Focus and Unplanned Attention (§4.5) are shown on Weekly Focus, the Dashboard (EPIC-07 §4) and Reflection (EPIC-08 §5.1, "do not implement a competing formula"). This epic is delivered first, so its api story puts the calculation behind one application contract that EPIC-07 and EPIC-08 reuse; the owning module (the `analytics` module is the candidate) is named in that story's specification.

> - Use URL query params as week-selection state and invalidate/re-fetch comparison queries when relevant Contributions change.

#### §9 Actual cases

> | No weekly Contributions | No Activity / No Actual Data, not 0%. |

> | Work outside selected plan | Unplanned Attention; included in denominator. |

> | Contribution edited in open week | Recompute Actual; no plan version. |

#### §12 rounding resolved

> - ~~Percentage rounding/display precision for Actual Attention and how to show small values while preserving accurate totals~~ — **resolved 2026-12-15 (owner):** BRD BR-026 applies here as on the Dashboard and in Reflection — exact minutes, one decimal, no row adjusted to reach 100.0%, a tooltip for rounding differences; a share that is not zero and rounds to 0.0% reads "<0.1%".

#### Shared MVP mobile release gate

> No screen of this epic has horizontal page scroll at 320 px width.


### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §4 rounding

> **Rounding:** Focus and Unplanned summaries are computed directly from precise minute totals; they are complementary before rounding. Independently rounded Goal rows may not sum to the displayed total. Explain with a tooltip: “Percentages are rounded for display; totals are calculated from exact tracked minutes.” Do not distort a Goal's percentage to force the displayed rows to sum to 100.0%.


### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.


### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.


### docs/adr/ADR-019-list-reads.md

#### Decision — server gate, one place

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.


### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, styles, numbers, server and client

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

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
> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.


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
>   semantics.

#### Foundations — Badges, Goal statuses

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Filters in the URL

> - **Filters in the URL** are a row of pill links with `aria-current`; no counts.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Comparison

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

#### EPIC-06 — Actual percentages

> - **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
>   minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
>   the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
>   is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
>   review was withdrawn the same day because it contradicted BR-026.)

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.


### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `GET /api/v1/analytics/weeks/{week}/attention` (`getWeekAttention`), types `WeekAttentionResponseDto`, `VersionAttentionResponseDto`, `AttentionPlannedGoalResponseDto`, `AttentionShareGoalResponseDto`, `AttentionGoalResponseDto`, `GetWeekAttentionData` | `packages/api-client/src/generated/types.gen.ts`; contract `docs/stories/epic-06/US-06-11-api/spec.md` (AC-1…AC-7, Response DTO) | the only read. `200` for any Monday, `no-store`; errors `400 validation_failed` (`week`), `401 session_invalid` / `session_expired`; no `403`/`404`. `original`/`current` `null` ⇔ no plan; `focus`, `unplanned`, every `actual` `null` ⇔ `trackedMinutes = 0`; shares unrounded; a planned Goal with 0 minutes has `actual: 0`; version `goals` in plan order, `unplannedGoals` minutes desc then `goalId`; every row has live `name`, `completed`, `archived`, `project` |
| Versions adapter: `satisfies …Data['url']`, shape guard, `apiFailure` with the `401` codes and `fields: ['week']`, `unexpectedFailure`, never throws | `apps/web/src/lib/api/list-weekly-plan-versions.ts` (`isRecord` from `get-weekly-plan.ts`) | template for `lib/api/get-week-attention.ts`; `toGoal`/`PlanGoal` do not fit (no `plannedAttention` on outside rows, extra `minutes`, `actual`) |
| Gate helper: result → data, session redirect, `null` = Load error | `features/focus/utils/require-plan-history.ts` | template for the attention read |
| `WeekTabGate`: reads History only when `tab === 'history'`; Comparison renders today only `WeekTabHeading` with `focus.page.sections.comparison` ("Planned vs Actual") | `features/focus/components/week-tab-gate/index.tsx` | add the Comparison branch here |
| `requireWeekView` + `weekBadgeKind` (`current`, `future`, `beyond`, `past`, `finalized`) | `features/focus/utils/require-week-view.ts`, `utils/week-badge-kind.ts` | link choice in the empty blocks (R5, R6) |
| `HistoryEmpty` (no-plan `StateBlock`, Go to Plan via `WeekMarkedLink` or none) and `HistoryBody` (past/finalized → no link) | `week-tab-gate/history-empty.tsx`, `history-body.tsx` | generalize to a tab no-plan block (icon, text); US-06-10-web clarification C3 left the extraction to this story |
| `WeekLoadError` | `features/focus/components/week-load-error` | Load error of the attention read |
| `PlanTable` Goal cell (Goal `Link` to `/${locale}/goals/{id}`, `GoalStateBadge` from `planGoalState`, Project line) | `week-tab-gate/plan-table.tsx`, `goal-state-badge.tsx`, `utils/plan-goal-state.ts` | the Goal row header; `planGoalState` takes `PlanGoal` but reads only `project.archived`, `archived`, `completed` |
| `WeekTabHeading` (`h2#week-tab-title`, badges slot, count slot) | `week-tab-gate/week-tab-heading.tsx` | the heading row with the pills |
| `formatPercent` (whole %), `formatDuration`, `formatInteger`, `formatMessage`, `getMessages` / `useI18n`; `intl-scan.spec.ts` forbids `Intl` outside `features/i18n` | `features/i18n` | Planned and time; the one-decimal share is a new named style (R3) |
| `ProgressBar` (decorative, `aria-hidden`, `size: 'sm'`) | `components/ui/progress-bar` | the bar beside Actual from `md` |
| `TooltipRoot` / `TooltipTrigger` / `TooltipContent` (Radix; opens on hover and focus, Esc closes); `TooltipProvider` is mounted only in `app-sidebar.tsx` | `components/ui/tooltip` | the rounding Tooltip needs its own Provider |
| `PillLink` (a `Link`, `aria-current="page"`, its class string inline) | `components/ui/pill-link` | not usable for page state (Q1); its classes move to `src/styles/` if shared (pattern 09) |
| Strings: `focus.page.sections.comparison`, `focus.history` Original / Current labels, `focus.plan.columns.goal` ("Focus Goal"), `focus.plan.total` | `features/i18n/messages/en.json`, `uk.json` | reuse; the rest is new (R9) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Server gate or BFF route + TanStack? | Server gate through a new `lib/api/get-week-attention.ts` and a `require…` helper, read only when `tab === 'comparison'` (as History). One read holds both versions, so the pill switches client state with no re-read; Contributions change on another page, so the tab is fresh by navigation or refresh. No route handler | ADR-019 Server gate; epic §8; web-patterns §6 |
| R2 | Does the web compute a share? | No. Planned row: `plannedAttention`, `actual`, `minutes`; Unplanned row: `unplanned`, `unplannedMinutes`; its list: `unplannedGoals` (`actual`, `minutes`); Total Actual time: `trackedMinutes`. Order as given. The web never sums minutes or adjusts a row | BR-024, BR-026; D-06-23; epic §8 One owner; api spec AC-2 |
| R3 | Where do one decimal and "<0.1%" live? | A new named style in `features/i18n` (ADR-020), with en/uk expectations in its spec; promoted to web pattern 10 at acceptance (backlog → First implementations). "<0.1%" when the share is > 0 and below 0.05 (Intl rounds 0.05 up to 0.1); `0` reads "0.0%". Measured here: en "33.3%", uk "33,3%"; the spec confirms with the repo's Node | README Actual percentages; BR-025; ADR-020 |
| R4 | Which state wins? | No plan (`current === null`) → no-plan block, whatever the time; plan and `trackedMinutes === 0` → No Actual Data in place of the table (heading and pills stay); else the table | BR-025; README Tabs; mockup `comparisonSection`, `noPlanTab` |
| R5 | No Actual Data link | "Go to Contributions" (`/${locale}/contributions`) only when `weekBadgeKind` is `current`; none on past, future, beyond | mockup notes "No Actual Data", "Future week · No Actual Data" |
| R6 | No-plan block | Shared with History: current, future and beyond → "Confirm a weekly plan to compare it with the time you record." with Go to Plan; past, finalized → the past text, no link; icon `chart-no-axes-column` | mockup `noPlanTab`; US-06-10-web clarification C2, C3 |
| R7 | Pills shown when? | Only when `original.version !== current.version`; labels "Current v<n>" and "Original v1"; Current selected by default; the choice is page state, reset per week, not in the URL | README Comparison; mockup note "12 Current vs Actual" |
| R8 | Rows | Planned rows: Goal cell (link, state badge, Project line, below `sm` "Planned: N%"), Planned (`hidden sm:table-cell`), Actual (share, time under it, bar from `md`). Unplanned row: `zap` icon, label, outside Goals as links with share · time, or "All recorded time went to the goals of this plan." when none; Planned "—" with sr-only "Not planned"; Actual its share and time (0 → "0.0%", "0 min"). Footer: Total, Planned total (line below `sm`), Actual "100.0%" with info button and `trackedMinutes` time | mockup `comparisonSection`; README Mobile, Tables |
| R9 | Copy | en/uk of title, pills group label "Plan version to compare", description line with version number, columns (Planned (vN), Actual), Unplanned Attention, Not planned, the all-planned line, No Actual Data title/text, Go to Contributions, the comparison no-plan text, About rounding and the Tooltip text are in `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` (`comparisonSection`, `noPlanTab`, `text`) | mockup; web-patterns §10 |
| R10 | Tooltip | The info button is named "About rounding" and described by the Tooltip; it opens on hover and keyboard focus; text as EPIC-07 §4 | README Actual percentages; mockup "12 Rounding tooltip" |
| R11 | Past and finalized weeks | The same table; the api answers any Monday; the past banner stays from US-06-19-web | mockup "14 Past Week · Comparison"; api spec AC-7 |
| R12 | Needs Review, reasons, highlights on Comparison? | None: the attention read carries no Needs Review; backlog v24 lists this story as not affected | backlog.md line 377 |
| R13 | 320 px | Automated: classes `hidden sm:table-cell` / `sm:hidden` asserted in component tests; the no-horizontal-scroll check is a deferred manual row for US-06-16-ops | NFR-006; stage contract Manual checks; backlog NFR-006 row |
| R14 | Focus share | `focus` / `focusMinutes` are not drawn on this tab (the mockup shows rows and Total only) | mockup `comparisonSection` |

## Questions for the human

### Q1 [a11y] — non-blocking

- **Question:** The version pills are page state, not a URL filter. Are they two `<button type="button" aria-pressed>` in a `role="group"` named "Plan version to compare", styled like the filter pills?
- **Why it matters:** README Foundations says URL filters are pill links with `aria-current`, and `PillLink` is a `Link`; README EPIC-06 Comparison says page state, so a link that does not navigate would be wrong. The choice fixes roles and names in the component tests.
- **Recommended:** toggle buttons with `aria-pressed`, the pill class string moved from `PillLink` to `src/styles/` and shared by both (pattern 09). A radiogroup would need arrow keys, which the README does not ask for.

### Q2 [bff] — blocking

- **Question:** The mockup's Total row shows the Planned total of the compared version, but `VersionAttentionResponseDto` has no `totalPlannedAttention`. How does the web get it?
- **Why it matters:** the web computes no business value; US-06-10-web showed the api's total. Options: (a) the web adds the stored `plannedAttention` of the version's Goals, for display only; (b) a small api story adds `totalPlannedAttention` to the version; (c) no Planned total.
- **Recommended:** (a). It is a sum of stored integers with no rule in it (no rounding, no Needs Review), `planAllocationOf` already sums Planned on the web, and it needs no api change. The Actual Total is "100.0%" whenever time is tracked (BR-024 Unplanned = 100 − Focus), so it is shown as that constant, not summed from rounded rows.

### Q3 [a11y] — non-blocking

- **Question:** The shared Tooltip (Radix) opens on hover and keyboard focus, not on a tap. Should the info button also open it on a tap?
- **Why it matters:** the epic must be usable at 320 px (NFR-006), where there is no hover. Without a tap, touch users cannot reach the rounding explanation.
- **Recommended:** keep the shared Tooltip, and let a click or tap on the info button toggle it (controlled `open`). The mockup draws only the open state.

## Needs an ADR

None. D-06-23 settled the owning module.

## Drift

- The mockup links the version pills (`ui.pill` with `href`). README EPIC-06 Comparison wins: page state (Q1).
- The mockup note "13 No unplanned time" says Unplanned "reads 0%". BR-026 and README Actual percentages win: one decimal, "0.0%".
- Story AC-1 cites FR-033 "with Unplanned Attention as a separate row"; README makes it a row that is always shown, also at 0. No conflict.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` with `weekly-focus.js` (`comparisonSection`, `noPlanTab`, `goalCell`): states **12 Current vs Actual**, **12 Original vs Actual**, **13 Unplanned Attention**, **13 No unplanned time**, **12 No Actual Data** (current week, with link), **12 Small shares** ("<0.1%"), **12 Rounding tooltip**, **12 Comparison · no plan**, **12 Future week · No Actual Data** (no link), **14 Past Week · Comparison**. Open with `?lang=uk` for Ukrainian; check 320, 640 and 1024 px.
