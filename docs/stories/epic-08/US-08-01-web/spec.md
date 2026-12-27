---
artifact_type: specification
story: US-08-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T07:21:57Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T07:21:03Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-01-web — Choose a past week on the Reflection page

## Summary

A signed-in user opens `/reflection` and sees their past weeks, newest first, 25 at a time, each
Pending Reflection or Finalized and linked to its week. In the first week the page says when that
week ends. It only reads, and it is the first code of the web feature `reflections`.

## Acceptance criteria

- **AC-1** Given past weeks, when Reflection is opened from the sidebar, then `/reflection` shows a
  table of them in the order the api gives (newest first): the week's dates as a link, the badge
  Pending Reflection or Finalized as the api's `status` says, and for a finalized week the time of
  finalization in that week's timezone; a pending week has no time. _(WR-01, WR-AC-01, 02, 04, 49;
  D01, D03, D04, D25, D62, BR-018, BR-028, D-08-10)_
- **AC-2** Given more than 25 past weeks, then Load more adds the next 25 below the shown rows and is
  absent after the last page. While a page loads, another press sends no request. When it fails, the
  shown rows stay, an alert stands above the control and Try again repeats the same request.
  _(WR-AC-49; ADR-013)_
- **AC-3** Given an account in its first week, then an empty state gives the date the first week ends
  and says that its reflection appears then; it has no action, no table and no "any order" line.
  _(WR-AC-46, D59)_
- **AC-4** Given the table has at least one row, then one line above it says that weeks can be
  finalized in any order and that a pending week does not block the current one, whatever the number
  or status of the rows; every row links to `/reflection?week=<its Monday>` whatever the status of
  the others. _(WR-AC-36, D28, Screen 16, C1)_
- **AC-5** Given the first page is being read, then skeleton rows are shown; given that read failed,
  then the error block with Try again, which reads it again. Neither shows the "any order" line or a
  toast. _(Screen 01; Foundations → Messages; C1, C2, FR-049)_
- **AC-6** Given the session has ended when a page is read, then the browser leaves through the
  session-clear route with this page as the return path, and no error state is shown.
  _(web-patterns §7)_
- **AC-7** The page is used with the keyboard alone, as Design → Accessibility states, and no state
  of it scrolls horizontally at 320 px in `en` and `uk`. _(NFR-005, NFR-006, BR-032, D-08-01 item 4)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The week page; validation of `week` and dropping it from the URL (FR-040, D60) | US-08-02-web; here the parameter is not read (R3) |
| Dashboard "Review Week" (FR-040); the link from Weekly Focus | US-08-11-web; US-08-12-web |
| Finalizing a week (WR-14, the act of WR-AC-36) | US-08-09-web |
| Leaving out the current week and the weeks before the first (WR-AC-48, D61, D01) | US-08-01-api; the page shows what the api lists |
| A filter, a count, figures of a week, a History tab | none (design README → EPIC-08; epic §10.1) |
| Inline page statuses, Saving, analytics states (FR-049, epic §10.1) | the week page stories |
| The pass in real Safari (D65) | US-08-01-ops |

## Design — web

### Route

| Topic | Decision |
| --- | --- |
| Page | `src/app/[locale]/(protected)/reflection/page.tsx`, a Server Component typed `PageProps<'/[locale]/reflection'>` (`01-app/03-api-reference/03-file-conventions/page.md`) |
| Frame | awaits `resolveLocale(params)` only; `.page-column` with the static `PageHeader` (title, subtitle), then the overview inside `<Suspense>` whose fallback is the skeleton table |
| Why `<Suspense>` | §6; and TanStack Query may read the current time while a Client Component is prerendered (`01-app/02-guides/client-side-data-fetching/tanstack-query.md`) |
| `searchParams` | not read. Until US-08-02-web, `/reflection?week=…` shows this same overview |
| Metadata | `generateMetadata` with `reflections.overview.pageTitle` |
| Layout, `loading.tsx`, `instant` | none added. No list route group: there is no filter |
| Access | protected by default (§2); `proxy.ts` and the sidebar are unchanged |

### Components

All under `src/features/reflections/` (§8). `index.ts` exports the overview and its fallback only.

| Role | Part |
| --- | --- |
| `components/reflection-overview/` | Client Component: one hook call, chooses the state; rows state = the line, the table, `LoadMore` |
| flat in that folder | week table, week status badge, empty state, load error |
| `components/week-table-frame/` | card, table and header row shared by the table and the fallback |
| `components/week-table-fallback/` | skeleton rows and the hidden status; used by the page and the overview |
| `hooks/use-past-weeks.ts` | `usePagedList` with the query below, `useSessionClearRedirect`, and `firstWeekEnd` |
| `requests/get-past-weeks-page.ts` | one BFF read; its outcome is `page`, `session_ended` or `failed`; never rejects |
| `utils/` | query options; `reflectionWeekHref(locale, weekStart)` → `/<locale>/reflection?week=<Monday>` |
| `types.ts`, `constants.ts` | the row, page and outcome types; the query key |
| Reused | `PageHeader` + `PAGE_TITLE_ID`, `StateBlock`, `Button`, `LoadMore`, `FinalizedBadge`, `usePagedList`, `formatCalendarRange`, `formatCalendarDate`, `formatDateTime`, `formatMessage` |

