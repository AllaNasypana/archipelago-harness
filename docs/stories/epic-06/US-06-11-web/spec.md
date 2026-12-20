---
artifact_type: specification
story: US-06-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T10:40:32Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T10:39:52Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-11-web — Compare the plan with Actual Attention

## Summary

The Comparison tab reads `GET /analytics/weeks/{week}/attention` (US-06-11-api) in the gate and
shows one table for the compared version (Current, or Original by a toggle pill): Planned and
Actual per Focus Goal, an Unplanned Attention row and a Total with the rounding Tooltip. No Actual
Data, the no-plan block and the Load error replace it where they apply. The web computes no share.

## Acceptance criteria

- **AC-1** Given a confirmed plan and `trackedMinutes > 0`, then the card shows the one `h2`
  "Planned vs Actual", a description line naming the compared version's number, and one table
  named by that `h2` with columns Focus Goal, "Planned (v<n>)", Actual: one row per Goal of the
  compared version in the order given (Goal link, state badge, Project line; Planned
  `plannedAttention`; Actual its `actual` with `minutes` under it); then the Unplanned
  Attention row, always present (Planned "—" with sr-only "Not planned"; Actual `unplanned` with
  `unplannedMinutes`), listing each of `unplannedGoals` in the order given as a Goal link with
  share · time, or "All recorded time went to the goals of this plan." when none; then a Total
  row: Planned = sum of the version's stored `plannedAttention` (C1), Actual the constant
  "100.0%" (never summed from rows) with `trackedMinutes` under it. Past and finalized weeks show
  the same table; their banner is unchanged. _(story AC-1; WF-AC-37, 38; FR-033; BR-024; README → Comparison, Tables;
  R2, R8, R11, R14; C1)_
- **AC-2** Given the attention read with `original.version !== current.version`, then two toggle
  buttons "Current v<n>" and "Original v1" sit in the heading row in a group named "Plan version
  to compare"; Current is `aria-pressed="true"` on first render; pressing Original shows the
  Original table (its description number, Planned header, rows, Unplanned row and list, Planned
  total) and moves `aria-pressed`; the focus stays on the pressed button; pressing the pressed
  one changes nothing; the URL does not change; another week opens on Current. With equal
  versions there are no pills. _(story AC-1; WF-AC-40; README → Comparison; R7; C2)_
- **AC-3** Each Actual share (Goal rows, Unplanned row, its list) reads with one decimal from the
  api's unrounded value through `formatShare` (en "33.3%", uk "33,3%"); a value `> 0` and
  `< 0.05` reads "<0.1%" (uk "<0,1%"); `0` reads "0.0%"; no row is adjusted, so three equal
  shares read "33.3%" each beside a Total of "100.0%"; Planned stays a whole percent through
  `formatPercent`. _(story AC-2; BR-026; WF-AC-37; epic §12; README → Actual percentages; R3)_
- **AC-4** An icon button "About rounding" beside the Total's Actual opens the shared Tooltip
  "Percentages are rounded for display; totals are calculated from exact tracked minutes." on
  hover and on keyboard focus; a click or tap opens it when closed and closes it when open;
  Escape and blur close it; while open the button is described by it; the focus stays on the
  button. _(story AC-2; BR-026; EPIC-07 §4; R10; C3)_
- **AC-5** Given a confirmed plan and `trackedMinutes === 0` (current, future or past week),
  then the heading row (with its pills when AC-2 applies) stays and an inline state block "No
  actual data" / "No time is recorded for this week yet, so there is nothing to compare with the
  plan." replaces description and table; no percentage, no "0%" appears; on the current week
  (`weekBadgeKind` `current`) it links "Go to Contributions" to `/<locale>/contributions`, on
  any other week no link. A planned Goal reads "0.0%" only in the AC-1 table. _(story AC-3;
  WF-AC-36; BR-025; FR-033; R4, R5)_
