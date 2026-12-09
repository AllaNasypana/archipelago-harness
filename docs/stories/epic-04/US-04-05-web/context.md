---
artifact_type: context
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T20:49:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 42703f14a31b }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 19edb12b7aa4 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-05-web — Context

## Story in one line

The `/contributions` page in the new `contributions` web feature. It shows the current week's
Contributions (newest first, 25 rows, then Load More) in a semantic table that adapts to
320 px. A row of a finalized week has a "Finalized" badge and no actions. The page has Loading,
Error (Try again) and "No contributions this week" states. The list is read with TanStack Query
on the shared `usePagedList` hook, through a new BFF `GET` over the delivered
`GET /api/v1/contributions` (US-04-05-api). Not in this story: filters, the range/total line, Add,
Edit, Delete and Restore.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-023 — Browse and filter Contributions

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### FR-045 — Global navigation (the Contributions destination)

> - Given a signed-in user, then the sidebar shows the six main destinations in this order, followed by the Workspace group (Settings, Account), and a Collapse control.

#### BR-015 — Finalized-week immutability

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Routes

> - `/contributions` — Contributions List and its Create/Edit/Delete dialogs.

> `123` and `456` are illustrative: real IDs are UUIDs (ADR-005). Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10).

#### §5 Filtering contract — key, sort, default range, pagination

> - TanStack Query keys include normalized filters.
> - Default sort is Contribution Date descending (newest first). A deterministic tie-breaker is an implementation choice.
> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

> **Pagination:** cursor-based, 25 rows, then **Load More** — no page numbers (ADR-013; a mockup that draws numbered pages is superseded). The order is Date descending, then ID descending.

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CF-08 — View Finalized Contributions

> 2. Show entries with **Finalized / Read-only** indication.
> 3. Disable or omit Edit/Delete; backend rejects any attempted mutation.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

#### CON-AC-34

> - **CON-AC-34:** Default sorting is Date descending.

#### CON-AC-39

> - **CON-AC-39:** TanStack Query cache keys include normalized filters.

#### CON-AC-42

> - **CON-AC-42:** Empty, Loading, and Server Error list states are supported.

#### Mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-04/decisions.md

#### D-04-07 — The shared paged-list hook before the Contributions List

> - **Decision:** `useGoalList` and `useProjectList` are near copies (first rows, Load More,
>   first-rows retry, ended session, focus after the last page); the Contributions List is the third
>   paged list (D-03-39). A foundation story (US-00-26-web) moves the shared mechanic into one hook
>   under `src/hooks/` with both lists on it and no visible change, before US-04-05-web, which then
>   uses it.

#### D-04-19 — A paged list's view while rows are pending (Affects US-04-05-web)

> - **Decision:** The shared paged-list hook (D-04-07) has one rule for every paged list, the one
>   the Projects List has today (D-03-45): a first page with no row shown only as placeholder data
>   during a filter change is `loading` (skeleton rows), never Empty or nothing; after an ended
>   session, a list with no row is `loading` until `/api/session/clear` replaces the page.

#### D-04-10 — Finalized weeks are seeded until EPIC-08

> Nothing can finalize a week before EPIC-08 (ADR-014).

#### D-04-25 — Malformed list query values (the web side)

> "Handle invalid or inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never sends an invalid value.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-013-pagination.md

#### Decision — Web

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query; one list, one place

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, locale tags, calendar dates

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — named styles, numbers, durations

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec.

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Badges, Messages (state blocks), Mobile

> The label carries the meaning, never the color alone.

> a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-03 — Load More (D-03-39, D-03-44)

> While loading, the rows stay usable and only the button is pending; on a failure the rows stay, one error line appears under the table and the button becomes Try again.

> Settled (D-03-44): label "Load more" / "Завантажити ще"; pending = spinner, label kept, focus kept (pattern 9a); failure "Couldn't load more goals." / "Не вдалося завантажити більше цілей." and Try again; focus after the last page → first new row's name link, only if it was on the control.

#### EPIC-04 — formats

> Numbers 01–16 follow EPIC-04 §9. Dates, ranges and durations follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 23 – 29, 2026", "2 h 30 min" /
> "2 год 30 хв".

#### EPIC-04 — List

> - **List.** Columns Date, Goal, Project, Duration, Note, Actions (CON-AC-33), newest first, no
>   sort control. Below `sm` the table has Goal and Actions: the Goal cell is the row header, with
>   "date · duration" above the name and the Project and the Note as muted lines under it; Date
>   and Duration are columns from `sm`, Project from `lg`, Note from `xl`. The Goal name links to
>   Goal Details. Row actions Edit and Delete open dialogs on the page. 25 rows, then **Load
>   more** as in EPIC-03 (ADR-013, D-03-39).

#### EPIC-04 — Empty states (first clause) and Restricted rows (first sentence)

> Current week with no row: "No contributions this week" with Add
> Contribution, filters kept;

> A row of a finalized week has a "Finalized" badge under the Goal and no actions.

## Existing code

