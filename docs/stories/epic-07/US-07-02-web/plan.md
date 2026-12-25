---
artifact_type: implementation_plan
story: US-07-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T14:24:25Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-web — Implementation plan

AC numbers below are those of `spec.md`.

## Approach

The one Dashboard read that exists already answers both versions with deviations, so `getDashboard`
keeps more of it and the web only formats. The server renders the cards and the table of each
version; one small Client Component holds the Current / Original choice and shows the chosen nodes,
as the Weekly Focus Comparison tab does. Cells that both pages draw move out of `focus` to shared
homes. No new route, request, BFF handler, token, shared class or library.

## Changes

Paths are under `apps/web/src/`; `wtg/` = `features/focus/components/week-tab-gate/`, `an/` =
`features/analytics/`, `dg/` = `an/components/dashboard-gate/`. A moved file takes its spec with it
(matrix, last rows) and nothing is left behind.

### Data, formats, styles

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/version-attention.ts` (create) | `import 'server-only'`; takes from `get-week-attention.ts` the types `AttentionGoal`, `AttentionPlannedGoal`, `VersionAttention` and `toGoal`, `toPlannedGoal`, `toVersion(value: unknown, hasTime: boolean): VersionAttention \| null`, the last exported | 1, 4 |
| 2 | `lib/api/get-week-attention.ts` (modify) | imports #1 and re-exports the three types, so their importers stay; behaviour unchanged | — |
| 3 | `lib/api/get-dashboard.ts` (modify) | exports `DashboardVersion = VersionAttention & { focus: number \| null; focusMinutes: number; goals: (AttentionPlannedGoal & { deviation: number \| null })[] }`; `DashboardWeek` gets `original`, both `DashboardVersion \| null`. Per version: `toVersion`, then `focus`/`focusMinutes` and each goal's `deviation` (`isShare`); versions both `null` or both valid (spec → BFF and data) | 1–5 |
| 4 | `features/i18n/utils/format-number.ts`, `index.ts`, `messages/en.json`, `messages/uk.json` (modify) | `formatPercentagePoints(locale: Locale, value: number): string` (spec → Other changes). `Intl` writes an ASCII `-` in both locales: replace it with U+2212. Keys of spec → Strings | 1, 5, 6 |
| 5 | `components/ui/pill-button/index.tsx` (modify) | `onClick?: () => void`, `disabled?: boolean` (native) | 5 |
| 6 | `styles/pill-variants.ts` (modify) | base gets `disabled:pointer-events-none disabled:opacity-60` | 5 |

### Moves out of `focus` (pattern 08; spec → Components)

| # | From → to | Change, and importers to switch |
| --- | --- | --- |
| 7 | `features/focus/types.ts` `PlanGoalState`, `UseComparedVersion` → `types/plan-goal-state.ts`, `types/compared-version.ts` (create) | importers of `PlanGoalState`: `features/focus/{types,constants}.ts`, `utils/goal-refusals-of.ts`, `utils/plan-allocation.spec.ts`, #9, #11. `ComparedVersion` stays |
| 8 | `features/focus/hooks/use-compared-version.ts` → `hooks/use-compared-version.ts` | `wtg/week-comparison.tsx` |
| 9 | `features/focus/utils/plan-goal-state.ts`, `planned-total-of.ts` → `lib/utils/` | `utils/carried-rows-of.ts`, `carried-equal.ts`, `plan-rows-of.ts`, `wtg/comparison-table.tsx`, #13 |
| 10 | `wtg/rounding-info.tsx`, `features/focus/hooks/use-tap-tooltip.ts`, type `UseTapTooltip` → `components/ui/rounding-info/{index.tsx,use-tap-tooltip.ts,types.ts}` | `TooltipContent className="max-w-56"`; `wtg/comparison-table.tsx` |
| 11 | `features/focus/components/goal-state-badge/index.tsx` → `components/ui/goal-state-badge/index.tsx` | `features/focus/components/plan-form/plan-form-row.tsx`, #13 |
| 12 | `wtg/needs-review-badge.tsx` → `components/ui/needs-review-badge/index.tsx` | `wtg/plan-version-badges.tsx`, `wtg/version-history.tsx` |
| 13 | `wtg/plan-goal-cell.tsx` → `components/ui/plan-goal-cell/index.tsx` | `wtg/plan-table.tsx`, `wtg/comparison-table.tsx` |
| 14 | `wtg/total-header-cell.tsx` → `components/ui/total-header-cell/index.tsx` | `label: ReactNode`; `wtg/plan-table.tsx`, `wtg/comparison-table.tsx` |
| 15 | `wtg/actual-cell.tsx` → `components/ui/actual-cell/index.tsx` | `{ locale: Locale; share: number; minutes: number; children?: ReactNode }`; children stand beside the share; the time line gets `group-hover:text-foreground`. `wtg/comparison-table.tsx` passes `?? 0` and the `ProgressBar` (same props and classes) as children |
| 16 | `features/focus/index.ts` (modify) | exports `weeklyFocusHref` |

### Feature `analytics`, then the route

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 17 | `an/types.ts`, `an/constants.ts` (modify) | `DashboardVersionView = { number: number; summary: ReactNode; comparison: ReactNode }`; `COMPARISON_TITLE_ID` | 3 |
| 18 | `an/utils/deviation-tone.ts` (create) | `deviationTone(value: number): string`, the thresholds of spec → Components; the muted answer includes `group-hover:text-foreground` | 1 |
| 19 | `an/utils/summary-shares.ts` (modify) | `summaryShares(version: DashboardVersion \| null): SummaryShares` | 3 |
| 20 | `dg/no-value.tsx` (create) | `NoValue({ label }: { label: string })`: hidden "—" and `sr-only` label, no colour of its own | 4 |
| 21 | `an/components/summary-gate/` → `dg/` (rename: `summary-card.tsx`, `summary-cards.tsx`, `dashboard-load-error.tsx` and spec) | `SummaryCards({ locale, week, version: DashboardVersion \| null })`; `SummaryCard` uses #20 | 3, 7 |
| 22 | `dg/comparison-section.tsx` (create, no directive: server and client use it) | `ComparisonSection({ title: string; pillsLabel: string; pills?: ReactNode; children: ReactNode })`: spec → Components; the `section` is also `aria-labelledby` the `h2` (F6, as the mockup) | 1, 3, 5 |
| 23 | `dg/comparison-table.tsx` (create, server) | `ComparisonTable({ locale, period: DashboardPeriod, version: DashboardVersion, trackedMinutes: number })`: description or no-time line, and the table of spec → Table, with #9–15, #18, #20; time means `trackedMinutes > 0`; `ActualCell` only with time. In the line below `sm` the "Δ …" part is toned too (mockup). The wrapper of the rounding button and "100.0%" has no `justify-end` (the cell is `text-right`), so it is no copied set | 1, 2, 4 |
| 24 | `dg/no-plan-comparison.tsx` (create, server) | `NoPlanComparison({ locale, period: DashboardPeriod, hasTime: boolean })`: #22 with two disabled `PillButton`s (no number, no handler) and the inline `StateBlock`; texts by spec → UI states | 5 |
| 25 | `dg/dashboard-sections.tsx` (create, `'use client'`) | `DashboardSections({ current, original }: { current: DashboardVersionView; original: DashboardVersionView \| null })`: `useComparedVersion`, the chosen `summary`, then #22 with the pills (only with `original`) and the chosen `comparison` | 3 |
| 26 | `dg/index.tsx` (rename of the gate, modify) | `DashboardGate(props: DashboardGateProps): Promise<ReactElement>`: Load error; without a plan the cards and #24; else #25, `original` only when its `version` differs | 1–5, 7 |
| 27 | `an/components/summary-fallback/` → `dashboard-fallback/` | `DashboardFallback`: spec → Components; inside the one `role="status"` the two blocks keep the `page-column` spacing | 7 |
| 28 | `an/components/plan-link-gate/index.tsx` (create, server) | `PlanLinkGate(props: DashboardGateProps): Promise<ReactElement \| null>`: `requireDashboard`; `null` without a week or a plan; else `ButtonLink` to `weeklyFocusHref` (from `@/features/focus`), spec → Design | 6 |
| 29 | `an/index.ts` (modify) | exports `DashboardGate`, `DashboardFallback`, `PlanLinkGate` instead of the two Summary names | — |
| 30 | `app/[locale]/(protected)/dashboard/page.tsx` (modify) | `actions`: #28 in its own `PeriodBoundary`, fallback `null`; the body boundary takes #26 and #27 | 6, 7 |

## Impact

- `features/focus/utils/plan-allocation.spec.ts`: the import path of `PlanGoalState` only (#7).
- Weekly Focus looks and behaves the same except the two starred changes of spec → Components; its
  component specs stay as they are.
- Setup only, expectations unchanged: `test/fixtures/dashboard-week.ts` gets full `original` and
  `current` versions, by default equal and with one number (no pills, same card figures; no plan = both `null`, no time = both without shares), used also by `require-dashboard.spec.ts` and the
  `week-range-gate` spec; the gate spec's partial `current` patches spread the fixture's version; in
  `get-dashboard.spec.ts` "a plan without time" needs a no-time `original` too.
- Reads: one `getDashboard` per render through `React.cache`, now used by one more gate; no new api
  request. Both versions are rendered in the payload; rows are bounded by the plan (at most 100
  Goals, BR-019) plus the outside Goals with time.
- No write, lock or retry. A re-read keeps the choice; the Load error unmounts it, so it returns to
  Current.
- F5, the owner's choice and not changed: the sections are not keyed by `weekStart`, so Original can
  stay chosen over Monday 00:00 and after a return from Weekly Focus (spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no memo hooks (#23, #25) |
| 5 | Context | `useI18n` only in Client Components; server parts use `getMessages`; versions travel as props (#25) |
| 6 | Suspense | every read in a gate inside `PeriodBoundary`; the page awaits no `searchParams` (#28, #30) |
| 7 | BFF errors | unreadable body → `unexpectedFailure`; session codes unchanged (#3) |
| 8 | File roles | shared parts move, one folder each in `components/ui`; hook, utils and types in `src/`; feature parts of one folder sit flat (#7–16, #20–25); other features only through `index.ts` (#28) |
| 9 | Styles | `.card`, `.section-card`, `.data-table*`, `ButtonLink`, `StateBlock`, `pillVariants` reused; tokens only (#6, #22–28). Table cell widths, paddings and hide classes repeat the Weekly Focus ones: the topic keeps them in the table's JSX (#13, #23), and `implementation.md` → Notes for review names each such file `pattern-check` prints, with that exception |
| 9a | Interactive | native disabled buttons with the shared disabled look; table named by the `h2`, `th` scopes (#5, #6, #23, #24) |
| 10 | Localization | keys in both files; the number style lives in `features/i18n` (#4) |
| 12 | Tests | role and message-file locators; browser data through BFF calls (matrix) |

## Decisions

- No new library, ADR or convention. `formatPercentagePoints` is a named style (ADR-020).
- The choice is `useState` in a component that stays mounted across a re-read. That the router may
  keep it on a left page: `apps/web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`.
- Server nodes are passed to the Client Component as props, as `wtg/week-comparison.tsx` does.

## AC → test matrix

Paths under `apps/web/src/` (`an/`, `dg/`, `wtg/` as above), browser specs under `apps/web/e2e/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component | `dg/comparison-table.spec.tsx` | `en`/`uk`: table name, four headers with version number; per-Goal order (link, Project, Planned, Actual with time, Δ); line below `sm`; description per period; 0 minutes → "0.0%", "0 min", Δ = −Planned; share under 0.05 → "<0.1%"; archived+Completed → Archived only; archived Project → Project archived only |
| AC-1 | unit | `features/i18n/utils/format-number.spec.ts` | 15, −10, 0, ±0.04, ±0.05, 100/3, both locales: sign, U+2212, unsigned "0.0", unit, plain spaces |
| AC-1 | unit | `an/utils/deviation-tone.spec.ts` | the same values: tone agrees with the shown sign |
| AC-1 | unit | `styles/theme.spec.ts` | `info` and `warning-text` on `card` and on `muted`, 4.5 |
| AC-2 | component | `dg/comparison-table.spec.tsx` | outside Goals as links with share and time, in order; none → line and "0.0%"; "Not planned", "Not compared"; Total sum (also below `sm`), "100.0%", Tracked Time; three thirds read 33.3%; sum 90 → Needs Review; sum 100 with an archived Goal → none; About rounding button in the Total |
| AC-2 | component | `components/ui/rounding-info/index.spec.tsx` | moved, existing cases (focus, hover, click) |
| AC-3 | component | `dg/dashboard-sections.spec.tsx` (create, through `DashboardGate`) | Goal only in v1: Original moves it from outside list to rows, changes column number, Planned, Needs Review, Focus and Unplanned cards, not Tracked Time; Current restores; focus stays on the pill; one version → no group, no pill; new parts while Original → Original with new values; failed re-read, then success → Current (F7) |
| AC-3 | component | `an/components/period-boundary/index.spec.tsx` | existing, unchanged: "keeps the old content in a transition from %s to %s (AC-5)", `undefined` → `current` |
| AC-3 | browser | `dashboard.browser-spec.ts` | two versions: Original, a Contribution by BFF call, window `focus` → Tracked Time changes, Original stays pressed; Original, Previous Week, Current Week → Current pressed |
| AC-4 | component | `dg/comparison-table.spec.tsx` | the spec's matrix by cell and `sr-only` label; Planned only below `sm`; no "%" outside Planned; no rounding button, no outside line; no-time text per period; badge when sum below 100 |
| AC-4 | component | `dg/dashboard-sections.spec.tsx` | no time, two versions → pills switch |
| AC-1, 5, 7 | component | `dg/index.spec.tsx`, `an/components/dashboard-fallback/index.spec.tsx` | cards before comparison, with and without a plan, and in the fallback |
| AC-5 | component | `dg/index.spec.tsx` | Current and Previous Week, each with and without time, `en`/`uk`: title, text; two disabled buttons without number; no table, no link |
| AC-5 | component | `components/ui/pill-button/index.spec.tsx` | `disabled` is native; a click calls nothing |
| AC-6 | component | `an/components/plan-link-gate/index.spec.tsx` | Edit Plan and View Plan with href, `en`/`uk`; nothing without a plan and on a failed read |
| AC-6, 7 | component | **update** `app/[locale]/(protected)/dashboard/page.spec.tsx` | the mock and cases name `DashboardGate`, `DashboardFallback`, `PlanLinkGate`; new: `actions` is a `PeriodBoundary` with `null` fallback around `PlanLinkGate`; the body still has one |
| AC-7 | component | **update** `an/components/summary-fallback/index.spec.tsx` → `dashboard-fallback/` | one busy status; four `.card` (three cards and the section, was three), each with a skeleton; the section has a heading bar and three row bars |
| AC-7 | component | **update** (move) `an/components/summary-gate/index.spec.tsx` → `dg/index.spec.tsx` | renamed component, existing card and error expectations unchanged; new: failed read → one error block, no table, no pills |
| AC-7 | component | `dg/dashboard-load-error.spec.tsx` | moved, existing: "reads the page again once, busy and keeping the focus while pending (AC-6)" |
| AC-6, 7 | unit | `an/utils/require-dashboard.spec.ts` | existing: "runs the session redirect for %s (AC-6)" |
| AC-1–5 | unit | **update** `lib/api/get-dashboard.spec.ts` | the mapped result (`mapped`) holds `original` and `current` with exactly the fields of #3 (was the four shares of `current`); both `null`; new refusals: missing or non-finite `deviation` with time, a number without time, one version `null`, a bad row |
| AC-1–6 | unit | **update** `features/i18n/utils/app-shell-messages.spec.ts` | `dashboard` expects also `viewPlan` and `comparison` of spec → Strings, `en`/`uk` |
| AC-1, 2 | component | `wtg/comparison-table.spec.tsx`, `week-comparison.spec.tsx` | existing, unchanged: Weekly Focus, bar "from md only" |
| AC-1–7 | browser | `dashboard.browser-spec.ts` | the keyboard path exactly as the spec's Tests row "Accessibility: keyboard path" (`Alt+Tab` in WebKit) |
| AC-1–5 | browser | `no-horizontal-scroll.browser-spec.ts` | 320 px, `en`/`uk`: two versions with time on Current and Original; no plan with and without time; opened rounding text's box inside the viewport. Existing Dashboard states unchanged |
| AC-7 | manual, deferred | — | 320 px Load error: the row in `US-07-01-web/tests.md` → Deferred manual checks, same block |
| AC-1 | unit, component | moved, only paths and imports: `lib/utils/{plan-goal-state,planned-total-of}.spec.ts`, `hooks/use-compared-version.spec.tsx`, `components/ui/rounding-info/use-tap-tooltip.spec.tsx`, `components/ui/{goal-state-badge,needs-review-badge,plan-goal-cell}/index.spec.tsx` | existing cases |

TEST_FIRST moves the specs to their new paths (plain `mv`, no Git command). It also extends
`e2e/dashboard-data.ts` with an option for two versions: v1 has a second Goal with time, then
`PUT /api/focus/plans/{week}` (`version: 1`, answers `200`) keeps only the first at 100%; existing
callers are unchanged.

## Checks

- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up` and `pnpm dev`).
- `pnpm --filter @archipelago/web build`: proves the server / client boundary after the moves.
