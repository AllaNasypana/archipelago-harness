---
artifact_type: clarification
story: US-03-16-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-07T11:14:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
---

# US-03-16-web — Clarification

## Questions

### Q1 [bff] — An ended session in a BFF `GET` read

- **Status:** answered
- **Question:** When the Goals `GET` read meets `session_invalid` / `session_expired` /
  `session_missing`, who ends the BFF session? (a) The `GET` handler answers `401 { code }` and
  changes nothing; the client replaces the page with `/api/session/clear?locale=&returnTo=<current
  internal path>`. (b) The `GET` handler calls `sessionFailureResponse` and the client uses
  `useSessionEndedRedirect`, a third exception to pattern 11.
- **Why it matters:** Pattern 02 says the cookie must be gone before Session Expired, or the proxy
  sends the user to Dashboard. The answer becomes the rule for US-03-17-web, EPIC-04 and EPIC-05
  (ADR-019 Amendment) and is promoted to pattern 07 / 11.
- **Recommended:** (a). It adds no `GET` exception, and a prefetched or repeated `GET` never ends a session.
- **Answer:** "GET returns 401 (Recommended)"
- **Decision:** The BFF `GET` answers `401 { code }` and changes nothing; the client goes to
  `/api/session/clear?locale=&returnTo=<current path>` (D-03-41).

### Q2 [bff] — Retry and refetch of read queries

- **Status:** answered
- **Question:** (a) `retry: false` for queries as a `QueryClient` default, refetch on window focus
  off, refetch on invalidation and mount kept; (b) retry once on network error / timeout / `5xx`
  only; (c) TanStack defaults.
- **Why it matters:** This decides how long Loading or pending lasts before an error shows, whether
  a `401` is retried, and whether every loaded page is refetched on focus. Promoted to pattern 05 / 06.
- **Recommended:** (a).
- **Answer:** "No retry, no focus refetch (Recommended)"
- **Decision:** `QueryClient` query defaults `retry: false`, `refetchOnWindowFocus: false`;
  invalidation and mount refetch kept (D-03-42).

### Q3 [scope] — Header Create Goal and the empty-state reads vs D-03-24

- **Status:** answered
- **Question:** (a) The server reads only `hasAnyGoal()` (`limit=1`) when the URL has no filter,
  for the header action and for choosing between the empty states. This amends D-03-24 "No second
  read when the default read has rows". (b) Keep D-03-24 and decide on the client. (c) Keep the
  server whole-list read, which breaks "One list, one place".
- **Why it matters:** It either changes an epic decision or moves the header action to the
  client, and it decides which reads the BFF `GET` serves.
- **Recommended:** (a), recording the D-03-24 amendment in `decisions.md`.
- **Answer:** "Server hasAnyGoal (Recommended)"
- **Decision:** With no filter in the URL, one server `hasAnyGoal()` read decides the header
  Create Goal and the empty state the client list shows. Visible outcomes stay as delivered
  (D-03-43, amends D-03-24).

### Q4 [navigation] — Coming back to a list with loaded rows

- **Status:** answered
- **Question:** After loading 150 rows, a user who opens a Goal and comes back either (a) sees the
  cached or preserved rows, which are then refetched, or (b) always starts again from the first 50.
- **Why it matters:** AC-3 names only a filter change, a refresh and a shared link.
- **Recommended:** (a), the framework default.
- **Answer:** "Keep loaded rows (Recommended)"
- **Decision:** Coming back shows the cached or preserved pages, which are then refetched (refetch
  on mount stays, D-03-42). Only a filter change, a refresh or a shared link starts from the first 50.

### Q5 [copy][a11y] — The Load More PROPOSALs (README → Load More)

- **Status:** answered
- **Question:** Label, pending label, failure copy, and where focus goes after loading.
- **Why it matters:** These are promoted for US-03-17-web (D-03-39 Promote). Pattern 9a and the
  mockup disagree on the pending label.
- **Recommended:** Label "Load more" / "Завантажити ще". Pending uses pattern 9a `Button isLoading`
  with `keepFocus`. Failure line "Couldn't load more goals." / "Не вдалося завантажити більше
  цілей.", with the button "Try again" / "Спробувати ще раз". Focus stays on the control while it
  remains and moves to the name link of the first new row when the control goes away.
- **Answer:** "Spinner, label stays (Recommended)"; copy and focus "Accept as proposed (Recommended)"
- **Decision:** As recommended: pattern 9a `isLoading` + `keepFocus`, with the copy and focus
  above (D-03-44).

### Q6 [states] — The first 50 rows: server prefetch or browser read

