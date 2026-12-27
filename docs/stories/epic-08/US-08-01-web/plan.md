---
artifact_type: implementation_plan
story: US-08-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T07:31:29Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-01-web — Plan

## Approach

The page follows the delivered paged list without filters (the Goal's Progress History): server
adapter, BFF `GET`, request, query options, and a hook over `usePagedList`, in the new feature
`reflections`. `firstWeekEnd` comes from a second, non-fetching observer of the same query
(§4), so there is no second request. Two shared changes avoid copies: a type parameter that lets a
page carry an extra field, and the Try again focus technique of the Dashboard moved to
`src/hooks`. Page, table and states are as spec.md → Design.

## Changes

Paths are under `apps/web/`; `R/` = `src/features/reflections/`. IMPLEMENTATION deletes
`R/.gitkeep`. The `e2e/` helpers and specs are TEST_FIRST's (matrix, Test support).

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `src/features/i18n/messages/en.json`, `uk.json` | namespace `reflections.overview`: spec.md → Strings | 1–5 |
| 2 | modify `src/types/paged-list.ts`, `src/hooks/use-paged-list.ts` | types only: third parameter `TExtra extends object = object` on `UsePagedListOptions` and `usePagedList`; the query page is `PagedListPage<T> & TExtra` (Decisions 1) | 3 |
| 3 | create `src/hooks/use-retry-button.ts`; modify `src/features/analytics/hooks/use-dashboard-retry.ts` | `useRetryButton({ onRetry, isPending }): { buttonRef, retry }`: `retry` does nothing while pending; a focus left on the button when it unmounts goes to the page title. Moved out of `useDashboardRetry`, which composes it with `useRetryLoad` and keeps its return shape | 5, 7 |
| 4 | create `R/types.ts`, `R/constants.ts` | `PastWeek`, `PastWeekPage = PagedListPage<PastWeek> & { firstWeekEnd: string }`, `PastWeekPageOutcome` (`page` / `session_ended` / `failed`), `UsePastWeeks` (`view`, `weeks`, `loadMore`, `retry`, `rootRef`, `firstWeekEnd: string \| null`); `PAST_WEEKS_QUERY_KEY = ['reflections', 'list']` | 1–3 |
| 5 | create `R/utils/reflection-week-href.ts` | `reflectionWeekHref(locale: Locale, weekStart: string): string` | 4 |
| 6 | create `R/requests/get-past-weeks-page.ts` | `getPastWeeksPage(cursor: string \| null, redirectIfEnded: (body: unknown) => boolean): Promise<PastWeekPageOutcome>`; checks the body shape, never rejects | 2, 5, 6 |
| 7 | create `R/utils/past-weeks-query.ts` | `PastWeeksReadError` (`session_ended` / `failed`); `pastWeeksQueryOptions(redirectIfEnded)`: `infiniteQueryOptions`, key of #4, `queryFn` resolves `PastWeekPage`, next page from `nextCursor` | 2, 6 |
| 8 | create `R/hooks/use-past-weeks.ts` | `usePastWeeks(): UsePastWeeks`: `usePagedList` with #7, a constant `focusKey`, `useSessionClearRedirect`; `firstWeekEnd` from `pages[0]` of `useInfiniteQuery({ ...options, enabled: false })`, as `use-goal-list-empty-when.ts` observes its list | 1–3, 6 |
| 9 | create `R/components/week-table-frame/index.tsx`, `R/components/week-table-fallback/index.tsx` | frame: card, table named by `PAGE_TITLE_ID`, header row (`columns`, `busy?`, `children`). Fallback: four `data-table-skeleton-row` rows in the frame, hidden `role="status"` | 5 |
| 10 | create in `R/components/reflection-overview/`: `index.tsx`, `week-table.tsx`, `week-status-badge.tsx`, `no-past-week.tsx`, `weeks-load-error.tsx` | `ReflectionOverview`: one hook call (#8), chooses the state; rows = hint line, table, `LoadMore` inside `rootRef`. Table: spec.md → Table. Badge by `status`. Empty takes `firstWeekEnd`. Error takes `retry`, calls #3, button `keepFocus`, `isLoading` | 1–5, 7 |
| 11 | create `R/index.ts` | exports `ReflectionOverview`, `WeekTableFallback` | — |
| 12 | create `src/app/[locale]/(protected)/reflection/page.tsx` | `generateMetadata`; `resolveLocale`, `.page-column`, `PageHeader`, `<Suspense fallback={<WeekTableFallback />}>` around the overview | 1, 5 |
| 13 | create `src/lib/api/list-past-weeks.ts` | `listPastWeeks(cursor?: string): Promise<Result<PastWeekPageResponseDto>>` (the generated type: its fields are what the BFF returns; `lib` imports no feature, which keeps its own types, #4): `limit=25`, shape check, spec.md → BFF and data | 1–3, 6 |
| 14 | create `src/app/api/reflections/weeks/route.ts` | `GET(request: NextRequest)`: `parseListCursor`, adapter, `no-store` / `bffErrorResponse` | 2, 6 |

## Impact

- `usePagedList`: no runtime change; its four callers and its spec need no edit. A scratch copy
  of `src/` and `e2e/` with this signature typechecked clean.
- `useDashboardRetry`: same behaviour; `dashboard-load-error.spec.tsx` stays unchanged and is the
  check of it.
- `signUp(page)` returns the email it typed (`Promise<string>`); existing callers ignore it.
- `/reflection` stops falling to `[...rest]`. Sidebar, `proxy.ts`, `session-gating.spec.ts`
  (which now also scans the new page) need no change; the page exports no `instant`.
- Requests: one BFF read per page of 25, one NestJS call each; rendered rows grow only by Load more.
  A repeated press is refused while pending (`LoadMore`, #3). No write, so no retry or
  lost-update case.
- In `jsdom` both copies of a badge and of a time exist (under the week and in the column), so a
  component test queries inside the cell it means.
- spec-review F4 (non-blocking): Try again stays as on the delivered lists; the human's choice at
  approval.
- At acceptance, not in this story's diff: the `reflections` row of module map → Web features.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | derived view in render, no memo, no state copied by an effect: #8, #10 |
| 2 | proxy | protected by default, no edit: #12 |
| 4 | list state | `usePagedList`, cursor only in query state, `limit` fixed in the BFF, `parseListCursor`, second observer `enabled: false`: #2, #7, #8, #13, #14 |
| 6 | Suspense | static header, overview in `<Suspense>`, no `loading.tsx`, no `searchParams`: #12 |
| 7 | BFF errors | `apiFailure` with 401 codes and field `cursor`; failures are values: #6, #13, #14 |
| 8 | file roles | one role per file, component folders, hook shared by two features in `src/hooks`, `lib` imports no feature: #3–#11, #13 |
| 9 | styles | `.page-column`, `data-table*`, `.hint-line`, `.line-icon`, `.badge*`, `.skeleton`, `link`, `.numeric` reused; no new shared class (spec.md → Design). Cell padding and widths stay local, as spec.md → Table and the delivered tables; no literal of four or more classes may repeat one of another file (`pattern-check`): #9, #10 |
| 9a | interactive | `Button` / `LoadMore` / `link` states only; table semantics, row header, `focusPageTitle`: #3, #9, #10 |
| 10 | localization | `en` + `uk`, dates through `features/i18n`, locale-prefixed href: #1, #5, #10 |
| 11 | session | `GET` without `withSameOrigin`, no cookie write, no session end, client leaves on `session_*`: #8, #14 |
| 12 | tests | fresh `signUp`, roles and names from the message files; past weeks by the D-08-04 command |
| 13 | navigation | no new `window` navigation; the session leave is the shared hook: #8, #10 |

## Migration

None: no `app` or `bff` schema change.

## Decisions

1. **`firstWeekEnd` through `usePagedList`.** spec.md → Open points expected no hook change; a
   typecheck disproves it: `UseInfiniteQueryOptions` is invariant in its page type, so options
   whose page has an extra field are refused. Chosen: the defaulted `TExtra` (#2), types only.
   Rejected: `firstWeekEnd?` on the shared `PagedListPage` (one list's field on all), a cast.
2. **Try again.** One shared hook (#3) rather than a second copy of the focus technique; no shared
   load-error component.
3. **Next.js** (guides under `node_modules/next/dist/docs/01-app/`): page and `PageProps`
   (`03-api-reference/03-file-conventions/page.md`); route handler and
   `request.nextUrl.searchParams` (`.../03-file-conventions/route.md`); the query behind
   `<Suspense>` under Cache Components
   (`02-guides/client-side-data-fetching/tanstack-query.md`). No new library or config flag.

## AC → test matrix

`O` = `R/components/reflection-overview/index.spec.tsx`. Levels and cases are those of spec.md →
Tests; "component" rows render the overview with a test `QueryClient` and a stubbed `fetch`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-2 | unit | src/lib/api/list-past-weeks.spec.ts | `limit=25`, bearer, `cursor` only when given |
| AC-2, AC-5, AC-6 | unit | src/lib/api/list-past-weeks.spec.ts | `session_*` and `400 cursor` keep code; other status, timeout, no `firstWeekEnd`, unknown `status` → `unexpected` |
| AC-1, AC-3 | route handler | src/app/api/reflections/weeks/route.spec.ts | `200`, `no-store`, page; `limit` and `week` not forwarded |
| AC-2 | route handler | src/app/api/reflections/weeks/route.spec.ts | empty, repeated `cursor` → `400 cursor`, adapter not called |
| AC-6 | route handler (real `bff.session`) | src/app/api/reflections/weeks/route.int-spec.ts | success and `401` `session_expired` / `session_invalid`: session row kept, no cookie written; no cookie → `401 session_missing`, no NestJS call. A second level: only this one observes the stored session |
| AC-2, AC-5, AC-6 | unit | R/requests/get-past-weeks-page.spec.ts | `page`; `session_ended`; `failed`: non-200, malformed body, network error |
| AC-4 | unit | R/utils/reflection-week-href.spec.ts | `en`, `uk` |
| AC-1 | component | O | `en`, `uk`: api order; link names; badge by `status`; time in item zone on another UTC day; pending "Not finalized"; table named by title, row headers |
| AC-2 | component | O | next page appended, asked with `nextCursor`, then no Load more; two presses → one request; failure keeps rows and one alert, Try again repeats the cursor |
| AC-3 | component | O | `en`, `uk`: title, text with formatted `firstWeekEnd`; no table, line, link, button; one request |
| AC-4 | component | O | line with one pending row and with finalized only; absent in loading, empty, error; each row links its Monday |
| AC-5 | component | O | four skeleton rows, "Loading…", no week link |
| AC-5 | component | O | error `en`, `uk`, no toast; retry → rows; second press while pending sends nothing; second failure keeps block |
| AC-5 | component | O | later re-read: remount with the same cache, read fails → block replaces line and table; Try again → rows |
| AC-7 | component | O | retry focus: on the button while pending and after failure; page title after rows and after Empty; not moved when elsewhere |
| AC-6 | component | O | `session_expired` on first and next page: replace to the clear route with return path; no error block or alert |
| AC-1, AC-5 | component | src/app/[locale]/(protected)/reflection/page.spec.tsx | `en`, `uk` header and tab title; overview in `Suspense` with the fallback; unknown locale → `notFound` |
| AC-1–AC-5 | unit, existing | src/features/i18n/utils/messages.spec.ts | "en and uk have the same keys (AC-5)" |
| AC-2 | unit, existing | src/hooks/use-load-more-focus.spec.tsx | "stays on the control while pages remain (AC-2)"; "plans nothing when the focus was not on Load more (AC-2)" |
| AC-5 | unit, existing | src/hooks/use-paged-list.spec.tsx | "keeps the rows, Load More and total when the refetch of a return fails (AC-4)"; "keeps an empty first page Empty when the refetch of a return fails (AC-4)" |
| — | unit | update src/components/component-folders.spec.ts | add `features/reflections/components` to `GUARDED_ROOTS` |
| AC-1, AC-7 | browser | e2e/reflection-overview.browser-spec.ts | 52 weeks back: sidebar, 25 pending rows; Tab link to link to Load more; Enter with held answer keeps focus, 50 rows; Enter again: 52, focus on row 51; Enter on a link: `?week=`, overview still shown |
| AC-7 | browser | e2e/reflection-overview.browser-spec.ts | stubbed: failed next page → focus on Try again; failed first page: focus kept while pending and after second failure, then page title |
| AC-7 | browser | e2e/no-horizontal-scroll.browser-spec.ts | 320 px `en`, `uk`: overview with a Finalized row, Load more, loading more, Load more failed, empty, loading, load error, retrying |
| AC-7 | browser | e2e/no-horizontal-scroll.browser-spec.ts | 320, 640, 768 px `en`, `uk`, Finalized row and a week over two years: table fits its card; one badge per row, one time on the finalized row |

### Test support (TEST_FIRST)

- `e2e/sign-up.ts`: `signUp` returns the email.
- `e2e/past-weeks.ts` (new, both browser specs): `moveBackWeeks(email, weeks)` and stubbed pages
  for `page.route` on `**/api/reflections/weeks*`.
  - It runs `pnpm --silent --filter @archipelago/api test-account:move-back` as a child process
    **without `DATABASE_URL` in its env**: `playwright.config.ts` loads the web `.env`, and a set
    variable wins over the api's own.
  - A child-process error quotes the command line: rethrow only the exit code and the script's
    stderr line, never the email.
  - Call it right after `signUp`, before any `(protected)` page is open (they poll, and the
    account must be idle).
- WebKit reaches links and buttons with `Alt+Tab` (as `dashboard.browser-spec.ts`).
- The 320 px cases go in the existing spec to reuse its two width helpers.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`
- `pnpm --filter @archipelago/web test:int` (`pnpm db:up`)
- `pnpm --filter @archipelago/web build` (the Cache Components prerender of the new page)
- `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (`pnpm db:up`, `pnpm dev`)
- `node scripts/pattern-check.mjs --gate`
