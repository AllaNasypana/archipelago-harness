---
artifact_type: implementation_plan
story: US-08-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T08:56:42Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-02-web — Plan

## Approach

A new adapter reads the week's review, and a server gate in `reflections` draws one `PageHeader` over
either the cards and comparison or the load error. The cards and the comparison move from
`analytics` to `components/ui`, typed on a `ComparedVersion` that `DashboardVersion` extends, so
both pages use one copy. The page chooses overview or week from `searchParams` inside `<Suspense>`.
No BFF route, form, dependency or new style.

## Changes

Paths are under `apps/web/src/`. `R/` = `features/reflections/`, `A/` = `features/analytics/`,
`G/` = `A/components/dashboard-gate/`, `UI/` = `components/ui/`. A folder is `<name>/index.tsx`.
A moved file is deleted at its old place.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `lib/api/version-attention.ts`, `lib/api/get-dashboard.ts` | Add types `ComparedGoal` (`AttentionPlannedGoal` + `deviation`), `ComparedVersion` (spec → BFF and data) and `toComparedVersion(value: unknown, hasTime: boolean): ComparedVersion \| null`. `DashboardVersion` extends it; `get-dashboard` calls it and checks only its own fields | 1, 2 |
| 2 | modify `lib/api/list-past-weeks.ts` | Export the item check `toWeek(item: unknown): PastWeekResponseDto \| null` | 1 |
| 3 | create `lib/api/get-week-review.ts` | `server-only`. Type `WeekReview`; `getWeekReview(week: string): Promise<Result<WeekReview>>`. Uses #1, #2; `trackedMinutes`, `original`, `current` come from `body.attention`. `apiFailure` with the two `session_*` codes and `fields: ['week']` | 1, 4–6 |
| 4 | create `lib/utils/week-schema.ts`; modify `features/focus/schemas/weekly-focus-query-schema.ts` | `weekSchema` moves unchanged (no `server-only`: a client file parses with it) | 5 |
| 5 | create `UI/no-value`, `UI/summary-grid` | Moved from `G/no-value.tsx` and `A/components/summary-grid`, unchanged | 1 |
| 6 | create `UI/summary-cards` (+ `summary-card.tsx`, `summary-shares.ts` flat inside) | `SummaryCards({ locale, isPast, trackedMinutes, version: ComparedVersion \| null })`. `SummaryShares` moves into `summary-shares.ts` | 1, 3, 4 |
| 7 | create `UI/summary-skeleton`; modify `A/components/dashboard-fallback` | `'use client'`; `SummarySkeleton({ sections: number })`: the markup of `DashboardFallback`, which now renders it with 3 | 6 |
| 8 | create `UI/comparison-section` | Moved, no `'use client'`; also exports `COMPARISON_TITLE_ID` with its delivered value | 2 |
| 9 | create `UI/comparison-table` (+ `deviation-tone.ts`) | `ComparisonTable({ locale, isPast, version: ComparedVersion, trackedMinutes })`; server-renderable as today | 2–4 |
| 10 | create `UI/version-pills` | `'use client'`; `VersionPills({ current: number, original: number, isOriginal: boolean, onSelect: (isOriginal: boolean) => void })`: the two `PillButton`s of `DashboardSections` | 2 |
| 11 | create `UI/no-plan-comparison` | `NoPlanComparison({ locale, isPast, contributionsHref: string \| null, step?: ReactNode })`. With a href the block's action is the step, then the link; else no action. Imports no feature but `i18n` | 4 |
| 12 | modify `G/dashboard-content.tsx`, `G/dashboard-sections.tsx`, `A/types.ts`, `A/constants.ts` | Use #5–#11 with `isPast = period === 'previous'`. `dashboard-content` builds the href (`null` when no time, as today) and passes `NextStepLink` as `step`. Remove the moved type and constant | — |
| 13 | modify `R/types.ts`; create `R/schemas/reflection-query-schema.ts` (`reflectionQuerySchema` = `{ week: weekSchema }`), `R/utils/reflection-href.ts` (`reflectionHref(locale: Locale): string`) | Types `ReflectionViewProps` (`locale`, `searchParams` promise) and `WeekVersionView` (`number`, `summary`, `comparison`) | 1, 5 |
| 14 | create `R/utils/redirect-to-overview.ts`, `R/utils/require-week-review.ts` | Both `server-only`. `redirectToOverview(locale): never` (`RedirectType.replace`); `requireWeekReview(locale, week): Promise<WeekReview \| null>`: status 400 redirects, then `redirectIfSessionEnded`, else `null` | 5, 6 |
| 15 | create `R/components/week-status-badge`, `overview-header`, `reflection-load-error`; modify `reflection-overview/index.tsx`, `week-table.tsx` | Badge moved, gains `'use client'`. `OverviewHeader()` (`'use client'`). `ReflectionLoadError({ title, onRetry, isPending })` replaces `weeks-load-error.tsx` | 1, 6, 7 |
| 16 | create `R/components/week-review-fallback` | `'use client'`; two `aria-hidden` bars (back link, title) with no status of their own, then `SummarySkeleton sections={1}` | 6 |
| 17 | create in `R/components/reflection-view/`: `week-load-error.tsx`, `week-sections.tsx`, `week-content.tsx`, `week-review-gate.tsx` | Spec → Components. `WeekSections({ current: WeekVersionView, original: WeekVersionView \| null })` uses #8, #10, `useComparedVersion`. `WeekContent({ locale, review })` builds the views with #6, #9, or #6 + #11 with `contributionListHref`. `WeekReviewGate({ locale, week })` always returns the same `PageHeader` at the same position, then content or error | 1–4, 6, 7 |
| 18 | create `R/components/reflection-view/index.tsx`, `R/components/reflection-fallback`; modify `R/index.ts` | `ReflectionView(ReflectionViewProps)`, async: no week → header + `ReflectionOverview`; `null` → redirect; a value → `<Suspense key={week}>` with #16 around the gate. `ReflectionFallback()`: client, by URL (spec → Route). Index exports these two only | 5, 6 |
| 19 | modify `app/[locale]/(protected)/reflection/page.tsx` | `.page-column` > `<Suspense fallback={null}>` > `<Suspense fallback={<ReflectionFallback />}>` > `ReflectionView`; metadata unchanged | 1, 5, 6 |
| 20 | modify `features/i18n/messages/en.json`, `uk.json` | `reflections.week.*` (spec → Strings) | 1, 6 |

