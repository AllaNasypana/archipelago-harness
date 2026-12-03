---
artifact_type: specification
story: US-03-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T16:16:57Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T15:56:27Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-03T16:16:34Z, from: REVIEW, key: specification_gap }
---

# US-03-04-web — Goals List page

## Summary

`/goals` shows every Goal of the default (Active) view as a semantic table in API order, read on the server on every request (ADR-019). It adds the Loading skeleton, the Error state with Try again and "No goals yet" for any empty default read. Filters (US-03-05-web) and Edit (US-03-06-web) are not part of it.

## Acceptance criteria

- **AC-1** Given `/goals` with Goals, then one table lists every Goal in the API's order (no web sort, no limit) with columns Name, Project, Priority, Status, Progress, Actions; the Name links to `/<locale>/goals/<id>`, the View icon link in Actions goes to the same URL, and the header shows Create Goal linking to `/<locale>/goals/create`. _(GOAL-AC-12, GOAL-AC-13, GF-03, ADR-018 Web, ADR-013)_
- **AC-2** Given the table, then it is a native `table` named by the page title (`aria-labelledby` = `PAGE_TITLE_ID`), has `th scope="col"` headers and the Name cell as `th scope="row"`; links and actions are reached with Tab in DOM order; no row or cell is clickable as a whole. _(NFR-005, D-03-01 item 4, D-03-08)_
- **AC-3** Given any viewport, then below `sm` the table has Name, Priority, Actions and a muted line "Project · Status · Progress" under the Name; Progress text appears from `sm`, the Status column and the small progress bar from `lg`, the Project column from `xl`, and each muted-line part hides where its column appears; the Actions column and header stay at every width, View from `sm`, its cells empty below `sm`; no horizontal page scroll at 320 px. _(NFR-006, README → List, C1)_
- **AC-4** Given a Goal of an archived Project, then "Archived" is shown next to the Project name in the Project column and "(archived)" after it in the muted line; given an empty default read (no Goal, or only archived ones), then a "No goals yet" state block with Create Goal replaces the table, the header Create Goal is not rendered, and only one read is made. _(GOAL-AC-42, D-03-21, D-03-23)_
- **AC-5** Given the page is loading, then the frame with skeleton rows and a `role="status"` loading text show at once; given the read fails (not a session end), then an Error block "Couldn't load goals" with Try again shows, no toast, no automatic retry, and Try again re-reads with `router.refresh()`; the read is `cache: 'no-store'`, never a client cache. _(GOAL-AC-42, GOAL-AC-19, ADR-019, FR-049)_
- **AC-6** Given the read answers `401 session_invalid` / `session_expired`, then `redirectIfSessionEnded(locale, code)` sends the user to Session Expired (`/<locale>/session-expired?reason=<code>`, patterns 06, 07), not to the Error block. _(ADR-008, NFR-002)_

## Out of scope

- URL filters, their schema, filter row, archived and filtered empty states (US-03-05-web): FR-017 and GOAL-AC-18 are theirs; D14 is met by sending no `view`.
- Workspace isolation (ADR-011, GOAL-AC-39): the API returns only the caller's Goals and no `403` on a list; covered by the US-03-04-api e2e, the web adds no check.
- Overdue: shown on Goal Details only (README → EPIC-03), never on the list.
- Edit row action (US-03-06-web); Project Details `inProject` list (US-03-10-web); real-browser keyboard pass (US-03-13-ops, D-03-02).
- "No Goal at all" vs "only archived" on an empty Active read (D-03-23; US-03-05-web may refine).
- Context quotes not exercised: NFR-007 and §6.1 correction 1 (met by reusing tokens, no new color); BR-032 is met by Strings; ADR-001 sets the test level.

## Design — web

### Route

- `app/[locale]/(protected)/goals/page.tsx` (new), async Server Component typed `PageProps<'/[locale]/goals'>` (Next.js `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`); the existing `goals/layout.tsx` gives the page column. `generateMetadata` → `goals.list.pageTitle`.
- Shape as `projects/page.tsx`: `PageHeader` (title, subtitle, `actions` = `<Suspense fallback={null}><GoalListCreateAction/></Suspense>`), then `<Suspense fallback={<GoalTableFallback/>}><GoalListGate/></Suspense>`. No `loading.tsx` (pattern 06). No `searchParams` (no filter here). A session end redirects inside `requireGoals` (R11); no `proxy.ts` change.