The badge follows `status`: `finalized` → `FinalizedBadge`; `pending` → `badge badge-warning
whitespace-nowrap` with an `aria-hidden` `Hourglass` (`size-3`). It is never derived from
`finalizedAt`.

### Form

None.

### Table

| Column | Content | Shown |
| --- | --- | --- |
| Week | `th scope="row"`: `Link` (`link numeric font-medium`) with `formatCalendarRange(weekStart, weekEnd)` | always |
| Status | the badge | from `sm`; below it under the week |
| Finalized | `<time dateTime={finalizedAt}>` with `formatDateTime(finalizedAt, timeZone)`; pending: `—` (`aria-hidden`) and a hidden "Not finalized" | from `md`; below it a `.data-table-meta` line under the week, and no line for a pending week |

- Hidden columns use `hidden sm:table-cell` / `hidden md:table-cell`. The table is named by
  `aria-labelledby={PAGE_TITLE_ID}` (Foundations → Tables; the mockup's `aria-label` is not used).
- **768 px.** With the mockup's fixed widths the Week column is about 66 px and the dates break over
  four lines (measured on the mockup). So the fixed widths (`w-48`, `w-56`) apply from `lg` only, and
  cells use `md:px-2 lg:px-4`, as in `focus-goals-section.tsx`. The link may wrap: with `nowrap` the
  `uk` table is wider than its card, which hides the overflow.
- The muted text of the Finalized cell takes `group-hover:text-foreground` (§9a contrast on `--muted`).
- A row is not clickable as a whole.

### UI states

| State | When | Shows |
| --- | --- | --- |
| Loading | the first page is read, also inside the page's `<Suspense>` | the table frame with four skeleton rows, `aria-busy`, and a hidden `role="status"` "Loading…"; no line |
| Overview | at least one row | the line (`.hint-line`, `Info` with `.line-icon`), the table |
| Load more | rows and a `nextCursor` | `LoadMore` under the table |
| Loading more | the next page is read | `LoadMore` pending; the rows stay |
| Load more failed | the next page failed, a `400` for `cursor` included | `LoadMore` failed with `loadMore.failed`; the rows stay |
| Empty | the first page has no row | `StateBlock`, `CalendarClock`, `bg-muted text-muted-foreground`, the date from `firstWeekEnd`; no action |
| Load error | the first read failed, or a later re-read other than the one on return to the tab did, such as the one made when the page is opened again with cached weeks (`usePagedList`) | `StateBlock`, `CircleAlert`, `bg-muted text-destructive`, Try again (`outline`, `RefreshCw`) |
| Retrying | Try again was pressed | the error block stays, its button `isLoading`; another press sends nothing |
| Re-read failed | the re-read on return to the tab failed | rows or Empty stay as they were (D-05-22, in `usePagedList`) |
| Session ended | any read answers `session_*` | the rows, or the skeleton when there are none, while the page is replaced |

The header is the same in every state. No state shows a toast.

### Design

| Topic | Decision |
| --- | --- |
| Mockup | `01-reflection-overview.html`, all seven states; `reflection.js` → `overview` |
| Corrections applied | README → EPIC-08 (Overview, status badges); Foundations → Page column, Page header, Tables, Badges, Messages, Mobile |
| Departures from the mockup | the name of the table; the widths at `md`; the three delivered wordings (C2); Try again as on the delivered lists (`outline`, `RefreshCw`) |
| New tokens or shared classes | none. Light theme and existing tokens only (NFR-007) |

### Strings

New namespace `reflections.overview`. `uk` uses the apostrophe ʼ, as most delivered texts do.

| Key | `en` | `uk` |
| --- | --- | --- |
| `pageTitle` | Weekly Reflection · Archipelago | Тижнева рефлексія · Archipelago |
| `heading` | Weekly Reflection | Тижнева рефлексія |
| `subtitle` | Review a past week, write your reflection and finalize it. | Перегляньте минулий тиждень, запишіть рефлексію та фіналізуйте його. |
| `anyOrder` | Weeks can be finalized in any order. A pending week does not block your current week. | Тижні можна фіналізувати в будь-якому порядку. Тиждень, що очікує рефлексії, не блокує поточний. |
| `columns.week` | Week | Тиждень |
| `columns.status` | Status | Статус |
| `columns.finalized` | Finalized | Фіналізовано |
| `pending` | Pending Reflection | Очікує рефлексії |
| `notFinalized` | Not finalized | Не фіналізовано |
| `empty.title` | No week to reflect on yet | Ще немає тижня для рефлексії |
| `empty.text` | Your first week ends on {date}. Its reflection will appear here after that. | Ваш перший тиждень завершується {date}, після чого тут зʼявиться його рефлексія. |
| `loadError.title` | Couldn't load the weeks | Не вдалося завантажити тижні |
| `loadError.text` | Check your connection and try again. | Перевірте зʼєднання та спробуйте ще раз. |
| `loadError.retry` | Try again | Спробувати ще раз |
| `loadMore.failed` | Couldn't load more weeks. | Не вдалося завантажити більше тижнів. |

Reused: `common.loading`, `common.loadMore.label`, `common.loadMore.retry`, `common.finalized`,
`appShell.nav.reflection`.

### BFF and data

| Part | Decision |
| --- | --- |
| Route handler | `GET /api/reflections/weeks` (`src/app/api/reflections/weeks/route.ts`; `01-app/03-api-reference/03-file-conventions/route.md`). No `withSameOrigin`; it never ends the session or writes a cookie |
| Query | `cursor` only, through `parseListCursor`: empty or repeated → `400 validation_failed`, `fieldErrors.cursor: ["invalid_cursor"]`, without a NestJS call. Every other key is ignored |
| Success | `200`, `Cache-Control: no-store`, `{ items, nextCursor, firstWeekEnd }`; an item has `weekStart`, `weekEnd`, `timeZone`, `status`, `finalizedAt` |
| Adapter | `src/lib/api/list-past-weeks.ts`: `listPastWeeks(cursor?)` → `Result` of that page. `GET /api/v1/reflections/weeks?limit=25[&cursor]`, bearer from `getLiveAccessToken`, `no-store`, `API_TIMEOUT_MS`; types from `@archipelago/api-client` |
| Shape check | a `200` with a missing or mistyped field, or another `status` value, is `unexpected` |
| Query options | `infiniteQueryOptions`, key `['reflections', 'list']` (no filter, so no filter part; the cursor is never in it), next page from `nextCursor` |
| `firstWeekEnd` | from the loaded first page of that same query, observed with `enabled: false` (§4), so there is no second request. The web computes no date (ADR-014) |
| Kept fresh by | `PageRereadListener`; nothing is added |

| Failure | BFF answer | The page |
| --- | --- | --- |
| `401 session_invalid`, `session_expired`; no cookie (`session_missing`) | `401 { code }` through `bffErrorResponse` | `useSessionClearRedirect` (AC-6) |
| `400 validation_failed` for `cursor` | `400` with `fieldErrors.cursor` | as the next row |
| anything else: other status, network error, timeout, bad shape | `500 unexpected` | first page: Load error; next page: Load more failed |

### Accessibility

| Topic | Rule |
| --- | --- |
| Tab order in the page | the week links from top to bottom, then Load more / Try again; cells take no focus |
| Enter on a week link | opens `/<locale>/reflection?week=<Monday>`; the overview is still shown (until US-08-02-web) |
| Load more, more pages left | the focus stays on the control while the page loads and after it |
| Load more, last page | the focus moves to the link of the first new row, if it was on the control (`useLoadMoreFocus`) |
| Load more failed | the focus stays on the control, now Try again |
| Try again of the load error | `keepFocus`: the focus stays while it is pending and after another failure. When the block is replaced, a focus that was on the button goes to the page title (§9a, as `useDashboardRetry` does) |
| Status | icon and text, never colour alone; icons are `aria-hidden` |
| Each value once | at every width one copy of the badge and at most one of the time is displayed; the other is `display: none` |
| Width | at 320 px one column with the values under the week; no horizontal page scroll |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| Adapter: request | unit | `limit=25`, the bearer, and `cursor` only when given |
| Adapter: failures | unit | `session_*` and `400 cursor` keep their code; another status, a timeout, a missing `firstWeekEnd` and an unknown `status` are `unexpected` |
| BFF: success | route handler | `200`, `no-store`, the page; `limit` and `week` in the URL are not forwarded; no cookie is written |
| BFF: empty or repeated `cursor` | route handler | `400` with `fieldErrors.cursor`; NestJS is not called |
| BFF: ended session | route handler | `401` with its code; the session is not deleted and no cookie is written |
| Request outcomes | unit | `page`, `session_ended`, `failed` (non-`200`, malformed body, network error) |
| `reflectionWeekHref` | unit | both locales |
| AC-1: rows | component | `en` and `uk`: order as given, each link's name, the badge by `status`, the time in the item's timezone where it is another day in UTC, "Not finalized" for a pending week; the table is named by the page title and has row headers |
| AC-2: next page | component | the second page is appended and requested with `nextCursor`; Load more is then absent |
| AC-2: pending | component | two presses during a slow read send one request |
| AC-2: failure | component | the rows and one alert stay; Try again repeats the same cursor and appends the rows |
| AC-3 | component | `en` and `uk`: the title and the text with the formatted `firstWeekEnd`; no table, line, link or button; one request was sent |
| AC-4: the line | component | present with one pending row and with finalized rows only; absent in loading, empty and error |
| AC-4: links | component | a pending and a finalized row link to their own Monday |
| AC-5: loading | component | four skeleton rows in the table frame, found as `goal-progress-history.spec.tsx` finds its own; the status "Loading…"; no week link |
| AC-5: error and retry | component | `en` and `uk` texts, no toast; Try again shows the rows; a second press while pending sends nothing; a second failure keeps the block |
| Load error: later re-read | component | rows were read, the overview is mounted again with the same query cache and that read fails: the error block replaces the rows, the line and the table; Try again shows the rows |
| Try again: focus | component | on the button while pending and after a failure; on the page title after rows and after Empty; not moved when it was elsewhere |
| Load more: focus with pages left, and when it was elsewhere | unit, existing | `src/hooks/use-load-more-focus.spec.tsx`: "stays on the control while pages remain (AC-2)", "plans nothing when the focus was not on Load more (AC-2)" |
| AC-6 | component | `session_expired` on the first page and on the next page: the redirect to the clear route with the return path; no error block or alert |
| Re-read failed | unit, existing | `src/hooks/use-paged-list.spec.tsx`: "keeps the rows, Load More and total when the refetch of a return fails (AC-4)", "keeps an empty first page Empty when the refetch of a return fails (AC-4)" |
| Route: page | component | the header and the metadata title in both locales |
| Strings | unit, existing | `src/features/i18n/utils/messages.spec.ts`: "en and uk have the same keys (AC-5)" |
| AC-1, AC-7: real data | browser | an account moved back 52 weeks: Reflection in the sidebar opens the page with 25 pending rows; Tab goes from one week link to the next and from the last one to Load more; Enter there, with the answer held back: the focus is on the control while the page loads and after it, with 50 rows shown; Enter again adds the last 2 rows and the focus is on the link of row 51; Enter on a link gives `?week=<Monday>` with the overview still shown |
| AC-7: focus on failure | browser | a failed next page: the focus is on Try again. A failed first page, then Enter on Try again with the answer held back: the focus is on it while pending and after a second failure; Enter again, then rows: the focus is on the page title |
| AC-7: 320 px | browser | `en` and `uk`: overview with a Finalized row, Load more, loading more, Load more failed, empty, loading, load error, retrying: no horizontal page scroll. Re-read failed and Session ended look like one of these |
| Table at 320, 640 and 768 px | browser | `en` and `uk`, with a Finalized row and a week over two years: the table is not wider than its card; each row shows one badge, and the finalized row one time, at each width |

Browser checks run in Chromium, Firefox and WebKit (ADR-021). Empty is a fresh `signUp`. Past weeks
come from `test-account:move-back` (D-08-04). A Finalized row, a slow page and a failed page are
`page.route` answers of the BFF read. No check is left to a person in this story.

## Feedback addressed

Round of 2026-12-27T07:21:03Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Tests, browser rows: (a) "real data" uses 52 weeks (three pages), with the focus on Load more while pending and after the second page; (b) "focus on failure" asserts Try again while pending and after a second failure; (c) Retrying is in the 320 px row |
| F2 | Tests: new component row "Load error: later re-read"; UI states → Load error names when it happens here. The existing hook test starts from a mutation, which this page does not have |
| F3 | Tests: "AC-5: loading" asserts the four skeleton rows |
| F4 (non-blocking) | No change: Try again stays as on the delivered lists; the human may choose the mockup's look at approval |

## Open points

- `PagedListPage` has no `firstWeekEnd`. PLANNING types the query so that the page keeps it and
  `usePagedList` still accepts the options. The hook is expected to need no change; a typecheck
  confirms it.
- `useDashboardRetry` holds the focus technique of Try again but is tied to `router.refresh()`.
  PLANNING chooses the smallest way to reuse the technique without a copy (§8, shared hooks).
- `signUp` returns `void` and keeps its email; the move-back command needs it. PLANNING decides how
  the check gets it without printing it (keep `--silent`).
- `usePagedList`'s `onRetry` has no guard of its own, and `keepFocus` leaves the button clickable: the
  guard of the pending press belongs to this story.
- `src/features/reflections/.gitkeep` is removed when the folder gets its first file.
- US-08-02-web replaces the "overview still shown" part of the browser check.
- At acceptance: a `reflections` row in the module map → Web features.
