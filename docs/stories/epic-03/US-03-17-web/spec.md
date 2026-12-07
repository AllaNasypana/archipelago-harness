---
artifact_type: specification
story: US-03-17-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-07T14:40:19Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-17-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-07T13:26:52Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-07T14:37:52Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: "1) AC-5 and the create-visibility observer: do not hide the header Create Project during a status change — hide it only on the very first load, when the URL status's own loaded first page of Active/All is empty, and after session_*; while another status's data is still shown keep it visible, never judge emptiness from that data. 2) ProjectListError: make retry required and drop the useRetryLoad default (ProjectList is its only caller). Keep the spec under 18000 bytes (trim Feedback addressed)",
    }
risk: normal
---

# US-03-17-web — Load the Projects List 50 rows at a time

## Summary

The Projects List becomes the second TanStack Query
list: an infinite query over a new same-origin BFF `GET /api/projects` that returns one page of 50
with each Project's Goals count, keyed by the URL's `status`, with Load More. It repeats US-03-16-web
(spec v4). No api change.

## Acceptance criteria

- **AC-1** Given more than 50 Projects in the URL's status (Active, Archived, All), when the list
  opens, then it shows the first 50 in API order (P1→P3, then Name), each with its Goals count, and
  Load More centered under the table; with 50 or fewer, every Project and no control.
  _(story AC-1; PRJ-AC-046, PRJ-BR-026, PRJ-AC-009…011, FR-013, D-03-39, ADR-018)_
- **AC-2** Given Load More is shown, when it is activated by pointer, Enter or Space, then up to 50
  next Projects, each with its count, are appended in list order with no duplicate and no gap.
  While they load the rows stay usable and only the control is pending (US-03-16-web AC-2:
  spinner, label kept, focus kept, a second activation ignored). While the loaded pages are
  refetched (mount, invalidation, first-rows Try again) or a status change loads, the control is
  `aria-disabled` and ignores activation. It stays while `nextCursor` is set and is gone after the
  last page; the focus then moves to the name link of the first new row, if it was on the control.
  No load on scroll, no virtualization. _(story AC-2; PRJ-BR-026, ADR-013 → Web, NFR-005, D-03-44)_
- **AC-3** Given rows were loaded, when the status changes, the page is refreshed or a link is
  opened, then the list starts from the first 50 of the URL's status; the URL never carries a
  cursor. During a status change the list stays mounted: rows of the previous status stay, dimmed
  and `aria-busy`, no skeleton, until the first 50 of the new status replace them; if the previous
  status had no rows, the table fallback (skeleton) shows instead. Rows, a next page or an empty
  block of one status are never shown under another: the empty block shows only when the URL
  status's own first page is loaded and empty, never from placeholder data. Back or the sidebar
  link shows the loaded rows and refetches them. _(story AC-3; PRJ-BR-026, PRJ-BR-004, D14, ADR-013 → Web)_
- **AC-4** Given Load More fails (network, timeout, `5xx`, `400` incl. an invalid cursor, or a
  failed counts read), then the rows stay, one `role="alert"` line "Couldn't load more projects."
  appears under the table and the control becomes Try again, which repeats the same page request;
  nothing retries on its own, no toast; the failure clears on a status change or a successful read
  of the key. Given a browser read gets `401` `session_invalid|session_expired|session_missing`,
  then the page is replaced with `/api/session/clear?locale=&returnTo=` with no Error state first.
  _(story AC-4; PRJ-AC-040, GOAL-AC-42, D-03-41, D-03-42, D-03-44, FR-003, FR-049)_
