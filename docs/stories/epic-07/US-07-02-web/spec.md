---
artifact_type: specification
story: US-07-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T14:10:34Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T14:09:20Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-02-web — Compare Planned and Actual Attention on the Dashboard

## Summary

The Dashboard gets its second section, the Attention Comparison: Planned, Actual and Δ per Focus
Goal, with an Unplanned Attention row and a Total. Two pills choose the Current or the Original
Plan for the table and for the Summary Cards. The page header links to the week's plan.

## Acceptance criteria

- **AC-1** Given a confirmed plan and tracked time, then the Attention Comparison under the Summary
  Cards is a table with a row per Focus Goal of the version, in the api's order, also when the Goal
  is no longer active: its name as a link to Goal Details, at most one state badge, its Project,
  Planned, Actual with its time, and Δ in percentage points with one decimal and a sign ("+15.0 pp",
  "−10.0 pp"; "0.0 pp" when it rounds to zero). A Goal without minutes has Actual 0.0%.
  _(AD-AC-04, 14, 15, 17, 22, 23; BR-024, BR-026, BR-027; C2)_
- **AC-2** Given that table, then the Unplanned Attention row lists the Goals outside the version
  with share and time, or says there are none, and has "—" for Planned and Δ. The Total shows the
  Planned sum, 100.0% and Tracked Time; it carries Needs Review only while that sum is below 100%,
  whatever the state of the Goals. No row is adjusted to reach 100.0%; a button in the Total
  explains the rounding on hover, focus and tap.
  _(AD-AC-12, 44, 48; BR-019, BR-025, BR-026; D-07-08)_
- **AC-3** Given two different versions, then the pills Current Plan v‹n› (pressed at first) and
  Original Plan v1 choose the version. Original changes the rows, the Planned column and its
  number, Needs Review, and the Focus and Unplanned cards; Tracked Time stays. A change of the
  period returns to Current; a background re-read keeps the choice. With one version there are no
  pills. _(AD-AC-19…21, 43; AD-04; decision 29; FR-035; epic §11; D-05-18)_
- **AC-4** Given a plan and no Contributions, then the table stays with its Planned values and
  Needs Review rule, Actual and Δ are "—" as the matrix below states, no 0% is shown, and there is
  no rounding button and no line about outside Goals. The pills work as in AC-3.
  _(AD-AC-30; BR-025)_
- **AC-5** Given no confirmed plan, then the section shows its heading, two disabled pills and a
  block with a title and a text, no table, button or link. The Current Week has one text with
  tracked time and another without; the Previous Week has its own title and text, with "that
  week". _(AD-AC-24; decision 24; C1, C3, C4)_
- **AC-6** Given a plan, then the page header has a link to `/weekly-focus?week=<weekStart>`: Edit
  Plan for the Current Week, View Plan for the Previous Week. Without a plan, while loading and on
  the Load error there is none. _(AD-AC-08; AD-13; decision 28; BR-020)_
- **AC-7** Given the read is running, then a skeleton of the section stands under those of the
  cards; given it fails, then the one Load error of the page replaces cards and comparison.
  _(D-07-06; epic §11; R10)_

AC-5 is part of the story's AC-4, AC-6 its AC-5; AC-7 is from the Spec checklist.

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Focus Goals section; Insights, also their change with the version (AD-AC-21, BR-027) | US-07-03-web; US-07-05-web |
| The unallocated % in words (BR-019) | US-07-05-web; here the Planned sum and the badge show it |
| Needs Review for an inactive Goal | stays on Weekly Focus (D-07-08) |
| Create Weekly Plan, Empty Dashboard | US-07-06-web |
| Past-week badges and banners, link to the week's Contributions (decision 18) | US-07-07-web |
| Updated notice; Review Week (decision 28) | US-07-08-web; EPIC-08 (D-07-02) |
| Read-only past week (BR-020) | delivered by Weekly Focus |
| "Permission denied" state (epic §11) | the read answers no `403` (dependency spec) |
| Bars in the table; score | owner, 2026-12-23 (R5); AD-AC-16 |
| Real Safari | US-07-01-ops (D-07-01) |

## Design — web

### Route

| Item | Design |
| --- | --- |
| `(protected)/dashboard/page.tsx` | Server, no new route, param or redirect. `PageHeader` gets `actions`: `PlanLinkGate` in its own `PeriodBoundary` with a `null` fallback. The body keeps one `PeriodBoundary`, now with `DashboardGate` and `DashboardFallback` |
| Reads | both gates use the cached `requireDashboard`; no second request |
| Version choice | page state, not the URL (epic §11) |