- **AC-6** Given `current === null` (no confirmed plan, any `trackedMinutes`), then the `h2` and
  an inline block "No confirmed plan" with the chart icon show, never a table or "100%
  Unplanned": current, future and beyond weeks say "Confirm a weekly plan to compare it with the
  time you record." with "Go to Plan" (`tab=plan` of the same week); past and finalized weeks say
  the History past text with no link. Given the read fails (not a session code), then the `h2`
  and the Load error show, no pills, no table; a session code redirects. History keeps its
  no-plan block unchanged. _(story AC-4; BR-025; README → Tabs; R1, R4, R6)_
- **AC-7** Below `sm` the Planned column and the "Not planned" cell are hidden
  (`hidden sm:table-cell`) and each Goal row and the Total show "Planned: N%" under the name
  (`sm:hidden`); the bar beside Actual shows from `md` only; Goal names, Project lines,
  outside-Goal links and the Unplanned label wrap (`wrap-anywhere`); the
  page has no horizontal scroll at 320 px. _(story AC-5; NFR-006; README → Comparison, Mobile; R8,
  R13)_

## Out of scope

- Deviation (pp) and its "—" on the Unplanned row (BR-025 last sentence): BR-027, EPIC-07; this
  table has no Δ column.
- `focus` / `focusMinutes`, top-level `goals`, Needs Review, reasons, highlights (R12, R14;
  clarification → Out of scope).
- An api `totalPlannedAttention` (C1); arrow keys between pills (C2); the tap toggle for other
  Tooltip callers (C3).
- The Reflection link of past weeks (README → Past weeks: EPIC-08); the past banner stays from
  US-06-19-web (R11).
- Toasts: a read failure is the Load error block, never a toast (FR-049, README → Messages).
- Re-fetch on Contribution change (epic §8): Contributions change on another page; the gate reads
  again on navigation or refresh (R1, ADR-019 Server gate). No TanStack query.
- The 320 px no-scroll check and the keyboard pass: deferred to US-06-16-ops (Tests).

## Design — web

### Route

- No new route. `app/[locale]/(protected)/weekly-focus/page.tsx` already renders `WeekTabGate`
  inside `<Suspense>` (pattern 6); only the gate changes.
- The gate (Server Component) reads; `WeekComparison`, `PillButton`, `RoundingInfo` are the new
  `'use client'` leaves; both versions' bodies are rendered on the server and passed to
  `WeekComparison` as `ReactNode` props (`node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`
  → Interleaving Server and Client Components; ADR-020 → Server and client).
- Goal links: `next/link` `Link` to `/${locale}/goals/{goalId}`, as `PlanTable`
  (`01-app/03-api-reference/02-components/link.md` → `href`).
- ADR-014: week, its kind and today come from `requireWeekView`; the web computes no week.

### Components