- **AC-5** Given the move, then Empty ("No projects yet" with Create for Active and All; "No
  archived projects" for Archived, by `status` only), Loading (skeleton rows) and the first-rows
  Error ("Couldn't load projects", Try again re-runs the list query) look as delivered. The header
  Create Project is hidden only on a first load (the list keeps no rows of another status), after a
  `session_*` failure, and when the URL status's own loaded first page of Active or All is empty;
  shown otherwise (Archived empty, rows, error, and during a status change, whatever the kept data
  of the previous status holds), read from the list's own query: no second read,
  no server read. No sideways scroll at 320 px; every new text is in `en` and `uk`. _(story AC-5; PRJ-AC-015, PRJ-AC-009, NFR-006, BR-032, D-03-45)_
- **AC-6** Given a Project is created, edited, archived or restored, or a Goal is created, then
  the Projects list queries are invalidated and the next display shows the saved state and count
  (Goal edit, archive, complete and reopen change no count, PRJ-BR-012). Given rows are shown and
  a refetch of them fails with anything but `session_*`, then the first-rows Error replaces the
  rows (no stale rows without notice, no toast); Try again refetches the loaded pages. _(PRJ-§8
  "Invalidate client queries", PRJ-AC-040, PRJ-BR-012, GOAL-§7, D-03-45, US-03-16-web AC-7, AC-8)_
- **AC-7** Given `GET /api/projects?status&cursor`, then the BFF returns one page of 50 with each
  item's `goalCount` (0 when absent), and the failure mapping of Design → BFF and data holds.
  _(story Notes "Goals counts"; D-03-45, D-03-41, ADR-013, PRJ-BR-012)_

## Out of scope

- The Goals List (US-03-16-web); `hasAnyGoal` and the unpaged readers of `GET /projects`: Create
  Goal Project select, Goals List Project filter options, Project Details Goals (D-03-39).
  Project Details' reads stay on the server.
- Any api change (`limit` and `cursor` exist; `GET /goals/counts` stays unpaged, D-03-39).
- Keyboard runbook rows (no P-\* row): AC-2 keyboard is a manual check at HUMAN_ACCEPTANCE.
- Promotion of patterns, README and module-map lines (HUMAN_ACCEPTANCE). Unnamed context quotes
  (PRJ-BR-002/003, ADR-020/001/003) bind as delivered; no extra work.

## Design — web

### Route

As US-03-16-web → Route (`01-app/03-api-reference/03-file-conventions/route-groups.md`,
`layout.md` → Query params, `route.md`).

- **Route group** `app/[locale]/(protected)/projects/(list)/`: `page.tsx` and `page.spec.tsx` move
  here; URL stays `/[locale]/projects`; `create` and `[id]` stay outside.
- **`(list)/layout.tsx`** (new): renders `PageHeader` (title, subtitle from `getMessages(locale)`;
  `actions` = the client `ProjectListCreateAction` in `<Suspense fallback={null}>`), then
  `{children}`, then `<Suspense fallback={<ProjectTableFallback />}><ProjectList locale /></Suspense>`;
  awaits only `resolveLocale(params)`, reads no data. A layout gets no `searchParams` and is not
  re-rendered on a pill navigation, so the list and the header action stay mounted across a status
  change; both read `status` with `useSearchParams` (`02-guides/preserving-ui-state.md`). The page subtree remounts on a pill
  navigation (pattern 04): an observer there could not tell a status change from a first load.
- **`page.tsx`**: `generateMetadata` and `ProjectStatusFilter` in
  `<Suspense fallback={<ProjectStatusFilterFallback />}>` only; no header, no `searchParams`. No
  empty slot: the empty kind depends on `status` only (context R9), so `ProjectList` renders `ProjectListEmpty`.
- **BFF:** `app/api/projects/route.ts` gains `GET` next to `POST`.

### Components (`features/projects/`, pattern 08)

- `components/project-list.tsx` (client, new): `view` → `ProjectTableFallback` | `ProjectListError`
  (caller retry) | `ProjectListEmpty` (`locale`, `status`) | `ProjectTable` (dimmed) + Load More.
- `components/project-list-create-action.tsx`: client, `locale` only, rendered by the layout; one
  hook call: an infinite observer of `projectListQueryOptions(status)` (`enabled: false`, no
  fetch, `placeholderData: keepPreviousData`). `null` iff: no data and no
  error (very first load), or a `session_*` error, or `!isPlaceholderData` and the first page is
  empty and status is not `archived`; else `ButtonLink`. Placeholder data never decides emptiness.
- Removed with their specs: `components/project-list-gate.tsx`, `utils/require-projects.ts`,
  `utils/require-goal-counts.ts` (no other reader).
- `components/project-table.tsx`: takes `projects: ProjectListItem[]` (count on the item; the
  `goalCounts` map prop goes) and `dimmed`; markup unchanged. `project-table-frame.tsx` gains
  `dimmed` (`opacity-60`, `aria-busy`) as `GoalTableFrame`.
- `components/project-list-error.tsx`: required `retry: { onRetry; isPending }`; no `useRetryLoad` (`ProjectList` is its only caller; the hook stays for
  other errors).
- `hooks/use-project-list.ts` (new): the behavior of `useGoalList` (key from the schema-parsed
  `status`, `keepPreviousData`, Load More, retry, focus, session redirect), with one difference: `view` is `'none'` (Empty) only when the data is the URL
  key's own (`!isPlaceholderData`) and has no row; placeholder data with no row, or a `session_*`
  error over it, is `'loading'` (fallback), never Empty or an empty table (AC-3).
  `hooks/use-project-list-create-visibility.ts` (new): the observer of AC-5.
- `requests/get-project-list-page.ts` (new): one `fetch` to `GET /api/projects?status[&cursor]`,
  mapped to `page | session_ended | failed`; never rejects.
- `utils/project-list-query.ts` (new): `projectListQueryKey(status)` = `[...PROJECTS_LIST_QUERY_KEY,
{ status }]` and `projectListQueryOptions` (shared by the list and the observer); the read error
  class as `GoalListReadError`. `utils/parse-project-list-query.ts` (new): `status` through
  `projectListFilterSchema`, `cursor` non-empty and single, else `400 validation_failed`
  `fieldErrors.cursor` (`invalid_cursor`); exported in `server.ts`. `utils/to-project-list-item.ts` (new).
- `types.ts`: `ProjectListItem = Pick<ProjectSummary, 'id'|'name'|'priority'|'status'> & { goalCount: number }`,
  `ProjectListPage`, `ProjectListPageOutcome`, `UseProjectList`.
- Moves for the second feature (pattern 07, 08): `useSessionClearRedirect` →
  `src/hooks/use-session-clear-redirect.ts`; `sessionClearPath` and `focusRowLink` →
  `src/lib/utils/`; Goals follows, unchanged. The Load More control
  becomes one component in `src/components/ui/` (props: state, `onActivate`, `failed` text) that
  reads `common.loadMore.{label,retry}` itself (pattern 08), with the state type shared;
  `GoalListLoadMore` goes and `GoalList` passes `goals.list.loadMore.failed`. Sharing `useGoalList`'s focus and view logic or copying it is
  PLANNING's; Goals behavior unchanged.
- Query keys: `PROJECTS_QUERY_KEY` moves from `features/projects/constants.ts` to directive-free
  `src/lib/utils/projects-query-key.ts` beside `goal-list-query-key.ts`, plus
  `PROJECTS_LIST_QUERY_KEY = ['projects', 'list']`; project hooks import it there.
- Invalidation (AC-6): `features/goals/hooks/use-create-goal-form.ts` also invalidates
  `PROJECTS_QUERY_KEY` in `onSettled` (same `session_ended` exception as for the Goals key). Project
  hooks already invalidate the `['projects']` prefix.
- `lib/api/list-projects.ts`: `listProjects` stays; add `listProjectPage(status, cursor)`
  (`limit=50`, `400 validation_failed` expected, shape-checked). `lib/api/count-goals.ts` unchanged.

### UI states

- **Loading** (no cached page): `ProjectTableFallback` (layout fallback, then the query); on the
  very first load header Create hidden.
- **Rows, more remain:** `ProjectTable` + "Load more". **Last page:** no control.
- **Load More pending / failed / blocked:** as US-03-16-web → UI states.
- **Status change pending:** previous rows dimmed, `aria-busy`, no skeleton; previous status empty
  → `ProjectTableFallback`, never `ProjectListEmpty`; header Create **shown** in both cases (even
  over an empty Active/All), until the new status's own first page decides it.
- **Empty:** `ProjectListEmpty` by `status`, only from the URL status's own loaded first page; the
  header Create is then hidden for Active and All (the block carries Create), shown for Archived.
- **First-rows Error:** `ProjectListError`, also over cached rows after a failed refetch (AC-6)
  and for a BFF `500` (a failed counts read included).
- **Session ended:** AC-4; the view stays as it was (no own rows → fallback); header Create hidden.

### Design

- Mockups `epic-03-goals/17-projects-list.html`: Active, All, Load More (idle, loading, error);
  `epic-02-projects/01-projects-list.html`: Empty, Empty · Archived, Loading, Error. README → EPIC-03 → Load More (D-03-44 wins over the mockup's label swap), → Projects (D-02-01: plural count line below `sm`),
  → EPIC-02 → List; Foundations → Tables, Actions, Messages, Mobile. No new token, class or variant.

### Strings

| Key                                 | en                           | uk                                      |
| ----------------------------------- | ---------------------------- | --------------------------------------- |
| `common.loadMore.label` moved       | Load more                    | Завантажити ще                          |
| `common.loadMore.retry` new         | Try again                    | Спробувати ще раз                       |
| `projects.list.loadMore.failed` new | Couldn't load more projects. | Не вдалося завантажити більше проєктів. |
| `common.loading` reused             | Loading…                     | Завантаження…                           |

`goals.list.loadMore.label` moves to `common.loadMore.label` (removed from `en.json` and
`uk.json`; Goals specs follow); `goals.list.loadMore.failed` stays.

### BFF and data

- **`GET /api/projects` query:** `status` through `projectListFilterSchema` (unknown or missing →
  `active`; always sent to NestJS, D14) and `cursor` (optional, non-empty, single; else `400
validation_failed` with `fieldErrors.cursor`). The NestJS query is rebuilt from parsed values;
  the browser cannot set `limit`.
- **Reads:** `listProjectPage(status, cursor)` and `countGoals()` in parallel (one request each
  to `GET /api/v1/projects?status&limit=50[&cursor]` and `GET /api/v1/goals/counts`).
- **`200`:** `{ items: { id, name, priority, status, goalCount }[], nextCursor: string | null }`
  (only what a row reads, pattern 07; `goalCount` 0 when the Project has no count entry);
  `Cache-Control: no-store`; never a token or session id (NFR-001).
- **Failures:** a Projects page failure → `bffErrorResponse(result)` (`400 validation_failed`,
  `401 session_*`, else `500`); else a counts failure → `bffErrorResponse` when
  `isSessionEnded` or `session_missing`, otherwise `500 { code: 'unexpected' }`. `401` is `bffErrorResponse`, not `sessionFailureResponse`: no
  `endSession`, no cookie change; access-token renewal allowed (D-03-41, patterns 02, 11). No
  `withSameOrigin` (a GET). No NestJS body reaches the browser.
- **Client mapping:** by `code`, never status (pattern 07): `session_*` → AC-4 redirect; else
  AC-4 (next page), AC-6 (refetch) or the first-rows Error (first page).
- **Query:** D-03-42 defaults (no retry, no focus refetch); refetch on mount and invalidation kept, re-reading loaded pages in order.

### Accessibility

- Load More: `<button type="button">` after the table, Tab, Enter and Space, `focus-ring`, 40 px
  target (pattern 9a); pending keeps focus (`aria-disabled`, `aria-busy`, hidden `common.loading`).
- After the last page, `.focus()` on the first new row's name link (D-03-44); no announcement.
- Failure line is text with `role="alert"`, not color alone (NFR-005). Table semantics unchanged
  (README → Tables).
- 320 px: the button is full width below `sm`; the Goals column stays hidden below `sm` and the
  count is the plural line under the Name (NFR-006, PRJ-AC-009).

## Open points

- **Manual check at HUMAN_ACCEPTANCE:** AC-2 keyboard in Chrome, Safari, Firefox (NFR-005); AC-3 on a real status change: dimmed rows, no skeleton, when the previous status
  had rows; the fallback, not Empty, when it had none; header Create stays shown.
- **Tests for the plan:** BFF `GET` (each response, `limit=50`, rebuilt query, both reads, count 0,
  counts failure → `500`/`401`, Projects `400` cursor, no `endSession`/`Set-Cookie` as pattern 12);
  `useProjectList` with a test `QueryClient` (ADR-001; placeholder rows, blocked during refetch,
  Load More failure, first-rows Error, session redirect, focus) and `ProjectList`, both with:
  Archived empty → Active while Active loads → fallback, no "No projects yet" (and Active empty →
  Archived), back to a cached empty status → Empty, `session_*` over empty placeholder → fallback;
  create visibility: first load → `null`; status change over rows or an empty Active placeholder
  → shown, then own empty Active/All → `null`; `session_*` → `null`; Archived empty, rows, error →
  shown; mounted across a pill navigation; `ProjectListError` calls `retry`; the shared Load More reads its common
  keys; table and frame states; the layout reads no data and renders the header; the page has no
  header and no `searchParams`; moved code keeps its specs; Create Goal invalidates `['projects']`;
  Goals List specs stay green.

## Feedback addressed

- **Comment 1:** AC-5, Route (header in `(list)/layout.tsx`, surviving a status change), create
  action (`keepPreviousData`, placeholder → shown, replaces v2's "no `placeholderData`"), UI states, tests.
- **Comment 2:** `ProjectListError` `retry` required, no `useRetryLoad`.
