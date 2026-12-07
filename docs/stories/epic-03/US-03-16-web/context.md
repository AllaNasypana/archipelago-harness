---
artifact_type: context
story: US-03-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-07T10:59:34Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 55684421d422 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: ca319d638b02 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 10a8acb5dfe4 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 58fa49787783 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-16-web — Context

## Story in one line

The Goals List stops reading every Goal on the server (ADR-019 gate) and becomes the project's
first TanStack Query list: a `useInfiniteQuery` over a new same-origin BFF `GET` read, keyed by the
normalized URL filters, showing 50 rows and a Load More control (GOAL-AC-45, epic §3.1, ADR-013 →
Web, ADR-019 → Amendment, D-03-39). It also settles, for every later TanStack list, how a BFF `GET`
read reports an ended session and the retry setting of read queries, and the Load More copy and
focus (README PROPOSAL). No api change.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-017

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-003 (session expired)

> - Given an idle (7 d), expired (30 d) or replaced session, when a protected page/API is used, then access is denied and "Session Expired" is shown without a Dashboard bypass.

#### FR-049 (failure)

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 (inline status)

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-001

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

#### NFR-003 (D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 (tables, browsers)

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §3.1 Approved behavior

> - URL query parameters are the source of truth for filter state.
> - Filters are combinable and update the URL through client navigation without a full page reload.
> - Refresh and browser Back/Forward restore filter state from the URL.
> - Clear filters removes filter query parameters.
> - Invalid or unknown values are handled gracefully without crashing the page.
> - The list shows its first **50** Goals and a **Load More** control that adds the next 50 (ADR-013; owner decision D-03-39). Rows are never loaded on scroll and the list is not virtualized. A filter change, a refresh or a shared link starts from the first 50; the URL carries the filters, never a cursor.
> - The list is read with TanStack Query (ADR-019: a paged list); the normalized filter state of the URL is part of the query key, so no stale or incorrectly shared result is shown. Until US-03-16-web delivers this, the list is read on the server and shows every row.
> - Default Goals List sorting is **Priority P1 → P2 → P3**, then **Name A–Z** within each priority.

#### §3.1 D14

> **Approved default (D14):** when `view` is absent the list behaves as `view=active`. **Implementation detail to define:** whether an invalid value is ignored or removed from the URL. These choices must be consistent across UI, API and tests; they are not separate approved product rules.

#### GOAL-AC-12…14

> - **GOAL-AC-12:** Goals List includes Name, Project, Priority, Status, Progress and Actions columns.
> - **GOAL-AC-13:** Default sort is Priority P1→P3 and then Name A–Z.
> - **GOAL-AC-14:** Filters support Status, Project, Priority and archive view, independently and in combination.

#### GOAL-AC-17…19, GOAL-AC-45

> - **GOAL-AC-17:** Refresh and Back/Forward restore the selected filters from the URL.
> - **GOAL-AC-18:** Clear filters removes filter parameters; invalid values are handled gracefully.
> - **GOAL-AC-19:** Query/cache identity incorporates normalized filters.
> - **GOAL-AC-45:** With more than 50 Goals in the selected view and filters the list shows the first 50 in the default order and a Load More control; each use adds the next 50 with no duplicate and no gap, and the control disappears after the last Goal. With 50 or fewer there is no control (§3.1).

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §7 Fresh data after mutations

> - **Fresh data after mutations:** Goal Details is read on the server (ADR-019) and shows the saved state after every mutation; views read with TanStack Query, the Goals List among them (§3.1), invalidate their affected queries.

#### Mobile release gate (NFR-006)

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-013-pagination.md

#### Decision — Request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
> epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
> parameters defined by the epic.

#### Decision — Cursor

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
> clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
> cursor is `400 validation_failed` with `fieldErrors.cursor`.

#### Decision — Unpaged lists (amended 2026-12-05)

> _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
> List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
> unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
> the Goals section of Project Details.

#### Decision — Web

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
> parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
> from the first page. The control is **Load More** (or Next), without page numbers. Rows are
> not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query; One list, one place

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
> mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
> row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
> query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
> TanStack part when they are different data.