- **`GET /api/v1/contributions`** (`listContributions`, US-04-05-api, delivered): `limit` 1–100,
  `cursor`; item `id`, `date`, `durationMinutes`, `note`, `version`, `goal {id,name,archived}`,
  `project {id,name,archived}`, `weekFinalized`; errors `400 validation_failed` (`cursor`
  `invalid_cursor`, …), `401 session_*`, `500`. Types `ListContributions*`,
  `ContributionPageResponseDto`, `ContributionListItemDto` in `packages/api-client`. Called from a
  new `lib/api` adapter (type-only imports, pattern 07). `dateRangeVectors` belong to
  US-04-09-web.
- **`usePagedList`** (`src/hooks/use-paged-list.ts`; types `src/types/paged-list.ts`): the list's
  one read (D-04-07, D-04-19), behind a feature wrapper like `useGoalList`.
- **Goals List as the model** (mirror, never import across features): `features/goals/hooks/use-goal-list.ts`,
  `utils/goal-list-query.ts` (`infiniteQueryOptions`, read error class), `requests/get-goal-list-page.ts`
  (shape check, failure as a value), `components/goal-list.tsx`, `goal-table*.tsx`,
  `goal-list-error.tsx`; list prefix constant `lib/utils/goal-list-query-key.ts`.
- **BFF `GET` reads:** `app/api/goals/route.ts` `GET`, `app/api/weeks/today/route.ts`
  (`bffErrorResponse`, `Cache-Control: no-store`, never `sessionFailureResponse`).
- **List in a route-group layout:** `app/[locale]/(protected)/goals/(list)/layout.tsx` + `page.tsx`.
- **`LoadMore`** (`components/ui/load-more.tsx`, labels `common.loadMore`), **`useLoadMoreFocus`**,
  **`useSessionClearRedirect`** (`src/hooks/`).
- **`PageHeader` / `PAGE_TITLE_ID`**, **`StateBlock`** (`components/ui/`).
- **`features/i18n`:** `formatCalendarDate`, `formatInteger`, `formatMessage`; no duration
  formatter yet.
- **Sidebar:** `components/layout/nav-items.ts` already links `/contributions`; today that path
  falls to `(protected)/[...rest]` (404).
