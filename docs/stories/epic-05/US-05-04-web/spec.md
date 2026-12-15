---
artifact_type: specification
story: US-05-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T16:07:26Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-12T16:06:40Z, from: SPEC_REVIEW, key: changes_required }
---

# US-05-04-web — Show the Progress History on Goal Details

## Summary

Goal Details gains a read-only Progress History card between Progress and Contributions: the
Goal's Progress Events from a new BFF `GET`, 10 per page, newest first, with Load more and a polite
"Showing X of Y", for every lifecycle state, in `en` and `uk`, at 320 px.

## Acceptance criteria

- **AC-1** Given a Goal with Events, Goal Details shows the cards Details, Progress, Progress
  History, Contributions in that order. Progress History is a `section` card, not a tab or a page.
  - Its table is named by the card heading. Its columns are Date and time, Progress, Change, Note.
  - Rows keep the api order (newest first) and have no row actions.
  - Date and time is the row header: `formatDateTime(locale, occurredAt, timeZone)` in the Event's
    own `timeZone`, inside `<time dateTime={occurredAt}>`.
  - Progress reads "65% → 72%", with sr-only "from" and "to".
  - Change is `formatSignedPercent(locale, newProgress − previousProgress)`: "+7%" or "-5%". A
    decrease has no warning or destructive color.
  - The Note is shown whole. With no Note, the cell shows an `aria-hidden` "—".
  - _(PRG-AC-18, 19, 20; FR-027; BR-017; PF-04; NFR-007; epic §2.2, §6 rows 01, 04, correction
    1, §8, §10 item 5; ADR-006, ADR-014, ADR-020; D-05-07; C3)_
- **AC-2** Given 14 Events, the first 10 rows show. The heading row shows "Showing 10 of 14" in a
  `role="status"`.
  - X is the number of rows shown. Y is the `totalCount` of the last loaded page.
  - **Load more** adds rows 11–14. The status then reads "Showing 14 of 14", and Load more is
    absent.
  - Pending and failure behaviour come from the shared `LoadMore`. The failure line is "Couldn't
    load more progress updates.", and the button becomes Try again.
  - If the focus was on Load more when it went away, it moves to the row header of row 11.
  - With 3 Events, the card shows "Showing 3 of 3" and no Load more.
  - _(PRG-AC-20; §6 correction 2; §9 QA; §10 item 3; ADR-013; D-03-39, D-03-44; C1, C2, C4)_
- **AC-3** Given Events of finalized and open weeks on one page, an Event with `finalized: true`
  shows the "Finalized" badge under its date. The others show none.
  - There is no label for the whole history.
  - The badge is the shared `FinalizedBadge`. The Contribution row uses the same badge, with no
    change to its look or text.
  - _(PRG-AC-29, 30; §2.3 rules 2, 7; §6 row 12, correction 5; D-05-03; C5)_
- **AC-4** Given a Goal with no Event, the card shows the inline state "No progress updates yet"
  with its text. It shows no action and no count.
  - While the first page loads: skeleton rows, an sr-only "Loading…" status, and no count.
  - When the read fails: the inline Error block with Try again, which repeats the read. The rest of
    Goal Details stays usable.
  - Nothing retries automatically (D-03-42).
  - _(§3.1; §6 row 13; design README → EPIC-05; ADR-019)_
- **AC-5** Given a BFF `401` with `session_invalid`, `session_expired` or `session_missing`, the
  page is replaced through `/api/session/clear` (`useSessionClearRedirect`). The card shows no Error.
  - The BFF route never ends the session or writes a cookie.
  - _(D-03-41; patterns 07, 11)_
- **AC-6** Given a Completed, Archived, archived-Project, or Goal-and-Project-archived Goal, the card
  is the same as for an Active Goal.
  - Below `sm` the table shows Date and time, with the Note under it, and Progress, with the Change
    under it (sr-only "Change:"). Change becomes a column from `sm`, Note from `lg`.
  - There is no horizontal page scroll at 320 px.
  - Every string exists in `en` and `uk`.
  - _(§9 QA lifecycle; R8; NFR-005, NFR-006; BR-032; epic mobile and localization gates)_

## Out of scope

- Update Progress in the card and the empty state, and refreshing the history after a save:
  US-05-02-web (§3.1 "Update Progress action when eligible", §6 rows 01, 13; story AC-4; D-05-01
  item 5).
- Refreshing the history after Archive, Restore, Complete or Reopen: these create no Event (R15).
- The browser 320 px and keyboard checks in Chrome, Firefox and Safari: manual at acceptance and in
  US-05-07-ops (D-05-06; ADR-021 is Proposed).