## Impact

- **Dashboard behaviour and text are unchanged.** `dashboard-gate/` specs and the
  `dashboard-fallback` spec pass untouched.
- **Moved specs (TEST_FIRST moves them, same expected values):**
  `G/comparison-table.spec.tsx` → `UI/comparison-table/index.spec.tsx` (`period` → `isPast`, imports
  `COMPARISON_TITLE_ID` from #8); `A/utils/deviation-tone.spec.ts` → beside #9.
- `weekly-focus-query-schema.spec.ts`, `get-dashboard.spec.ts`, `list-past-weeks.spec.ts` and
  `reflection-overview/index.spec.tsx` stay as they are.
- **Requests:** a week page makes one api read and no list request; the overview as before. The size
  does not grow with the number of past weeks. No writes.
- **Full page load:** the protected layout has no static shell, and a fallback that reads the URL is
  delivered after the first flush (seen on the dev server: the Dashboard's `PeriodPills` arrive in a
  hidden segment). Until the inline swap, and always without JavaScript, the page column is empty, for
  the overview too, whose header was in the first flush before. The spec's Boundaries accept the null
  outer fallback; a static one could not know the view. So the spec's no-JavaScript check of Loading
  cannot work (Decisions).
- **Carried (spec-review F4):** a failed background re-read can drop the focus of a pill or link;
  not handled here, US-08-06-web asks C2 again.
- At acceptance, not a Changes row: module map rows `reflections` and `analytics`.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No memo hooks: #10, #17 |
| 4 | URL state | `week` parsed by one Zod schema on server and client; the version choice is page state: #4, #13, #18 |
| 6 | Suspense | Page awaits only `params`; keyed boundary per week; a failed read is a value: #14, #18, #19 |
| 7 | BFF errors | One adapter, shape-checked, bearer, `no-store`, timeout: #3 |
| 8 | File roles | One folder per component with a second importer, single-owner parts flat; `components/ui` imports only `i18n`; no import of `analytics`: #5–#18 |
| 9 | Styles | Delivered classes move with their markup; no copy, no new class: #5–#11, #16 |
| 9a | Interactive | `PillButton`, `Button keepFocus` + `useRetryButton`, `h1` stays mounted: #10, #15, #17 |
| 10 | Localization | `en` + `uk`, locale-prefixed links, `formatCalendarRange`: #17, #20 |
| 12 | Tests | Browser data through the app, then `moveBackWeeks`: matrix |
| 13 | Navigation | `redirect` with replace; Try again is `useRetryLoad` (`useRefreshTransition`); nothing added to re-read: #14, #17 |

## Decisions

No new library, project-wide convention or ADR.

| Point | Choice and why |
| --- | --- |
| Next.js APIs | `searchParams` passed unawaited (`01-app/03-api-reference/03-file-conventions/page.md`); outer `<Suspense>` above a fallback that reads the URL (`01-app/02-guides/instant-navigation.md`, `01-app/03-api-reference/04-functions/use-search-params.md`); `redirect` (`…/04-functions/redirect.md`) |
| Proof of the boundaries | `pnpm build` catches client/server leaks only: `instant = false` in the layout switches off the shell check, so #19 is held by `page.spec.tsx` |
| Holding Loading in the browser (spec → Open points) | With JavaScript on, `page.route` on the week's document: `route.fetch()`, cut the HTML before the last `<div hidden id="S:` that precedes `id="page-title"`, fulfil; abort the external `*.js` requests of that page. Expected: the server's inline swaps put the skeletons in place and the gate's content never arrives. **Not yet run.** TEST_FIRST first tries the cut helper on `/en/projects/<id>` (a `<Suspense>` gate that draws the header): skeleton stays, no `h1`. If that fails, it returns the problem and does not loosen the check. The check itself asserts the "Loading…" status and no `h1`, so a stream shaped otherwise fails it. No product code changes for it |

## Migration

None.

## AC → test matrix

Paths are under `apps/web/`; AC numbers are the spec's. Fixture: create
`src/test/fixtures/week-review.ts` (`weekReview(overrides): WeekReview`, from the `week-attention` and
`dashboard-week` fixtures' rows). jsdom specs await `WeekReviewGate` and render or rerender its output
in one root; `ReflectionView` is awaited and its element tree inspected, as `page.spec.tsx` does.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, 2, 4 | unit | src/lib/api/get-week-review.spec.ts | path with the encoded week, bearer, `no-store`; only `WeekReview` fields, unrounded; both versions `null` |
| AC-5, 6 | unit | src/lib/api/get-week-review.spec.ts | `session_*` and `400` on `week` keep their code; other status, network error, unknown `status`, one version only, missing `focus` or `deviation`, share without time → `unexpected` |
| AC-5, 6 | unit | src/features/reflections/utils/require-week-review.spec.ts | `400` → replace to overview, `en` and `uk`; `session_expired` → clear route; other failure → `null` |
| AC-5 | component | src/features/reflections/components/reflection-view/index.spec.tsx | no `week`: header + overview, no week read; empty, repeated, malformed: redirect, no read; a date: the gate, no overview |
| AC-6 | component | src/features/reflections/components/reflection-view/index.spec.tsx | boundary has the week skeletons; key differs per week |
| AC-1 | component | src/features/reflections/components/reflection-view/week-review-gate.spec.tsx | `en` and `uk`, pending and finalized: `h1` dates, badge, subtitle, back link; cards with "that week" |
| AC-2 | component | …/week-review-gate.spec.tsx | Original changes rows, Planned, Δ, Focus, Unplanned, not Tracked Time; Unplanned Δ "Not compared"; same version number: no pills; new values keep Original chosen |
| AC-3 | component | …/week-review-gate.spec.tsx | share 0.04 reads "<0.1%" in a card and the table; rounding button present (wiring only) |
| AC-3 | component | existing, moved: src/components/ui/comparison-table/index.spec.tsx, `deviation-tone.spec.ts` beside it | shares under 0.05, three thirds, Total; Needs Review; state badges; same expectations |
| AC-3 | component | existing: src/features/analytics/components/dashboard-gate/index.spec.tsx | share under 0.05 |
| AC-2, 4 (Dashboard unchanged) | component | existing: `dashboard-gate/` and `dashboard-fallback/` specs | pass untouched |
| AC-7 (overview unchanged) | component | existing: src/features/reflections/components/reflection-overview/index.spec.tsx | error block, focus to title |
| AC-5 (`week` value) | unit | existing: src/features/focus/schemas/weekly-focus-query-schema.spec.ts | covers the shared `weekSchema`; the view spec's malformed cases prove the reflections wiring, no second table of cases |
| AC-4 | component | …/week-review-gate.spec.tsx | no plan with time: "—" + reason, two disabled pills, block, one link with the week's `from`/`to`; without time: "0 min", no link; no table or Create link. No time with plan: Planned shown, "—" + No actual data, Unplanned Δ "Not compared", never "0.0%" |
| AC-6 | component | …/week-review-gate.spec.tsx | `en`/`uk` error: back link, "Past week", block texts; no badge, subtitle, cards, pills, toast; shown week → failed output replaces it, success after shows Current |
| AC-6, 7 | component | …/week-review-gate.spec.tsx | two presses, one refresh; pending: busy and focused; second failure: focused, press refreshes; then success: focus on Try again → `h1` with dates, focus elsewhere unmoved |
| AC-6 | component | src/features/reflections/components/reflection-fallback/index.spec.tsx | a date: bars, three cards, one section, one status, no heading or badge; none and malformed: overview header + table skeleton |
| AC-1, 2, 4, 6 | component | src/components/ui/{summary-cards,summary-grid,no-value,summary-skeleton,comparison-section,version-pills,no-plan-comparison}/index.spec.tsx | one contract case each, not repeating gate cases: dash `aria-hidden` with `sr-only` label; a `dl` holding its children; `isPast` false/true texts; `sections` count with one status; title and pills group; pressed state and `onSelect`; no href → no action, step before link |
| AC-1, 5 | component | update src/app/[locale]/(protected)/reflection/page.spec.tsx | the two boundaries, their fallbacks, `ReflectionView` gets locale and `searchParams`; tab title and unknown locale stay; header texts move to the view case (`en`, `uk`) |
| AC-1 (strings) | unit | src/features/i18n (existing `messages.spec.ts`) | key parity |
| AC-5 | browser | e2e/reflection-week.browser-spec.ts | `?week=abc` and the current Monday end on `/en/reflection`; Back leaves to the page before |
| AC-1, 2, 7 | browser | e2e/reflection-week.browser-spec.ts | two versions with time, moved back: Enter on the week opens it; Tab order of spec → Accessibility; Enter on Original keeps focus and Tracked Time, changes rows; Enter on back link |
| AC-4, 7 | browser | e2e/reflection-week.browser-spec.ts | no plan with time: Tab from back link to Contributions link; Enter opens that week's dates |
| AC-1 | browser | e2e/reflection-week.browser-spec.ts | Original chosen; Contribution added to that week via BFF; window `focus`: new Tracked Time, Original still chosen |
| AC-7 | browser | e2e/no-horizontal-scroll.browser-spec.ts | `en`, `uk`: Review and Original (table fits its card); no plan with and without time; no actual data; Needs Review + archived Project; Loading (Decisions) |
| AC-1 | browser | update e2e/reflection-overview.browser-spec.ts | last step of "pages through a year of past weeks…": the opened week shows its `h1` and back link, not the table |

Browser data: `dashboardData`, then `about:blank`, then `moveBackWeeks(email, 1)`; the week is the
current Monday (read before) minus 7 days. `previousWeekTime` serves only the late Contribution,
after the move: before it, that week precedes the first week of use and the api answers `400`.
A helper both browser files use goes to `e2e/past-weeks.ts`. The archived-Project case needs the
Project's ID: `dashboardData` also returns `projectId` (setup only), archived through
`POST /api/projects/{id}/archive` before the move.

## Checks

- `pnpm --filter @archipelago/web build` (client/server boundaries, `Suspense`).
- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up` + `pnpm dev`).
