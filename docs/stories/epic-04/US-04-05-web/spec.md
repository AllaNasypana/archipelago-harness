---
artifact_type: specification
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:06:29Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-05-web — Contributions List page

## Summary

`/<locale>/contributions` becomes a page of the new `contributions` feature. It shows the current
week's Contributions, newest first, 25 at a time with Load more, in a semantic table that adapts
down to 320 px. A finalized week's row is marked and has no actions. The page reads the list with
TanStack Query on `usePagedList`, through a new BFF `GET /api/contributions` over
`GET /api/v1/contributions`. There are no filters, total, Add, Edit, Delete or Restore yet (C1, C2).

## Acceptance criteria

- **AC-1** Given `/<locale>/contributions` (sidebar link), when the first page arrives:
  - A table named by the page title "Contributions" has the column headers Date, Goal, Project,
    Duration, Note and Actions.
  - Rows are in API order and are never sorted again.
  - Dates use the `medium` style ("Nov 23, 2026" / "23 лист. 2026 р."). Durations use the new
    duration style ("2 h 30 min" / "2 год 30 хв").
  - The Goal name links to `/<locale>/goals/<goalId>`.
  - An empty Note shows an `aria-hidden` "—". Names and notes are shown as authored.

  _(CON-AC-33, CON-AC-34, FR-023, ADR-018, ADR-020, NFR-005, BR-032)_

- **AC-2** Given a page with a `nextCursor`, then **Load more** sits under the table:
  - Activating it appends the next 25 rows.
  - While loading it is pending: spinner, label kept, focus kept.
  - On a failure the rows stay, the line "Couldn't load more contributions." appears, and the
    control becomes Try again, which repeats the same request.
  - After the last page, focus moves to the first new row's Goal link, but only if focus was on
    the control.
  - There are no page numbers, and the cursor is never in the URL or the query key.

  _(D15, ADR-013, D-03-39, D-03-44, D-04-07)_

- **AC-3** The list has three states before rows:
  - First page pending: skeleton rows with `aria-busy` and an sr-only `role="status"` "Loading…".
  - First read failed: the Error block with Try again. Only Try again repeats the read; nothing is
    retried on its own or on window focus.
  - First page empty: the block "No contributions this week" with the mockup text and no action.

  _(CON-AC-42, D-03-42, D-04-19, C2)_

- **AC-4** Given a BFF `401` `session_invalid`, `session_expired` or `session_missing` on any read,
  then the page is replaced by `/api/session/clear?locale=…&returnTo=<current path>`. No Error state
  shows: the first page keeps its skeleton, and Load more stays pending.
  _(D-03-41, D-04-19, pattern 07)_

- **AC-5** Given a row with `weekFinalized: true`, then the badge "Finalized" / "Фіналізовано"
  shows under the Goal name, with a lock icon that is `aria-hidden` (the label carries the
  meaning), and the row's Actions cell is empty. A row with `weekFinalized: false` has no badge.
  Until US-04-07/08-web every Actions cell is empty.
  _(CON-AC-18, CF-08, BR-015, D-04-10)_

- **AC-6** Below `sm` only Goal and Actions show. The Goal cell has:
  - a muted "date · duration" line above the link;
  - Project, then Note (`line-clamp-2`), as muted lines below it.

  Date and Duration appear from `sm`, Project from `lg`, Note from `xl`. At 320 px nothing scrolls
  horizontally, in `en` or `uk`, even with long unbroken names.
  _(NFR-006, BR-032, design README → EPIC-04 → List)_

- **AC-7** Given `GET /api/contributions`, then the BFF calls NestJS with `limit=25` and, if given,
  `cursor`, and forwards nothing else (C1). It answers:
  - empty or repeated `cursor` → `400 {code:'validation_failed', fieldErrors:{cursor:['invalid_cursor']}}`, without a NestJS call;
  - success → `200 {items, nextCursor}` with only the R9 fields and `Cache-Control: no-store`;
  - `session_*` → `401 {code}` through `bffErrorResponse`, with no cookie or session row changed;
  - NestJS `400` on `cursor` → `400` with `fieldErrors.cursor`;
  - a bad body, any other failure, a timeout or a throw → `500 unexpected`.

  _(ADR-013, ADR-011, pattern 04, pattern 07, US-04-05-api → Errors)_

## Out of scope

Each Sources quote that this story does not meet:

- FR-023 URL filters and CON-AC-39 (a key with filters) → US-04-09-web (C1). The key already ends
  in a fixed `{}`.
- D-04-25 (malformed query values) → nothing applies: no URL param is read (C1).
- Epic §5 Routes (Create/Edit/Delete dialogs) and §6 (Edit/Delete only when eligible) →
  US-04-04/07/08-web.
