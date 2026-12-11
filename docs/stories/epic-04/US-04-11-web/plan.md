---
artifact_type: implementation_plan
story: US-04-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T15:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/spec.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-11-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-11-web — Plan

## Approach

The Contributions section becomes a `features/contributions` component that the `app/` page passes
into `GoalDetailsGate` as a `contributions` slot (D-04-29), so `features/goals` never imports
`features/contributions`. A server gate reads the api's today (`requireToday`); a client view runs
two TanStack reads under `['contributions']`: the existing total route with `{ goalId, to: today }`
and a new BFF `GET /api/contributions/latest` that fixes `limit=5`. One hook owns the spec's state
precedence (`error` → `empty` → `populated` → `loading`); the view only picks a body. No new
library or ADR; table, skeleton, state block and error reuse what is built. The one new style is
`.section-card`, because the frame and `DetailsSkeleton` share the same card class set. The latest
route reuses `listContributionPage` with a `limit` parameter (default 25, list route untouched).

## Changes

Paths are under `apps/web/src/`. Order: lib → constants/types → utils → request → hook → styles →
components → goals slot → page → BFF → messages. Spec section names point to the details.

1. `lib/api/list-contributions.ts` (modify): `listContributionPage(query: ContributionPageQuery, limit = PAGE_SIZE)`, sends `String(limit)`. AC-7.
2. `features/contributions/constants.ts` (modify): `CONTRIBUTION_LATEST_QUERY_KEY = ['contributions','latest'] as const`, with the JSDoc line the other keys have. AC-1, AC-7.
3. `features/contributions/types.ts` (modify): `LatestContribution`, `LatestContributionsOutcome`, `GoalContributionsState` (`loading` / `error` with `retry: {onRetry; isPending}` / `empty` / `populated` with `totalText, countText, entries, href`), per spec "Components → Changed". AC-1..5.
4. `features/contributions/utils/to-latest-contributions.ts` (create): `toLatestContributions(page: ContributionPage): LatestContribution[]`, keeps four fields. AC-7.
5. `features/contributions/utils/goal-contributions-href.ts` (create): `goalContributionsHref(locale: Locale, goalId: string, today: string): string` → `/<locale>/contributions?goalId=…&to=…`, no `from`, built with `URLSearchParams`. AC-2.
6. `features/contributions/requests/get-latest-contributions.ts` (create): `getLatestContributions({ goalId, to }, redirectIfEnded): Promise<LatestContributionsOutcome>`; one `fetch('/api/contributions/latest?…')`, shape-checks `items`, 401 + `redirectIfEnded` → `session_ended`, else `failed`; never rejects (model: `get-contribution-total.ts`). AC-1, AC-4, AC-6.
7. `features/contributions/utils/latest-contributions-query.ts` (create): `latestContributionsQueryOptions(filters, redirectIfEnded)`, key `[...CONTRIBUTION_LATEST_QUERY_KEY, filters]`; `failed` is data, `session_ended` throws (as `contributionTotalQueryOptions`). AC-4, AC-6.
8. `features/contributions/hooks/use-goal-contributions.ts` (create): `useGoalContributions(goalId: string, today: string | null): GoalContributionsState`. Two `useQuery` with `enabled: today !== null` (overrides the total's own `enabled`), `to: today ?? undefined`; `useSessionClearRedirect`, `useRetryLoad`, `useI18n`; precedence and retry per spec "States"; `totalText` via `formatDuration`, `countText` via `formatPlural` + `formatMessage`, `href` via #5. AC-1, AC-3..6.
9. `styles/components.css` (modify): `.section-card { @apply flex flex-col gap-4 p-6; }` declared right after `.form-card` (after `.card`), with a one-line comment like `.form-card`'s ("used as `card section-card` so the padding beats the card's"). AC-5 (spec F2).
10. `components/ui/details-skeleton.tsx` (modify): each card's `card flex flex-col gap-4 p-6` becomes `card section-card` (the second use of the class set; no visual change). AC-5.
11. `features/contributions/components/contribution-list-error.tsx` (modify): optional `inline?: boolean` passed to `StateBlock` (as `GoalListError`). AC-4.
12. `…/components/goal-contributions-frame.tsx` (create): `GoalContributionsFrame({ title, children })`, `<section aria-labelledby="contributions-title" className="card section-card">`, a heading row (`flex flex-wrap items-center justify-between gap-3`) with `h2#contributions-title.section-title`; one home for view and skeleton and the place US-04-12-web adds Add. AC-1, AC-5.
13. `…/components/goal-contribution-table.tsx` (create): `GoalContributionTable({ locale, entries })`, spec "Design → Table, Cells": `table.data-table` (no `data-table-card`) named by `aria-labelledby="contributions-title"`; Date `th scope="row"` whose date text sits in `<span className="block whitespace-nowrap">` (no `nowrap` on the `th`); below `sm` a present Note is `<p className="data-table-meta line-clamp-2 sm:hidden">` (list row model; `wrap-anywhere` already in `.data-table-meta`, spec F4); Duration `td` `numeric whitespace-nowrap`; Note `td` `hidden sm:table-cell` holding an inner `<span className="line-clamp-2 wrap-anywhere">` (never on the `td`, spec F3, as `contribution-table.tsx`) or a muted `—` `aria-hidden`; no actions column. AC-1.
14. `…/components/goal-contributions-skeleton.tsx` (create): `'use client'`; frame, one `.skeleton` line, three `.data-table-skeleton-row` rows of `td` cells, `<p role="status" className="sr-only">` `common.loading`; bars are `cn('skeleton h-4', width)`, widths in percentages below `sm` (spec Open points). AC-5.
15. `…/components/goal-contributions-view.tsx` (create): `'use client'`; `GoalContributionsView({ goalId, today })`, one hook call, frame plus skeleton / `ContributionListError inline` / Empty `StateBlock` (`Calendar`, `goals.details.contributionsEmpty*`, no line or link) / line (`<p>`, `<span className="numeric font-medium text-foreground">` duration, `· countText`) + table (omitted when `entries` is empty) + `<p className="text-sm">` with `GuardedLink className="link inline-flex items-center gap-1"` and `ArrowRight` `aria-hidden`. AC-1..5.
16. `…/components/goal-contributions-gate.tsx` (create): async; `resolveLocale`, id from `params`, `await requireToday(locale)` from `@/features/goals`, renders the view. AC-2, AC-4.
17. `…/components/goal-contributions.tsx` (create): `GoalContributions({ params })` = `<Suspense fallback={<GoalContributionsSkeleton/>}>` around the gate. AC-5.
18. `features/contributions/index.ts`, `server.ts` (modify): `index.ts` exports `GoalContributions`; `server.ts` exports `toLatestContributions`. AC-7.
19. `features/goals/utils/require-today.ts` (modify): `preloadToday(): void` = `void readToday()` on the same `cache`d read (as `preload-goals.ts`); used inside goals, not exported from its `index.ts`. AC-5.
20. `features/goals/components/goal-details-gate.tsx` (modify): props `{ params; contributions: ReactNode }`; `preloadToday()` before `await requireGoal`; slot passed to `GoalDetails`; the `GoalLoadError` branch has no slot. AC-1, AC-4, AC-5.
21. `features/goals/components/goal-details.tsx` (modify): prop `contributions: ReactNode` after `<GoalProgress>`; the empty `<section>` and its `Calendar`, `StateBlock` imports go. AC-1, AC-3.
22. `features/goals/components/goal-details-fallback.tsx` (modify): third `cards` entry for Contributions. AC-5.
23. `app/[locale]/(protected)/goals/[id]/page.tsx` (modify): still non-async; `<GoalDetailsGate params={params} contributions={<GoalContributions params={params} />} />`, import from `@/features/contributions`. AC-1.
24. `app/api/contributions/latest/route.ts` (create): `GET(request: NextRequest): Promise<Response>`; `contributionFiltersSchema.parse(searchParamsRecord(...))`, keeps `{ goalId, to }`, `listContributionPage({ goalId, to }, 5)`, `Response.json({ items: toLatestContributions(page) }, no-store)`; failure `bffErrorResponse`, throw → `unexpectedFailure`; no `withSameOrigin`. AC-7.
25. `features/i18n/messages/en.json`, `uk.json` (modify): `contributions.goalSection.{totalTime,count,viewAll}` per spec "Strings". AC-1, AC-2.

Next.js docs relied on (`apps/web/node_modules/next/dist/docs/`): `01-app/03-api-reference/03-file-conventions/route.md` (#24, `GET(request: NextRequest)`, `request.nextUrl`), `…/04-functions/use-router.md` (`router.refresh()` in `useRetryLoad`, #8), `…/02-components/link.md` (`GuardedLink` wraps `next/link`, #15).

## Impact

- List route and `list-contributions.ts`: default 25 kept; their existing specs pass unchanged.
- `GoalDetails` and `GoalDetailsGate` get a required prop: their specs pass a stub slot (setup only). The empty-section keys and the heading id `contributions-title` are kept.
- `['contributions','latest',…]` lies under `CONTRIBUTIONS_QUERY_KEY`, so the Add invalidation refreshes it with no change to Add code.
- `ContributionListError` gains an optional prop; the List output is unchanged.
- `DetailsSkeleton` cards render the same padding and gap (`.section-card` equals the old set, declared after `.card`); every details page that uses it is unchanged visually.
- No api, OpenAPI, `packages/api-client`, Prisma or `bff` change. Unchanged: the total route, `requireToday`, Add and the Completed lock line (US-04-12-web).

## Patterns

- §01 React Compiler: no `useMemo`/`useCallback`; values derived inline: #8.
- §04 / ADR-019: TanStack read, filters in the key, keys under `['contributions']`, the BFF `GET` fixes `limit`: #2, #6, #7, #24.
- §06 Suspense: page not async; `params` and `requireToday` read inside `<Suspense>`; `preloadToday` overlaps today with the Goal read: #16, #17, #19, #20, #23.
- §07 BFF errors: `bffErrorResponse`; `session_*` → `session_ended` → `useSessionClearRedirect`, never Error: #6, #7, #24.
- §08 File roles: types, constants, one `fetch` per `requests/` file, state in a hook, helpers in `utils/`, components render only, no in-feature `index.ts` import: #2–#17.
- §09 Styles: the repeated `card flex flex-col gap-4 p-6` gets one home, `.section-card`, and both uses switch (frame, `DetailsSkeleton`); `.data-table-meta` not re-spelled: #9, #10, #12–#15.
- §09a Interactive elements: `GuardedLink` with `link`, Try again an `outline` `Button`; table cells keep table `display`, line-clamp on inner spans: #13, #15.
- §10 Localization / ADR-020: `en` + `uk` keys, CLDR plural object, formatters from `@/features/i18n`, no `Intl`: #8, #13, #15, #25.
- §11 BFF session: `GET` only, no `withSameOrigin`, no cookie or session write: #24.
- §12 Tests: Vitest + Testing Library by role and name, test `QueryClient`, route spec with the adapter mocked; matrix below.

## Migration

None.

## Decisions

- Slot, not import (D-04-29): the page composes; `features/goals` stays free of `contributions`.
- A new BFF route, not a changed list route (spec Q2 a): `limit` stays fixed per route (pattern 04); the adapter takes the size as a parameter instead of a second adapter.
- Own key `latest` beside `total`, both under `['contributions']`, outside `'list'`.
- `.section-card` is a CSS class, not a component: the frame and the skeleton are different elements (`section`, `div`) with one class set (§9).
- The import cycle has no lint rule; REVIEW runs a grep (Checks) rather than a new tool.
- No library added; no ADR missing (ADR-013, ADR-019, ADR-020 as quoted in `context.md`).

## AC → test matrix

Files under `apps/web/src/`; `update` marks an existing test whose expectation changes.

- AC-7, unit, `lib/api/list-contributions.spec.ts` (add): `limit=5` with `goalId`, `to`, no `cursor`; default stays 25.
- AC-7, unit, `features/contributions/utils/to-latest-contributions.spec.ts`: four fields kept; `goal`, `project`, `weekFinalized`, `nextCursor` dropped; empty page → `[]`.
- AC-2, unit, `features/contributions/utils/goal-contributions-href.spec.ts`: `en`/`uk` prefix; only `goalId` and `to`; no `from`.
- AC-1, AC-4, AC-6, unit, `features/contributions/requests/get-latest-contributions.spec.ts`: 200 items; bad body; non-array `items`; 401 `session_*` ended → `session_ended`; 401 not ended → `failed`; 500; network error; query holds `goalId`, `to` only.
- AC-4, AC-6, unit, `features/contributions/utils/latest-contributions-query.spec.ts`: key under `['contributions']`, not `'list'`/`'total'`; `failed` is data; `session_ended` throws.
- AC-1, AC-3..6, hook, `features/contributions/hooks/use-goal-contributions.spec.tsx`: populated (count from the total, not the rows); `en` one/other and `uk` 1/2/5/21 plural texts; empty (`count 0`, entries pending or `items`); `count 0` + entries `failed` → error; total `failed` + entries ok → error; entries `failed` + total ok → error; `count>0` + `items: []` → populated without entries; today `null` → error, no read; ended session stays loading; retry with today `null` refreshes the router; retry refetches only failed queries; `isPending` while refetching; href has no `from`.
- AC-1..5, component, `features/contributions/components/goal-contributions-view.spec.tsx`: populated line "Total time: 2 h 10 min · 3 contributions", table named by the heading, Date as `th scope=row`, no action buttons, link name and `href` in `en`/`uk`; empty block with no link or table; error with Try again calling retry; loading skeleton rows and `status`; no toast.
- AC-1, component, `…/goal-contribution-table.spec.tsx`: headers Date/Duration/Note; empty Note → hidden `—`; long Note clamped on an inner element, not on the `td`; below `sm` the Note line has no `whitespace-nowrap` ancestor up to its row (the `th` included) and the date text's own span has it; `en`/`uk` formats.
- AC-5, component, `…/goal-contributions-skeleton.spec.tsx`: heading, three skeleton rows, polite loading status in `en`/`uk`, no link or button.
- AC-2, AC-4, component, `…/goal-contributions-gate.spec.tsx`: `requireToday` value and `id` reach the view; `null` reaches it as `null`; locale from params.
- AC-5, component, `…/goal-contributions.spec.tsx`: `Suspense` with the skeleton fallback around the gate, `params` passed.
- AC-4, component, `update` `…/contribution-list-error.spec.tsx`: new `inline` case; List cases keep their expectations.
- AC-1, AC-3, component, `update` `features/goals/components/goal-details.spec.tsx` (case ~line 165): expects the slot after Progress and no built-in empty block; the empty texts move to the view spec.
- AC-1, AC-4, AC-5, component, `update` `features/goals/components/goal-details-gate.spec.tsx`: new cases: slot passed on, `preloadToday` before `requireGoal`, no slot on `GoalLoadError`; existing cases get a stub slot (setup).
- AC-5, component, `update` `features/goals/components/goal-details-fallback.spec.tsx`: three cards; status and `aria-busy` cases kept.
- AC-5, unit, `features/goals/utils/require-today.spec.ts` (add): `preloadToday` starts the read without awaiting; a later `requireToday` makes no second `getToday` call.
- AC-1, route page, `update` `app/[locale]/(protected)/goals/[id]/page.spec.tsx`: still non-async with Suspense and fallback; the gate gets `params` and a `GoalContributions` element with the same `params`.
- AC-7, route handler, `app/api/contributions/latest/route.spec.ts`: only `goalId`, `to` and `5` reach the adapter; malformed values dropped; `from`, `projectId`, `cursor`, `limit` ignored; body `{ items }` of four fields, `no-store`; `401 session_invalid` passed through; `500` on a failed result and on a throw; no cookie header.
- AC-1, AC-2, unit, `features/i18n/messages/goal-section-strings.spec.ts`: `en`/`uk` have the three keys; plural categories `en` one/other, `uk` one/few/many/other (as `saved-strings.spec.ts`).
- AC-7, unit, `features/server-entries.spec.ts` (existing, must still pass): `server.ts` reaches no client code.
- AC-1, AC-2, AC-5, manual, row in `tests.md`: Goal Details with five entries and a long Note at 320 px (no horizontal scroll, Note under Date) and keyboard only (Tab reaches the link and Try again, focus visible), `en` and `uk`; evidence: screenshots and notes (NFR-005, NFR-006, R11).

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then web `lint` (read the warnings of the changed files), `typecheck`, `test`, `build`; `pnpm format:check`.
- `grep -rn "features/contributions" apps/web/src/features/goals` returns nothing (no cycle).
- The list adapter spec still expects `limit=25` and the list route is unchanged.
- `grep -rn "card flex flex-col gap-4 p-6" apps/web/src` returns nothing (one home, `.section-card`).