What happens to the choice:

| Event | Choice |
| --- | --- |
| Period changed | Current: `PeriodBoundary` is keyed by the period and remounts its content |
| Bare URL ↔ `?period=current`; `router.refresh()` | kept: same key, same component |
| A re-read fails, later succeeds | Current: the Load error replaced the component |
| The page is left and opened again | kept while the router keeps the hidden page (`02-guides/preserving-ui-state.md`), else Current |

### Components

`features/analytics/`:

| File | Role |
| --- | --- |
| `components/dashboard-gate/` | renamed from `summary-gate/`. Server gate: `DashboardLoadError`, the no-plan view, or `DashboardSections` with the server-rendered parts of each version |
| … `dashboard-sections.tsx` | Client. Props `current`, `original \| null`, each `{ number, summary, comparison }` (two `ReactNode`s). Calls `useComparedVersion`; draws the chosen `summary`, then `ComparisonSection` with the pills and the chosen `comparison`. The pills stay mounted, so the focus stays on the pressed one |
| … `comparison-section.tsx` | `section.card.section-card` with `.section-heading-row`: `h2.section-title`, and the pills, when given, in a `role="group"`; then `children` |
| … `comparison-table.tsx` | the description line and the table of one version |
| … `no-plan-comparison.tsx` | `ComparisonSection` with two disabled pills and the inline `StateBlock` |
| … `summary-cards.tsx` | takes the version to show, or `null`; `summaryShares` takes the same |
| … `no-value.tsx` | `{ label }`: `aria-hidden` "—" with the `sr-only` label; `summary-card.tsx` uses it too |
| `components/dashboard-fallback/` | renamed from `summary-fallback/`: the three cards, then a `card section-card` with a heading bar and three row bars, in the one `role="status"` |
| `components/plan-link-gate/` | Server gate: `ButtonLink` `outline`, or nothing |
| `utils/deviation-tone.ts` | `deviationTone(value)`: ≥ 0.05 `text-info`; ≤ −0.05 `text-warning-text`; else muted |
| `types.ts`, `constants.ts`, `index.ts` | the part type of a version; the id of the section's `h2`; the new gate and fallback names |

`original` is passed only when `original.version !== current.version` (R2).

Moved out of `features/focus`, with their specs, never copied (pattern 08, R12). Weekly Focus
looks the same except for the two changes marked *:

| Part | To | Change |
| --- | --- | --- |
| `RoundingInfo` with `useTapTooltip` | `components/ui/rounding-info/` | the text wraps: `max-w-56` as in the mockup *; today it is one line, which a phone would cut off. The hook and its type `UseTapTooltip` live in this folder |
| `NeedsReviewBadge`, `GoalStateBadge`, `PlanGoalCell` | a folder each in `components/ui/` | none |
| `useComparedVersion` with its type; `planGoalState`, `plannedTotalOf`; `PlanGoalState` | `src/hooks/`; `src/lib/utils/`; `src/types/` | none |
| `TotalHeaderCell` | `components/ui/total-header-cell/` | `label` becomes a `ReactNode`, for the badge |
| `ActualCell` | `components/ui/actual-cell/` | takes a `number`, not `null`; the bar becomes optional `children`, passed by Weekly Focus only; its time takes `group-hover:text-foreground` * |

`weeklyFocusHref` stays in `focus` and is exported from its `index.ts`.

Other changes:

| File | Change |
| --- | --- |
| `features/i18n`: `formatPercentagePoints(locale, value)` | new named style (ADR-020): one decimal, sign except for a value that rounds to zero, U+2212 as minus, plain spaces, unit from `common.percentagePoints` |
| `components/ui/pill-button` | `disabled?: boolean` (native attribute); `onClick` optional, for a Server Component |
| `styles/pill-variants.ts` | the disabled look of `buttonVariants`: `disabled:pointer-events-none disabled:opacity-60` |
| `styles/theme.spec.ts` | pairs `info` and `warning-text` on `card` and on `muted`, 4.5 each; the tokens exist |

### Table

Columns: Focus Goal, Planned (v‹n›), Actual, Δ (`abbr` with the title of the Strings table). From
`sm` all four are shown; below it Planned and Δ are hidden and stand as one `.data-table-figures`
line under the name.

| Row | Planned | Actual, with time | Δ, with time | Actual, no time | Δ, no time |
| --- | --- | --- | --- | --- | --- |
| Focus Goal | `formatPercent` | `ActualCell` | `formatPercentagePoints`, toned | "—", No actual data | "—", No actual data |
| Unplanned Attention | "—", Not planned | `ActualCell` | "—", Not compared | "—", No actual data | "—", Not compared |
| Total | sum | rounding button, then 100.0%; Tracked Time under it | empty | "—", No actual data | "—", No actual data |