- BR-029 locking and BR-018 week computation: the api returns `finalized` and `timeZone`, and the
  web computes neither (§2.3 rules 1, 6; ADR-014; ADR-020 "What the web still does not do").
- FR-049 toasts: load failures are inline states, not notifications.
- The Contribution row beyond taking its badges from the shared `LockBadge` / `FinalizedBadge`; its
  look and text stay as they are.
- `weekStart`: read by the adapter but not passed to the browser. The api contract is unchanged.

## Design — web

### Route

- `GoalDetails` (Server Component, `goal-details-gate/goal-details.tsx`) renders
  `<GoalProgressHistory key={goal.id} goalId={goal.id} />` between `GoalProgress` and the
  `contributions` slot.
  - The page and `GoalDetailsGate` stay unchanged; the `key` stops another Goal from showing the
    previous rows (`keepPreviousData` in `usePagedList`).
- `GoalProgressHistory` is `'use client'`; it reads in the browser, never in the gate (ADR-019).
- New BFF route `app/api/goals/[id]/progress-events/route.ts`, `GET` only; `params` is a promise
  (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` → "Route
  Context Helper", "Dynamic Route Segments").
- `GoalDetailsFallback` gains a fourth skeleton card between Progress and Contributions (design
  README "The cards are…").

### Components (`features/goals`, pattern 08)

`goal-details.tsx` is the only importer, so these parts sit flat in
`components/goal-details-gate/`:

- `goal-progress-history.tsx`: `'use client'`, one `useGoalProgressHistory(goalId)` call.
  - The card is `section.card.section-card` with `aria-labelledby={PROGRESS_HISTORY_TITLE_ID}`.
  - The heading row `div.split-row` holds `h2.section-title`. In the rows view it also holds
    `p[role=status].numeric.text-sm.text-muted-foreground`.
  - In the rows view, a `div ref={rootRef}` wraps the table and `LoadMore`.
  - The other views:
    - loading: the skeleton.
    - error: an inline `StateBlock` (`CircleAlert`, `bg-muted text-destructive`). Its action is an
      `outline` `Button` with `RefreshCw` and `isLoading={retry.isPending}`.
    - none: an inline `StateBlock` (`History`, `bg-muted text-muted-foreground`) with no action.
- `goal-progress-history-table.tsx`: cells, column widths and breakpoints as `historyTable` in
  mockup `progress.js`.
  - `table.data-table` with `aria-labelledby` set to the heading.
  - Rows are `tr.group.data-table-row.align-top`.
  - The row header is `th scope="row"` with `text-left font-normal`, `tabIndex={-1}` and
    `focus-ring`.
  - Under the date: the Note (`p.data-table-meta.lg:hidden`), then the badge in `.data-table-tags
mt-1.5`.
  - Under Progress: the Change (`p.data-table-meta.sm:hidden`).
  - `ArrowRight` is `aria-hidden`.
- `goal-progress-history-skeleton.tsx`: the table, `aria-hidden`, with 3
  `.data-table-skeleton-row` rows at the mockup widths, then `p[role=status].sr-only` with
  `common.loading`.
- `hooks/use-goal-progress-history.ts`: `usePagedList` over `goalProgressEventsQueryOptions(goalId,
redirectIfEnded)`, `focusKey: goalId`, `isSessionEnded` by `GoalProgressEventsReadError.kind`;
  returns `view`, `events`, `loadMore`, `retry`, `rootRef`, `countText` (`formatMessage(history.count,
{ shown, total })` via `formatInteger`; `null` outside rows).
- `requests/get-goal-progress-events-page.ts`: `fetch('/api/goals/<encoded id>/progress-events')`,
  `?cursor=` after page 1; returns `page`, `session_ended` (a `401` `redirectIfEnded` accepts) or
  `failed`; shape check of every field and `totalCount`; never rejects (as
  `getContributionListPage`).
- `utils/goal-progress-events-query.ts`: `GoalProgressEventsReadError`,
  `goalProgressEventsQueryKey(goalId)` and `goalProgressEventsQueryOptions`
  (`infiniteQueryOptions`, `initialPageParam: null`, next page param `nextCursor`), as
  `goal-list-query.ts`.
- `constants.ts`: `GOAL_PROGRESS_EVENTS_QUERY_KEY = ['goals', 'progress-events']`, apart from
  `GOAL_LIST_QUERY_KEY` so Goal edits and transitions never refetch it (R15; US-05-02-web
  invalidates it); `PROGRESS_HISTORY_TITLE_ID = 'progress-history-title'`.
- `types.ts`: `ProgressEvent = { id; previousProgress; newProgress; note: string | null;
occurredAt; timeZone; finalized }`, `ProgressEventPage = PagedListPage<ProgressEvent> & {
totalCount: number }`, the outcome type.

Shared changes:

- `src/types/paged-list.ts`: `PagedListPage<T>` gains `totalCount?: number`, `PagedList<T>`
  gains `totalCount: number | null` (C2); the other lists stay unchanged.
- `src/hooks/use-paged-list.ts`: `totalCount` is `data.pages.at(-1)?.totalCount ?? null` in the
  rows view, else `null`.
- `src/lib/utils/focus-row-link.ts`: focuses the row's first `a`, else its `th[scope="row"]` (C1).
  The JSDoc of this file and of `useLoadMoreFocus` changes to match.
- `src/styles/components.css`: new `.split-row` = `flex flex-wrap items-baseline justify-between
gap-x-4 gap-y-1`; callers add extras. `contribution-range-total.tsx` uses `p.split-row.text-sm`.
- `src/components/ui/lock-badge/index.tsx` (no directive, no i18n): `LockBadge({ children }:
LockBadgeProps)`, `children: ReactNode`; the one home of `span.badge.badge-neutral.whitespace-nowrap`
  with `Lock` (`aria-hidden`, `size-3`).
- `src/components/ui/finalized-badge/index.tsx` (`'use client'`): `FinalizedBadge()` =
  `LockBadge` with `common.finalized` from `useI18n()` (C5).
- `contribution-row-restriction.tsx`: `finalized` → `FinalizedBadge`; the archived restrictions →
  `LockBadge` with their `list.restriction.*` label. `contributions.list.finalized` is removed.
- `features/i18n`: two new styles (below), exported from `index.ts`.

### Formatting (ADR-020)

- `formatDateTime(locale, instant, timeZone)` in `format-date.ts`: `dateStyle: 'medium'`,
  `timeStyle: 'short'`, given `timeZone`, `plainSpaces`. `2026-11-27T16:42:00.000Z` gives:
  - `Europe/Kyiv`: "Nov 27, 2026, 6:42 PM" / "27 лист. 2026 р., 18:42".
  - `America/New_York`: "Nov 27, 2026, 11:42 AM" / "27 лист. 2026 р., 11:42".
- `formatSignedPercent(locale, value)` in `format-number.ts`, for a value from −100 to 100:
  `style: 'percent'`, `signDisplay: 'exceptZero'`. Gives 7 → "+7%", −5 → "-5%" (U+002D), 100 →
  "+100%" in both locales (C3).
- Rows render only from the browser query (no server/browser format mismatch);
  `intl-scan.spec.ts` stays green.

### Form

None.

### UI states

- **Loading:** skeleton, no count; also after a session end while the page is replaced.
- **Error:** Error block; Try again calls `retry.onRetry`, `isLoading` while pending.
- **Empty:** empty block, no count, no action.
- **Rows:** count, table, Load more while `nextCursor` is set.
- **Load more pending / failed:** `LoadMore` `isLoading` / its `role="alert"` line and Try again;
  rows and count stay.
- **All loaded:** no Load more, focus as AC-2. **Disabled:** none.

### Design

- Mockup `docs/design/mockups/epic-05-progress/01-goal-details.html`: 04; Load More loading,
  error, all loaded; 09–11, Goal and Project archived; 12; 13 (read-only); History loading,
  error; 01 (card order). Not used: Update Progress, 15.
- Corrections applied:
  - design README → EPIC-05 Progress History and Empty history: the empty state has no action.
  - D-03-44 overrides the mockup's "Loading…" label swap.
  - ADR-020 overrides the mockup's `UTC` formatting (context Drift).
- Classes of mockup `historyTable` and pattern 09; one new class, `.split-row` (Shared changes), and
  no new token.

### Strings (`en` | `uk`)

- `common.finalized` (moved from `contributions.list.finalized`): Finalized | Фіналізовано
- `goals.details.history.title`: Progress History | Історія прогресу
- `…history.columns.dateTime`: Date and time | Дата й час
- `…history.columns.progress`: Progress | Прогрес
- `…history.columns.change`: Change | Зміна
- `…history.columns.note`: Note | Нотатка
- `…history.from`: from | з
- `…history.to`: to | до
- `…history.changeLabel`: Change: | Зміна:
- `…history.count`: Showing {shown} of {total} | Показано {shown} з {total}
- `…history.empty.title`: No progress updates yet | Оновлень прогресу ще немає
- `…history.empty.text`: Each time you update the progress of this goal, the change is recorded
  here. | Щоразу, коли ви оновлюєте прогрес цієї цілі, зміна записується тут.
- `…history.loadError.title`: Couldn't load the progress history | Не вдалося завантажити історію
  прогресу
- `…history.loadError.text`: Check your connection and try again. | Перевірте зʼєднання та
  спробуйте ще раз.
- `…history.loadError.retry`: Try again | Спробувати ще раз
- `…history.loadMore.failed`: Couldn't load more progress updates. | Не вдалося завантажити більше
  оновлень прогресу.
- Reused: `common.loading`, `common.loadMore.*`.

### BFF and data

- `lib/api/list-goal-progress-events.ts` (`server-only`):
  `listGoalProgressEvents(goalId, cursor?)` → `Result<{ items: ProgressEventRow[]; nextCursor;
totalCount }>`; path `'/api/v1/goals/{id}/progress-events' satisfies
ListGoalProgressEventsData['url']`, `{id}` through `encodeURIComponent`; `limit=10` fixed;
  `getLiveAccessToken`, `cache: 'no-store'`, `API_TIMEOUT_MS`; type-only DTO imports; shape check,
  items without `weekStart`; never throws or logs.
- Failures: `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']],
fields: ['cursor'] })`.
  - `400 validation_failed` with `cursor` passes through.
  - `403 forbidden`, `404 goal_not_found` and anything else become `unexpected`.
- Route `GET`: reads only `cursor` through `parseListCursor(searchParamsRecord(…))` (empty or
  repeated → `400` without NestJS; `limit` and other keys ignored); success `200` with
  `Cache-Control: no-store`; failure `bffErrorResponse`, never `sessionFailureResponse` (no
  session end, no cookie); a throw → `bffErrorResponse(unexpectedFailure)`.
- Client mapping: only a `401` that `redirectIfEnded` accepts is `session_ended`; anything else,
  a network failure or a bad shape is `failed`: the Error block on page 1, else the Load more line.
- Session effects: none. A `GET` changes no session state (pattern 11).

### Accessibility

- Native `table` named by the heading, `th scope="col"`, the date as `th scope="row"`; no
  arrow-key cells, no clickable row; columns hidden with `hidden sm:table-cell` /
  `lg:table-cell` (NFR-005; design README Tables).
- Keyboard: Tab reaches only Load more and Try again; a row header takes focus only by script (C1).
- Not by color alone: sr-only "from"/"to", the change's sign, the Finalized text badge.
- The count is a polite `role="status"`, mounted across Load more (C4); this list only.
- 320 px: two columns below `sm`; Notes wrap (`.data-table-meta` has `wrap-anywhere`; the Note
  cell uses it too) (NFR-006).

### Tests (ADR-001, pattern 12; the plan sets the matrix)

- unit: the formatters (existing `format-date.spec.ts`, `format-number.spec.ts`); the adapter
  (URL, encoded id, `limit=10`, shape, `weekStart` dropped, failures); request, query options,
  hook; existing `use-paged-list.spec.tsx` (last page's `totalCount`, `null` when absent) and
  `focus-row-link.spec.ts` (link first, row-header fallback); `LockBadge`, `FinalizedBadge`;
  `contribution-row-restriction.spec.tsx` unchanged; `goal-progress-history.spec.tsx` (AC-1…6
  by role and name, `uk`); existing `goal-details.spec.tsx` (card order, lifecycle states).
- unit + int: the route (AC-5, cursor `400` without NestJS, `no-store`, ignored `limit`; int:
  `401 { code }` keeps the `bff.session` row).
- manual at acceptance (D-05-06): 320 px without horizontal scroll; keyboard Load more → focus
  ring on the row header, in Chrome, Firefox, Safari.

## Open points

- Existing tests this story changes:
  - `features/i18n/utils/contribution-messages.spec.ts`: `list.finalized` → `common.finalized`.
  - `goal-details.spec.tsx`: the card fetches, so it needs a `fetch` stub (`TestProviders`
    gives I18n and the leave guard).
  - `goal-details-fallback/index.spec.tsx`: three cards become four.
  - Contribution specs querying "Finalized" / "Фіналізовано" use `renderWithI18n`: unchanged.
- After the last page Y can exceed X ("Showing 12 of 13", no Load more) when another tab saved
  between pages: the api snapshot rule (US-05-04-api AC-1, C2). An own save refetches page 1.
- To promote (pattern 9a, Load More): "or, in a table whose rows have no link, to the first new
  row's row header (`th scope="row"`, `tabIndex={-1}`, `focus-ring`) (US-05-04-web)".
- To promote (pattern 09): `.split-row`; a lock badge is `LockBadge`, "Finalized" is
  `FinalizedBadge` (US-05-04-web).

## Feedback addressed

- F1: new class `.split-row`, shared with `contribution-range-total.tsx`; Design line corrected.
- F2: `LockBadge` (`components/ui`) under `FinalizedBadge` and the archived badges; Out of scope.
- F3–F6 (non-blocking): left for planning.
