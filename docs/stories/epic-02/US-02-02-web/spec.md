---
artifact_type: specification
story: US-02-02-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T09:36:43Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-27T09:22:38Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-27T09:33:40Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-27T09:36:06Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-02-web — Projects List page with filters

## Summary

The protected page `/<locale>/projects` shows the caller's Projects as a table (Name, Priority, Goals `0`, Actions) in the API order, with an Active / Archived / All filter kept in the URL. The list is read on the server in `<Suspense>` gates via a new adapter following `nextCursor` (C1). Empty, Loading and Error states come from mockup 01. A filter change shows skeleton rows instead of the dimmed list of web-patterns §6 (clarification Q5, option a).

## Acceptance criteria

- **AC-1** Given my Projects, when I open `/<locale>/projects`, then a table lists Name, Priority, Goals (`0` per row), Actions in the API order (never re-sorted), reading every page until `nextCursor` is `null`; the Name and the View icon link to `/<locale>/projects/<id>`; Create Project opens `/<locale>/projects/create`. _(PRJ-AC-009, PRJ-AC-010, PRJ-BR-002, PRJ-BR-003, UF-02, FR-013, D-02-01, ADR-013, ADR-018)_
- **AC-2** Given no `status` in the URL, then Active is selected and `status=active` is sent; choosing Archived (`?status=archived`) or All (`?status=all`) adds a history entry and updates the table, and survives reload and Back/Forward; a missing, empty, repeated or unknown `status` shows Active, the URL is not rewritten, the API always gets a known value. _(PRJ-AC-011, PRJ-BR-004, D14, D-02-15, web-patterns §4, C1)_
- **AC-3** Given the All view, then each Archived row has a text Archived badge; given the Archived view, the selected pill (text + `aria-current="page"`) states it and rows have no badge; nothing is conveyed by color alone. _(PRJ-AC-011, NFR-005, C3)_
- **AC-4** Given no Project in the view, then header and filter row stay and an empty block replaces the table: Active or All → "No projects yet" with Create Project, header Create hidden; Archived → "No archived projects", no action, header Create shown. _(PRJ-AC-011, PRJ-AC-015, C2)_
- **AC-5** (a) Given a first load or a filter change, then header and filter row show and the table area shows the loading state (table frame, 3 skeleton rows, `aria-busy`, sr-only `common.loading`) until the read streams; (b) given any failed page or malformed item, then the filter row stays and an error block with Try again replaces the table (never a partial table) and Try again re-reads; (c) given a `session_*` failure, then the user is redirected to Session Expired and no Project data is rendered. _(PRJ-AC-015, PRJ-AC-035, C4, D-02-05, D-01-25, Q5 (a))_
- **AC-6** Given I created a Project, when I open the list by a link (sidebar, back link, Cancel), then it is included: every link visit reads the list on the server with `no-store`. _(D-02-13, epic §8 invalidation)_
- **AC-7** Given 360 px, then no horizontal page scroll; every new string exists in `en` and `uk`. _(NFR-006, BR-032, FR-044)_

## Out of scope

- Edit row action (US-02-04-web); Archive, Restore (US-02-05-web); Delete (PRJ-BR-006, PRJ-AC-039); real Goals Count incl. archived Goals (PRJ-BR-012, PRJ-AC-012, FR-013: EPIC-03, D-02-01).
- Sort control, filter counts, "N projects" footer, Load More, client sorting (ADR-013 unpaged, ADR-018 Web).
- TanStack query or BFF `GET` for the list (C1); `PROJECTS_QUERY_KEY` stays (D-02-13 has no list query here).
- Any change to `app/api/projects/route.ts` or the create hook; Back/Forward to the list after Create is an observation at HUMAN_ACCEPTANCE (Test plan), not an AC.
- Shared validation vectors: nothing is validated on both sides; the web never sends an unknown value (D-02-15).

## Design — web

### Route

- `app/[locale]/(protected)/projects/page.tsx`: `async`, awaits only `params` via `resolveLocale` (locale is static: `[locale]/layout.tsx` `generateStaticParams`; precedent `projects/create/page.tsx`); never awaits `searchParams` or a NestJS read (web-patterns §6, D-02-05). Renders, in order:
  1. `ProjectPageHeader` (title, subtitle; `actions` = `<Suspense fallback={null}><ProjectListCreateAction locale searchParams /></Suspense>`);
  2. `<Suspense fallback={<ProjectStatusFilterFallback />}><ProjectStatusFilter /></Suspense>`;
  3. `<Suspense fallback={<ProjectTableFallback />}><ProjectListGate locale searchParams /></Suspense>`.