- The text after "—" is its `sr-only` label. The Unplanned Δ never has a value,
  so it keeps "Not compared" without time (BR-025).
- Line below `sm`: a Goal "Planned: 40% · Δ −10.0 pp", without time "Planned: 40%"; the Total
  "Planned: 90%"; Unplanned Attention none.
- Unplanned Attention: `Zap` icon (`aria-hidden`) and name; under them the outside Goals in the
  api's order, each a link to Goal Details, then share · time; with none, one line says so. Without
  time neither (R6).
- Needs Review stands beside "Total" while the Planned sum is below 100, with or without time.
- The web adds up only the stored Planned integers (R1); all else is the api's value, formatted.
- Muted text on `muted` has 4.39:1 (§9a wants 4.5). In a body row a muted Δ, "—", the time and the
  line below `sm` take `group-hover:text-foreground`; in the Total row "—",
  Tracked Time and the line are `foreground`. `.data-table-figures` itself does not change.
- Numbers do not wrap (`whitespace-nowrap`); names use `wrap-anywhere`.

### UI states

| State | Header link | Cards | Comparison |
| --- | --- | --- | --- |
| Loading, first or after a period change | none | skeletons | skeleton |
| Load error, Try again pending | none | replaced by the one error block | none |
| Plan and time, one version | shown | Current | description, table |
| Plan and time, two versions | shown | chosen version | pills, description, table |
| Plan, no time | shown | "—", No actual data | pills by the same rule; the no-time line; table |
| No plan, Current Week, time | none | "—", No confirmed plan | disabled pills; block, text with time |
| No plan, Current Week, no time | none | same | disabled pills; block, text without time |
| No plan, Previous Week | none | same | disabled pills; the Previous Week's block, with or without time |
| Session ended | redirect by `redirectIfSessionEnded` | | |

### Design

- Mockups: `01-dashboard.html` (Default, Original vs Actual, Unplanned Attention, Negative and
  Positive Deviation, Underallocated Plan, Rounding tooltip, Loading: its first section block),
  `05-dashboard-empty.html` (No Weekly Plan + Activity, Plan + No Actual Data),
  `09-dashboard-previous.html` (Not Finalized for View Plan, No Confirmed Plan).
- Over the mockup: one state badge, first of Project archived, Archived, Completed (C2); no action
  in the block (C1); "that week" on the Previous Week, also in the no-plan text, where the mockup
  says "This week" (story AC-4, C3); native disabled buttons (C4); the shared cells keep the
  look of Weekly Focus.
- Header link: icon `Pencil` (Edit) or `Eye` (View), `w-full whitespace-nowrap sm:w-auto`.
- `StateBlock`: `inline`, `CalendarX`, `bg-muted text-muted-foreground`.
- Table in `card data-table-card` with the `.data-table*` classes. No new token or shared class.
  Light theme only (NFR-007).

### Strings

New keys (BR-032), under `dashboard` unless they start with `common`:

| Key | en | uk |
| --- | --- | --- |
| `common.percentagePoints` | {value} pp | {value} в. п. |
| `viewPlan` | View Plan | Переглянути план |
| `comparison.title` | Attention Comparison | Порівняння уваги |
| `comparison.currentPlan` | Current Plan | Поточний план |
| `comparison.currentVersion` | Current Plan v{version} | Поточний план v{version} |
| `comparison.originalPlan` | Original Plan | Початковий план |
| `comparison.originalVersion` | Original Plan v{version} | Початковий план v{version} |
| `comparison.description.current` | Actual is each goal's share of all the time recorded this week; Δ is Actual minus Planned, in percentage points. | Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня; Δ — це фактична мінус запланована, у відсоткових пунктах. |
| `comparison.description.previous` | Actual is each goal's share of all the time recorded that week; Δ is Actual minus Planned, in percentage points. | Фактична увага — це частка кожної цілі в усьому часі, записаному того тижня; Δ — це фактична мінус запланована, у відсоткових пунктах. |
| `comparison.noTime.current` | No time is recorded for this week yet, so only the plan is shown. | За цей тиждень ще не записано часу, тож показано лише план. |
| `comparison.noTime.previous` | No time is recorded for that week, so only the plan is shown. | За той тиждень не записано часу, тож показано лише план. |
| `comparison.deviation` | Deviation: Actual minus Planned | Відхилення: фактична мінус запланована |
| `comparison.notCompared` | Not compared | Не порівнюється |
| `comparison.noPlan.title` | No weekly plan | Немає тижневого плану |
| `comparison.noPlan.withTime` | Time is recorded this week, but there is no confirmed plan to compare it with. | Цього тижня записано час, але немає підтвердженого плану, з яким його порівняти. |
| `comparison.noPlan.withoutTime` | There is no confirmed plan to compare with yet. | Підтвердженого плану для порівняння ще немає. |
| `comparison.noPlan.previous` | That week ended without a confirmed plan. A plan cannot be added afterwards. | Той тиждень завершився без підтвердженого плану. Додати план пізніше не можна. |

