---
artifact_type: implementation_plan
story: US-07-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T12:22:17Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-01-web — Implementation plan

## Approach

Build the first code of `features/analytics/` as server gates over one `React.cache` read of `getDashboard` (ADR-019), with a keyed `<Suspense>` so a period change shows skeletons (spec → Route). The route gets a layout for the Unverified banner and a page that only composes. No BFF route, no TanStack Query, no new dependency, no api change; the generated client is used for types only.

## Changes

Paths are under `apps/web/src/`; **A/** = `features/analytics/`. Gate props: `DashboardGateProps = { locale: Locale; searchParams }`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/body-checks.ts` (create) | `server-only`; `isCount` and `isShare` moved as they are from #2 | 2 |
| 2 | `lib/api/get-week-attention.ts` (modify) | imports them from #1; behaviour unchanged | — |
| 3 | `lib/api/get-dashboard.ts` (create) | `getDashboard(period): Promise<Result<DashboardWeek>>`; exports the types `DashboardPeriod` (from `GetDashboardData['query']`) and `DashboardWeek`; spec → BFF and data; `isRecord` from `get-weekly-plan`, `isCalendarDate`, #1 | 2, 3, 6 |
| 4 | `features/i18n/messages/{en,uk}.json` (modify) | `dashboard` namespace per spec → Strings; `placeholder` removed | 1–6 |
| 5 | `A/.gitkeep` (delete) | the feature has code | — |
| 6 | `A/types.ts`, `A/constants.ts` (create) | re-exports `DashboardPeriod` as a type; `DashboardGateProps`, `PeriodPill`; `DASHBOARD_PERIODS` | 1, 7 |
| 7 | `A/schemas/dashboard-query-schema.ts` (create) | `dashboardQuerySchema`: `period` = `undefined` missing, the value, or `null` invalid | 1, 7 |
| 8 | `A/utils/dashboard-href.ts` (create) | `dashboardHref(locale, period?): string` | 1, 7 |
| 9 | `A/utils/summary-shares.ts` (create) | `summaryShares(week)`: union of `{ reason: 'noPlan' \| 'noActual' }` and `{ reason: null; focus; focusMinutes; unplanned; unplannedMinutes }` with numeric shares; first match as spec → Summary Cards (no non-null assertion in the UI) | 2, 3 |
| 10 | `A/utils/require-dashboard.ts` (create) | `server-only`, `cache`d `requireDashboard(locale, period: DashboardPeriod \| null \| undefined): Promise<DashboardWeek \| null>`; `null` period → replace redirect to #8 before any call; `undefined` → `current`; failure → `redirectIfSessionEnded`, then `null` | 6, 7 |
| 11 | `A/hooks/use-period-pills.ts` (create) | `usePeriodPills(): PeriodPill[]` from `useSearchParams` + #7 (`null`/missing = current), as `use-project-status-filter` | 1 |
| 12 | `A/hooks/use-dashboard-retry.ts` (create) | `useDashboardRetry(): { buttonRef, isPending, retry }` over `useRetryLoad`. `retry` does nothing while pending (`keepFocus` only sets `aria-disabled`). A **layout**-effect cleanup, holding the button node taken in the effect body, calls `focusPageTitle()` if that button is still `document.activeElement` | 6 |
| 13 | `components/ui/page-header/index.tsx` (modify) | optional `subtitleSlot?: ReactNode` under the `h1`, as given | 1 |
| 14 | `components/ui/pill-link-skeleton-row/index.tsx` (modify) | optional `count` (default 3; 2 or 3 bars) | 5 |
| 15 | `features/auth/components/unverified-banner-gate/unverified-banner.tsx` (modify) | drop `mt-4` | 4 |
| 16 | `A/components/period-boundary/{index,keyed-by-period}.tsx` (create) | `PeriodBoundary({ searchParams, fallback, children })` and async `KeyedByPeriod` (same props) per spec → Components; key = parsed period, `current` when missing or invalid | 5 |
| 17 | `A/components/current-week-badge/index.tsx` (create) | async `CurrentWeekBadge(DashboardGateProps)`; badge or nothing; no read | 1 |
| 18 | `A/components/period-pills/index.tsx` (create) | client `PeriodPills()`: named `nav`, two `PillLink`s from #11 | 1 |
| 19 | `A/components/week-range-gate/index.tsx` (create) | async `WeekRangeGate(DashboardGateProps)`: the `<p>` with `formatCalendarRange`, or nothing | 1, 6 |
| 20 | `A/components/week-range-fallback/index.tsx` (create) | `aria-hidden` skeleton line of subtitle height | 5 |
| 21 | `A/components/summary-grid/index.tsx` (create) | `SummaryGrid({ children })`: the `dl` with the grid classes, the one home for #22 and #23; its children are card `div`s holding only `dt` / `dd` | 2, 5 |
| 22 | `A/components/summary-gate/{index,summary-cards,summary-card,dashboard-load-error}.tsx` (create) | `SummaryGate(DashboardGateProps)`: cards or load error. `SummaryCards`: named `section` + #21, values from #9, `formatDuration`, `formatShare`; Tracked line by `week.period`. `SummaryCard`: `dt` (with the `aria-hidden` icon), value `dd`, line `dd`. `DashboardLoadError` (client): `StateBlock` + #12, outline Try again | 2, 3, 6 |
| 23 | `A/components/summary-fallback/index.tsx` (create) | client `SummaryFallback()`: `role="status"`, `aria-busy`, `sr-only` `common.loading`, then one `aria-hidden` wrapper around #21 with three skeleton cards, their bars inside `dt` / `dd` | 5 |
| 24 | `A/index.ts` (create) | exports what #26 uses: `PeriodBoundary`, `CurrentWeekBadge`, `PeriodPills`, `WeekRangeGate`, `WeekRangeFallback`, `SummaryGate`, `SummaryFallback` | 1 |
| 25 | `app/[locale]/(protected)/dashboard/layout.tsx` (create) | spec → Route: `.page-column`, `UnverifiedBannerGate` in `<Suspense fallback={null}>`, then `children`; `LayoutProps<'/[locale]/dashboard'>` | 4 |
| 26 | `app/[locale]/(protected)/dashboard/page.tsx` (modify) | awaits `params` only; returns a fragment (`.page-column` is in #25 only). `PageHeader` (badge in `<Suspense fallback={null}>` as children; `subtitleSlot` = #16 around #19 with #20), pills in `<Suspense>` with `PillLinkSkeletonRow count={2}`, #16 around `SummaryGate` with `SummaryFallback` | 1, 5 |
| 27 | `components/component-folders.spec.ts` (TEST_FIRST) | `GUARDED_ROOTS` + `features/analytics/components` | — |

One difference from the spec's Components table: `DashboardLoadError` is not its own folder; its only importer is `summary-gate`, so §8 puts it flat there (#22). Markup and behaviour as specified.

## Impact

- **Reads:** one Dashboard read per render: #19 and #22 pass the same parsed `period` to the cached #10. No list grows with user data. `router.refresh()` (Try again, `PageRereadListener`) reads again; no write, lock or migration.
- **Account read:** moves with the banner into the layout; not repeated on a period change. `app/api/auth/verify-email/route.ts` is unchanged.
- **Must not change:** Weekly Focus and Goals pills (three skeleton pills by default); `PageHeader` with a string `subtitle`; `getWeekAttention` results (its spec stays as it is); the banner's dismiss and focus.
- Spec review: F4 — none (AC-2 covers ONB-AC-27's rule). F5 — the Load error has no browser check; a deferred row below. F6 — a later visit without the banner rests on the `no-store` account read; no extra row.
- `mt-4`: no existing spec asserts it. `e2e/offline-actions.browser-spec.ts` counts `rsc` requests to the `/en/dashboard` pathname: unaffected by the pill links, since it runs on `pnpm dev` and `Link` prefetches only in production (`03-api-reference/02-components/link.md`).
- **Setup only:** `dashboard/page.spec.tsx` calls gain `searchParams` and mock `@/features/analytics` as needed.
- **Promote at acceptance** (not Changes): pattern 06 → Transitions (the fallback on a `Link` filter needs a boundary keyed by the filter); module map, `analytics` row.

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | React Compiler | no manual memo (#12, #16); `cache` in #10 is request deduplication |
| 4 | URL filters | one Zod schema on both sides; `Link` pills; invalid value replaced (#7, #10, #11, #18) |
| 6 | Suspense | page awaits no `searchParams`, every read in a gate, no `loading.tsx`; `useSearchParams` inside Suspense; Load error is a value (#16, #22, #26) |
| 7 | BFF errors | one adapter, body check, session codes redirect (#3, #10) |
| 8 | File roles | UI only renders; logic in #9, #12; own folders except single-owner parts; `lib` imports no feature, so the period type starts in #3 |
| 9 | Styles | `.page-column`, `.page-subtitle`, `.card`, `.badge`, `.skeleton`, `.numeric` reused; the grid set has one home, a component, so no new shared class (#21) |
| 9a | Interactive | `PillLink`, `Button keepFocus`, `focusPageTitle`; existing token pairs on the card icons (#12, #18, #22) |
| 10 | Localization | every string from `en`/`uk`; formats from `@/features/i18n`; prefixed hrefs (#4, #8, #22) |
| 12 | Tests | `server-only` first in #1, #3, #10; browser checks use `signUp` and BFF data |
| 13 | Navigation | `Link`, `redirect`, `router.refresh` through `useRetryLoad`; no `window` call (#12) |

## Migration

None.

## Decisions

No new library or project-wide pattern; no ADR needed. The keyed boundary stays inside the feature.

Next.js behaviour relied on (under `apps/web/node_modules/next/dist/docs/01-app/`):

| Use | Guide |
| --- | --- |
| `redirect(…, RedirectType.replace)` outside `try`; streamed redirect is a meta tag | `03-api-reference/04-functions/redirect.md` |
| a layout does not re-render on a query change | `03-api-reference/03-file-conventions/layout.md` → Query params |
| search params do not remount the segment, hence the `key` | `03-api-reference/03-file-conventions/template.md` → Behavior |
| `searchParams` is a promise, passed on unawaited; repeated key = array | `03-api-reference/03-file-conventions/page.md` → searchParams |
| `useSearchParams` inside `<Suspense>` | `03-api-reference/04-functions/use-search-params.md` → Prerendering |

## AC → test matrix

"Spec: …" names the row of spec → Tests that holds the assertions. Paths under `apps/web/`; **A/** = `src/features/analytics/`; **D/** = `src/app/[locale]/(protected)/dashboard/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1 | component | update `D/page.spec.tsx` | Spec: AC-1 header. Replaces the cases that find a raw `h1`/`p` (placeholder, `tabIndex`, classes, order of the last case): the page renders `PageHeader` with the new heading, then pills, then cards, no placeholder; new tab titles. The unknown-locale case stays. The page no longer reads the account, so these would pass whatever it does: drop "keeps the banner decision out of the page" and "renders the same frame for an ended session and a failed read"; move the two below to the layout spec; drop "uses the page title and subtitle classes" (owned by `PageHeader`) |
| 4 | component | update `D/page.spec.tsx` → `D/layout.spec.tsx` | the two banner cases leave the page spec; Spec: AC-4 place (page column, gate with locale in `Suspense`, `null` fallback, before `children`); moved here: the layout does not call `requireAccount` itself and resolves while the account read never settles |
| 5 | component | `D/page.spec.tsx` | Spec: AC-5 every read in a boundary (the range gate sits in the `subtitleSlot` prop of `PageHeader`: read that prop, `children` does not reach it); AC-5 frame first, on the Dashboard read (replaces "exactly one Suspense") |
| 1 | component | `A/components/current-week-badge/index.spec.tsx` | Spec: AC-1 badge |
| 1, 6 | component | `A/components/week-range-gate/index.spec.tsx` | Spec: AC-1 date range; nothing on a failed read |
| 1 | component | `A/components/period-pills/index.spec.tsx` | Spec: AC-1 pills; `nav` name |
| 2, 3 | component | `A/components/summary-gate/index.spec.tsx` | Spec: AC-2 values; AC-2 zero focus and under 0.05; AC-3; section and card names |
| 6 | component | `A/components/summary-gate/index.spec.tsx` | Spec: AC-6 failed read |
| 6 | component | `A/components/summary-gate/dashboard-load-error.spec.tsx` | Spec: AC-6 Try again (one refresh; second press; focus: pending, failed again, unmounted while focused, focus elsewhere) |
| 5 | component | `A/components/period-boundary/index.spec.tsx` | Spec: AC-5 `PeriodBoundary`. `KeyedByPeriod` is async: await it to an element, then render and re-render in a transition |
| 5 | component | `A/components/summary-fallback/index.spec.tsx`, `A/components/week-range-fallback/index.spec.tsx` | Spec: AC-5 fallbacks |
| 7 | unit | `A/schemas/dashboard-query-schema.spec.ts` | Spec: AC-7 schema |
| 6, 7 | unit | `A/utils/require-dashboard.spec.ts` | Spec: AC-7 `requireDashboard`; BFF `requireDashboard` |
| 2, 3, 6 | unit | `src/lib/api/get-dashboard.spec.ts` | Spec: BFF `getDashboard`: URL per period, bearer, `no-store`, timeout; listed fields only; refusals: other period, bad date, negative or fractional minutes, share `null` with time, number without, missing `current` key; 401 codes, other status, network, no session |
| 1 | component | `src/components/ui/page-header/index.spec.tsx` | add: slot as given; no `p` without a subtitle |
| 5 | component | `src/components/ui/pill-link-skeleton-row/index.spec.tsx` | add: 2 on request |
| 1–6 | unit | update `src/features/i18n/utils/app-shell-messages.spec.ts` | `dashboard` object = spec → Strings in both locales, no `placeholder` |
| — | unit | update `src/components/component-folders.spec.ts` | new guarded root |
| 1 | component, existing | `src/features/auth/components/sign-in-form/index.spec.tsx` | Spec: AC-1 sign-in lands on `/dashboard`; unchanged |
| 4 | component, existing | `src/features/auth/components/unverified-banner-gate/unverified-banner.spec.tsx` | Spec: AC-4 dismiss; unchanged |
| 1 | browser | `e2e/dashboard.browser-spec.ts` | Spec: AC-1 period kept (refresh, Back, Forward). The `h1` contains the badge on the current week: locate it by level, not by exact name |
| 1, 4 | browser | `e2e/dashboard.browser-spec.ts` | Spec: keyboard path (Tab from the sidebar's last control); AC-4 both periods. If WebKit skips links on Tab, press Alt+Tab there; no `tabindex` |
| 7 | browser | `e2e/dashboard.browser-spec.ts` | Spec: AC-7 in the browser |
| 1–5 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` (extend) | Spec: 320 px, `en` and `uk`: the existing new-account case stays; add plan and time, plan and no time, Previous Week, Loading (second context, `javaScriptEnabled: false`, cookies copied, no `storageState`) |
| 2 | browser helper | `e2e/dashboard-data.ts` (create, for the 320 px rows) | Project, Goal, confirmed plan of this week, optional Contribution through same-origin BFF calls, as `archived-contribution.ts` (`/api/weeks/today` → `weekStart`). Plan: `POST /api/focus/plans/{weekStart}` with `{ version: 0, goals: [{ goalId, plannedAttention: 100 }] }` (D-06-09) answers `201` with no body: check the status only, never `response.json()` |
| 6 | manual, deferred | — | api stopped, reload `/en/dashboard` and `/uk/dashboard` at 320 px: no horizontal scroll; Try again fails, focus stays; api started, Try again: cards, focus on the title. Evidence: screenshot and the focused element per step |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm turbo run lint typecheck test --filter=@archipelago/web`
- `pnpm --filter @archipelago/web build` (new layout and server gates under `cacheComponents`)
- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up`, `pnpm dev`)
- `pnpm format:check`, `node scripts/pattern-check.mjs`