#### Decision — open details; Outgrowing a gate

> - _(detail)_ **Still open for the first TanStack list** (the Contributions List story): how a
> BFF `GET` read reports an ended session without changing session state in a `GET` handler
> (web-patterns §11 vs §7), and the retry setting of read queries. Both are asked at that
> story's clarification and written into the patterns at its acceptance.
> - _(detail)_ **Outgrowing a gate.** If an unpaged list gets a page size in its epic (ADR-013), it
> moves to TanStack Query in that story.

#### Amendment (2026-12-05)

> The rule (Option A) stands; two lists change sides. The Projects List and the Goals List got a
> page size of 50 with Load More (ADR-013 → Unpaged lists), so by "Outgrowing a gate" they are
> **TanStack Query** lists: the Goals List from US-03-16-web, the Projects List from US-03-17-web.
> Until each story is accepted its list stays a gate list, as built.
> 
> - **Still a server gate:** the Goals section of Project Details, the Project select of Create
> Goal and the Project filter options of the Goals List (every row, changed only by navigation).
> - **The two open details** above (an ended session in a BFF `GET` read, the retry setting of
> read queries) now block US-03-16-web, the first TanStack list, instead of the Contributions
> List story. They are asked at its clarification and written into the patterns at its
> acceptance; US-03-17-web, EPIC-04 and EPIC-05 reuse the result.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 — no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
> affected.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — hooks

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

### docs/stories/epic-03/decisions.md

#### D-03-39 — Decision

> - **Decision:** The Projects List and the Goals List show their first 50 rows, then a Load More
> control that adds the next 50; no virtualization and no infinite scroll. The API does not
> change (ADR-013 → Unpaged lists: `limit` 50 within 1–100, `cursor`); both lists move from the
> server gate to TanStack Query (ADR-019 → Outgrowing a gate). Other readers of the same
> endpoints stay unpaged: the Create Goal Project select, the Goals List Project filter options,
> the Goals section of Project Details, `hasAnyGoal` and the Projects List Goals counts.

#### D-03-39 — Promote at US-03-16-web HUMAN_ACCEPTANCE

> - **Promote at US-03-16-web HUMAN_ACCEPTANCE:** the two ADR-019 details settled at its
> CLARIFICATION (ended session in a BFF `GET` read, read-query retry) → web patterns §4, §6, §7 or
> §11; the Load More control: the settled label, pending label, failure copy and focus after
> loading replace the **PROPOSAL** of design README → EPIC-03 → Load More and the notes of mockups
> 01 and 17 (stories never write `docs/design/`), and pattern 9a if another list must follow it.

#### D-03-24 — Decision

> - **Decision:** When the default Goals list read (`view=active`, no filter) is empty, the page
> reads `view=all` once (one item is enough). No Goal in the Workspace → "No goals yet" with
> Create Goal and no filter row (D-03-23 unchanged for that case). Some Goal exists (all
> archived) → the filter row, "No goals match these filters" without Clear filters (no parameter
> to clear), and Create Goal in the header. No second read when the default read has rows.

#### D-03-20 — Decision

> - **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
> `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
> `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
> Projects. The web normalizes the page URL, always sends a known value and shows the default for
> an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).

