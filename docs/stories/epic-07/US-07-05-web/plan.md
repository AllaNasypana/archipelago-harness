---
artifact_type: implementation_plan
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:53:44Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Implementation plan

## Approach

`getDashboard` starts keeping each version's `insights`, already ordered and capped by the api, and
adds the Goal's name to a deviation. `DashboardGate` server-renders one Insights section per version
into a new slot of `DashboardSections`, so the existing Current / Original choice and page re-read
cover AC-2 with no new client code. A pure `insightView` turns one insight into its icon, texts and
link. The one new read, the eligible Goals, is made in the gate only when the link could be shown.

## Changes

Paths under `apps/web/src/`; `analytics/` = `features/analytics/`, `gate/` =
`analytics/components/dashboard-gate/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/get-dashboard.ts` (modify) | Export `DashboardInsight`: union of the four generated `*InsightResponseDto` types, the deviation one with `goalName: string`. `DashboardVersion` gains `insights: DashboardInsight[]`. Shape check per spec → BFF and data table (`toInsight(value: unknown, goals: DashboardVersion['goals']): DashboardInsight \| null`, not exported): only the listed fields, order kept, `goalName` from the same version's goals; no further check | 1 |
| 2 | `analytics/types.ts` (modify) | `InsightView = { icon: LucideIcon; tone: string; title: string; text: string; link: { href: string; label: string } \| null }`; `InsightContext = { locale: Locale; week: Pick<DashboardWeek, 'period' \| 'weekStart'>; unplannedMinutes: number; canAddContribution: boolean }`; `DashboardVersionView` gains `insights: ReactNode` | 1, 2, 4 |
| 3 | `analytics/constants.ts` (modify) | `INSIGHTS_TITLE_ID` | 1 |
| 4 | `features/i18n/messages/en.json`, `uk.json` (modify) | `dashboard.insights.*`, spec → Strings; link labels are the existing keys | 1, 3, 4 |
| 5 | `analytics/utils/insight-view.ts` (create) | `insightView(insight: DashboardInsight, context: InsightContext): InsightView`, the only place that knows the four kinds (spec → The four kinds); imports `weeklyFocusHref` from `@/features/focus`, `addContributionHref` from `@/features/contributions`, formatters from `@/features/i18n` | 1, 3, 4, 5 |
| 6 | `styles/components.css` (modify) | New `.icon-circle` (spec → Design): no size, no colour | 1 |
| 7 | `gate/summary-card.tsx` (modify) | Uses `.icon-circle` with its `size-10`, position and tone; looks the same | 1 |
| 8 | `gate/insight-item.tsx` (create) | `InsightItem({ view }: { view: InsightView }): ReactElement`: one `li`, markup of spec → Design; UI only | 1, 4 |
| 9 | `gate/insights-section.tsx` (create) | `InsightsSection({ locale: Locale; week: Pick<DashboardWeek, 'period' \| 'weekStart'>; version: DashboardVersion; canAddContribution: boolean }): ReactElement`, Server Component: card named by its `h2`, then the list of `InsightItem` or the "no insight" line of the period. List key: `goalId` for a deviation, else `kind` (never the title: two Goals may share a name) | 1, 3 |
| 10 | `gate/dashboard-sections.tsx` (modify) | Draws `shown.insights` after `shown.focusGoals` | 1, 2 |
| 11 | `gate/index.tsx` (modify) | Before `viewOf`: `canAddContribution` is true only when `period` is current, `current.insights` holds `missing_activity` and `await requireEligibleGoals(locale)` (`@/features/focus`) gives at least one Goal; no call otherwise; one value for both versions. `viewOf` adds the section; the no-plan branch is unchanged | 1, 3, 4, 5 |
| 12 | `analytics/components/dashboard-fallback/index.tsx` (modify) | Three section skeletons instead of two | 6 |

Test support, written by TEST_FIRST:

| File | Change |
| --- | --- |
| `test/fixtures/dashboard-week.ts` | `dashboardVersion` gains `insights: []`, so `noTimeVersion` has it too; new cases pass their insights. Existing gate cases therefore never reach the eligible Goals read |
| `apps/web/e2e/dashboard-data.ts` | Optional Planned value of the one-Goal plan (`plannedAttention?: number`, default 100) |

## Impact

- New dependency `analytics` → `@/features/contributions`, one way (neither `contributions` nor `focus`
  imports `analytics`). Only Server Components and the pure util use it; `build` proves no client file
  reaches the server-only barrel.
- Existing gate specs need no expectation change: with `insights: []` a plan now also draws the "no
  insight" line, which none of them excludes.
- A spec that mocks `@/features/focus` for `requireEligibleGoals` does it partially
  (`importOriginal`): `weeklyFocusHref` comes from the same barrel.
- Requests: one extra read, after the Dashboard read, only for a current week without time and with a
  plan; it follows every page of eligible Goals, grows with them, and repeats on each page re-read. The
  skeleton waits for it. Review F1: kept as specified (option a, AC-5, D-07-03); a nested boundary is
  not added.
- Review F2: the spec's waiver is kept; Missing Activity without its link at 320 px is the measured
  item minus the link.
- Nothing to note on concurrency or writes: read-only, no route, cookie or mutation. An ended session
  in the second read redirects through `requireEligibleGoals`.
- With an underallocated plan the page has two Edit Plan links with one target; existing browser
  cases keep a 100% Current Plan, new locators are scoped to the Insights region.