| File (role) | Contains |
| --- | --- |
| `lib/api/get-week-attention.ts` (new, `server-only`) | `getWeekAttention(week): Promise<Result<WeekAttention>>` as `list-weekly-plan-versions.ts`: path `satisfies GetWeekAttentionData['url']`, `getLiveAccessToken`, `no-store`, timeout, `apiFailure` with the two `401` codes and `fields: ['week']`, shape guard → `unexpectedFailure`, never throws or logs |
| same file, types | `WeekAttention = { trackedMinutes; original: VersionAttention \| null; current: VersionAttention \| null }`; `VersionAttention = { version; unplannedMinutes; unplanned: number \| null; goals: AttentionPlannedGoal[]; unplannedGoals: AttentionGoal[] }`; `AttentionGoal = { goalId; name; completed; archived; project: { name; archived }; minutes; actual: number \| null }`; `AttentionPlannedGoal = AttentionGoal & { plannedAttention }` — only what the tab draws (pattern 7) |
| shape guard | integers ≥ 0 for `trackedMinutes`, `minutes`, `unplannedMinutes`; `version` integer ≥ 1; `plannedAttention` integer; `actual`, `unplanned` finite number when `trackedMinutes > 0`, `null` when it is `0`; `original` and `current` both `null` or both versions; else `unexpected`; `isRecord` from `get-weekly-plan.ts` |
| `features/focus/utils/require-week-attention.ts` (new, `server-only`) | `requireWeekAttention(locale, week): Promise<WeekAttention \| null>` as `requirePlanHistory`: `redirectIfSessionEnded`, `null` = Load error |
| `features/focus/utils/planned-total-of.ts` (new) | `plannedTotalOf(goals: { plannedAttention: number }[]): number`, the sum (C1) |
| `features/focus/utils/plan-tab-href.ts` (new) | `planTabHref(locale, view): string \| null`: `null` on `past`/`finalized`, else `weeklyFocusHref(locale, { week, tab: 'plan' })` — moved out of `HistoryBody` |
| `features/focus/utils/plan-goal-state.ts` (change) | parameter `Pick<PlanGoal, 'project' \| 'archived' \| 'completed'>`; behavior unchanged |
| `features/focus/hooks/use-compared-version.ts` (new) | `useComparedVersion(): { isOriginal: boolean; select: (isOriginal: boolean) => void }`, `false` at mount |
| `features/focus/hooks/use-tap-tooltip.ts` (new) | `useTapTooltip()`: controlled `open` and the trigger handlers. Contract: one press (pointer or tap) toggles relative to the state before the press, once. Constraint (`TooltipTrigger`, `@radix-ui/react-tooltip` 1.4.3 `dist/index.mjs`): `pointerdown` closes an open tooltip and marks a press, `focus` opens unless a press is under way, `click` closes; each is skipped when the caller's handler calls `preventDefault()` (`composeEventHandlers`, `@radix-ui/primitive`). The handler mechanism is PLANNING's |
| `features/focus/types.ts` (change) | `ComparedVersion = { number: number; body: ReactNode }`, `UseComparedVersion`, `UseTapTooltip` |
| `week-tab-gate/index.tsx` (change) | reads `requireWeekAttention(locale, view.weekStart)` only when `view !== null && tab === 'comparison'` (beyond weeks too); Load error when that read is `null`; renders `ComparisonBody` and skips its own `WeekTabHeading` when the read succeeded |
| `week-tab-gate/comparison-body.tsx` (new, server) | `ComparisonBody({ locale, view, attention, title })`: `current === null` → `WeekTabHeading` + `NoPlanBlock tab="comparison"`; else `WeekComparison` keyed by `view.weekStart`, `current` and (`original` only when its `version` differs) each with `body` = `trackedMinutes === 0` ? `NoActualData` : `ComparisonTable` |
| `week-tab-gate/week-comparison.tsx` (new, client) | `WeekComparison({ title, current, original })`: `WeekTabHeading` with `action` = `div role="group"` (`flex flex-wrap gap-2`) of two `PillButton`s when `original`; then the selected `body`; one `useComparedVersion` call |
| `week-tab-gate/comparison-table.tsx` (new, server) | `ComparisonTable({ locale, version, trackedMinutes })`: description `p` (`text-sm text-muted-foreground`), `card data-table-card` > `table.data-table` `aria-labelledby={WEEK_TAB_TITLE_ID}`; rows per AC-1, AC-7; Unplanned label `span` and each outside-Goal `Link` (`link`) carry `wrap-anywhere` (pattern 9); Total `td` holds `RoundingInfo` |
| `week-tab-gate/actual-cell.tsx` (new, server) | `ActualCell({ locale, share, minutes })`: `formatShare` text (`numeric font-medium`), `ProgressBar size="sm"` `hidden md:block` (`.progress-bar-sm` sets `w-16`; `className` is placement only, pattern 9), time in `.data-table-figures` |
| `week-tab-gate/plan-goal-cell.tsx` (new, extracted from `PlanTable`) | `PlanGoalCell({ goal, locale, children })`: `th scope="row"` with link, `GoalStateBadge` from `planGoalState`, Project `.data-table-meta`, then `children` (the Planned line); `PlanTable` uses it, output unchanged |
| `week-tab-gate/rounding-info.tsx` (new, client) | own `TooltipProvider` (only `app-sidebar.tsx` mounts one) > `TooltipRoot` (controlled) > `TooltipTrigger asChild` `Button type="button" variant="ghost" size="icon"` `aria-label` "About rounding", `Info` `aria-hidden`; `TooltipContent` the text; one `useTapTooltip` call |
| `week-tab-gate/no-actual-data.tsx` (new, server) | `NoActualData({ locale, isCurrent })`: `StateBlock inline`, `ChartNoAxesColumn`, `bg-muted text-muted-foreground`, action `Link` `icon-link` + `ArrowRight` when `isCurrent` |
| `week-tab-gate/no-plan-block.tsx` (replaces `history-empty.tsx`) | `NoPlanBlock({ locale, tab, planHref })`: icon `History` / `ChartNoAxesColumn`, text by tab when `planHref`, else the past text; `WeekMarkedLink mark="tab"` as today |
| `week-tab-gate/history-body.tsx` (change) | uses `planTabHref` and `NoPlanBlock tab="history"` |
| `src/styles/pill-variants.ts` (new) | `pillVariants({ selected })` (`cva`): the class string now inline in `PillLink` |
| `components/ui/pill-link/index.tsx` (change) | takes `pillVariants`; rendered classes unchanged |
| `components/ui/pill-button/index.tsx` (new, client) | `PillButton({ pressed, onClick, children })`: `<button type="button" aria-pressed>` with `pillVariants({ selected: pressed })` |
| `features/i18n/utils/format-number.ts` (change) + `index.ts` | `formatShare(locale, value)`: 0–100, `style: 'percent'`, exactly one fraction digit; `"<" + formatShare(locale, 0.1)` when `0 < value < 0.05`; whitespace returned as plain spaces (pattern 10) |