- CF-08 item 3 (backend rejects mutations) → enforced by the api; this story has no mutation.
- Mobile gate (Add Contribution at 320 px) → US-04-04-web. The list at 320 px is AC-6.
- README Empty "with Add Contribution, filters kept" → C2 and Drift: Add comes with US-04-04-web,
  filters with US-04-09-web.
- ADR-019 (a mutation invalidates the list) → no mutation yet; the prefix constant is ready for it.
- ADR-013 and pattern 04 (a filter change starts from page 1; dimmed rows) → no filter yet. The
  frame gets `dimmed` with US-04-09-web.
- Range and total line, Empty · filtered, Range error → US-04-09-web, US-04-06-web.
- Archived badges and Restore (mockup 15/16) → US-04-14-web.
- Module-map row `contributions` → updated at acceptance.

Met with no new work: FR-045 (`nav-items.ts` links it), ADR-014/020 (no week or today in the web),
ADR-011 (no `403`/`404`, R17).

## Design — web

### Route

- **`app/[locale]/(protected)/contributions/layout.tsx`** — `<div className="page-column">`, as
  `projects/layout.tsx`.
- **`…/contributions/(list)/layout.tsx`** — an async Server Component that reads no data. It:
  - calls `resolveLocale(params)`;
  - renders `PageHeader` (title `heading`, `subtitle`, no actions), then `{children}`, then
    `<Suspense fallback={<ContributionTableFallback />}><ContributionList locale={locale} /></Suspense>`.

  It holds the list so that US-04-09-web's filter navigation does not remount it. Docs:
  `01-app/03-api-reference/03-file-conventions/layout.md` → Query params; `route-groups.md`.

- **`…/contributions/(list)/page.tsx`** — `generateMetadata` → `contributions.list.pageTitle`
  (`01-app/03-api-reference/04-functions/generate-metadata.md`). The default export awaits
  `resolveLocale(params)` and renders nothing: it is the slot for US-04-09-web's filter bar, as in
  `projects/(list)/page.tsx`.
- **`app/api/contributions/route.ts`** — `GET` (`03-file-conventions/route.md`).
- **Not added:** `loading.tsx`, `instant` (pattern 06), a `proxy.ts` change (pattern 02). The
  new segment wins over `(protected)/[...rest]` (`dynamic-routes.md` → Catch-all Segments).

### Components and files (`src/features/contributions/`, pattern 08)