- Must not change: cards, comparison, Focus Goals, the version choice, the Load error, the no-plan view.
- At acceptance, not in this story: the `analytics` web row of the module map names the section and the
  second read.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 6 | Suspense | Both reads stay inside the existing `PeriodBoundary`; the fallback gains the third skeleton: #11, #12 |
| 7 | BFF errors | Wrong field → `unexpectedFailure`, only needed fields returned; a failed eligible Goals read means no link: #1, #11 |
| 8 | File roles | Type in `lib/api`/`types.ts`, mapping in `utils/`, UI-only components flat in the gate's folder, other features through `index.ts`: #1, #2, #5, #8, #9 |
| 9 | Styles | Second use of the round icon set gets `.icon-circle`: #6, #7, #8. Card, title, hint line and link reuse `.card.section-card`, `.section-title`, `.hint-line`, `.line-icon`, `.icon-link`: #8, #9 |
| 9a | Interactive elements | The two navigations are `Link`s with `.icon-link`; arrows and icons `aria-hidden`: #8 |
| 10 | Localization | Keys in both files, `formatMessage` placeholders, ADR-020 formatters, locale-prefixed hrefs: #4, #5 |
| 12 | Tests | Gate cases mock the reads; browser checks use `signUp` and `dashboardData`, names from the message files |

## Migration

None: no `bff` schema change.

## Decisions

- No new library, token or convention. `next/link` `Link` as already used on this page
  (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`); no new
  Next.js API or config flag.
- The link decision is one boolean computed in the gate, not a hook or a second boundary: the section
  stays a Server Component (ADR-019).

## AC → test matrix

Paths under `apps/web/`; `gate/` as above under `src/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | `src/features/analytics/utils/insight-view.spec.ts` (new) | four kinds × `en`/`uk`, title and sentence per spec → Strings and Tests (10%; 40.0% with 8 h 12 min; below the plan "−10.0 pp"; above with "+"); share under 0.05 "<0.1%" / "<0,1%" |
| AC-1 | component | `src/features/analytics/components/dashboard-gate/insights-section.spec.tsx` (new) | region "Insights" holds one list; four given, two equal deviations with names in reverse alphabetical order, kept in that order |
| AC-3 | component | same | no insight, both periods × locales: the one line, no list, no link |
| AC-4 | component | same | Previous Week, both locales: Missing Activity and Underallocated without link, past text; current week: Unplanned and deviations without link |
| AC-1 | component | `src/features/analytics/components/dashboard-gate/index.spec.tsx` | the section follows Focus Goals |
| AC-3 | component | same | no plan, both periods: no region "Insights" (passes before the code) |
| AC-4 | component | same | current week without time, one eligible Goal: Add Contribution href under both versions |
| AC-5 | component | same | empty list and `null`: text without link, cards, comparison and Focus Goals drawn, no alert; read once for two versions; not called for Previous Week without time, current week with time, no plan, failed Dashboard read |
| AC-5 | unit, existing | `src/features/focus/utils/require-eligible-goals.spec.ts` | "runs the session redirect for %s (AC-7)" covers an ended session |
| AC-2 | component | `src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | Original shows only its items with its Unplanned share and time, Current brings the first back; Original chosen, re-read: its new items, none of the old |
| AC-4 | component | same | current week, Original underallocated and Current not: Edit Plan `/en/weekly-focus?week=<weekStart>` under Original; an underallocated Current has the same href |
| AC-1 | unit | `src/lib/api/get-dashboard.spec.ts` | four kinds of both versions in order, only accepted fields, unrounded, `goalName` added; empty list accepted |
| AC-1 | unit | same | `unexpected`: missing `insights`; not an array; unknown `kind`; each field of each kind missing or wrong type; `goalId` only in the other version |
| AC-1 | unit | `update` `src/lib/api/get-dashboard.spec.ts` | `mappedVersion` gains `insights: []` (the mapped result now holds it) |
| AC-1, 3, 4 | unit | `update` `src/features/i18n/utils/app-shell-messages.spec.ts` | the expected `dashboard` object gains `insights`, `en` and `uk`, spec → Strings |
| AC-6 | component | `update` `src/features/analytics/components/dashboard-fallback/index.spec.tsx` | three cards, then three section skeletons in one status (`.card` count 5 → 6; case title) |
| AC-6 | browser, existing | `e2e/no-horizontal-scroll.browser-spec.ts` | "Dashboard loading has no horizontal scroll at 320 px (${locale}) (AC-5)" |
| AC-4 | browser | `e2e/dashboard.browser-spec.ts` | plan under 100%, no time: from the last Goal link of Focus Goals, Tab → Add Contribution, Tab → the section's Edit Plan (WebKit Alt+Tab); Enter on each: Contributions with the dialog open, Weekly Focus on that week |
| AC-1, 3, 4 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, `en`/`uk`, region visible and no horizontal scroll: both links (under 100%, no time); "no insight" line (100%, one version, with time); two versions with time: Current (Unplanned and a deviation), then Original (two deviations) |

The Previous Week with a plan and the Load error are not measured in a browser (spec → Tests); no
deferred manual row is added.

## Checks

Beyond the baseline:

- `pnpm --filter @archipelago/web build` (server-only barrels stay out of client bundles).
- `pnpm --filter @archipelago/web test:browser e2e/dashboard.browser-spec.ts e2e/no-horizontal-scroll.browser-spec.ts`
  (needs `pnpm db:up` and `pnpm dev`).
- `pnpm format:check`.