Pattern 9a sets toggle states from `buttonVariants`; C2 overrides it for the version pills, which
share the filter pills' look, so their states come from `pillVariants` (pattern 9: one home).

### UI states

| State | Shows |
| --- | --- |
| Loading | the existing `WeekTabFallback` of the page's `<Suspense>` |
| Load error (`view` or attention `null`) | heading (title only) + `WeekLoadError` |
| No plan (`current === null`) | heading + `NoPlanBlock` (AC-6) |
| No Actual Data (`trackedMinutes === 0`) | heading with pills + `NoActualData` (AC-5) |
| Table | heading with pills + description + table (AC-1…AC-4, AC-7) |

Precedence: Load error → no plan → No Actual Data → table (R4). No disabled or success state.
No live region: a pill press changes only the content below the focused button.

### Design

- Mockup `11-history-comparison.html` / `weekly-focus.js` `comparisonSection`, `noPlanTab`,
  `goalCell`: 12 Current vs Actual, 12 Original vs Actual, 13 Unplanned Attention, 13 No
  unplanned time, 12 No Actual Data, 12 Future week · No Actual Data, 12 Small shares, 12
  Rounding tooltip, 12 Comparison · no plan, 14 Past Week · Comparison.
- Overrides: pills are buttons, not links (README → Comparison, C2); "No unplanned time" reads
  "0.0%", not "0%" (BR-026); the info button is `icon`, not the mockup's `iconSm` (9a); the table sits in `card data-table-card`, not the mockup's bordered
  div (pattern 9 data table).
- Reused classes: `data-table*`, `numeric`, `wrap-anywhere`, `icon-link`, `link`, `bg-muted`
  footer row, `ProgressBar`, `StateBlock`, `GoalStateBadge`; Unplanned label `Zap`
  `aria-hidden` `mt-0.5 size-4 text-muted-foreground`. New: `pillVariants` only.

### Strings (`focus.comparison.*`, new)