- `searchParams` (a Promise, page dynamic: `03-api-reference/03-file-conventions/page.md`) is passed unawaited. `generateMetadata` → `projects.list.pageTitle`. No `loading.tsx`, no `instant`.
- Navigation (guides under `next/dist/docs/01-app/`):
  - A link visit reads URL-specific content after navigation (`03-api-reference/05-config/01-next-config-js/partialPrefetching.md` "How prefetches resolve"; `partialPrefetching: true` in `next.config.ts`), so a fresh `no-store` read runs per visit (AC-6).
  - On a filter click the App Shell paints the boundaries' fallbacks and the read streams in (`02-guides/optimizing-prefetching.md`, "Without `prefetch={true}` … shows the `<Results>` fallback").
  - `useSearchParams` resolves synchronously on a client navigation (`02-guides/instant-navigation.md`), so the filter row shows the new selection at once; its fallback shows only on a document load.

### Components (`features/projects/`, roles per web-patterns §8)

- `components/project-list-gate.tsx` — async Server: `projectListFilterSchema.parse(await searchParams)`, `requireProjects(locale, status)`, renders `ProjectListError` (`null`), `ProjectListEmpty` (`[]`) or `ProjectTable`.
- `components/project-list-create-action.tsx` — async Server: same parse and `requireProjects`; renders the Create `ButtonLink` (`default`, `Plus`) unless the view is Active/All and empty (C2); shown on `null` (Error). Shares the read with the gate: `requireProjects` wraps `cache(listProjects)`, deduped per request render for the same `status` argument (precedent `require-project.ts`).
- `hooks/use-project-status-filter.ts` — `projectListFilterSchema.parse(searchParamsRecord(useSearchParams()))`: the gate's input shape, so a repeated `status` → Active on both sides; returns `{ status, pills: { value, href, selected }[] }`, hrefs from `projectListHref` (locale from `useI18n`).
- `components/project-status-filter.tsx` — Client: `useProjectStatusFilter()` + `useI18n()` for labels; `<nav aria-label>` of three pill `Link`s, selected one `aria-current="page"`; pill classes of mockup 01.
- `components/project-status-filter-fallback.tsx` — 3 skeleton pills (`aria-hidden`).
- `components/project-table.tsx` — `.card overflow-hidden p-0` + `<table>`, `<th scope="col">`, mockup 01 widths (`w-20 sm:w-24`, `w-12 sm:w-24`, `w-14 sm:w-24`); props `{ locale, projects, showArchivedBadge }`. Row: Name `Link` (`link break-words font-medium`) + `badge badge-neutral` `projects.details.statusArchived` when `showArchivedBadge` and archived; `PriorityBadge`; `<td className="numeric">0</td>`; View = `ghost` `icon` `ButtonLink`, `Eye`, `aria-label` "View {name}", `hidden sm:inline-flex`.
- `components/project-table-fallback.tsx` — Client (`useI18n`): table frame with header row and 3 skeleton rows (`w-40`, `w-56`, `w-32`), `aria-busy`, `<p role="status" className="sr-only">` `common.loading` (like `ProjectDetailsFallback`).
- `components/project-list-empty.tsx` — Server; `StateBlock` per status: Active/All → `Layers`, `bg-primary-soft text-primary`, Create `ButtonLink` (`default`, `Plus`); Archived → `Archive`, `bg-muted text-muted-foreground`, no action.
- `components/project-list-error.tsx` — Client; `StateBlock` `CircleAlert` `bg-muted text-destructive`, outline Try again (`RefreshCw`, `isLoading` while pending) via `useRetryProjectLoad`.
- `components/project-page-header.tsx` (changed) — `backHref`/`backLabel` optional (link only when given); optional `actions` slot, right from `sm`, stacked full-width below. Other callers unchanged.
- `schemas/project-list-filter-schema.ts` — `z.object({ status: z.enum(PROJECT_STATUS_FILTERS).catch('active') })`; unknown keys ignored.
- `utils/require-projects.ts` — `server-only`; `cache(listProjects)`; `requireProjects(locale, status): Promise<Project[] | null>`: data; `redirectIfSessionEnded(locale, code)`; otherwise `null`.
- `src/lib/utils/search-params-record.ts` (new) — `searchParamsRecord(params: URLSearchParams): Record<string, string | string[]>`: one value → string, repeated key → array of all values, the shape of the page `searchParams` (`03-api-reference/03-file-conventions/page.md` l.14, l.115). Not `Object.fromEntries` (last value wins).
- `utils/project-list-href.ts` — `projectListHref(locale, status)`: Active `/<locale>/projects`, others `?status=<value>`.
- `constants.ts` (changed) — `PROJECT_STATUS_FILTERS = ['active','archived','all'] as const` (D-02-15). `types.ts`: `ProjectStatusFilter`.