- `index.ts` — `ContributionList`, `ContributionTableFallback`.
- `server.ts` — `parseContributionListQuery` (pure, for the route handler).
- `constants.ts` — `CONTRIBUTION_LIST_QUERY_KEY = ['contributions', 'list'] as const`.
- `types.ts` — `ContributionListItem` (R9 row, from the adapter's type), `ContributionListPage`,
  `ContributionListPageOutcome` (`page` | `session_ended` | `failed`), `UseContributionList`.
- `utils/parse-contribution-list-query.ts` — `(record) → {ok:true; cursor?} | {ok:false; error: BffError}`.
  It refuses an empty or repeated `cursor` and ignores every other key (model
  `parse-goal-list-query.ts`).
- `utils/contribution-list-query.ts`:
  - `ContributionListReadError(kind)`;
  - `contributionListQueryKey()` → `[...CONTRIBUTION_LIST_QUERY_KEY, {}]`;
  - `contributionListQueryOptions(redirectIfEnded)` — `infiniteQueryOptions`,
    `initialPageParam: null`, `getNextPageParam` = `nextCursor`.
- `requests/get-contribution-list-page.ts` — `getContributionListPage(cursor, redirectIfEnded): Promise<ContributionListPageOutcome>`.
  It calls `fetch('/api/contributions[?cursor=…]')`, shape-checks the 200 body and never rejects
  (model `get-goal-list-page.ts`).
- `hooks/use-contribution-list.ts` — `useContributionList()`: `usePagedList` with these options,
  `focusKey: JSON.stringify({})`, `isSessionEnded` = read error `session_ended`; `items` →
  `contributions`.

- `components/contribution-list.tsx` (`'use client'`, `{ locale }`), by `view`: `loading` →
  fallback, `error` → `ContributionListError`, `none` → `ContributionListEmpty`, `rows` →
  `<div ref={rootRef}>` with the table and `LoadMore` (`failed` = `contributions.list.loadMore.failed`).
- `components/contribution-table-frame.tsx` — `card data-table-card`, `table.data-table`
  `aria-labelledby={PAGE_TITLE_ID}`, header row; `busy` → `aria-busy`.
- `components/contribution-table.tsx` — `{ locale, contributions }`; rows per Row layout.
- `components/contribution-table-fallback.tsx` (`'use client'`):
  - the frame with `busy` and 3 skeleton rows (widths `w-3/4 sm:w-48`, `w-full sm:w-64`,
    `w-1/2 sm:w-40`; the hide classes match the columns);
  - an sr-only `role="status"` with `common.loading`.
- `components/contribution-list-error.tsx` — `StateBlock` with `CircleAlert` and
  `bg-muted text-destructive`. Its action is an `outline` `Button` with `isLoading` and
  `RefreshCw`, calling `retry.onRetry`.
- `components/contribution-list-empty.tsx` — `StateBlock` with `Calendar` and
  `bg-primary-soft text-primary`, no action (C2).

Reused unchanged: `usePagedList`, `useSessionClearRedirect`, `LoadMore`, `useLoadMoreFocus`
(`focusRowLink` takes the row's first `a`: the Goal link, as the Date cell has none), `PageHeader`,
`StateBlock`, `Button`, `formatCalendarDate`, `QueryProvider` defaults.

**New in `features/i18n`:** `utils/format-duration.ts` exports
`formatDuration(locale: Locale, totalMinutes: number): string` (also from `index.ts`):

- it splits the minutes with `splitMinutes` (`lib/utils`) and fills `common.duration.*` with
  `formatMessage`;
- both numbers go through `formatInteger`, so there is no `Intl` call outside `features/i18n`;
- a zero part is left out, and 0 min gives "0 min", as the mockup's `formatDuration` does.

Expectations:

- 150 → `2 h 30 min` / `2 год 30 хв`
- 45 → `45 min` / `45 хв`
- 180 → `3 h` / `3 год`
- 0 → `0 min` / `0 хв`
- 60030 → `1,000 h 30 min` / `formatInteger('uk', 1000)` + ` год 30 хв`. The uk value is built from
  `formatInteger`, never a typed space.

### Row layout (`contributions.js` `table()`, README → EPIC-04 → List)

Columns are `th scope="col"`, listed as header classes → cell:

- **Date** `hidden w-32 px-4 sm:table-cell` → `td` with `numeric whitespace-nowrap`,
  `formatCalendarDate`.
- **Goal** `px-4` → `th scope="row"` with `px-4 py-3 text-left font-normal`, holding in order:
  - the muted `text-xs numeric sm:hidden` line "date · duration";
  - the Goal `Link` (`link wrap-anywhere font-medium`);
  - `.data-table-meta lg:hidden` with the Project;
  - `.data-table-meta line-clamp-2 xl:hidden` with the Note, only when there is one;
  - `.data-table-tags mt-1.5` with the Finalized badge, only when finalized.
- **Project** `hidden w-44 px-4 lg:table-cell` → `wrap-anywhere` name.
- **Duration** `hidden w-28 px-4 sm:table-cell` → `numeric whitespace-nowrap`, `formatDuration`.
- **Note** `hidden w-64 px-4 xl:table-cell` → `line-clamp-2 wrap-anywhere`, or
  `<span aria-hidden="true" className="text-muted-foreground">—</span>`.
- **Actions** `w-24 px-2 text-right sm:px-4` → an empty `td` (R15).

Rows use `group data-table-row align-top`. The badge is `badge badge-neutral whitespace-nowrap`:
`Lock` (`size-3`, `aria-hidden`) plus the label.

### Form

None.

### UI states

The header always shows. `loading` (also the Suspense fallback, and after `session_ended` with no
row, D-04-19), `error` (Try again `isLoading` while `retry.isPending`), `none` and `rows` (with
`LoadMore` in the state `usePagedList` returns) are as in AC-2 and AC-3.

- Session ended → `useSessionClearRedirect` replaces the page; the view stays as it was.

### Design

- Mockup `01-contributions-list.html`. States used:
  - 01 Default, with no filter row and no range line;
  - Load More, Load More · loading, Load More · error;
  - 03 Empty · this week, without Add;
  - 04 Loading, 05 Error, 14 Finalized.
- Corrections applied:
  - README → EPIC-04 → List: columns by width, no sort control;
  - numbered pages superseded (ADR-013);
  - the "Last 7 days" preset superseded (epic §5);
  - Add in the Empty block deferred (C2).
- App shell unchanged; only existing classes (pattern 09 data-table set, `badge`, `skeleton`,
  `numeric`, `link`); no new token or class.

### Strings (`en` / `uk`; the parity test passes)

- `common.duration.hoursMinutes` — `{hours} h {minutes} min` / `{hours} год {minutes} хв`
- `common.duration.hours` — `{hours} h` / `{hours} год`
- `common.duration.minutes` — `{minutes} min` / `{minutes} хв`
- `contributions.list.pageTitle` — `Contributions · Archipelago` / `Внески · Archipelago`
- `contributions.list.heading` — `Contributions` / `Внески`
- `contributions.list.subtitle` — `Time you invested in your goals.` / `Час, який ви вклали у свої цілі.`
- `contributions.list.columns.{date,goal,project,duration,note,actions}` — Date, Goal, Project,
  Duration, Note, Actions / Дата, Ціль, Проєкт, Тривалість, Нотатка, Дії
- `contributions.list.finalized` — `Finalized` / `Фіналізовано`
- `contributions.list.empty.title` — `No contributions this week` / `Цього тижня внесків немає`
- `contributions.list.empty.text` — `Add the time you spent on a goal, or change the dates to see earlier weeks.` / `Додайте час, витрачений на ціль, або змініть дати, щоб побачити попередні тижні.`
- `contributions.list.loadError.title` — `Couldn't load contributions` / `Не вдалося завантажити внески`
- `contributions.list.loadError.text` — `Check your connection and try again.` / the text of
  `goals.details.loadError.text` (`зʼєднання` with U+02BC)
- `contributions.list.loadError.retry` — `Try again` / `Спробувати ще раз`
- `contributions.list.loadMore.failed` — `Couldn't load more contributions.` / `Не вдалося завантажити більше внесків.`

Reused: `common.loading`, `common.loadMore.label` and `.retry`, and the sidebar label.

### BFF and data

- **`lib/api/list-contributions.ts`** (`import 'server-only'`) — `listContributionPage(cursor?: string): Promise<Result<ContributionPage>>`:
  - type-only imports of `ListContributionsData` and `ContributionListItemDto`;
  - gets the token from `getLiveAccessToken`;
  - calls `GET /api/v1/contributions?limit=25[&cursor=…]` with `cache: 'no-store'` and
    `AbortSignal.timeout(API_TIMEOUT_MS)`, without `X-Client-Ip`;
  - maps failures with `apiFailure(response, {expected: [[401,'session_invalid'],[401,'session_expired']], fields: ['cursor']})`;
  - shape-checks the 200 body and trims it to R9;
  - never throws, retries or logs.
- **R9 row** (`Pick` of the generated DTO): `id`, `date`, `durationMinutes`, `note: string | null`,
  `goal {id, name}`, `project {name}`, `weekFinalized`. No `version` and no `archived`.
- **`app/api/contributions/route.ts` `GET`**:
  - `parseContributionListQuery(searchParamsRecord(request.nextUrl.searchParams))`; a refusal is
    answered `400` with its body;
  - then `listContributionPage(cursor)`: ok → `Response.json(data, {headers: {'Cache-Control': 'no-store'}})`,
    else `bffErrorResponse(result)`;
  - a `catch` → `bffErrorResponse(unexpectedFailure)`.

  It never uses `sessionFailureResponse` and has no `withSameOrigin`, since it is a GET
  (patterns 07, 11).

- **Errors in the UI:** `401 session_*` → AC-4; anything else → `failed` (AC-2, AC-3).
- **Query:** key `['contributions', 'list', {}]`; the provider defaults give `retry: false` and no
  refetch on focus; the cursor is only the `pageParam`.

### Accessibility

- Table semantics, labels and focus: AC-1, AC-2, AC-5 and Row layout (NFR-005, Foundations →
  Tables). No clickable row, no arrow keys; Tab reaches the Goal links in row order, then Load more.
- 320 px: `wrap-anywhere`, `hidden <bp>:table-cell`, percentage skeleton widths below `sm`.

### Tests (for the plan; ADR-001, pattern 12)

- Unit: `format-duration` (AC-1), `parse-contribution-list-query` (AC-7), messages parity.
- `lib/api/list-contributions.spec.ts`, `fetch` mocked (AC-7): URL, headers, trim, bad body,
  `400` cursor, `401` codes, timeout.
- `app/api/contributions/route.spec.ts`, adapter mocked (AC-7): refused cursor without a call,
  `from`/`goalId` ignored, `no-store`, mapping. `route.int-spec.ts` (DB, `fetch` stub): seeded
  session → `200`; ended session → `401`, cookie and row untouched (AC-4, AC-7).
- Request spec; `use-contribution-list.spec.tsx` (`renderHook`, test `QueryClient`): key, Load
  more, no auto retry, session ended → `loading` (AC-2–4).
- Components: table (AC-1, 5, 6: headers, row header, href, en/uk formats, "—", badge, empty
  Actions, hide classes); states, fallback, retry, empty without button (AC-3); layout/page (AC-1).
- Manual (AC-6; jsdom cannot check layout): 320/360/640/1024/1440 px in `en` and `uk`, no
  horizontal page scroll, columns per Row layout. Evidence: 320 px screenshots, Default and
  Finalized rows.

## Open points

- The cursor check would be the third copy (goals, projects); the planner may move it to
  `lib/utils` (pattern 08).