| Key | en | uk |
| --- | --- | --- |
| `versionGroup` | Plan version to compare | Версія плану для порівняння |
| `original` | Original v{version} | Початковий v{version} |
| `description` | Actual attention is each goal's share of all the time recorded this week in Contributions, compared with version {number} of the plan. | Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня у Внесках, порівняно з версією {number} плану. |
| `plannedColumn` | Planned (v{number}) | Заплановано (v{number}) |
| `actualColumn` | Actual | Фактична |
| `plannedLine` | Planned: {percent} | Заплановано: {percent} |
| `unplanned` | Unplanned Attention | Незапланована увага |
| `notPlanned` | Not planned | Не заплановано |
| `allPlanned` | All recorded time went to the goals of this plan. | Увесь записаний час пішов на цілі цього плану. |
| `noActual.title` | No actual data | Немає фактичних даних |
| `noActual.text` | No time is recorded for this week yet, so there is nothing to compare with the plan. | За цей тиждень ще не записано часу, тож порівнювати з планом нічого. |
| `goToContributions` | Go to Contributions | Перейти до Внесків |
| `noPlanText` | Confirm a weekly plan to compare it with the time you record. | Підтвердіть тижневий план, щоб порівняти його із записаним часом. |
| `aboutRounding` | About rounding | Про округлення |
| `rounding` | Percentages are rounded for display; totals are calculated from exact tracked minutes. | Відсотки округлено для показу; підсумки обчислено з точних записаних хвилин. |

Reused: `focus.plan.versionCurrent` ("Current v{version}" / "Поточний v{version}", the Current pill), `focus.page.sections.comparison`, `focus.plan.columns.goal`, `focus.plan.total`,
`focus.plan.noPlan.title`, `focus.history.noPlan.pastText`, `focus.history.noPlan.goToPlan`,
`common.duration.*` (via `formatDuration`). List separator " · " is markup, as in the mockup.

### BFF and data

- One server read, `GET /api/v1/analytics/weeks/{week}/attention` (`getWeekAttention`), only on
  the Comparison tab; no route handler, no TanStack, no client cache (ADR-019 Server gate, R1).
- Errors: `401 session_invalid` / `session_expired` → `redirectIfSessionEnded`; `400`, `5xx`,
  timeout, a body failing the guard → Load error (US-06-11-api Errors). No session effect beyond
  the existing redirect.
- The web formats only: shares, minutes and order are the api's (R2, BR-032, epic §8 One owner);
  the one sum is the Planned total (C1). Branches use `current === null` and
  `trackedMinutes === 0`, never a `null` share.

### Accessibility

- Table: `aria-labelledby` the `h2`, `th scope="col"` ×3, row headers `th scope="row"` for Goal,
  Unplanned and Total rows (`text-left font-normal`); Goal and outside-Goal links reached with Tab
  (NFR-005, README → Tables).
- Pills: `aria-pressed` plus fill and weight, not colour alone; Tab, Enter, Space; no arrow keys
  (C2). Info button: name "About rounding", `Info` icon `aria-hidden`, `icon` size (36 px): 9a keeps
  `iconSm` for compact surfaces (a toast); a table footer is not one.