Reused, same words as the mockup:

| From | Keys |
| --- | --- |
| `dashboard.summary` | `noActual`; `noPlan` (title of the Previous Week's block); `unplanned` |
| `focus.comparison` | `versionGroup`, `plannedColumn`, `actualColumn`, `plannedLine`, `notPlanned`, `allPlanned`, `aboutRounding`, `rounding` |
| `focus.plan` | `columns.goal`, `total`, `needsReview`, `edit` (Edit Plan) |

### BFF and data

- No BFF route, no TanStack Query, no new request (ADR-019).
- `lib/api/get-dashboard.ts`: `DashboardWeek` gets `original`, and both versions become
  `DashboardVersion`: `version`, `focus`, `focusMinutes`, `unplanned`, `unplannedMinutes`, `goals`
  (the fields of `AttentionPlannedGoal` plus `deviation: number | null`), `unplannedGoals`
  (`AttentionGoal`). Priority, progress, all-time minutes and insights stay dropped.
- The row and version checks private to `get-week-attention.ts` (`toGoal`, `toPlannedGoal`,
  `toVersion`) move to one shared file in `lib/api`; the Dashboard adds only its own fields.
- Body check, new: `deviation` is a finite number with tracked time and `null` without; `original`
  and `current` are both `null` or both valid. Otherwise `unexpectedFailure`.
- Errors as delivered: `session_*` redirects, any other failure is the Load error.

### Accessibility

| Topic | Rule |
| --- | --- |
| Tab order | plan link, period pills, version pills, then in the table the Goal links, the outside Goal links, About rounding. Disabled pills are not in it |
| Version pill, Enter or Space | the focus stays on the pill; `aria-pressed` moves |
| Rounding button | opens on focus, hover and tap; Escape closes it and keeps the focus |
| Names | table `aria-labelledby` the `h2`; `th scope="col"` and `th scope="row"`; group "Plan version to compare"; disabled pills have `aria-pressed="false"` and no number |
| Not colour alone | Δ carries its sign, the badges and "—" text, the pressed pill weight and `aria-pressed` (NFR-005) |
| 320 px | two columns; header link full width; pills wrap; no horizontal page scroll (NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: rows, both locales | component | table named by the `h2`, four column headers with the version number; per Goal, in order: link, Project, Planned, Actual with time, Δ; the line below `sm` with Planned and Δ; description by period |
| AC-1: Goal with 0 minutes; share under 0.05 | component | "0.0%", "0 min", Δ = −Planned; "<0.1%" |
| AC-1: inactive Goals | component | each keeps its row; archived and Completed → only Archived; in an archived Project → only Project archived |
| AC-1: `formatPercentagePoints` | unit | 15, −10, 0, ±0.04, ±0.05 and a third in both locales: sign, U+2212, "0.0" unsigned, unit, no special spaces |
| AC-1: `deviationTone` | unit | the same values: tone and shown sign agree |
| AC-1: Δ colours | unit (`theme.spec.ts`) | the four contrast pairs |
| AC-2: Unplanned Attention | component | outside Goals as links with share and time, in order; with none the line and "0.0%"; "Not planned", "Not compared" |
| AC-2: Total | component | sum, also in the line below `sm`; "100.0%", Tracked Time; three equal shares read 33.3% beside it |
| AC-2: Needs Review | component | sum 90 → badge; sum 100 with an archived Goal → none |
| AC-2: rounding button | component, existing | `rounding-info.spec.tsx` (moves): "is a button named "About rounding" that opens the text on keyboard focus in %s (AC-4)", "opens the text on hover (AC-4)", "opens on a click and closes on the next click, keeping the focus on the button (AC-4)" |
| AC-3: choice | component | a Goal only in v1: Original moves it from the outside list to the rows and changes the column number, Planned, Needs Review and both cards; Tracked Time stays; Current brings all back; focus stays on the pill |
| AC-3: one version | component | no group, no pill |
| AC-3: re-read, new values | component | new parts given while Original is chosen: Original stays, with the new values |
| AC-3: re-read, whole page | browser | Original chosen, a Contribution added by a BFF call, a window `focus`: Tracked Time changes, Original stays pressed |
| AC-3: bare URL ↔ `?period=current` | component, existing | `period-boundary/index.spec.tsx`, "keeps the old content in a transition from %s to %s (AC-5)", case `undefined` → `current` |
| AC-3: period changed | browser | Original, Previous Week, Current Week: Current is pressed |
| AC-4: plan, no time | component | the matrix, by cell and label; the line below `sm` has Planned only; no "%" outside Planned; no rounding button, no outside line; both period texts; badge when the sum is below 100; pills with two versions |
| AC-1, AC-5, AC-7: section order | component | the Summary cards stand before the comparison in `DashboardGate`, with a plan and without one, and their skeletons in `DashboardFallback` |
| AC-5: no plan | component | Current Week and Previous Week, each with and without time, both locales: title, text; two disabled buttons without a number; no table, no link |
| `PillButton` disabled | component | native `disabled`; a click calls nothing |
| AC-6: link | component | both labels and hrefs, both locales; none without a plan and on a failed read |
| AC-6, AC-7: page | component (page) | the link gate in `actions` in a `PeriodBoundary` with a `null` fallback; one `PeriodBoundary` in the body with `DashboardFallback` around `DashboardGate` |
| AC-7: skeleton; failed read | component | one status with the skeletons of cards and section; one error block, no table, no pills |
| Load error: Try again pending | component, existing | `dashboard-load-error.spec.tsx` (moves), "reads the page again once, busy and keeping the focus while pending (AC-6)" |
| Session ended | unit, existing | `require-dashboard.spec.ts`, "runs the session redirect for %s (AC-6)"; both gates read through it |
| BFF: `getDashboard` | unit | only the listed fields of both versions; refused: a missing or non-finite `deviation` with time, a number without time, one version `null`, a bad row |
| Strings | unit | `app-shell-messages.spec.ts` with the new texts |
| Weekly Focus unchanged | component, existing | `comparison-table.spec.tsx` ("shows the Actual bar from md only and the Planned line below sm on every Goal row (AC-7)"), `week-comparison.spec.tsx` |
| Accessibility: keyboard path | browser | two versions, a Goal outside Current, time: the focus after each step. From the plan link, Tab: Current Week, Previous Week, Current Plan, Original Plan. Enter: Original keeps the focus and is pressed. Shift+Tab: Current Plan; Enter: it keeps the focus and is pressed. Tab: Original Plan, each Goal link, the outside Goal link, About rounding, whose text opens. Escape: the text closes, the focus stays |
| 320 px, `en` and `uk` | browser | `scrollWidth <= clientWidth`: two versions with time on Current and on Original; no plan on the Current Week with and without time. With the rounding text opened, its box lies inside the viewport |
| 320 px: one version with time; plan without time; Previous Week without a plan; Loading | browser, existing | `no-horizontal-scroll.browser-spec.ts`, "Dashboard with ${state} has no horizontal scroll at 320 px (${locale}) (AC-2, AC-3)", both states; "Dashboard loading has no horizontal scroll at 320 px (${locale}) (AC-5)" |
| 320 px: Load error | manual, deferred | the row in `US-07-01-web/tests.md` → Deferred manual checks: same block; a browser check cannot make the server's read fail |

View Plan and a Previous Week with a plan are proven in component tests only: the BFF cannot plan a
past week (BR-020, R14).

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | rows "re-read, whole page" and "bare URL" |
| F2 | row "section order" |
| F3 | rows Session ended, Try again pending, 320 px; both weeks in the no-plan row |
| F4 | the keyboard row names every stop |
| F5, F6 | non-blocking; F5 is an Open point |

## Open points

- **For the owner (F5):** a page left open past Monday 00:00 keeps Original for the new week, and so
  does a return from Weekly Focus.
- **Browser data:** `dashboardData` makes one version of 100%. The second comes from
  `PUT /api/focus/plans/[week]` with `version: 1`; v1 needs a Goal that v2 drops, with time on it.
- **WebKit:** Tab and Shift+Tab take Alt.
- **New Ukrainian text** to read at acceptance: `noPlan.withoutTime`, `noTime.previous`,
  `noPlan.previous`.
- **Promote:** `formatPercentagePoints` to pattern 10; comparison, version choice and plan link to
  the module map.
