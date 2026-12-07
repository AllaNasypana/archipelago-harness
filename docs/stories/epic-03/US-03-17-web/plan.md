---
artifact_type: implementation_plan
story: US-03-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-07T15:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-17-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/spec-review.md, version: 3 }
---

# US-03-17-web — Plan

## Approach

The Projects List repeats the Goals List (US-03-16-web): a `(list)` group layout holds the header
action and a client `ProjectList` (one `useInfiniteQuery` keyed by the schema-parsed `status`,
`keepPreviousData`), fed by a new BFF `GET /api/projects` that reads one page and the counts in
parallel. The header Create is a second, disabled observer of the same query (D-03-45). The
second feature triggers the moves the patterns promised (session-clear hook, `sessionClearPath`,
`focusRowLink`, one Load More control, the query key). The focus-after-last-page logic of
`useGoalList` is extracted once into `useLoadMoreFocus` (the trickiest, bug-prone part; copying it
would fork a fix); the small view/Load More-state derivations are written again in
`useProjectList` because the empty rule differs (Decisions → Empty rule), so Goals code stays as it is.

## Changes

Under `apps/web/src/`; order types → utils → requests → hooks → components → route → BFF.
"git mv" keeps the spec beside the file.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `types/load-more.ts` (new) | `LoadMoreState = 'idle'\|'pending'\|'blocked'\|'failed'`; `LoadMoreFocusPlan { key; firstNewIndex; movedAway; stop }` (F8) | 2 |
| 2 | `lib/utils/projects-query-key.ts` (new) | `PROJECTS_QUERY_KEY = ['projects'] as const`, `PROJECTS_LIST_QUERY_KEY = ['projects','list'] as const`; directive-free like `goal-list-query-key.ts`: `@/features/goals` imports it without `features/projects` | 6 |
| 3 | `features/projects/constants.ts` (mod) | − `PROJECTS_QUERY_KEY` | 6 |
| 4 | `lib/utils/session-clear-path.ts`, `lib/utils/focus-row-link.ts` (git mv from `features/goals/utils/`, + specs) | unchanged bodies | 4 |
| 5 | `lib/utils/is-load-more-control.ts` (new) | `isLoadMoreControl(control: Element\|null, root: HTMLElement\|null): control is HTMLButtonElement` (moved out of `use-goal-list.ts`) | 2 |
| 6 | `hooks/use-session-clear-redirect.ts` (git mv from `features/goals/hooks/`, + spec) | imports `sessionClearPath` from `@/lib/utils`; no feature import (pattern 08) | 4 |
| 7 | `hooks/use-load-more-focus.ts` (new) | `useLoadMoreFocus({ key: string; isFetching: boolean; hasMore: boolean; count: number }): { rootRef: RefObject<HTMLDivElement\|null>; planFocus: () => void }` — the focus plan of `useGoalList`, whole incl. `movedAway` (F6) | 2 |
| 8 | `features/goals/hooks/use-goal-list.ts` (mod) | uses #7 and #1; behavior unchanged (its spec stays green) | — |
| 9 | `features/goals/types.ts` (mod) | − `GoalListLoadMoreState`, `GoalListFocusPlan`; `UseGoalList.loadMore.state: LoadMoreState` | — |
| 10 | `features/projects/types.ts` (mod) | + `ProjectListItem = Pick<ProjectSummary,'id'\|'name'\|'priority'\|'status'> & { goalCount: number }`, `ProjectListPage { items; nextCursor: string\|null }`, `ProjectListPageOutcome` = `page`\|`session_ended`\|`failed`, `UseProjectList { view: 'loading'\|'error'\|'rows'\|'none'; projects; status; isDimmed; loadMore: { state: LoadMoreState; onActivate } \| null; retry: { onRetry; isPending }; rootRef }` | 1–5 |
| 11 | `features/projects/utils/to-project-list-item.ts` (new) | `toProjectListItem(project: ProjectSummary, goalCount: number): ProjectListItem` (row fields only, pattern 07) | 1,7 |
| 12 | `features/projects/utils/parse-project-list-query.ts` (new) | `parseProjectListQuery(record): { ok: true; status; cursor?: string } \| { ok: false; error: BffError }`; `status` via `projectListFilterSchema`; empty/repeated `cursor` → `400 validation_failed` `cursor: ['invalid_cursor']`, never dropped | 7 |
| 13 | `features/projects/utils/project-list-query.ts` (new) | `projectListQueryKey(status)` = `[...PROJECTS_LIST_QUERY_KEY, { status }]`; `ProjectListReadError extends Error { kind: 'session_ended'\|'failed' }`; `projectListQueryOptions(status, redirectIfEnded)` via `infiniteQueryOptions` (`initialPageParam: null`, next = `nextCursor`, queryFn throws the error unless `page`) | 2–4 |
| 14 | `lib/api/list-projects.ts` (mod) | `readPage` takes `fields` and optional `limit`; + `listProjectPage(status, cursor?): Promise<Result<Page>>` — `limit=50`, expected `401 session_*`, `400` field `['cursor']` | 1,2,7 |
| 15 | `features/projects/requests/get-project-list-page.ts` (new) | `getProjectListPage(status, cursor: string\|null, redirectIfEnded): Promise<ProjectListPageOutcome>`; `200` + shape check (`goalCount` integer ≥ 0) → `page`; `401` accepted by `redirectIfEnded` → `session_ended`; else/throw → `failed`; by `code`; never rejects | 2,4,5 |
| 16 | `features/projects/hooks/use-project-list.ts` (new) | `useProjectList(): UseProjectList`: `status` from `projectListFilterSchema.parse(searchParamsRecord(useSearchParams()))`; query = #13 + `placeholderData: keepPreviousData`; #7 for focus; as `useGoalList` but: `projects` = pages' items; `view`: `isPending` → retry? error : loading; error: `hasEnded` → rows if own rows else `loading`, failed next page → rows, else error; success: no rows → `isPlaceholderData ? 'loading' : 'none'`; `retry` refetches pages | 1–6 |
| 17 | `features/projects/hooks/use-project-list-create-visibility.ts` (new) | `useProjectListCreateVisibility(): boolean` — same status parse, same #13 options with `useSessionClearRedirect` (F10), `enabled: false`, `placeholderData: keepPreviousData`; false iff no data and no error, or a `session_ended` error, or `!isPlaceholderData` && first page empty && status ≠ `archived` | 5 |
| 18 | `features/projects/hooks/use-create-project-form.ts`, `use-edit-project-form.ts`, `use-project-state.ts` (mod) | import `PROJECTS_QUERY_KEY` from #2 | 6 |
| 19 | `features/goals/hooks/use-create-goal-form.ts` (mod) | `onSettled` (not `session_ended`) invalidates `GOAL_LIST_QUERY_KEY` and `PROJECTS_QUERY_KEY` | 6 |
| 20 | `components/ui/load-more.tsx` (new) | `LoadMore({ state: LoadMoreState; onActivate: () => void; failed: string })` (body of `GoalListLoadMore`); reads `common.loadMore.label`/`.retry` via `useI18n` | 2,4 |
| 21 | `features/goals/components/goal-list-load-more.tsx` + spec (delete); `goal-list.tsx` (mod) | `GoalList` renders `<LoadMore {...loadMore} failed={goals.list.loadMore.failed} />` | — |
| 22 | `features/projects/components/project-table-frame.tsx` (mod) | `dimmed?` → `opacity-60` + `aria-busy` (as `GoalTableFrame`, one `cn` use) | 3 |
| 23 | `features/projects/components/project-table.tsx` (mod) | `projects: ProjectListItem[]` (`goalCount` from the item), `dimmed?`; − `goalCounts`; markup unchanged | 1,3 |
| 24 | `features/projects/components/project-list-error.tsx` (mod) | required `retry: { onRetry; isPending }`; − `useRetryLoad` | 5,6 |
| 25 | `features/projects/components/project-list.tsx` (new, client) | `ProjectList({ locale })`: #16 → `ProjectTableFallback` / `ProjectListError retry` / `ProjectListEmpty locale status` / `<div ref={rootRef}>` `ProjectTable dimmed` + `LoadMore failed={projects.list.loadMore.failed}` | 1–6 |
| 26 | `features/projects/components/project-list-create-action.tsx` (mod → client) | `ProjectListCreateAction({ locale })`: #17 → `ButtonLink` (as today) or `null` | 5 |
| 27 | `features/projects/components/project-list-gate.tsx`, `utils/require-projects.ts`, `utils/require-goal-counts.ts` + their 3 specs (delete) | no other reader (grep) | — |
| 28 | `features/projects/index.ts` (mod) | − `ProjectListGate`; + `ProjectList` | — |
| 29 | `features/projects/server.ts` (mod) | + `parseProjectListQuery`, `toProjectListItem` | 7 |
| 30 | `features/i18n/messages/en.json`, `uk.json` (mod) | + `common.loadMore.{label,retry}`, `projects.list.loadMore.failed`; − `goals.list.loadMore.label` | 2,4,5 |
| 31 | `app/[locale]/(protected)/projects/(list)/page.tsx` (git mv + mod) | `generateMetadata` + `ProjectStatusFilter` in its Suspense only; no header, no `searchParams` | 3,5 |
| 32 | `app/[locale]/(protected)/projects/(list)/layout.tsx` (new) | `LayoutProps<'/[locale]/projects'>`; awaits `resolveLocale` only; `PageHeader` (texts from `getMessages`, `actions` = `ProjectListCreateAction` in `<Suspense fallback={null}>`), `{children}`, `<Suspense fallback={<ProjectTableFallback />}><ProjectList locale /></Suspense>` | 3,5 |
| 33 | `app/api/projects/route.ts` (mod) | + `GET(request: NextRequest)`: #12 on `searchParamsRecord`; `Promise.all([listProjectPage, countGoals])`; Projects failure → `bffErrorResponse`; counts failure → `bffErrorResponse` when `isSessionEnded` or `session_missing`, else `unexpectedFailure`; `200` `{ items: toProjectListItem(p, count ?? 0), nextCursor }` + `no-store`; `catch` → `500`; no `withSameOrigin`, no `sessionFailureResponse` | 7 |

