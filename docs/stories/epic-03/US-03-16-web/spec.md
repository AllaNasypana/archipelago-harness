---
artifact_type: specification
story: US-03-16-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-07T11:47:44Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-07T11:19:25Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-07T11:37:50Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-07T11:46:56Z, from: HUMAN_SPEC_APPROVAL, comment: "1) Load More вимкнений під час refetch завантажених сторінок (AC-2: без дублів і пропусків). 2) Порожній блок показується лише коли фільтри, для яких його зібрав сервер, збігаються з ключем списку. 3) AC-5: оновлення access-токена в BFF GET дозволене (pattern 11), заборонені endSession і зміна cookie" }
risk: high
---

# US-03-16-web — Load the Goals List 50 rows at a time

## Summary

The Goals List stops reading every Goal on the server. It becomes the project's first TanStack
Query list: an infinite query over a new same-origin BFF `GET /api/goals`, keyed by the
normalized URL filters, with 50 rows and Load More. No api change.

## Acceptance criteria

- **AC-1** Given more than 50 Goals match the URL's view and filters, when the Goals List opens,
  then it shows the first 50 in API order and Load More centered under the
  table; given 50 or fewer, every Goal and no control. Filter row, Project options and columns
  stay as delivered. _(story AC-1; GOAL-AC-45, GOAL-AC-12…14, epic §3.1, D-03-39, ADR-018)_
- **AC-2** Given Load More is shown, when it is activated by pointer, Enter or Space, then up to
  50 next Goals are appended in list order with no duplicate and no gap. While loading, the rows
  stay usable and only the control is pending (`isLoading` + `keepFocus`: spinner, label kept,
  focus kept, a second activation ignored). While the loaded pages are refetched (mount, an
  invalidation, AC-8 Try again) or a filter change loads, Load More is `aria-disabled`
  (`keepFocus`, no spinner) and ignores activation. The control stays while `nextCursor` is set
  and is gone after the last page. After a load the focus stays on the control, or, when it goes away,
  moves to the name link of the first new row. No load on scroll, no virtualization.
  _(story AC-2; GOAL-AC-45, ADR-013 → Web, NFR-005, D-03-44)_
- **AC-3** Given rows were loaded, when a filter changes, the page is refreshed or a shared link
  is opened, then the list starts from the first 50 of the URL's filters; the URL never carries a
  cursor. During a filter change the list stays mounted: the
  current rows stay visible, dimmed and `aria-busy`, with no skeleton, until the first 50 of the
  new filters replace them. Rows, a next page or an empty block of one filter set are never
  shown under another: a Project created after the list was shown and then picked
  in the filter shows only its Goals. Back or the sidebar link shows the loaded rows and
  refetches them. _(story AC-3; epic §3.1, FR-017, GOAL-AC-17…19, ADR-013 → Web, ADR-019 → Decision,
  pattern 06 → Transitions, C1)_
- **AC-4** Given Load More fails (network, timeout, `5xx`, `400` incl. an invalid cursor), then
  the rows stay, one `role="alert"` line "Couldn't load more goals." appears under the table, and
  the control becomes Try again, which repeats the same page request. Nothing is retried on its
  own; no toast. The failure belongs to the current key: it clears on a filter change or on any
  successful read of that key. _(story AC-4; GOAL-AC-42, D-03-42, D-03-44, FR-049 inline status,
  NFR-003 D30, mockup 01 "Load More · error")_