### Components

`features/goals/`, roles per pattern 08; `index.ts` exports `GoalListCreateAction`, `GoalListGate`, `GoalTableFallback`.

- `lib/api/list-goals.ts` (+ spec): `server-only`, `listGoals(): Promise<Result<Goal[]>>`, modeled on `list-projects.ts`: `GET /api/v1/goals` (`satisfies ListGoalsData['url']`), no query, follows `nextCursor` to `null`, guards a repeated cursor, `cache: 'no-store'`, `API_TIMEOUT_MS`, never throws; expected failures `401 session_invalid` / `session_expired`, `fields: []`. Items checked with `isGoalBody` (D-03-22) and mapped to `Goal`, as `getGoal`.
- `utils/require-goals.ts` (+ spec): `server-only`, `requireGoals(locale): Promise<Goal[] | null>` over `cache(listGoals)`; ok → data; else `redirectIfSessionEnded(locale, code)`, then `null`. Header action and gate share one read per render.
- `components/goal-list-gate.tsx`: async; `null` → `GoalListError`, `[]` → `GoalListEmpty`, else `GoalTable`.
- `components/goal-list-create-action.tsx`: async; `null` when the read is `[]`, else `ButtonLink` Create Goal (`w-full sm:w-auto`, `Plus`); shown on a failed read too, as `ProjectListCreateAction`.
- `components/goal-table-frame.tsx`: `div.card.data-table-card` (`aria-busy`), `table.data-table aria-labelledby={PAGE_TITLE_ID}`, `tr.data-table-head`; shared by table and fallback (as `ProjectTableFrame`).
- `components/goal-table.tsx`: UI only; one row per Goal (below); composes `Link`, `PriorityBadge`, `GoalStatusBadge`, `ProgressBar`, `ButtonLink`.
- `components/goal-table-fallback.tsx`: `'use client'` (`useI18n`); frame `busy`, 3 skeleton rows, `<p role="status" className="sr-only">` with `common.loading`, as `ProjectTableFallback`.
- `components/goal-list-empty.tsx`: `StateBlock` (`Target`, `bg-primary-soft text-primary`) with Create Goal `ButtonLink`.
- `components/goal-list-error.tsx`: `'use client'`; `StateBlock` (`CircleAlert`, `bg-muted text-destructive`), outline `Button` `isLoading` + `useRetryLoad`, label `goals.details.loadError.retry`.

Reused unchanged: `PageHeader`, `PAGE_TITLE_ID`, `StateBlock`, `ButtonLink`, `Button`, `PriorityBadge`, `GoalStatusBadge`, `formatPercent`, `useRetryLoad`, `redirectIfSessionEnded`, `Goal`, `isGoalBody`. Changed: `components/ui/progress-bar.tsx`, `features/goals/index.ts`, message files, `styles/components.css`, and the Projects table switched to the shared table classes (below): `features/projects/components/project-table-frame.tsx`, `project-table.tsx`, `project-table-fallback.tsx`; no visual or behavior change, and `project-table.spec.tsx` asserts the shared class where it asserted the copied utilities. The sidebar item exists.

### Shared table classes (`styles/components.css`, pattern 09)