## Impact

- Kept: `listProjects` and `requireProject` (Project Details, Create Goal select, Goals filter),
  `countGoals`; POST `/api/projects`; `useRetryLoad` (other errors).
- Existing specs needing setup only: `project-table.spec` helper (`goalCounts` → items with
  `goalCount`); `use-goal-list.spec`, `goal-list.spec` (Load More label key); project hook specs
  (none import `PROJECTS_QUERY_KEY`, grepped); the three moved specs change imports only.
- Goals behavior must not change: `use-goal-list.spec` and `goal-list.spec` stay green after #8/#21.

## Patterns

| § | Topic | How (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no manual memoization (#7, #16, #17) |
| 2 | proxy | session end only via `/api/session/clear` (#6, #15) |
| 4 | URL filters | key = schema-parsed `status`; cursor query state only; list in a group layout (#13, #16, #32) |
| 6 | Suspense | layout awaits locale only; `useSearchParams` consumers inside `<Suspense>`; failures are values (#15, #32) |
| 7 | BFF errors | `bffErrorResponse`, client by `code`, row-only item (#12, #15, #33) |
| 8 | File roles | one hook per component; shared code to `src/hooks`, `src/types`, `src/lib/utils`, `components/ui` (#1, #4–#7, #20); `index.ts` vs `server.ts` (#28, #29) |
| 9 | Styles | no new class; `opacity-60` on the frame as the Goals frame (#22); `w-full sm:w-auto` stays the control's `className` (#20) |
| 9a | Interactive | `Button outline isLoading keepFocus`; handler ignores when blocked (#16, #20) |
| 10 | Localization | `en`+`uk` keys; `common.loading` reused (#30) |
| 11 | BFF session | `GET` ends no session, writes no cookie (#33) |
| 13 | Navigation | `window.location.replace` only in the session-clear hook (#6) |

## Migration

None.

## Decisions

| Decision | Choice and why |
| --- | --- |
| Shared focus logic | `useLoadMoreFocus` extracted (second real use, one place to fix); view/state derivation not shared: 25 lines whose empty rule differs, and Goals stays untouched |
| Observer sync (F10) | header observer uses the same options and the same redirect hook: an invalidation refetch may run either observer's `queryFn` |
| Empty rule | `'none'` only when `!isPlaceholderData`; placeholder with no row is `'loading'` (AC-3) |
| Route shape | `(list)` group layout — `01-app/03-api-reference/03-file-conventions/route-groups.md`, `layout.md` → Query params; Back keeps rows — `01-app/02-guides/preserving-ui-state.md` |
| BFF read | `GET` in `route.ts` with `NextRequest.nextUrl` — `03-file-conventions/route.md` |

No new library; no ADR needed (ADR-013, ADR-019 Amendment, D-03-41/42/44/45).

## AC → test matrix

Under `apps/web/src/`; "update" = an existing expectation changes.

| AC | Level | File | Cases |
| --- | --- | --- | --- |
| 7 | route handler | `app/api/projects/route.spec.ts` (GET, add) | `limit=50`, browser `limit` ignored; rebuilt query; unknown/missing `status` → `active`; cursor forwarded; `""`/repeated cursor → `400`, no NestJS call; NestJS `400 cursor` → `400`; both reads made; `goalCount` 0 when absent; narrowed `200` + `no-store`; Projects `401 session_*` → `401`; counts `401`/`session_missing` → `401`, counts `5xx`/bad body → `500 unexpected`; no `endSession`; throw → `500` |
| 4,7 | route int | `app/api/projects/route.int-spec.ts` (new) | NestJS `401` → no `Set-Cookie`; near-expiry → renewed row |
| 1,2,7 | unit | `lib/api/list-projects.spec.ts` (add `listProjectPage`) | `limit=50`+status+cursor; one request; `400 cursor`; token failure; throw/timeout → `unexpected`; `listProjects` unchanged |
| 7 | unit | `features/projects/utils/parse-project-list-query.spec.ts` | none; one; `""`; repeated; unknown status → `active` |
| 7 | unit | `features/projects/utils/to-project-list-item.spec.ts` | exact fields, count |
| 3 | unit | `features/projects/utils/project-list-query.spec.ts` | key `['projects','list',{status}]`; next param; error kind per outcome |
| 2,4,5 | unit | `features/projects/requests/get-project-list-page.spec.ts` | URL with/without cursor; `200` → page; malformed → failed; `401 session_*` → redirect + `session_ended`; other `401`/`400`/`500`/reject → failed |
| 2 | unit | `hooks/use-load-more-focus.spec.tsx` | after last page focus → first new row link; stays on control while pages remain; moved away → no focus; key change drops plan |
| 1–5 | hook | `features/projects/hooks/use-project-list.spec.tsx` (test `QueryClient` with `QUERY_DEFAULTS`) | ≤50 → no control; `nextCursor` → idle; append, no dup/gap; double activation → one request; blocked during refetch/placeholder; last page → focus; failure → `failed`, rows kept, no retry; Try again same cursor; status change → dimmed placeholder, failure cleared; Archived empty → Active loading → `loading`, never `none`; Active empty → Archived likewise; back to cached empty status → `none`; `session_*` (first/next page, over empty placeholder) → redirect, `loading`/rows, no `error`/`failed`; failed invalidation refetch → `error`; `onRetry` refetches pages; remount refetches |
| 5 | hook | `features/projects/hooks/use-project-list-create-visibility.spec.tsx` | first load → false; status change over rows or empty Active placeholder → true; own empty Active/All → false; Archived empty → true; rows, error → true; `session_*` → false; `session_*` on an invalidation refetch with both observers mounted → one redirect (F10) |
| 1–6 | component | `features/projects/components/project-list.spec.tsx` | skeleton; rows + Load more; Empty by `status` (kinds); error Try again → `onRetry`; dimmed `aria-busy`; failure line text; `en`/`uk` |
| 2,4 | component | `components/ui/load-more.spec.tsx` (new, replaces `goal-list-load-more.spec`) | label; pending spinner/`aria-busy`/label kept/focus kept; blocked `aria-disabled`, ignores activation; failed alert (`failed` text) + Try again; Enter/Space; `w-full sm:w-auto` |
| 5 | component | `features/projects/components/project-list-create-action.spec.tsx` (update: rewrite for hook) | link `/{locale}/projects/create` when visible; `null` when hidden; no `searchParams` prop |
| 5,6 | component | `features/projects/components/project-list-error.spec.tsx` (update) | `retry` required: click → `onRetry`, busy from `isPending`; no `useRetryLoad` |
| 1,3 | component | `features/projects/components/project-table.spec.tsx` (update setup + add) | count from the item; `dimmed` → `aria-busy` |
| 3,5 | route | `app/[locale]/(protected)/projects/(list)/layout.spec.tsx` | header with `en`/`uk` texts, create action in Suspense `null`, children, then Suspense(`ProjectTableFallback`) with `ProjectList locale`; no data read; bad locale → `notFound` |
| 3,5 | route | update, move to `app/[locale]/(protected)/projects/(list)/page.spec.tsx` | no `PageHeader`, no `ProjectListGate`, no `searchParams` read; filter in its Suspense; `en`/`uk` key parity incl. `common.loadMore`, `projects.list.loadMore.failed` |
| 4 | unit | moved `lib/utils/session-clear-path.spec.ts`, `lib/utils/focus-row-link.spec.ts`, `hooks/use-session-clear-redirect.spec.tsx` | imports only |
| 6 | hook | update `features/goals/hooks/use-create-goal-form.spec.tsx` (l.398, 568) | also invalidates `PROJECTS_QUERY_KEY`; not on `session_ended` |
| 6 | hook | project hook specs `use-create-project-form`, `use-edit-project-form`, `use-project-state` (add) | invalidate prefix `['projects']` (list key under it) |
| — | unit | update `app/[locale]/(protected)/goals/(list)/page.spec.tsx` (l.153, 169) | `loadMore` has only `failed`; `common.loadMore.label` = "Load more"/"Завантажити ще" |
| — | unit | `features/goals/hooks/use-goal-list.spec.tsx`, `goal-list.spec.tsx` | stay green (Goals unchanged; label via `common`) |
| 6 | — | delete `project-list-gate.spec`, `require-projects.spec`, `require-goal-counts.spec` | cases re-homed to `project-list.spec`, route spec, `use-project-list.spec` |
| 2 | manual | HUMAN_ACCEPTANCE | 55+ Projects; Chrome, Safari (Option+Tab), Firefox: Tab to Load more, Enter, then Space; focus stays, ring visible; last page → first new row link. Evidence: browser + version, result per step |
| 3,5 | manual | HUMAN_ACCEPTANCE | throttled network, Active→Archived: dimmed rows, no skeleton; previous status empty → skeleton, not Empty; header Create stays; 320 px with Load More and failure line: no sideways scroll. Evidence: recording, screenshot |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`
- `pnpm --filter @archipelago/web lint`, `typecheck`, `test`, `build`; `pnpm format:check`
- `pnpm db:up`, then `pnpm --filter @archipelago/web test:int`, also with `API_BASE_URL=http://localhost:3999` (pattern 12)
