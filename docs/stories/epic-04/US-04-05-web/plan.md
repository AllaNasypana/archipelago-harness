---
artifact_type: implementation_plan
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:20:42Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-05-web — Plan

Paths are under `apps/web/`. "Spec" is `spec.md`. Rows are lists, not tables, to stay in the size limit.

## Approach

A new `contributions` feature mirrors the Goals List: a `(list)` route-group layout holds the client
`ContributionList`, which reads pages with `usePagedList` through a same-origin BFF
`GET /api/contributions` over a new `lib/api` adapter. Everything shared is reused unchanged
(`usePagedList`, `LoadMore`, `useSessionClearRedirect`, `StateBlock`, `PageHeader`, the `data-table`
classes). New shared code is only `formatDuration` in `features/i18n` (ADR-020) and one
`parseListCursor` in `lib/utils`: the cursor refusal would be a third copy (spec-review F1), so
Goals and Projects switch to it. With no filter (C1) there is no feature parser, no `server.ts` and
no new class.

## Changes

Order: messages → i18n → lib → feature (types → utils → requests → hooks → components) → routes.
`#` is the row number; the AC follows in brackets.

1. `src/features/i18n/messages/en.json` (modify) [AC-1–6]: add `common.duration.{hoursMinutes,hours,minutes}` and the `contributions.list` block of Spec → Strings (`pageTitle`, `heading`, `subtitle`, `columns`, `finalized`, `empty`, `loadError`, `loadMore.failed`). Reused: `common.loading`, `common.loadMore`.
2. `src/features/i18n/messages/uk.json` (modify) [AC-1–6]: the same keys in `uk`; `зʼєднання` with U+02BC copied from `goals.details.loadError.text`.
3. `src/features/i18n/utils/format-duration.ts` (create) [AC-1]: `formatDuration(locale: Locale, totalMinutes: number): string`. `splitMinutes`, a zero part left out, 0 gives "0 min", both numbers through `formatInteger`, text from `getMessages(locale).common.duration` via `formatMessage`. No `Intl` call (`intl-scan.spec.ts`).
4. `src/features/i18n/index.ts` (modify) [AC-1]: export `formatDuration`.
5. `src/lib/utils/parse-list-cursor.ts` (create) [AC-7]: `parseListCursor(record: Record<string, string | string[] | undefined>): { ok: true; cursor?: string } | { ok: false; error: BffError }`. Owns `INVALID_CURSOR`; refuses an empty or repeated `cursor`; ignores every other key.
6. `src/features/goals/utils/parse-goal-list-query.ts` (modify): call `parseListCursor`, keep `goalListFilterSchema.parse(record)` and the return shape, drop the local `INVALID_CURSOR`. Behavior unchanged.
7. `src/features/projects/utils/parse-project-list-query.ts` (modify): the same change as #6.
8. `src/lib/api/list-contributions.ts` (create, `import 'server-only'`) [AC-7]: exports `ContributionRow`, `ContributionPage`, `listContributionPage(cursor?: string): Promise<Result<ContributionPage>>`. As Spec → BFF and data: type-only `ListContributionsData` and `ContributionListItemDto`, `limit=25`, `getLiveAccessToken`, `no-store`, `AbortSignal.timeout`, `apiFailure` with `fields: ['cursor']`, shape check, trim to R9. Model `list-goals.ts`.
9. `src/features/contributions/constants.ts` (create) [AC-2, 3]: `CONTRIBUTION_LIST_QUERY_KEY = ['contributions', 'list'] as const`.
10. `src/features/contributions/types.ts` (create) [AC-1–5]: `ContributionListItem` (= `ContributionRow`), `ContributionListPage`, `ContributionListPageOutcome` (`page` | `session_ended` | `failed`), `UseContributionList` (`PagedList` without `items`, plus `contributions`).
11. `src/features/contributions/requests/get-contribution-list-page.ts` (create) [AC-2–4]: `getContributionListPage(cursor: string | null, redirectIfEnded: (body: unknown) => boolean): Promise<ContributionListPageOutcome>`. `fetch('/api/contributions[?cursor=…]')`, shape-checks the 200 body, `401` through `redirectIfEnded`, never rejects, no retry. Model `get-goal-list-page.ts`.
12. `src/features/contributions/utils/contribution-list-query.ts` (create) [AC-2–4]: `ContributionListReadError(kind)`, `contributionListQueryKey()` giving `[...PREFIX, {}]`, `contributionListQueryOptions(redirectIfEnded)` (`infiniteQueryOptions`, `initialPageParam: null`, `getNextPageParam` = `nextCursor`). Model `goal-list-query.ts`.
13. `src/features/contributions/hooks/use-contribution-list.ts` (create) [AC-2–4]: `useContributionList(): UseContributionList`. `usePagedList` with #12, `focusKey: JSON.stringify({})`, `isSessionEnded` = read error `session_ended`; `items` renamed `contributions`. No `useSearchParams`.
14. `…/components/contribution-table-frame.tsx` (create) [AC-1, 6]: `ContributionTableFrameProps { columns; busy?; children }`. `card data-table-card`, `table.data-table` with `aria-labelledby={PAGE_TITLE_ID}`, header row with the hide classes of Spec → Row layout. Model `goal-table-frame.tsx`; no `dimmed` yet.
15. `…/components/contribution-table.tsx` (create) [AC-1, 5, 6]: `ContributionTable({ locale, contributions })`, rows per Spec → Row layout: `formatCalendarDate`, `formatDuration`, Goal `Link` to `/${locale}/goals/${goal.id}`, `aria-hidden` "—", Finalized badge (`Lock` `aria-hidden`), Actions `td` with `px-2 py-1.5` from mockup `table()` (F2), empty.
16. `…/components/contribution-table-fallback.tsx` (create, `'use client'`) [AC-3, 6]: the frame with `busy`, 3 skeleton rows, sr-only `role="status"` `common.loading`. Model `goal-table-fallback.tsx`.
17. `…/components/contribution-list-error.tsx` (create) [AC-3]: `ContributionListError({ retry })`, `CircleAlert`, `bg-muted text-destructive`, `outline` `Button` `isLoading` with `RefreshCw`. No `useRetryLoad` default: one caller.
18. `…/components/contribution-list-empty.tsx` (create) [AC-3]: `ContributionListEmpty({ locale })`, `StateBlock` with `Calendar`, `bg-primary-soft text-primary`, no action (C2).
19. `…/components/contribution-list.tsx` (create, `'use client'`) [AC-1–5]: `ContributionList({ locale })`; one hook call; `loading` → #16, `error` → #17, `none` → #18, `rows` → `<div ref={rootRef}>` with #15 and `LoadMore` (`failed` text). Model `goal-list.tsx`.
20. `src/features/contributions/index.ts` (create): exports `ContributionList`, `ContributionTableFallback`.
21. `src/features/contributions/.gitkeep` (delete): the folder now holds files.
22. `src/app/api/contributions/route.ts` (create) [AC-7]: `GET(request: NextRequest)`. `parseListCursor(searchParamsRecord(request.nextUrl.searchParams))`, a refusal → `400` with its body; `listContributionPage(cursor)`; ok → `Response.json(data, no-store)`, else `bffErrorResponse(result)`; `catch` → `bffErrorResponse(unexpectedFailure)`. No `withSameOrigin`, no `sessionFailureResponse`.
23. `src/app/[locale]/(protected)/contributions/layout.tsx` (create) [AC-1]: `<div className="page-column">`, as `projects/layout.tsx`.
24. `…/contributions/(list)/layout.tsx` (create) [AC-1, 3]: async; `resolveLocale(params)`, `PageHeader` (`heading`, `subtitle`), `{children}`, `<Suspense fallback={<ContributionTableFallback />}><ContributionList locale /></Suspense>`; `LayoutProps<'/[locale]/contributions'>`.
25. `…/contributions/(list)/page.tsx` (create) [AC-1]: `generateMetadata` → `contributions.list.pageTitle`; the default export awaits `resolveLocale(params)` and returns `null` (the slot of US-04-09-web's filter bar).

`…/components/` is `src/features/contributions/components/`.

## Impact

- Spec → Components lists `server.ts` and `utils/parse-contribution-list-query.ts`; they are left out (Decisions). No AC changes: the AC-7 cases are tested on the helper and the route.
- Goals and Projects: the cursor refusal moves to #5 with the same `INVALID_CURSOR` body. Their parser specs, `route.spec.ts` and `route.int-spec.ts` stay unchanged and must pass; no `update` row.
- `/contributions` leaves `(protected)/[...rest]` (404) for the new segment. No `proxy.ts` change, no `loading.tsx`, no `instant` (patterns 02, 06).
- `nav-items.ts`, `sidebar-nav.spec.tsx`, `active-path.spec.ts` already name `/contributions`: unchanged. `messages.spec.ts` (parity) covers #1, #2 with no edit.
- Not touched: `usePagedList`, `LoadMore`, `StateBlock`, `PageHeader`, `components.css`; the module-map row changes at acceptance.

## Patterns

- §1 React Compiler: no `useMemo`/`useCallback`/`memo`: #13, #19.
- §2 `proxy.ts`: no change; the route is already under `(protected)`: #23–#25.
- §4 URL filters: the cursor is only the `pageParam`, never in the URL or the key; fixed `{}` in the key; the list sits in the `(list)` layout so a later filter navigation keeps it mounted: #11, #12, #24.
- §5 Context: `useI18n` only; `retry: false` and no refetch on focus come from `QueryProvider`: #13, #19.
- §6 Suspense: a static header, the client list in `<Suspense>` with the skeleton fallback, no `loading.tsx`: #24.
- §7 BFF errors: `apiFailure` in the adapter, `bffErrorResponse` in the route, never `sessionFailureResponse`; the `400 cursor` body comes from #5; the browser sees only R9 fields: #5, #8, #22.
- §8 File roles: one role per file (types #10, constants #9, utils #3 #5 #12, request #11, hook #13, UI-only components #14–#19, `index.ts` with two names #20, route files only compose #23–#25); components import each other directly.
- §9 Styles: only existing classes (`card data-table-card`, `data-table*`, `badge badge-neutral`, `skeleton`, `numeric`, `link`, `page-column`); the hide and width sets are column-local and repeat only between frame and skeleton row, as in Goals; no new class: #14–#16.
- §9a Interactive elements: Goal `Link` uses `link`, Try again is the shared `Button`, no clickable row, Load more is the shared control: #15, #17, #19.
- §10 Localization: every string in `en` and `uk`; `locale` goes to the Goal link and both formatters; no `Intl` outside `features/i18n`: #1–#3, #15.
- §11 BFF session: a GET with no `withSameOrigin`, no cookie or session row written: #22.
- §12 Tests: `server-only` mocked as in `list-goals.spec.ts`; `route.int-spec.ts` stubs `fetch` to NestJS.

## Migration

None: no Prisma, dependency or config change.

## Decisions

- **Cursor helper in `lib/utils` (F1).** One `parseListCursor` for Contributions, Goals and Projects; a third copy is rejected (web AGENTS "DRY", §8 "Shared code"). Existing callers change only in #6, #7.
- **No feature parser, no `server.ts`.** The route imports the `lib/utils` helper; a wrapper with no key of its own is an abstraction without a second use. US-04-09-web adds `parse-contribution-list-query.ts` and `server.ts` with its filters.
- **`ContributionListError` has no `useRetryLoad` default**: its only caller passes `retry`.
- **Next.js features** (guides in `node_modules/next/dist/docs/01-app/03-api-reference/`): Route Handler `GET` with `NextRequest`: `03-file-conventions/route.md`; layout with `LayoutProps`, children and a client island in `<Suspense>`: `03-file-conventions/layout.md` (→ Query params); `(list)` route group: `03-file-conventions/route-groups.md`; `generateMetadata`: `04-functions/generate-metadata.md`; the new segment wins over `[...rest]`: `03-file-conventions/dynamic-routes.md` (→ Catch-all Segments).
- No new library; no ADR needed (ADR-013, 018, 019, 020 are Accepted and followed).

## AC → test matrix

Tests sit next to their file. `weekFinalized: true` is mocked (R18, D-04-10). `S` = `src/features/contributions`, `A` = `src/app/[locale]/(protected)/contributions`.

- AC-1 · unit · `src/features/i18n/utils/format-duration.spec.ts`: 150 → `2 h 30 min` / `2 год 30 хв`; 45; 180; 0; 60030 (uk built from `formatInteger('uk', 1000)`); negative and fractional → `RangeError`.
- AC-1, 5, 6 · component · `S/components/contribution-table.spec.tsx`: table named by `PAGE_TITLE_ID`; Goal cell `th scope="row"`; API order kept; `en` and `uk` date and duration; Goal href `/<locale>/goals/<id>`; empty note → `aria-hidden` "—"; long unbroken name; badge only when `weekFinalized`, icon `aria-hidden`; Actions cell empty in both; hide classes per column (`sm`, `lg`, `xl`); "date · duration" line `sm:hidden`; Project and Note lines `lg:hidden` / `xl:hidden`, `line-clamp-2`.
- AC-1 · component · `S/components/contribution-table-frame.spec.tsx`: the six headers; `busy` → `aria-busy`.
- AC-1 · component · `A/(list)/layout.spec.tsx`: title and subtitle; children before the list; list in `Suspense` with the fallback; `resolveLocale` called (model `goals/(list)/layout.spec.tsx`).
- AC-1 · component · `A/(list)/page.spec.tsx`: `generateMetadata` en and uk; renders nothing.
- AC-1 · component · `A/layout.spec.tsx`: children in `.page-column`.
- AC-2–4 · hook · `S/hooks/use-contribution-list.spec.tsx`: key `['contributions','list',{}]`, no cursor in it; 25 rows; Load more appends and sends `cursor`; pending keeps rows; failed page keeps rows and retry repeats the same cursor; first read fails → `error`, no auto retry, no refetch on focus; `session_ended` with no row → `loading`, never `error`.
- AC-2–4 · unit · `S/requests/get-contribution-list-page.spec.ts`: URL with and without `cursor`; 200 page; bad body or field type → `failed`; `401` with `session_*` calls `redirectIfEnded` → `session_ended`; other `401`, `500`, network throw → `failed`; never rejects.
- AC-2, 3 · unit · `S/utils/contribution-list-query.spec.ts`: key shape; `getNextPageParam` returns `nextCursor` and `null` at the end; a `failed` outcome throws `ContributionListReadError('failed')`.
- AC-2, 3, 4 · component · `S/components/contribution-list.spec.tsx`: skeleton; error block and Try again repeats the read; empty block; rows with Load more; pending (spinner, label kept, focus kept); failure line "Couldn't load more contributions." and Try again; no control on the last page; focus to the first new row's Goal link only if it was on the control; no page numbers; `session_invalid` / `session_expired` / `session_missing` → `/api/session/clear` target, skeleton kept, Load more pending, no Error block.
- AC-3 · component · `S/components/contribution-table-fallback.spec.tsx`: 3 skeleton rows; `aria-busy`; `role="status"` "Loading…"; hide classes match the columns.
- AC-3 · component · `S/components/contribution-list-error.spec.tsx`: title and text en/uk; Try again calls `onRetry`; `isLoading` while pending.
- AC-3 · component · `S/components/contribution-list-empty.spec.tsx`: title and mockup text en/uk; no button or link.
- AC-7 · unit · `src/lib/utils/parse-list-cursor.spec.ts`: none → ok; one cursor (2000 chars, Unicode) kept as is; empty → `invalid_cursor`; repeated → `invalid_cursor`; `from`, `goalId` ignored.
- AC-7 · unit · `src/lib/api/list-contributions.spec.ts`: URL `limit=25` with and without `cursor`; `Authorization` only, no `X-Client-Ip`; `no-store`; trim to R9 (no `version`, no `archived`, no Project `id`); bad body or item → `unexpected`; `400` cursor → `fieldErrors.cursor`; `401` `session_invalid` / `session_expired`; `500`, timeout, throw → `unexpected`; token failure passes through.
- AC-7 · route handler · `src/app/api/contributions/route.spec.ts`: empty and repeated cursor → `400` with no adapter call; `from`, `goalId`, `limit` ignored; ok → `200` with `no-store`; `session_*` → `401 {code}`; adapter `400` cursor → `400`; failure and throw → `500 unexpected`; no `Set-Cookie`.
- AC-4, 7 · route handler · `src/app/api/contributions/route.int-spec.ts` (DB, `fetch` stub): seeded session → `200`; NestJS `401 session_expired` → `401 {code}`, cookie and session row untouched.
- Reuse, unchanged · `src/features/goals/utils/parse-goal-list-query.spec.ts`, `src/features/projects/utils/parse-project-list-query.spec.ts`: the cursor cases pass after #6, #7. `src/features/i18n/utils/messages.spec.ts`: parity covers #1, #2.
- AC-6 · **manual** · recorded in `tests.md`: `/en/contributions` and `/uk/contributions` at 320, 360, 640, 1024, 1440 px; no horizontal page scroll; columns per Spec → Row layout; a long unbroken Goal name wraps. Evidence: 320 px screenshots of a Default row and a Finalized row.

## Checks

Beyond the baseline (`pnpm format:check`, `lint`, `typecheck`, `test`, `build`):

- `pnpm --filter @archipelago/web prisma:generate` first.
- `pnpm --filter @archipelago/web test:int` with `pnpm db:up`: the new `route.int-spec.ts` and the Goals and Projects ones.
- `pnpm --filter @archipelago/web test -- src/features/i18n src/features/goals/utils src/features/projects/utils src/features/server-entries.spec.ts`: parity, `intl-scan`, the moved cursor helper, no client code behind a `server.ts`.
- Lint warnings read for every new file; REVIEW lists the manual AC-6 check under "For the human".