The data-table sets now used by two tables get one home, after `.card` (prefix `data-table-` avoids Tailwind's `table-row`/`table-cell` utilities). `group` stays in the JSX (a parent marker, not applied CSS). Column widths, paddings and hide classes stay local.

- `.data-table-card` — `overflow-hidden p-0` (used as `card data-table-card`, like `form-card`); replaces `card overflow-hidden p-0`.
- `.data-table` — `w-full text-sm`; replaces `table` `w-full text-sm`.
- `.data-table-head` — `border-b border-border bg-muted text-left text-xs text-muted-foreground`; replaces header `tr`.
- `.data-table-head > th` — `py-2.5 font-medium`; replaces `py-2.5 font-medium` on each `th`.
- `.data-table-row` — `border-b border-border last:border-0 hover:bg-muted` (used as `group data-table-row`); replaces body `tr`.
- `.data-table-skeleton-row` — `border-b border-border last:border-0`; replaces skeleton `tr`.
- `.data-table-meta` — `mt-0.5 text-xs text-muted-foreground group-hover:text-foreground`; replaces muted line `p` (keeps `sm:hidden`).
- `.data-table-actions` — `flex justify-end gap-1`; replaces the row-actions `span` in both tables' Actions cells.

### Table (`GoalTable`, `GoalTableFrame`)

Body row `group data-table-row`; header row `data-table-head`, each `th scope="col"`; skeleton row `data-table-skeleton-row`.

- **Name** — header `px-4`; cell `th scope="row" px-4 py-3 text-left font-normal`: `Link` `link wrap-anywhere font-medium` + muted line `p.data-table-meta.xl:hidden`.
- **Project** — header `hidden w-48 px-4 xl:table-cell`; cell `td hidden px-4 py-3 xl:table-cell`: name `wrap-anywhere` + `badge badge-neutral` `goals.details.projectArchived` when `project.archived`.
- **Priority** — header `w-20 px-2 sm:w-24 sm:px-4`; cell `td px-2 py-3 sm:px-4`: `PriorityBadge`.
- **Status** — header `hidden w-32 px-4 lg:table-cell`; cell `td hidden px-4 py-3 lg:table-cell`: `GoalStatusBadge`.
- **Progress** — header `hidden w-24 px-4 sm:table-cell lg:w-36`; cell `td hidden px-4 py-3 sm:table-cell`: one `span.flex items-center gap-2` row, bar first (mockup `goals.js` `progress()`): `<ProgressBar size="sm" className="hidden lg:block"/>`, then `span.numeric` `formatPercent`.
- **Actions** — header `w-14 px-2 text-right sm:w-24 sm:px-4`, always visible; cell `td px-2 py-1.5` with `span.data-table-actions`: View `ButtonLink` `ghost` `icon` (`Eye`), `aria-label` `goals.list.view`, `hidden text-muted-foreground sm:inline-flex`.
- **Muted line** (the whole `p` is `xl:hidden`): `<span>{project}{ (archived)}</span><span class="lg:hidden"> · </span><span class="lg:hidden">{status text}</span><span class="numeric sm:hidden"> · {percent}</span>`; status text from `goals.details.statusActive` / `statusCompleted` (mockup `goals.js` `table()`).
- `table`, `tr`, `th`, `td` keep their table `display`; a column hides only with `hidden <bp>:table-cell` (README → Tables).
- Skeleton rows mirror the cells with the same hide classes; widths `w-3/4 sm:w-48`, `w-full sm:w-64`, `w-1/2 sm:w-40`.
- No Archived badge and no Edit in this story (only Active Goals are read).

### Form

None.

### UI states

- **Loading** — header at once (action hidden until the read settles); frame, skeleton rows, `role="status"` text.
- **Default** — header Create Goal; the table.
- **Empty** — "No goals yet" block with Create Goal; no header action, no table (AC-4).
- **Error** — "Couldn't load goals" with Try again (spinner while `router.refresh()` is pending); header Create Goal stays.
- **Success** — none; the page is read on every request, so a Goal changed elsewhere shows on return (epic §7).

### Design

- Mockup `epic-03-goals/01-goals-list.html`: Default, Empty · no goals, Loading, Error. Ignored: filter row, Filtered / All / Archived / other Empty states, Edit icon, `inProject`.
- README corrections: no sort control, filter counts or "N goals" line; Name is `th scope="row"` and the table is named by the page title (wins over the mockup `td`, R3). Shell from the existing `(protected)` layout; tokens only.
- New shared styles: the data-table classes (above), and `ProgressBar` gains `size?: 'default' | 'sm'` (`'sm'` adds `progress-bar-sm`) and `className?` for placement only (merged with `cn()`); `components.css` gets `.progress-bar-sm { @apply h-1.5 w-16 shrink-0; }` after `.progress-bar`, so it overrides `h-2 w-full` (mockup bar `h-1.5 w-16 shrink-0`, pattern 09); its comment "the caller sets nothing but the value" becomes "the value, plus size and placement". The bar stays `aria-hidden`; the text carries the value (D-03-18).
- The View icon link takes its focus ring from the shared variant (pattern 09a, D-03-11).

### Strings

New under `goals.list` in `en.json` and `uk.json`; reused: `goals.details.statusActive`, `statusCompleted`, `projectArchived`, `loadError.retry`, `common.loading`.

- `pageTitle` — "Goals · Archipelago" / "Цілі · Archipelago"
- `heading` — "Goals" / "Цілі"
- `subtitle` — "Concrete outcomes within your projects." / "Конкретні результати у ваших проєктах."
- `create` — "Create Goal" / "Створити ціль"
- `columns.name|project|priority|status|progress|actions` — "Name|Project|Priority|Status|Progress|Actions" / "Назва|Проєкт|Пріоритет|Статус|Прогрес|Дії"
- `view` — "View {name}" / "Переглянути {name}"
- `projectArchivedSuffix` — "(archived)" / "(архівний)"
- `empty.title` — "No goals yet" / "Цілей ще немає"
- `empty.text` — "Goals are concrete outcomes within your projects. Create the first one to start working toward it." / "Цілі — це конкретні результати у ваших проєктах. Створіть першу, щоб почати працювати над нею."
- `loadError.title` — "Couldn't load goals" / "Не вдалося завантажити цілі"
- `loadError.text` — "Check your connection and try again." / "Перевірте зʼєднання та спробуйте ще раз."

Goal and Project names are user content, never translated. Percentages only through `formatPercent` (ADR-020, R9).

### BFF and data

- No route handler, no TanStack Query, no client fetch (ADR-019, R1). The gate calls `GET /api/v1/goals` (`listGoals`, `US-03-04-api/spec.md` → Endpoints) with no query: absent `view` = `active` (D14, D-03-20). Item = `GoalDetailsResponseDto` (D-03-22, priority `P1`–`P3`); `{ items, nextCursor }` followed to `null` (ADR-013). No token reaches props or the client.
- `401 session_invalid` / `session_expired` → redirect (ADR-008); any other failure, malformed body or repeated cursor → `unexpectedFailure` → Error block (pattern 07). `400` cannot occur without a query; if it does, it is the Error block.
- `app/.../goals/page.tsx` imports `@/features/goals` only.

### Accessibility

Tab order per row: Name link, then View (from `sm`); Create Goal and Try again are native links and buttons with the shared focus ring. Table name, headers and row header per AC-2; Priority and Status carry text, not color alone; View has an accessible name with the Goal name; the bar is decorative, the percentage is visible text from `sm` and in the muted line below. `wrap-anywhere` on names keeps 320 px free of horizontal scroll (AC-3). Loading text is a `role="status"` region.

### Required tests (pattern 12; the plan maps them to ACs)

- unit `list-goals.ts` — one page; several pages in order; repeated cursor fails; non-200 mapping; malformed item or body → `unexpectedFailure`; `no-store`, bearer header, no query string. _(AC-1,5,6)_
- unit `require-goals.ts` — data; session codes call `redirectIfSessionEnded`; other failure → `null`; two calls in one render read once. _(AC-5,6)_
- unit `GoalTable` — role `table` named by the page title; column headers; row header = Name link to details; View name and href; API order kept; hide classes of each column and muted-line part (whole line `xl:hidden`); bar before the value in one row; shared `data-table-*` classes on frame, rows, muted line and actions; Actions header present; archived-Project badge and "(archived)"; percentage per locale; no whole-row link; Tab order Name → View. _(AC-1,2,3,4)_
- unit `GoalListGate` (mocked `requireGoals`) table / empty / error branches; `GoalListCreateAction` link or `null`; `GoalListEmpty`; `GoalListError` (Try again refreshes); `GoalTableFallback` (`data-table-skeleton-row`); `ProgressBar size="sm"` adds `progress-bar-sm`, `className` merges. _(AC-1,4,5)_
- unit Projects table (`project-table.spec.tsx`, `project-table-fallback.spec.tsx`) stays green, with assertions of the copied utilities replaced by the shared class (refactor, no behavior change). _(F1)_
- unit `goals/page.tsx` — metadata per locale, header and both Suspense parts; `en`/`uk` key parity. _(AC-1,5)_
- Out of automation: 320 px layout and Tab pass in Chrome, Safari, Firefox — US-03-13-ops (D-03-02, R13); jsdom cannot measure layout. _(AC-2,3)_

## Open points

- No `*.int-spec.ts`: no route handler or database (ADR-001); server components are tested with mocked reads.
- `requireGoals(locale)` takes no filter now; US-03-05-web extends it with the parsed filters and `searchParams`.

## Feedback addressed

- **R1 (blocking)** — `.data-table-actions` (`flex justify-end gap-1`) added to Shared table classes; the Goals Actions cell uses it, and `project-table.tsx` switches to it with the other shared classes (Components → Changed); Required tests assert it.
