---
artifact_type: implementation_plan
story: US-03-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-07T12:06:34Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/spec-review.md, version: 4 }
---

# US-03-16-web — Plan

## Approach

The list moves into a `(list)` group layout that a filter navigation never re-renders (spec →
Route). There a client `GoalList` runs one `useInfiniteQuery` keyed by the schema-parsed URL
filters; `keepPreviousData` dims the old rows; pages come from a new BFF `GET /api/goals` fixing
`limit=50`. The page keeps the header action, the filter row and a server empty slot fed by one
cached `hasAnyGoal()` (D-03-43); a client wrapper shows the slot only for the list key's filters
and an empty first page. First page read in the browser (C2, F6). Every Goal/Project mutation
invalidates the list prefix with the `onSettled` rule the projects hooks already use.

## Changes

Under `apps/web/src/`; order types → utils → requests → hooks → components → route → BFF.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `features/goals/types.ts` (mod) | + `GoalListItem` (`Pick<Goal,'id'\|'name'\|'priority'\|'status'\|'archived'\|'progress'>` + `project: Pick<…,'name'\|'archived'>`), `GoalListPage { items; nextCursor: string\|null }`, `GoalListPageOutcome` = `page` \| `session_ended` \| `failed` (F9) | 1,2 |
| 2 | `lib/utils/goal-list-query-key.ts` (new) | `GOAL_LIST_QUERY_KEY = ['goals','list'] as const`. Shared: projects hooks need it and `@/features/goals` `index.ts` re-exports `server-only` modules | 7 |
| 3 | `features/goals/utils/goal-list-query.ts` (new) | `goalListQueryKey(filters)` = `[...GOAL_LIST_QUERY_KEY, filters]`; `GoalListReadError extends Error { kind: 'session_ended'\|'failed' }`; `goalListQueryOptions(filters, redirectIfEnded)` via `infiniteQueryOptions`: `initialPageParam: null`, next = `nextCursor`, queryFn = #7, throws `GoalListReadError` unless `page` | 2–5 |
| 4 | `features/goals/utils/goal-list-key-filters.ts` (new) | `goalListKeyFilters(params: URLSearchParams)` = schema on `searchParamsRecord` (no Project normalization, F11); `sameGoalListFilters(a, b): boolean` | 3 |
| 5 | `features/goals/utils/parse-goal-list-query.ts` (new) | `parseGoalListQuery(record)` → `{ ok: true; filters; cursor? }` \| `{ ok: false; error: BffError }`; empty or repeated `cursor` → `validation_failed` `cursor: ['invalid_cursor']` (the api's code, ADR-013); never dropped: page 1 again would duplicate rows | 2,4 |
| 6 | `features/goals/utils/to-goal-list-item.ts` (new) | `toGoalListItem(goal: Goal): GoalListItem` (spec → BFF `200`) | 1 |
| 6a | `features/goals/utils/goal-list-href.ts` (mod) | extract `goalListSearchParams(filters)`, used by `goalListHref` and #7 | 3 |
| 6b | `features/goals/utils/normalize-goal-filters.ts` (mod) | `projects: Pick<ProjectFilterOption,'id'>[] \| null`, so the route passes `listProjects` rows | 3 |
| 6c | `features/goals/utils/goal-view-state.ts` (mod) | `isGoalEditable(goal: GoalListItem)`; `Goal` still fits (F9) | 1 |
| 6d | `features/goals/utils/session-clear-path.ts` (new) | `sessionClearPath(locale, returnTo: string\|null): string` | 5 |
| 6e | `features/goals/utils/focus-row-link.ts` (new) | `focusRowLink(root: HTMLElement\|null, index: number): void` — name link of body row `index` | 2 |
| 6f | `features/goals/utils/require-goal-list-filters.ts` (mod) | also return `parsed` (before `normalizeGoalFilters`) for #12 (F11) | 3 |
| 6g | `features/goals/utils/require-no-goals-yet.ts` (mod) | no filter → `!requireHasAnyGoal` (`null` stays); filter → `false`; no `requireGoals` (D-03-43) | 6 |
| 7 | `features/goals/requests/get-goal-list-page.ts` (new) | `getGoalListPage(filters, cursor: string\|null, redirectIfEnded): Promise<GoalListPageOutcome>`; `200` + light shape check → `page`; body `redirectIfEnded` accepts → `session_ended`; else / throw → `failed`; by `code`; never rejects | 2,4,5,8 |
| 8 | `features/goals/hooks/use-session-clear-redirect.ts` (new) | `useSessionClearRedirect(): (body: unknown) => boolean`; on `session_*`: `disarm()` then `window.location.replace(sessionClearPath(locale, internalReturnPath(pathname+search, isLocale)))`, as `useSessionEndedRedirect` | 5 |
| 9 | `features/goals/hooks/use-goal-list.ts` (new) | `useGoalList()`: query `{ ...goalListQueryOptions, placeholderData: keepPreviousData }`; returns `{ view: 'loading'\|'error'\|'rows'\|'none', goals, filters, isDimmed, loadMore: { state: 'idle'\|'pending'\|'blocked'\|'failed'; onActivate } \| null, retry: { onRetry, isPending }, rootRef }`. `session_ended` (first or next page) → never `error` nor `failed`: no alert, control stays pending while the page leaves (AC-5); else `isFetchNextPageError` → `failed`; other error → `error` (AC-8); empty first page → `none`; `blocked` = refetch or placeholder. `onActivate` returns while `isFetching` or `isPlaceholderData` (v5 `fetchNextPage` has `cancelRefetch: true`; `keepFocus` does not block clicks), else keeps the row count and calls `fetchNextPage()`; an effect after the commit without `hasNextPage` calls `focusRowLink`; a key change drops it. `onRetry` = `refetch()` | 1–5,8 |
| 10 | `features/goals/hooks/use-goal-list-empty-when.ts` (new) | `useGoalListEmptyWhen(filters): boolean` — same options for the current key, `enabled: false`, no placeholder (no request; same queryFn, so the query's options never diverge); true for same filters, loaded, first page empty, no error | 3,6 |
| 11 | `providers/query-provider.tsx` (mod) | export `QUERY_DEFAULTS = { queries: { retry: false, refetchOnWindowFocus: false } }`, passed as `defaultOptions` (D-03-42); the hook spec uses it | 4,8 |
| 12 | `features/goals/components/goal-list-empty-gate.tsx` (new, server) | `GoalListEmptyGate({ locale, searchParams })` per spec → Route "Empty slot"; wraps the block in #13 with `parsed` | 3,6 |
| 13 | `features/goals/components/goal-list-empty-when.tsx` (new, client) | `GoalListEmptyWhen({ filters, children })`: #10, then `children` or `null` | 3,6 |
| 14 | `features/goals/components/goal-list-load-more.tsx` (new) | `GoalListLoadMore({ state, onActivate })`: alert line, `outline` `Button keepFocus`, `isLoading` pending, `disabled` blocked, Try again + `RefreshCw` failed; `flex flex-col items-center gap-2`, `w-full sm:w-auto` | 2,4,6 |
| 15 | `features/goals/components/goal-list.tsx` (new, client) | `GoalList({ locale })`: #9; `GoalTableFallback` / `GoalListError retry` / `null` / `GoalTable dimmed` + #14 | 1–6,8 |
| 16 | `features/goals/components/goal-table.tsx` (mod) | `goals: GoalListItem[]`, `dimmed?` → frame; markup unchanged | 1,3 |
| 17 | `features/goals/components/goal-table-frame.tsx` (mod) | `dimmed?` → `aria-busy` + `opacity-60` (skeleton keeps `busy` only) | 3 |
| 18 | `features/goals/components/goal-list-error.tsx` (mod) | optional `retry?: { onRetry; isPending }`; else `useRetryLoad` | 6,8 |
| 19 | `features/goals/components/goal-list-gate.tsx` + spec (delete) | replaced by #12, #15 | 6 |
| 20 | `features/goals/index.ts` (mod) | − `GoalListGate`; + `GoalList`, `GoalListEmptyGate` | — |
| 21 | `features/goals/server.ts` (mod) | + `parseGoalListQuery`, `normalizeGoalFilters`, `toGoalListItem` | — |
| 22 | `features/goals/hooks/use-goal-state.ts`, `use-create-goal-form.ts`, `use-edit-goal-form.ts` (mod) | `onSettled`: unless `session_ended`, invalidate `GOAL_LIST_QUERY_KEY`; `router.refresh()` stays | 7 |
| 23 | `features/projects/hooks/use-edit-project-form.ts`, `use-project-state.ts` (mod) | `onSettled` also invalidates `GOAL_LIST_QUERY_KEY` | 7 |
| 24 | `features/i18n/messages/en.json`, `uk.json` (mod) | `goals.list.loadMore.label`, `.failed` | 2,4,6 |
| 25 | `app/[locale]/(protected)/goals/(list)/page.tsx` (moved) | header action, filter row, then `<Suspense fallback={null}><GoalListEmptyGate …/></Suspense>`; no list | 6 |
| 26 | `app/[locale]/(protected)/goals/(list)/layout.tsx` (new) | `LayoutProps<'/[locale]/goals'>` (as `(onboarding)/layout.tsx`); awaits `resolveLocale` only; `{children}` + `<Suspense fallback={<GoalTableFallback />}><GoalList locale /></Suspense>` | 1,3 |
| 27 | `app/api/goals/route.ts` (mod) | + `GET(request: NextRequest)`: #5 on `searchParamsRecord(nextUrl.searchParams)`; with `projectId` only `listProjects('all')` (fail: `session_*` → its `401`, else `500`) → `normalizeGoalFilters`; `listGoalPage` → `json({ items, nextCursor })` + `no-store`, or `bffErrorResponse` (never `sessionFailureResponse`); `catch` → `500`; no `withSameOrigin` | 1–5 |
| 28 | `lib/api/list-goals.ts` (mod) | + `listGoalPage(query, cursor?): Promise<Result<Page>>` — `limit=50`; expected `401 session_*`, `400` fields `['cursor']` (`readPage` takes `fields`) | 1,2,4 |

## Impact

- Kept: `listGoals`, `requireGoals`, `preloadGoals` (Project Details), `hasAnyGoal`; `GoalTable`
  `inProject` (`Goal[]` assignable); `GoalListError` without props; POST `/api/goals`.
- `requireNoGoalsYet` callers unchanged; their specs mock it.
- Edit link `from=` gets the key filters (unknown `projectId` kept); `editGoalHref` re-parses them.
- Projects hook specs check `invalidate` with `toHaveBeenCalledWith` only (no `Times`/`ExactlyOnce`,
  grepped): a second call keeps them green. `use-goal-state.spec` `session_*` cases (≈ l. 489, 970)
  keep "invalidates nothing".

## Patterns

| § | Topic | How (Changes #) |
| --- | --- | --- |
| 2 | proxy | session end via `/api/session/clear`, cookie gone before Session Expired (#8) |
| 4 | URL filters | key = schema-parsed URL; cursor only in query state (#3, #4) |
| 5 | Context | no new Provider; defaults only (#11) |
| 6 | Suspense | layout awaits only the locale; `useSearchParams` in `<Suspense>`; `searchParams` unawaited; failures are values (#12, #25, #26) |
| 7 | BFF errors | one mapper; `bffErrorResponse`; client by `code` (#5, #7, #27, #28) |
| 8 | File roles | one hook per component; `index.ts` vs `server.ts`; `lib/utils` key only for the projects use; session-clear hook stays in `goals` until a second feature (US-03-17-web moves it to `src/hooks`) |
| 9 | Styles | frame owns `card data-table-card`; one-use classes in JSX (#14, #17); `w-full sm:w-auto` stays a button `className` as in its 4 uses |
| 9a | Interactive | `Button outline` `isLoading`/`keepFocus`; handler ignores when blocked (#9, #14) |
| 10 | Localization | `en`+`uk`; reuse `common.loading`, `goals.details.loadError.retry` (#24) |
| 11 | BFF session | `GET` ends no session, writes no cookie; renewal via `getLiveAccessToken` (#27) |
| 13 | Navigation | `window.location.replace` only for the session end, in a hook handler (#8) |

## Migration

None.

## Decisions

| Decision | Choice and why |
| --- | --- |
| First page | browser read, no `HydrationBoundary` (C2, spec Out of scope) |
| Route shape | `(list)` group layout — `03-file-conventions/route-groups.md`, `layout.md` → Query params; `useSearchParams` — `02-guides/instant-navigation.md`; Back — `02-guides/preserving-ui-state.md` |
| BFF read | `GET` in `route.ts`, `NextRequest.nextUrl` — `03-file-conventions/route.md` |
| Empty-slot observer | same options, `enabled: false`: no fetch on its later mount |
| Invalidation | `onSettled` except `session_ended` (projects precedent, D-02-13); covers every re-read and a timeout that may have applied (NFR-003 D30) |
| Bad BFF cursor | `400 cursor ['invalid_cursor']`, never dropped |
| Dimming | `opacity-60` + `aria-busy` on the frame (pattern 06 "dims it"); one use |

No new library; nothing architectural.

## AC → test matrix

Under `apps/web/src/`; "update" = an existing expectation changes.

| AC | Level | File | Cases |
| --- | --- | --- | --- |
| 1–5 | route handler | `app/api/goals/route.spec.ts` (GET) | `limit=50`, browser `limit` ignored; rebuilt query; cursor forwarded; `""`/repeated cursor → `400`, no NestJS call; NestJS `400 cursor` → `400`; `200` narrowed + `no-store`; `401 session_*`/`missing` → `401`, no `endSession`; timeout/`5xx`/bad body → `500`; Projects read only with `projectId`; unknown id dropped; uppercase → option id; Project only in the fresh read forwarded (AC-3); failed Projects read → `401`/`500`, id kept |
| 5 | route int | `app/api/goals/route.int-spec.ts` (new) | NestJS `401` → row kept, no `Set-Cookie`; near-expiry → renewed row, no `Set-Cookie` |
| 1,2 | unit | `lib/api/list-goals.spec.ts` (+`listGoalPage`) | `limit=50`+filters+cursor; one request; `400 cursor`; token failure; throw/timeout → `unexpected`; no log |
| 2,4 | unit | `features/goals/utils/parse-goal-list-query.spec.ts` | none; one; `""`; repeated; filters |
| 1 | unit | `features/goals/utils/to-goal-list-item.spec.ts` | exact fields |
| 3 | unit | `features/goals/utils/goal-list-key-filters.spec.ts` | uppercase lower-cased, unknown id kept; `same…` per field |
| 3 | unit | `features/goals/utils/goal-list-query.spec.ts` | key prefix; next param; error kind per outcome |
| 3 | unit | `features/goals/utils/goal-list-href.spec.ts` (add) | `goalListSearchParams` = `goalListHref` query |
| 5 | unit | `features/goals/utils/session-clear-path.spec.ts` | with/without `returnTo`, encoded |
| 2 | unit | `features/goals/utils/focus-row-link.spec.ts` | focuses row `index` link; missing → no-op |
| 2,4,5,8 | unit | `features/goals/requests/get-goal-list-page.spec.ts` | URL; `200` → page; malformed → failed; `401 session_*` → redirect + `session_ended`; other `401`/`400`/`500`/reject → failed |
| 5 | hook | `features/goals/hooks/use-session-clear-redirect.spec.tsx` | each `session_*` → `disarm`, replace with clear path + current path; other → false |
| 1–5,8 | hook | `features/goals/hooks/use-goal-list.spec.tsx` (`QUERY_DEFAULTS`) | ≤50 → no control; `nextCursor` → idle; append, no dup/gap; double activation → one request; during refetch/placeholder → none; last page → focus first new row link; failure → `failed`, rows kept, no retry; Try again same cursor; key change → dimmed placeholder, failure cleared; `session_ended` (first or next page) → redirect, no `error`/`failed`; failed invalidation refetch → `error`; `onRetry` refetches pages; remount shows cache then refetches (C1) |
| 3,6 | hook | `features/goals/hooks/use-goal-list-empty-when.spec.tsx` | same filters + empty → true; mounted after fetch → one fetch; rows/other filters/placeholder/error → false; uppercase and unknown `projectId` (F11) |
| 4,8 | unit | `providers/query-provider.spec.tsx` (add) | `retry: false`, `refetchOnWindowFocus: false` |
| 1–6,8 | component | `features/goals/components/goal-list.spec.tsx` | skeleton; rows + Load more; none; error Try again → `onRetry`; dimmed `aria-busy`; `en`/`uk` |
| 2,4,6 | component | `features/goals/components/goal-list-load-more.spec.tsx` | label; pending spinner/`aria-busy`/label/focus kept; blocked `aria-disabled`; failed alert + Try again; `w-full sm:w-auto`; `en`/`uk` |
| 3,6 | component | `features/goals/components/goal-list-empty-when.spec.tsx` | children only when the hook is true |
| 6 | component | `features/goals/components/goal-list-empty-gate.spec.tsx` | filter kinds, no `hasAnyGoal`; default → one read: true/false/null; `parsed` passed; session redirect propagates |
| 6,8 | component | `features/goals/components/goal-list-error.spec.tsx` (add) | + `retry` prop: click → `onRetry`, busy from `isPending` |
| 1,3 | component | `features/goals/components/goal-table.spec.tsx` (add) | `GoalListItem` row; `dimmed` → `aria-busy` |
| 6 | unit | update `features/goals/utils/require-no-goals-yet.spec.ts` | default → `!hasAnyGoal`, `requireGoals` never called (rows case removed, D-03-43); `null`; filters → `false` |
| 3 | unit | `features/goals/utils/require-goal-list-filters.spec.ts` (add) | `parsed` before normalization |
| 6 | route | update, move to `app/[locale]/(protected)/goals/(list)/page.spec.tsx` | `GoalListEmptyGate` in own Suspense, `null` fallback, unawaited `searchParams`, after filter row; no list; `REQUIRED` + `loadMore.label`, `.failed` |
| 1,3 | route | `app/[locale]/(protected)/goals/(list)/layout.spec.tsx` | children then Suspense(`GoalTableFallback`) with `GoalList locale`; no data read; bad locale → `notFound` |
| 7 | hook | update `features/goals/hooks/use-goal-state.spec.tsx` | l.216 "invalidates no query" and `not.toHaveBeenCalled` at ≈392, 631, 846 → called with `GOAL_LIST_QUERY_KEY` |
| 7 | hook | update `features/goals/hooks/use-create-goal-form.spec.tsx` | l.397 → invalidates the list key |
| 7 | hook | `use-edit-goal-form.spec.tsx`, `projects/hooks/use-edit-project-form.spec.tsx`, `use-project-state.spec.tsx` (add) | invalidates the list key; not on `session_*` |
| 6 | — | delete `features/goals/components/goal-list-gate.spec.tsx` | table/error → `goal-list.spec`; empty kinds, `hasAnyGoal`, error → `goal-list-empty-gate.spec` |
| 2 | manual | HUMAN_ACCEPTANCE | 55+ Goals; Chrome, Safari (Option+Tab), Firefox: Tab to Load more, Enter, then Space; focus stays, ring visible; last page → first new row link. Evidence: browser + version, result per step |
| 3 | manual | HUMAN_ACCEPTANCE | throttled network, filter change after Load More: dimmed rows, no skeleton, then new first 50; Back from a Goal keeps loaded rows. Evidence: recording |
| 6 | manual | HUMAN_ACCEPTANCE | 320 px with Load More and the failure line: no sideways scroll. Evidence: screenshot |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`
- `pnpm --filter @archipelago/web lint`, `typecheck`, `test`, `build`; `pnpm format:check`
- `pnpm db:up`, then `pnpm --filter @archipelago/web test:int`, also with `API_BASE_URL=http://localhost:3999` (pattern 12)