Reused: `StateBlock`, `PriorityBadge`, `ButtonLink`, `useRetryProjectLoad`, existing classes. No new class or token (one-off table and pill utilities stay in their components, §9).

### Docs changed by this story (plan lists them under Changes)

- `apps/web/docs/patterns/04-url-filters.md` and its row in `web-patterns.md` (story Notes, ADR-013 Consequences): pagination cursor is query state, never a URL parameter; filters and sorting stay in the URL; a server-read list (no TanStack query) changes its filter with `Link`s (a new history entry), its gate parses `searchParams` and its filter hook parses `searchParamsRecord(useSearchParams())` with the same schema (same input for a repeated key).
- Not a plan Change: the `06-suspense.md` server-read-list exception (a filter change shows the fallback, not a dimmed list) is promoted at HUMAN_ACCEPTANCE (Q5 decision).

### Form

None. The URL `status` is parsed by `projectListFilterSchema` (§4): API values (D-02-15) plus the web rule "anything else → Active"; API query validation is not mirrored.

### UI states

- **First load:** header (no Create yet), pill skeletons, `ProjectTableFallback`.
- **Filter change (Q5 a):** header and filter row stay; the new pill is selected at once; the table area shows `ProjectTableFallback` and Create hides until the read streams (its visibility depends on the view's data, C2).
- **Empty / Error:** AC-4, AC-5. Try again → `router.refresh()` in a transition.
- **Session ended:** redirect, no data. **Disabled:** none.

### Design

- Mockup `docs/design/mockups/epic-02-projects/01-projects-list.html` (Active, Archived, All, Empty, Empty · Archived, Loading, Error), content area only (D17). README corrections: no counts, no footer, no sort control, Goals `0` (D-02-01 b), no Edit (US-02-04-web). By C2 the filter row stays in Empty and the header Create stays in Archived-empty (mockup hides them). Epic §4 locale prefix on every URL.
- Departure (F3): mockup Loading shows the header Create; here it appears with the data, because C2 hides it for empty Active/All views and the page cannot know that before the read.
- Header: `h1.page-title`, `p.page-subtitle`, Create on the right, no back link. Badges: P1 accent, P2 warning, P3 neutral; Archived `badge-neutral` with text.

### Strings

Keys under `projects.list` in `en.json` and `uk.json` (en | uk):

- `pageTitle`: Projects · Archipelago | Проєкти · Archipelago
- `heading`: Projects | Проєкти
- `subtitle`: Manage your main areas of focus. | Керуйте своїми головними сферами фокусу.
- `create`: Create Project | Створити проєкт (a link; not `projects.form.submit`)
- `filterLabel`: Project status | Статус проєктів
- `filters.active` / `.archived` / `.all`: Active, Archived, All | Активні, Архівні, Усі
- `columns.name` / `.priority` / `.goals` / `.actions`: Name, Priority, Goals, Actions | Назва, Пріоритет, Цілі, Дії
- `view`: View {name} | Переглянути {name}
- `empty.title`: No projects yet | Проєктів ще немає
- `empty.text`: Projects are your main areas of focus. Create the first one to start adding goals. | Проєкти — це ваші головні сфери фокусу. Створіть перший, щоб почати додавати цілі.
- `emptyArchived.title`: No archived projects | Архівних проєктів немає
- `emptyArchived.text`: Projects you archive appear here. | Тут зʼявляються проєкти, які ви архівуєте.
- `loadError.title`: Couldn't load projects | Не вдалося завантажити проєкти
- `loadError.text`: Check your connection and try again. | Перевірте зʼєднання та спробуйте ще раз.

Reused: `projects.details.statusArchived`, `projects.details.loadError.retry`, `common.loading`. Names never translated (BR-032).

### BFF and data

- New `src/lib/api/list-projects.ts` (`server-only`, model `get-project.ts`): `listProjects(status: ProjectStatusFilter): Promise<Result<Project[]>>`. `GET /api/v1/projects` (`satisfies ListProjectsData['url']`) with `status=<value>` and, after page one, `cursor=<nextCursor>` URL-encoded; `limit` not sent (default 100, ADR-013 unpaged). Per call: `getLiveAccessToken`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']], fields: [] })`; `400` or any other code → `unexpectedFailure`.
- Body: object with `items` array and `nextCursor` string or `null`; each item passes the `get-project.ts` body check (export `isProjectBody`) and is picked to `Project`. A failed page, malformed body or item, or a `nextCursor` equal to the previous one fails the whole read (C4). Order kept (ADR-018 Web). Never throws, retries or logs (AGENTS.md §7, ADR-016 §6).
- Session: `session_*` → `redirectIfSessionEnded`; the session read stays in React `cache` (D-02-05).
- Authorization: NestJS filters by Workspace, never `403`/`404` on a list (ADR-011, PRJ-AC-036); the web renders what it gets.
- No new or changed BFF route, no api-client or OpenAPI change (contract: `listProjects`, US-02-02-api AC-1…AC-7; types `ListProjectsData`, `ProjectPageResponseDto`, `ProjectResponseDto`).

### Accessibility

- Keyboard: DOM order, visible focus; pills are links, not tabs.
- Names: `<nav aria-label>`, `scope="col"`, View `aria-label`; status by text (P1–P3, Archived badge, `aria-current` + filled pill).
- Loading: sr-only `role="status"` + `aria-busy`.
- 360 px (NFR-006): column widths above, Name wraps, View hidden below `sm`, Create stacks full-width, pills wrap, no `min-w` on the table.

## Test plan (for PLANNING; ADR-001)

- **AC-1** `list-projects.spec.ts` (two pages joined in order, cursor sent, no `limit`, bearer); `project-table.spec.tsx` (columns, `0`, links, View name, order); `project-list-create-action.spec.tsx` (Create href).
- **AC-2** `project-list-filter-schema.spec.ts` (3 values, missing, `""`, `Archived`, array → `active`); `search-params-record.spec.ts` (none, one, repeated key → array); `use-project-status-filter.spec.tsx` (status from `useSearchParams`, hrefs, `?status=archived&status=all` → Active selected); `project-status-filter.spec.tsx` (labels, one `aria-current`); `project-list-gate.spec.tsx` (status reaches `requireProjects`).
- **AC-3** `project-table.spec.tsx` (badge only with `showArchivedBadge`); `project-list-gate.spec.tsx` (All vs Archived).
- **AC-4** `project-list-gate.spec.tsx`, `project-list-empty.spec.tsx`, `project-list-create-action.spec.tsx`: three variants, Create per view.
- **AC-5** (a) `page.spec.tsx` (header and filter row render outside the list gate's `<Suspense>`; `searchParams` passed unawaited); `project-table-fallback.spec.tsx`; (b) `list-projects.spec.ts` (page 2 fails, malformed item/body, repeated cursor, `401` codes, `400` and network error → unexpected); `require-projects.spec.ts` ((c) redirect, (b) `null`, one adapter call for two callers in one render); `project-list-error.spec.tsx` (retry → `router.refresh`).
- **AC-6** `list-projects.spec.ts` (`cache: 'no-store'` on every page). Observation (1).
- **AC-7** i18n parity of the new keys; `project-page-header.spec.tsx` (optional back, `actions`). Manual check (2).
- Manual (`not met` until made): (1) for the owner at HUMAN_ACCEPTANCE (D-02-13), no fix claimed: create a Project, open the list by the sidebar link → included; then from Details press Back (the create hook uses `router.replace`, so Back lands on the list) and record whether it is included; (2) 360 px, no horizontal scroll in Active, All, Empty, Error, in `en` and `uk`.

## Open points

- Why skeletons, not dimming (Q5 a): the list read is uncached and session-bound (C1, D-02-05), so `<Link prefetch={true}>` stops at it (`02-guides/optimizing-prefetching.md`) and `useLinkStatus` skips pending on a prefetched App Shell (`04-functions/use-link-status.md`).

## Feedback addressed

- **F8** — new `src/lib/utils/search-params-record.ts` gives the hook the page `searchParams` shape (repeated key → array), so gate and hook both fall back to Active; tests: `search-params-record.spec.ts` and a repeated-key case in `use-project-status-filter.spec.tsx` (AC-2); §4 doc change names the helper. URL unchanged.
- **F9** (non-blocking) — AC-5 clauses labelled (a)–(c); AC-5 test rows tagged.