- **AC-5** Given a browser read of the list gets `401` `session_invalid`, `session_expired` or
  `session_missing`, then the page is replaced with
  `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which leads to Session
  Expired or Login, with no Error state first. The BFF `GET` may renew the access token
  (`getLiveAccessToken`, pattern 11 → credential renewal); it never calls `endSession` and sets or
  deletes no cookie. _(story AC-4; D-03-41, FR-003, patterns 02, 11)_
- **AC-6** Given the move, then Empty ("No goals yet", no filter row, no header Create Goal),
  Archived Empty, filtered Empty, Loading (skeleton rows) and the first-rows Error look as
  delivered. With no filter in the URL, the header action, the filter row and the empty kind come
  from one `hasAnyGoal()` read per render; with a filter, it is not read; no whole Goals list is
  read on the server. Try again in the first-rows Error re-runs the list query. No sideways
  scroll at 320 px; every new text is in `en` and `uk`. _(story AC-5; GOAL-AC-42, D-03-43 amends
  D-03-24, NFR-006, BR-032)_
- **AC-7** Given a Goal is created, edited, archived, restored, completed or reopened, or a
  Project is edited, archived or restored, then the Goals List queries are invalidated and the
  next display of the list shows the saved state. _(epic §7 "Fresh data after mutations",
  ADR-019 → Decision, R5)_
- **AC-8** Given rows are shown and a refetch of them (on mount after Back or the sidebar link,
  or after an invalidation) fails with anything but `session_*`, then the first-rows Error
  ("Couldn't load goals", Try again) replaces the rows; no stale rows stay without notice, no
  toast, no retry on its own. Try again refetches the loaded pages; on success the rows return.
  `session_*` follows AC-5. _(GOAL-AC-42, README → Messages, D-03-42, C1)_

## Out of scope

- The Projects List (US-03-17-web); shared placement of the mechanic is PLANNING's (pattern 08).
- Unpaged gate readers: Create Goal Project select, the filter's Project options, Project
  Details Goals (`requireGoals`) (D-03-39, ADR-013/ADR-019 amendments).
- Any api change (`limit` 1–100 and `cursor` exist, ADR-013).
- A first-page server prefetch (C2): it needs a `searchParams` read above the list (F1); browser read.
- Promotion of D-03-41/42/44 and of the list layout below (patterns, README, mockups, module
  map): HUMAN_ACCEPTANCE (D-03-39 Promote); stories never write `docs/design/`.

## Design — web

### Route

F1: a filter navigation re-runs the page's server parts; one awaiting an uncached read shows its
fallback (`02-guides/optimizing-prefetching.md` 118–122, 412). None sits above the list.

- **Route group** `app/[locale]/(protected)/goals/(list)/`: `page.tsx` (and `page.spec.tsx`)
  move here; URL stays `/[locale]/goals`; `create`, `[id]`, `[id]/edit` stay outside. The
  existing `goals/layout.tsx` (page column) is unchanged. Docs: `route-groups.md`.
- **`(list)/layout.tsx`** (new): renders `{children}`, then
  `<Suspense fallback={<GoalTableFallback />}><GoalList locale /></Suspense>`. A layout is not
  re-rendered on navigation and gets no `searchParams` (`03-file-conventions/layout.md` → Query
  params). Awaits only `resolveLocale(params)` (pattern 06); reads no data.
- **No server read keys the list** (F8): layouts and pages are reused on Back/Forward
  (`04-glossary.md` → Client Cache). `GoalListGate` goes; the BFF `GET` matches the Project.
- **`GoalList`** (client): key from `useSearchParams()` through `goalListFilterSchema` only
  (pattern 04). The hook suspends only on the server render and resolves at once on a client navigation
  (`02-guides/instant-navigation.md` → "Why page loads and client navigations…"); the instance
  is kept across a push (`02-guides/preserving-ui-state.md`, reset only with `bfcacheId`).
- **`page.tsx`** (frame): header action and filter row as delivered, then the **empty slot**
  `GoalListEmptyGate` in `<Suspense fallback={null}>`; `searchParams` unawaited (pattern 06).
- **Empty slot** `GoalListEmptyGate` (server, new): kind from `requireGoalListFilters`; with a filter →
  `GoalListFilteredEmpty` per `goalListEmptyKind` (Clear filters), no extra read; with no filter →
  cached `requireHasAnyGoal`: `true` → filtered Empty without Clear, `false` → `GoalListEmpty`,
  `null` → `GoalListError`. It wraps that block in `GoalListEmptyWhen` (client) with the
  schema-parsed filters it was built for; the block shows only when they equal the list key's
  filters (`useSearchParams()`, same helper) and that key's first page is loaded and empty
  (placeholder data does not count). A slot still showing the previous filters shows nothing.
- **On a filter change** (filter controls unchanged): re-run on the server and may show their fallback — header action (`null`),
  filter row (`GoalFilterFallback`, as delivered), empty slot (`null`, seen only when the list is
  empty). Not re-run: the layout. `GoalList` re-renders with the new key; `placeholderData: keepPreviousData` keeps the old rows, `isPlaceholderData` dims them (the filter bar's transition is not visible to the list).
- **BFF:** `app/api/goals/route.ts` gains `GET` next to `POST` (`03-file-conventions/route.md`).

### Components (`features/goals/` unless noted, pattern 08)

- `components/goal-list-gate.tsx` and its spec: removed (Route).
- `components/goal-list-empty-gate.tsx` (server, new), `components/goal-list-empty-when.tsx`
  (client, new, UI + one hook call): as Route. Empty components unchanged.
- `components/goal-list.tsx` (client, new): table, Load More block, Loading, first-rows Error,
  dimmed state; renders nothing when the first page is empty (the slot shows the empty kind).
- `components/goal-list-load-more.tsx` (new, UI only): `outline` `Button`, `w-full sm:w-auto`,
  centered, failure line above it as in mockup 01.
- `hooks/use-goal-list.ts` (new): the infinite query (key from normalized filters, next page
  param `nextCursor`, `keepPreviousData`), load-more and retry handlers, focus after a load,
  session redirect on `session_*`. `GoalListEmptyWhen` observes the same query with no second
  request (mechanism PLANNING's).
- `requests/get-goal-list-page.ts` (new): one `fetch` to `GET /api/goals?…`, mapped to
  `page | session_ended (code) | failed`; never rejects.
- Query key helper: list key prefix and `(filters) → key`, directive-free, reachable from client
  code of `goals` and `projects` without `server-only`; path PLANNING's (pattern 08).
- `components/goal-table.tsx`: rows take the narrower list item (`Goal` still fits); markup unchanged.
- `components/goal-list-error.tsx`: optional retry from the caller (`GoalList` refetches the
  query); default stays `useRetryLoad` for Project Details and the slot.
- `utils/require-no-goals-yet.ts` (header action, filter gate): no filter → `!hasAnyGoal` via
  cached `requireHasAnyGoal`, else `false`; one NestJS read per render with the slot.
- `src/providers/query-provider.tsx`: query defaults `retry: false`,
  `refetchOnWindowFocus: false` (D-03-42); mutations unchanged.
- Client session redirect (new): `window.location.replace` to `/api/session/clear?locale=…&returnTo=`
  `internalReturnPath(pathname + search)` (pattern 13); not `useSessionEndedRedirect` (pattern 02).
- Invalidation of the list key prefix (AC-7): `use-create-goal-form`, `use-edit-goal-form`,
  `use-goal-state`, and `features/projects` `use-edit-project-form`, `use-project-state`; on
  success and on each outcome that already re-reads (`stale`, `goal_changed`,
  `project_archived`). The existing `router.refresh()` stays.
- `lib/api/list-goals.ts`: `listGoals`, `hasAnyGoal` stay; a one-page read is added (`limit=50`,
  optional `cursor`), with `400 validation_failed` as an expected failure.

### UI states

- **Loading** (no cached page): `GoalTableFallback` (layout fallback, then the query).
- **Rows, more remain:** `GoalTable` + "Load more". **Last page:** no control.
- **Load More pending:** rows usable; button `isLoading` + `keepFocus`, label kept, hidden
  `common.loading` announced.
- **Load More failed:** rows stay; `<p role="alert">` failure line in `text-destructive`; button
  "Try again" with `RefreshCw`. Cleared by a key change or a successful read (AC-4).
- **Filter change pending:** old rows dimmed, `GoalTableFrame busy`; no skeleton. **Refetch of
  loaded pages:** rows as they are. Both: Load More `aria-disabled` (AC-2).
- **Empty:** the slot's kind (Route), as delivered.
- **First-rows Error:** `GoalListError` ("Couldn't load goals"); Try again refetches with
  `isLoading`. Also on a failed refetch over cached rows (AC-8) and on a BFF `500` from its
  Projects read.
- **`hasAnyGoal` failed:** never hides rows; with an empty first page and no filter the slot shows
  `GoalListError`; header action and filter row hide only on "no goals yet" `=== true`, as today.
- **Session ended:** AC-5.

### Design

- Mockup `docs/design/mockups/epic-03-goals/01-goals-list.html`: Default, Filtered, Empty·*,
  Loading, Error (as delivered), **Load More**, **Load More · loading**, **Load More · error**.
  Two mockup notes lose: the pending label swap with `aria-disabled` (D-03-44 → 9a `isLoading`)
  and "nothing is retried automatically (ADR-016)" (read as D-03-42).
- README → EPIC-03 → Load More (PROPOSAL settled by D-03-44), → Empty states; Foundations →
  Actions (`outline`), Messages (load Error block, AC-8), Mobile. No new token, class or variant.

### Strings

| Key                                      | en                        | uk                                   |
| ---------------------------------------- | ------------------------- | ------------------------------------ |
| `goals.list.loadMore.label` (new)        | Load more                 | Завантажити ще                       |
| `goals.list.loadMore.failed` (new)       | Couldn't load more goals. | Не вдалося завантажити більше цілей. |
| `goals.details.loadError.retry` (reused) | Try again                 | Спробувати ще раз                    |
| `common.loading` (reused)                | Loading…                  | Завантаження…                        |

`common.tryAgain` (checklist) does not exist; the list Error's key is reused.

### BFF and data

- **`GET /api/goals` query:** `goalListFilterSchema` (unknown value dropped or `active`; a known
  value is always sent, D-03-20, epic §3.1 D14) plus `cursor`, an optional non-empty string, no
  invented length bound. The NestJS query is rebuilt from parsed values only.
- **Project match** (F8): with a `projectId` only, the handler reads `listProjects('all')` and
  applies `normalizeGoalFilters`: an unknown id is dropped (D-03-20). Projects are never deleted,
  so this read holds every Project the filter bar offered. A failed read never drops the id: `session_*` → `401`, else `500`.
- **NestJS call:** `GET /api/v1/goals?view&status&projectId&priority=P<n>&limit=50[&cursor]`;
  the BFF fixes `limit`, the browser can't set it (D-03-39; API default 100).
- **`200`:** `{ items: GoalListItem[], nextCursor: string | null }`, `GoalListItem` =
  `{ id, name, priority, status, archived, progress, project: { name, archived } }`: only what a
  row and `isGoalEditable` read (pattern 07), narrowed from the D-03-22 item; never a token or
  session id (NFR-001). `Cache-Control: no-store` (apps/web AGENTS).
- **`400`:** `{ code: 'validation_failed', fieldErrors }` (e.g. undecodable `cursor`, ADR-013 →
  Cursor) via `bffErrorResponse`.
- **`401 session_*`:** `bffErrorResponse(failure)`, not `sessionFailureResponse`: no
  `endSession`, no cookie change; access-token renewal allowed (AC-5, D-03-41, pattern 11). From
  `getLiveAccessToken` or NestJS.
- **Other failures:** `500 { code: 'unexpected' }`; no NestJS body reaches the browser.
- **No `withSameOrigin`:** a GET (pattern 11).
- **Client mapping:** by `code`, never status (pattern 07): `session_*` → AC-5; else AC-4 (next
  page), AC-8 (refetch) or the first-rows Error (first page).
- **Query:** `retry: false`, `refetchOnWindowFocus: false`; refetch on mount and invalidation kept
  (D-03-42); a refetch re-reads loaded pages in order. Key `['goals', 'list', parsedFilters]` or
  equivalent: the schema-normalized URL filters (GOAL-AC-19), not R4's Project-normalized key:
  an unknown id gets its own key; no key holds rows of another filter set.

### Accessibility

- Load More: `<button type="button">` after the table by Tab, Enter and Space, `focus-ring`, 40 px
  target (9a); pending keeps focus (`aria-disabled`, `aria-busy`).
- After a load the focus stays on the button; after the last page `.focus()` moves to the first
  new row's name link (D-03-44). No extra announcement.
- Failure line is `role="alert"` text, not color alone (NFR-005). Table semantics unchanged (D-03-08).
- 320 px: button full width below `sm`; table keeps its hidden columns (README → Mobile, NFR-006).

## Open points

- **Manual check at HUMAN_ACCEPTANCE:** AC-2 keyboard in Chrome, Safari, Firefox
  (NFR-005); and AC-3's "no skeleton, dimmed rows" on a real filter change.
- **Tests for the plan:** route handler (each response, `limit=50`, rebuilt query; Projects read
  only with `projectId`; unknown id dropped; failed Projects read → `401`/`500`, never widened;
  no `endSession`/`Set-Cookie` as `route.int-spec.ts`, pattern 12); the hook with a test
  `QueryClient` (ADR-001) incl. placeholder rows, Load More disabled during a refetch, AC-8;
  component states; `GoalListEmptyWhen` (filters match); the layout reading no data; the
  `QueryClient` defaults; the invalidation calls.

## Feedback addressed

- **1:** AC-2 (Load More `aria-disabled` during a refetch or filter load), UI states, tests.
- **2:** Route → Empty slot passes its filters to `GoalListEmptyWhen`; AC-3 names the empty block.
- **3:** AC-5 and BFF `401`: renewal allowed; no `endSession`, no cookie change; tests.