#### D-03-22 — Decision

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
> `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

#### D-03-08 — Decision

> - **Decision:** (1) A data table is named with `aria-labelledby` pointing at the heading of the
> page or section that shows it, not a hidden caption; no new strings. (2) The Radix modal
> behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
> events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
> reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
> icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
> shown inside its dialog. A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
> and 1440 px. A table that does not fit hides columns and shows their values as a muted line
> under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
> viewport).

#### EPIC-03 — Load More

> - **Load More** (owner, 2026-12-05, D-03-39; ADR-013). The Goals List and the Projects List show
> their first 50 rows; an `outline` button **Load more**, centered under the table (full width
> below `sm`), adds the next 50 and is absent when no rows remain. No page numbers, no "N of M"
> count, no loading on scroll, no virtualization. While loading, the rows stay usable and only
> the button is pending; on a failure the rows stay, one error line appears under the table and
> the button becomes Try again. Drawn as the states "Load More", "Load More · loading" and
> "Load More · error" of mockups 01 and 17. **PROPOSAL** until the clarification of US-03-16-web:
> the label, the pending label, the failure copy and where the focus lands after loading.

#### EPIC-03 — Empty states

> - **Empty states.** Archived view: "No archived goals" with Clear filters (inventory row 3); any
> other filter with no result: "No goals match these filters" with Clear filters; no Goal in the
> Workspace: "No goals yet" with Create Goal and no filters.

## Next.js docs later stages must read

Next.js 16.4.5, `@tanstack/react-query` 5.107.1, React 19.3.0 (`apps/web/package.json`). Paths under
`apps/web/node_modules/next/dist/docs/01-app/`:

- `02-guides/client-side-data-fetching/tanstack-query.md` — provider, client fetch, `useSuspenseQuery`,
  server prefetch with `HydrationBoundary` (pending queries can be dehydrated), invalidation after
  mutations.
- `02-guides/preserving-ui-state.md` — with Cache Components a left page is kept by `<Activity>` (up
  to 3 routes): Back to the list may show the rows it had loaded (see Q4).
- `03-api-reference/03-file-conventions/route.md` — a `GET` route handler next to the existing
  `POST` in `app/api/goals/route.ts`.
- `02-guides/instant-navigation.md`, `02-guides/optimizing-prefetching.md` (pattern 06).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Goals List page: header action, filter gate, list gate, each in `<Suspense>` | `app/[locale]/(protected)/goals/page.tsx` | the list gate is replaced by the TanStack list; frame stays (pattern 06) |
| `GoalListGate` — reads filters + Projects, all Goals, picks table / empty kinds / error | `features/goals/components/goal-list-gate.tsx` | logic to move into the client list; empty-kind rules unchanged (D-03-23/24) |
| `listGoals(query)` — follows `nextCursor` to the end, no `limit` sent; `hasAnyGoal()` (`view=all&limit=1`); `readPage` private | `lib/api/list-goals.ts` | **stays** for Project Details (`project-goals-gate.tsx` → `requireGoals`) and `hasAnyGoal` (D-03-39 "Other readers … stay unpaged"); the paged read is a new one-page adapter or mode beside it |
| API default `limit` is 100 (`query.limit ?? 100`) | `apps/api/src/modules/goals/presentation/goals.controller.ts:99` | web must send `limit=50` |
| Generated query: `view`, `status`, `projectId`, `priority` (`P1`–`P3`), `limit`, `cursor`; errors `400`, `401` | `@archipelago/api-client` `ListGoalsData`, `ListGoalsErrors` | type-only imports (pattern 07); invalid cursor is `400 validation_failed` `fieldErrors.cursor` (ADR-013) |
| `requireGoals` / `readGoals` (React `cache`) / `preloadGoals` | `features/goals/utils/require-goals.ts`, `preload-goals.ts` | used by Project Details and `requireNoGoalsYet`; keep |
| `GoalListCreateAction` → `requireNoGoalsYet` → `requireGoals` (whole default list on the server) + `requireHasAnyGoal` | `features/goals/components/goal-list-create-action.tsx`, `utils/require-no-goals-yet.ts` | conflicts with "One list, one place" once the list is a TanStack read — Q3 |
| Filters: `goalListFilterSchema` (`.catch`), `normalizeGoalFilters(filters, projects)` drops an unknown `projectId`; `useGoalFilters` (`router.push` in `startTransition`, focus kept on the used control); `goalListHref`, `hasGoalFilters` | `features/goals/schemas/goal-list-filter-schema.ts`, `utils/normalize-goal-filters.ts`, `hooks/use-goal-filters.ts`, `utils/goal-list-href.ts` | the normalized object is the query key (GOAL-AC-19); normalization needs the Projects the filter gate already reads (`requireAllProjects`, stays a gate) |
| `GoalTable` (server-renderable, `getMessages(locale)`; `inProject` variant for Project Details), `GoalTableFrame`, `GoalTableFallback` (skeleton rows + `common.loading` status) | `features/goals/components/` | reuse; table semantics per D-03-08 already built; Project Details keeps its gate use |
| `GoalListEmpty`, `GoalListFilteredEmpty`, `goalListEmptyKind` | `features/goals/components/`, `utils/goal-list-empty-kind.ts` | Empty states stay as delivered (AC-5) |
| `GoalListError` — Try again is `useRetryLoad()` → `router.refresh()` | `features/goals/components/goal-list-error.tsx`, `src/hooks/use-retry-load.ts` | `router.refresh()` does not refetch a client query: the first-rows Error state needs a query refetch |
| `QueryProvider` — `new QueryClient()` with **no default options** (queries get TanStack's default retry with backoff and refetch on window focus) | `src/providers/query-provider.tsx`, pattern 05 | Q2 |
| No `useQuery` / `useInfiniteQuery` anywhere yet; mutations use `useMutation` (`use-goal-state.ts`, `use-create-goal-form.ts`, `use-edit-goal-form.ts`, projects hooks) | `features/goals/hooks/`, `features/projects/hooks/` | first read query; mutations get list invalidation (R5) |
| BFF route `app/api/goals/route.ts` has `POST` only (`withSameOrigin`, `sessionFailureResponse`) | `app/api/goals/route.ts` | add `GET`; mutating handlers only need `withSameOrigin` (pattern 11) |
| `sessionFailureResponse(failure)` runs `endSession()` for `session_*` | `lib/api/session-failure-response.ts` | changes session state — not allowed in a `GET` handler as pattern 11 stands (Q1) |
| `GET /api/session/clear?locale&returnTo` — probes `getAccount()`, ends the session only when NestJS/the row says so, redirects to Login / Session Expired / Dashboard | `app/api/session/clear/route.ts` | the one sanctioned session-ending `GET` (pattern 11) — Q1 option (a) |
| `useSessionEndedRedirect()` — `window.location.replace` straight to `/<locale>/session-expired…` or `/login` | `src/hooks/use-session-ended-redirect.ts` | works today only because mutation routes already ended the session; proxy sends a request with a cookie on `/session-expired` to Dashboard (pattern 02) |
| `Button isLoading` (spinner, `aria-busy`, hidden `common.loading`, disabled, label stays); `Button keepFocus` (`aria-disabled`) | `components/ui/button.tsx`, pattern 9a | the Load More control (Q5) |
| Messages `common.loading` "Loading…", `common.tryAgain` "Try again" | `features/i18n/messages/en.json`, `uk.json` | reuse where the copy matches |
| Keyboard runbook has no Load More row | `docs/runbooks/keyboard-verification.md` | keyboard part of AC-2 is a manual check at HUMAN_ACCEPTANCE (story notes) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which read mechanism? | `useInfiniteQuery` through a same-origin BFF `GET`; the cursor is query state, never in the URL | ADR-013 → Web, ADR-019 → Amendment, pattern 04 |
| R2 | Page size and order? | Send `limit=50` (API default is 100); show the API order, never sort | D-03-39, ADR-018 → Web |
| R3 | What does a filter change show? | The current list stays visible and dimmed (`isPending`) while the first 50 of the new filters load (pattern 06 → Transitions, ADR-019 "a filter change runs in `useTransition`"); the skeleton fallback of the gate list goes. Read with AC-3 "rows of one filter set are never shown for another": the old rows are shown only dimmed and busy until replaced, never mixed with new pages. The human may veto at CLARIFICATION. | pattern 06, ADR-019, story AC-3 |
| R4 | Query key? | The normalized filters (after `goalListFilterSchema` + `normalizeGoalFilters`), so an unknown `projectId` and an absent one share a key | GOAL-AC-19, epic §3.1, pattern 04, D-03-20 |
| R5 | Fresh data after a mutation? | Every mutation whose result a Goals List row shows invalidates the list's key prefix: Create, Edit, Archive, Restore, Complete, Reopen Goal, and Project Edit / Archive / Restore (a row shows the Project name and archived mark, D-03-21/22). The mechanism is PLANNING's | epic §7, ADR-019 Decision |
| R6 | Load More failure: toast or inline? | Inline: one line under the table, rows stay, button becomes Try again; inline page status is not an FR-049 notification. Only the copy is PROPOSAL | README → Load More, FR-049 |
| R7 | Which readers stay unpaged? | Project Details Goals section, Create Goal Project select, the Project filter options, `hasAnyGoal`; `listGoals` and `requireGoals` stay | D-03-39, ADR-013/019 amendments |
| R8 | Does the BFF route need `withSameOrigin`? | No, only POST/PUT/PATCH/DELETE; the outgoing NestJS query is rebuilt from schema-parsed values (known filters, `limit`, `cursor`), never forwarded raw | pattern 11, pattern 07 |
| R9 | Mobile and strings? | No horizontal scroll at 320 px; button full width below `sm`; every new string in `en` and `uk` | NFR-006, README → Load More, BR-032 |
| R10 | Where the shared pieces live (feature vs `src/`)? | Decided at PLANNING (story notes); pattern 08 moves code to `src/hooks` / `lib/utils` only when a second feature needs it | story.md, pattern 08 |

## Questions for the human

### Q1 [bff] — blocking — an ended session in a BFF `GET` read

- **Question:** When the Goals `GET` read meets `session_invalid` / `session_expired` /
  `session_missing`, who ends the BFF session? (a) The `GET` handler answers `401 { code }` and
  changes nothing; the client replaces the page with `/api/session/clear?locale=&returnTo=<current
  internal path>`, which probes and ends the session (the existing sanctioned `GET`). (b) The `GET`
  handler calls `sessionFailureResponse` (ends the session) and the client uses
  `useSessionEndedRedirect` as mutations do — a third exception to pattern 11 "GET route handlers
  change no session or account state".
- **Why it matters:** pattern 02 says every route into Session Expired must delete the cookie
  first, or the proxy bounces the user to Dashboard. `useSessionEndedRedirect` goes straight to
  Session Expired, so it cannot be reused unchanged with (a). Settles the rule for US-03-17-web,
  EPIC-04 and EPIC-05 (ADR-019 Amendment); promoted to pattern 07 / 11.
- **Recommended:** (a). No new `GET` exception; a prefetched or repeated `GET` never ends a session;
  `/api/session/clear` never ends a session NestJS still accepts. Cost: one extra probe on the way out.

### Q2 [bff] — blocking — retry and refetch of read queries

- **Question:** How do read queries retry and refetch? TanStack defaults apply today (`QueryProvider`
  has no options): 3 retries with backoff on any failure, on top of the 5 s adapter timeout, and a
  refetch of **every loaded page** on window focus and on invalidation. (a) `retry: false` for
  queries as a `QueryClient` default; refetch on focus off; refetch on invalidation and mount kept.
  (b) Retry once on a network error, timeout or `5xx` only, never on a `4xx` or `session_*`. (c) Keep
  TanStack defaults.
- **Why it matters:** decides how long Loading / pending lasts before the Error state or the
  failure line appears, whether a `401` is retried before the session path runs, and what
  "pending" means when refetch reloads all pages (AC-2 "no duplicate and no gap"). ADR-016 §6
  allows retrying `GET`s; the decision is promoted to pattern 05 / 06.
- **Recommended:** (a). The user sees a failure at once and repeats it with Try again (mockup
  intent); refetch on focus of up to N pages buys little for a list changed only by this user.

### Q3 [scope] — blocking — header Create Goal and the empty-state reads vs D-03-24

- **Question:** `GoalListCreateAction` (server) decides whether to hide Create Goal by reading the
  whole default list (`requireNoGoalsYet` → `requireGoals`), and the empty state makes the second
  `view=all` read (D-03-24). With the list in TanStack the server read is the same list read twice
  ("One list, one place", ADR-019). (a) The server reads only `hasAnyGoal()` (`limit=1`) when the
  URL has no filter, for the header and "No goals yet" vs "No goals match"; it runs even when the
  default list has rows — amends D-03-24 "No second read when the default read has rows". (b) Keep
  D-03-24: the client decides from its first page and, only when it is empty, makes a second
  `view=all&limit=1` read; the header action becomes client state fed by that result. (c) Keep the
  server whole-list read for the header (breaks "One list, one place").
- **Why it matters:** changes D-03-24 (an epic decision) or moves the header action to the client;
  decides which reads the BFF `GET` serves.
- **Recommended:** (a): one cheap server read, the header stays server-rendered, the empty states
  look as delivered; record the amendment of D-03-24 in `decisions.md`.

### Q4 [navigation] — non-blocking — coming back to a list with loaded rows

- **Question:** After loading 150 rows, the user opens a Goal and comes back (Back, or the
  sidebar link). (a) Show what is cached / preserved (Next keeps up to 3 routes in `<Activity>`;
  TanStack keeps the pages) and refetch them; (b) always start again from the first 50.
- **Why it matters:** AC-3 names only a filter change, a refresh and a shared link; (b) needs extra
  code against both caches.
- **Recommended:** (a) — the framework default, and Back keeps the user's place.

### Q5 [copy][a11y] — non-blocking — the Load More PROPOSALs (README → Load More)

- **Question:** Confirm or change: label "Load more" / "Завантажити ще"; pending — (i) pattern 9a
  `Button isLoading` (spinner, label stays, hidden "Loading…") with `keepFocus` so the focus is not
  lost, or (ii) the mockup's label swap to "Loading…" / "Завантаження…" with `aria-disabled` and a
  polite status; failure line "Couldn't load more goals." / "Не вдалося завантажити більше цілей."
  with the button "Try again" / "Спробувати ще раз"; focus after loading — stays on the control
  while it remains; when it goes away (last page), on the name link of the first new row.
- **Why it matters:** the strings and focus are promoted for US-03-17-web (D-03-39 Promote); 9a
  and the mockup disagree on the pending label; a disabled button drops keyboard focus.
- **Recommended:** label as proposed; pending (i); failure copy as proposed; focus as above, no
  extra "N more loaded" announcement (none in the sources).

### Q6 [states] — non-blocking — the first 50 rows: server prefetch or browser read

- **Question:** (a) The page prefetches the first page on the server (the existing adapter,
  `HydrationBoundary`), so a first load shows rows without a browser round trip; Load More uses the
  BFF `GET`. (b) The first page is read in the browser too; the skeleton shows until it arrives.
- **Why it matters:** first-load speed and which session-ended path the first page takes (gate
  redirect vs Q1); hydration payloads carry data only, never tokens (`apps/web/AGENTS.md`).
- **Recommended:** (a) if PLANNING finds it fits pattern 06 without a waterfall; the visible
  Loading state (skeleton rows) is the same either way. Leave the mechanism to PLANNING.

## Needs an ADR

None. ADR-013 and ADR-019 (with their 2026-12-05 amendments) decide the mechanism; ADR-019 moves
the two open details to this story's CLARIFICATION (Q1, Q2) and to the patterns at acceptance.

## Drift

- `docs/design/mockups/epic-03-goals/goals.js` note "Load More · error": "nothing is retried
  automatically (ADR-016)" — ADR-016 §6 says "Queries (`GET`) are not affected"; the ADR wins, the
  retry is Q2.
- Mockup "Load More · loading" swaps the label to "Loading…" with `aria-disabled`; pattern 9a
  `Button isLoading` keeps the label and disables the button — Q5.
- ADR-013 Request: "the default is the epic's page size"; the API default stays 100 and D-03-39
  says the API does not change — the web sends `limit=50` (R2).
- ADR-019 Consequences ("no BFF route, no query hook, skeleton rows on a filter change") and the
  module map row `goals` ("read on the server, ADR-019") are superseded for the Goals List by the
  ADR-019 Amendment; the module map row is updated at this story's acceptance.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/01-goals-list.html` (+ `goals.js` → `loadMore`,
  `LOAD_MORE_NOTES`): Default, Filtered, All, Archived, Empty · Archived, Empty · filtered,
  Empty · no goals, Loading, Error (as delivered); **Load More**, **Load More · loading**,
  **Load More · error** (new).
- `17-projects-list.html` Load More states — the same control, for consistency only (US-03-17-web).