- "—" is `aria-hidden` with sr-only "Not planned"; the bar is decorative (`ProgressBar`).
- 320 px: AC-7 classes; long names `wrap-anywhere` (pattern 9).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| adapter: path, `Authorization`, `no-store`, timeout; mapped body (only the listed fields) | unit | `getWeekAttention` returns `{ ok: true }` with the mapped shape incl. `null` versions and `null` shares |
| adapter: `401` both codes, `400` `week`, `500`, thrown `fetch`, bad bodies (one version `null`, `actual` string or `null` with tracked > 0, `minutes` −1 / 1.5) | unit | the `apiFailure` result or `unexpectedFailure`; never throws |
| `requireWeekAttention` | unit | data on success; redirect on a session code; `null` otherwise |
| gate reads only on Comparison | component | called once with locale and `view.weekStart` on `tab=comparison` (beyond too); not on Plan, History, nor when `view` is `null` |
| AC-1 / R11 past and finalized | component | the gate with a `past` and a `past` + `finalized` view (plan and time) shows the table named "Planned vs Actual" with the same rows as on the current week (the banner is `WeekBannerGate`'s, untouched) |
| gate Load error (AC-6) | component | one `h2`, `load-error`, no `group`, no `table` |
| AC-1 rows, en and uk | component | one `h2`; table named "Planned vs Actual"; columns; Goal rows in order with link `href`, badge, Project; Planned; Actual text and time; description number |
| AC-1 Unplanned row | component | always last body row; "—" + sr-only "Not planned"; list of links with share · time in order; the all-planned line with empty `unplannedGoals` and "0.0%", "0 min" |
| AC-1 / C1 Total | unit, component | `plannedTotalOf` sums; Total Planned = the sum, Actual "100.0%" and `formatDuration(trackedMinutes)` |
| AC-2 pills | component | group "Plan version to compare"; Current pressed first; click Original → Original table, header "Planned (v1)", its Unplanned list, `aria-pressed` moved, focus on that button; click again → no change; after each press the mocked `next/navigation` router's `push` and `replace` are not called and `window.location.href` is unchanged; no pills when versions equal; a new `key` (week) → Current |
| AC-3 `formatShare` en/uk | unit | 33.333 → "33.3%"/"33,3%"; 0 → "0.0%"/"0,0%"; 0.049 → "<0.1%"/"<0,1%"; 0.05 → "0.1%"/"0,1%"; 99.96 and 100 → "100.0%"/"100,0%"; no U+00A0 or U+202F in the output |
| AC-3 rows | component | three equal shares read "33.3%" each, Total "100.0%"; a tiny outside share "<0.1%"; a planned Goal with 0 minutes "0.0%"; Planned "40%" |
| AC-4 Tooltip | component | hover and focus open `role="tooltip"` with the text; with `userEvent` (pointerdown, focus, click), a first click opens, a second closes; Escape closes, focus on the button; button described while open; opened by focus and, separately, by click, then Tab away → no `role="tooltip"` and the button has no `aria-describedby` to it |
| AC-5 No Actual Data | component | block texts; no `table`, no "%"; link "Go to Contributions" → `/en/contributions` on `current`, none on `future`, `past`; pills still there when versions differ |
| AC-6 no plan | component | chart icon block; current/future/beyond text + "Go to Plan" `tab=plan`; past/finalized past text, no link; no "100%" |
| History unchanged (AC-6) | component | the existing `history-empty.spec.tsx` cases "HistoryEmpty (US-06-10-web AC-4, AC-5)" pass against `NoPlanBlock tab="history"` |
| `planTabHref`, `planGoalState` with an attention Goal | unit | `null` on past/finalized, the Plan href otherwise; same state order |
| `PillButton`, `pillVariants` | component | `button type="button"`, `aria-pressed`; `PillLink` spec "marks the selected pill by fill and weight, not colour alone (AC-1, NFR-005)" stays green |
| AC-7 classes | component | Planned `th`/`td` and Not planned cell `hidden sm:table-cell`; "Planned: 40%" lines `sm:hidden` on rows and Total; bar `hidden md:block`; `wrap-anywhere` on the Goal link, the Project line, each outside-Goal link and the Unplanned label |
| strings | unit | every `focus.comparison` key in en and uk (parity spec) |
| AC-7 320 px, no horizontal scroll | manual, deferred | US-06-16-ops: 320 px, current week with three Goals, long names and two outside Goals, Original and Current; page `scrollWidth` ≤ viewport; screenshot |
| AC-2, AC-4 keyboard and touch | manual, deferred | US-06-16-ops: Tab reaches both pills, outside-Goal links and "About rounding" with a visible ring; Space toggles a pill; focus opens the Tooltip, Esc closes; a tap on a touch device toggles it |

## Open points

- Existing gate specs that render `tab=comparison` ("shows the section card of each tab with the
  heading only in %s (AC-6)", "reads no plan on the %s tab (AC-6)") need `requireWeekAttention`
  mocked; PLANNING lists them.
- `history-empty.spec.tsx` moves with the rename to `no-plan-block`; its expectations do not
  change.
- Promotion candidates at HUMAN_ACCEPTANCE: pattern 10 `formatShare` and "<0.1%"; pattern 9
  `pillVariants` / `PillButton`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | "AC-4 Tooltip" row tests blur. |
| F2 | "AC-2 pills" row checks the URL. |
| F3 | AC-7, `comparison-table.tsx` row and "AC-7 classes" row name the four wrapped texts. |
| F4 | AC-1 states R11; new row "AC-1 / R11 past and finalized". |