- **Status:** assumed
- **Question:** (a) Prefetch the first page on the server (`HydrationBoundary`) or (b) read it in the browser.
- **Why it matters:** It affects first-load speed and which session-ended path the first page takes.
- **Recommended:** (a) if PLANNING finds it fits pattern 06 without a waterfall. The mechanism is left to PLANNING.
- **Answer:** "Prefetch if it fits (Recommended)"
- **Decision:** PLANNING chooses a server prefetch of the first page (`HydrationBoundary`) when it
  fits pattern 06 without a waterfall, and a browser read otherwise. Either way the visible states
  are the same (A1).

## Decisions

- D-03-41 (Q1): ended session in a BFF `GET` read → `401`, client goes through `/api/session/clear`.
- D-03-42 (Q2): read queries `retry: false`, no refetch on window focus.
- D-03-43 (Q3): one server `hasAnyGoal()` read (no filter in the URL) for the header action and the empty-state kind; amends D-03-24.
- C1 (Q4): Back or the sidebar link keeps the loaded pages and refetches them.
- D-03-44 (Q5): Load More copy, pending state (9a `isLoading` + `keepFocus`) and focus.
- C2 (Q6): first-page prefetch vs browser read is PLANNING's choice; same visible states.

## Assumptions

- A1 (Q6): a hydrated first page carries data only, never tokens (apps/web/AGENTS.md). If the
  first page is read on the server, an ended session there takes the existing gate redirect, and
  only browser reads take the D-03-41 path.

## Out of scope

- The Projects List (US-03-17-web), the Create Goal Project select, the Goals List Project filter
  options and the Goals section of Project Details all stay unpaged gate reads (D-03-39, ADR-019
  Amendment).

## Needs an ADR

- None.

## Spec checklist

- Route and frame: `goals/page.tsx` keeps the header action, filter gate and list part, each in
  `<Suspense>` (pattern 06). The list part becomes a client `useInfiniteQuery` list, and its first
  page is prefetched or read in the browser (C2).
- BFF `GET /api/goals`: query parsed by schema (`view`, `status`, `projectId`, `priority`,
  `cursor`), `limit=50` always sent, the NestJS query rebuilt from parsed values; responses:
  items + `nextCursor`, `400` (including an invalid cursor), `401 { code }` with no session
  change (D-03-41), and the failure shape of pattern 07; no `withSameOrigin`.
- Query hook: key = normalized filters (R4); `getNextPageParam` from `nextCursor`; client query
  defaults `retry: false` and `refetchOnWindowFocus: false` (D-03-42); a filter change runs in
  `useTransition` and the old rows stay dimmed (R3).
- Session path: a `401 session_*` from a browser read replaces the page with
  `/api/session/clear?locale=&returnTo=` (D-03-41).
- Header Create Goal and empty-state kind from one server `hasAnyGoal()` read when the URL has
  no filter (D-03-43). Empty, filtered Empty, Archived Empty, Loading and Error look as delivered.
  Try again in the first-rows Error state refetches the query; `router.refresh()` is not enough.
- Load More control: placement (centered, full width below `sm`), absent when `nextCursor` is
  null, pending, failure line, Try again, and focus, all per D-03-44; rows stay usable while it is
  pending; no duplicates or gaps.
- Invalidation of the list key prefix after Create, Edit, Archive, Restore, Complete and Reopen
  Goal, and after Project Edit, Archive and Restore (R5).
- Back navigation keeps the loaded pages (C1).
- `en` + `uk` keys for "Load more" and the failure line; reuse `common.tryAgain` and
  `common.loading`.
- Tests: route handler (vectors for each response), hook with a test `QueryClient` (ADR-001),
  component states (Load More, pending, error, last page, focus), the `QueryClient` defaults.
  The keyboard part of AC-2 is a manual check at HUMAN_ACCEPTANCE.

## Story changes

- AC-2: "while they load, the rows shown stay usable and only the control is pending (spinner,
  label kept, focus kept); after they load the focus stays on the control, or, when the control
  goes away, moves to the name link of the first new row (D-03-44)".
- AC-3: append "Coming back to the list with Back or the sidebar link keeps the rows already
  loaded and refreshes them (C1)."
- AC-4 changed to: "Given Load More fails, then the rows already shown stay, one line 'Couldn't
  load more goals.' appears under the table and the control becomes Try again, which repeats the
  same request; a failed read is not retried on its own (D-03-42, D-03-44). Given the session
  ended meanwhile, then the page goes through `/api/session/clear` to Session Expired or Login,
  and the BFF `GET` changes no session state (D-03-41)."
- AC-5: append "The header Create Goal and the choice between 'No goals yet' and 'No goals match
  these filters' come from one `hasAnyGoal` read when the URL has no filter (D-03-43); Try again
  in the first-rows Error state reloads the list."
- epic_refs: add D-03-41, D-03-42, D-03-43, D-03-44.
- Notes: the two ADR-019 details and the README PROPOSALs are settled (D-03-41…44); mockup notes
  "leaves through Session Expired" and "nothing is retried automatically" are read as D-03-41 and
  D-03-42.