- **`src/providers/query-provider.tsx`:** queries `retry: false`, `refetchOnWindowFocus: false`.
- **`features/contributions/`** holds only `.gitkeep`; module-map row `contributions` is
  `planned` (updated at this story's acceptance).

## Answered by the repository

- **R1 Where is the list read?** TanStack `useInfiniteQuery` through `usePagedList` over a
  same-origin BFF `GET`, never a server gate. _ADR-019, ADR-013, D-04-07, pattern 04._
- **R2 Page size, order, cursor?** The BFF fixes `limit` 25 and refuses an empty or repeated
  `cursor` (`400 cursor`). The order is the api's (`date` desc, `id` desc); the web never
  re-sorts. The cursor is query state, not in the URL or the key. _Epic §5, ADR-013, ADR-018,
  pattern 04._
- **R3 Which week is "current"?** Whatever the api answers with no date parameter; the web
  computes no week and no today. _ADR-014 → Web, ADR-020, US-04-05-api AC-1._
- **R4 First page pending, or ended session with no row?** `loading` (skeleton rows), never
  Empty; no per-list option. _D-04-19, pattern 04._
- **R5 Ended session during a read (D-03-41)?** The BFF answers `401 { code }` via
  `bffErrorResponse`; the client goes through `/api/session/clear` (`useSessionClearRedirect`);
  no Error state. _Pattern 07._
- **R6 Automatic retry of a failed read (D-03-42)?** None: queries `retry: false`, no refetch on
  focus; Try again is the only repeat. _Pattern 05._
- **R7 Load More (D-03-39, D-03-44)?** Shared `LoadMore` + `useLoadMoreFocus`; failure line
  "Couldn't load more contributions." / "Не вдалося завантажити більше внесків." (mockup
  `loadMore` kind `['contributions', 'внесків']`). _Pattern 9a, design README → EPIC-03 Load More._
- **R8 Where does the list component live?** In a `(list)` route-group `layout.tsx`, so a later
  filter navigation does not remount it. _Pattern 04, `goals/(list)/layout.tsx`._
- **R9 What does the BFF return?** Only what the UI needs, after a shape check of the 200 body:
  `id`, `date`, `durationMinutes`, `note`, Goal `id`/`name`, Project `name`, `weekFinalized`.
  `version` and the `archived` flags come with the stories that use them (07, 08, 14-web).
  _Pattern 07._
- **R10 Table semantics?** A native `table` named by the page title (`aria-labelledby` =
  `PAGE_TITLE_ID`), `th scope="col"`, the Goal cell as `th scope="row"`, no clickable row.
  _Foundations → Tables, NFR-005, mockup `table()`._
- **R11 Layout at each width?** Below `sm`: Goal (row header with a muted "date · duration" line
  above the Goal link, and Project and Note as muted lines under it) and Actions. From `sm`: Date
  and Duration. From `lg`: Project. From `xl`: Note (`line-clamp-2`, "—" `aria-hidden` when
  empty). Columns are hidden with `hidden <bp>:table-cell`. _Design README → EPIC-04 → List,
  `contributions.js` `table()`._
- **R12 Finalized badge?** `badge badge-neutral` with a `Lock` icon, labelled "Finalized" /
  "Фіналізовано", in a tags line under the Goal; the row has no actions. _Restricted rows,
  Badges; `contributions.js` `lockedBadge`._
- **R13 Duration?** A message with two numbers, "2 h 30 min" / "2 год 30 хв", with a zero part
  left out ("45 min", "3 h"). It is a new named style in `features/i18n`, with `en`/`uk`
  expectations in its spec. _ADR-020, `contributions.js` `formatDuration`._
- **R14 Copy?**
  - Title "Contributions" / "Внески"; subtitle "Time you invested in your goals." / "Час, який
    ви вклали у свої цілі."
  - Columns Date/Дата, Goal/Ціль, Project/Проєкт, Duration/Тривалість, Note/Нотатка, Actions/Дії.
  - Error "Couldn't load contributions" / "Не вдалося завантажити внески", "Check your
    connection and try again." / "Перевірте зʼєднання та спробуйте ще раз.", Try again.
  - Empty "No contributions this week" / "Цього тижня внесків немає".
  - Loading: `role="status"` "Loading…".
  - _Mockup 01._
- **R15 Actions column and Add?** The column header stays and its cells are empty; no Add
  Contribution in the header or the empty block until US-04-04-web. _Story Notes._
- **R16 Archived Goal/Project badge and Restore in a row?** US-04-14-web (mockup state 15); AC-4
  covers Finalized only. _Story AC-4, Notes._
- **R17 `403`/`404` from the list?** Never: the api answers `400`, `401` or `500`, and every
  non-session failure is the Error state. _ADR-011, dependency spec → Errors._
- **R18 Testing AC-4 before EPIC-08?** With `weekFinalized: true` in mocked data. _D-04-10._

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Does this story read `from`, `to`, `projectId`, `goalId` from the URL? CON-AC-39 and
  the story Notes put "the normalized filters" in the query key, but the filters and the epic's
  invalid-value handling (D-04-02 range error, D-04-25 "never sends an invalid value") belong to
  US-04-09-web. Options:
  - **(a)** No filter is parsed. The key is `[contributions-list prefix, filters]` with a fixed
    empty filters object, the BFF `GET` forwards no filter, and US-04-09-web fills both.
  - **(b)** The page and the BFF already parse the four params with one Zod schema (`.catch`,
    pattern 04) and send valid ones.
- **Why it matters:** with (b), an opened URL with `from` later than `to` gets `400` and shows
  the Error state until US-04-09-web adds the range check. A filtered URL with no row would also
  show "No contributions this week", which is wrong for a filter. Both change the spec's AC and
  tests.
- **Recommended:** (a). Every view this story can show is then the current week, which matches
  AC-3's single empty state. The key shape stays stable for US-04-09-web, and no invalid value
  reaches the api before the web has its rules (D-04-25). CON-AC-39 is completed by US-04-09-web
  (backlog coverage).

### Q2 [copy] — non-blocking

- **Question:** The mockup's empty text "Add the time you spent on a goal, or change the dates to
  see earlier weeks." / "Додайте час, витрачений на ціль, або змініть дати, щоб побачити попередні
  тижні." names an action (Add) and fields (dates) that arrive with US-04-04-web and US-04-09-web.
  Should it stay?
- **Why it matters:** the `en`/`uk` keys and the empty-state test.
- **Recommended:** keep the mockup copy. Both stories follow soon in the same epic, and changing
  the copy now means changing it twice.

## Needs an ADR

None.

## Drift

- `BRD Appendix A Q16/D15 vs BR-018 (D22), BR-013 v1.7, epic §5, D-04-14`: D15 words the default
  range "Mon–Sun, profile timezone". The rules above it and the epic say "that week's fixed
  timezone", and they win. Nothing changes here: the web shows the api's week (ADR-014).
- `web pattern 04 example vs epic §5`: the illustrative `week` parameter in the pattern's
  contributions schema is not a filter. The parameters are `from`, `to`, `projectId`, `goalId`
  (the pattern says so itself).
- `design README → EPIC-04 → Empty states vs story Notes`: the README puts Add Contribution in the
  "No contributions this week" block. The story defers Add to US-04-04-web (R15).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/01-contributions-list.html`, states: **01 Default**
  (table, columns, header), **Load More**, **Load More · loading**, **Load More · error**,
  **03 Empty · this week**, **04 Loading** (skeleton rows, `aria-busy`, sr-only status),
  **05 Error**, **14 Finalized**. Ignore for this story: the filter row, the range/total line,
  Add, row Edit/Delete, Saved outside the list, Only To, Range error, Date calendar,
  Empty · filtered, Empty · no active goal, 15/16 Archived and Restore.
- `docs/design/mockups/epic-04-contributions/contributions.js`: `table()` (classes per width,
  skeleton rows), `lockedBadge`, `formatDuration`. Check at 320, 360, 640, 1024 and 1440 px.
