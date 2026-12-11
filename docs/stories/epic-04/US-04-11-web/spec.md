---
artifact_type: specification
story: US-04-11-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-10T15:02:48Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T14:38:32Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-10T14:58:22Z, from: REVIEW, key: specification_gap }
  - { at: 2026-12-10T15:02:19Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-11-web — Show a Goal's Contributions on Goal Details

## Summary

Goal Details' empty Contributions section is read in the browser (TanStack, ADR-019): total time
and entry count up to the api's today, the five newest entries, a link to the List, and Empty,
Loading and section-only Error states. It lives in `features/contributions`; the page passes it
in as a slot (D-04-29).

## Acceptance criteria

- **AC-1** Given a Goal whose total read answers `count > 0`, then the section shows "Total time:
  <duration> · <count>". `totalMinutes` and `count` come from `GET /api/contributions/total` with
  `{ goalId, to: today }`, never from the rows loaded. The count is a plural message (`en`
  one/other, `uk` one/few/many/other). Below it is a table of the entries from `GET
/api/contributions/latest` (at most five, newest first) with Date, Duration and Note, and no row
  actions. _(design README → From Goal Details, D-04-26, R1, R3, ADR-020, BR-032, C1)_
- **AC-2** Given AC-1, then the last line is a link "View all in Contributions" to
  `/<locale>/contributions?goalId=<id>&to=<today>`. It has no `from`, and `today` is the api's
  today, read on the server (`requireToday`). _(D-04-04, D-04-08, D-04-16, R4, R7)_
- **AC-3** Given a total read that answers `count === 0` and an entries read that has not failed
  (pending or answered), then the section shows the EPIC-03 empty block ("No contributions yet" /
  "Time you invest in this goal will appear here.") with no line, table or link. Emptiness is
  decided only by a settled total's `count`; a failed read wins (AC-4). _(mockup 07, A1, R5)_
- **AC-4** Given that today is unreadable (`requireToday` → `null`), or the total or entries read
  fails (also when the total's `count` is 0), then the section alone shows an inline Error: `contributions.list.loadError` title, text
  and Try again. Details, Progress, the header actions and the banners still render. There is no
  toast and no partial "Total unavailable". Try again repeats every failed read and shows
  `isLoading` while it runs. _(C2, C4, Q3, FR-049, R10)_
- **AC-5** Given the section is loading (today inside its `<Suspense>`, or a query with no settled
  data), then it shows its card with the heading, a skeleton summary line, three skeleton rows and
  a visually hidden `common.loading` status. `GoalDetailsFallback` gains a third
  (Contributions) card. _(C3, Q4, Foundations → Messages)_
- **AC-6** Given a section read that answers `401` with `session_invalid`, `session_expired` or
  `session_missing`, then the page is replaced through `/api/session/clear`
  (`useSessionClearRedirect`) and the section stays in Loading, never Error. _(pattern 07, R9)_
- **AC-7** Given `GET /api/contributions/latest?goalId=&to=`, then:
  - The BFF reads only `goalId` and `to` through `contributionFiltersSchema`. A malformed value is
    dropped, and `from`, `projectId`, `cursor`, `limit` and any other key are ignored.
  - It calls NestJS once with `limit=5`.
  - It answers `200 { items: [{ id, date, durationMinutes, note }] }` with
    `Cache-Control: no-store`.
  - A failure goes through `bffErrorResponse` (`401 session_*`, `400`, `500 unexpected`), and the
    session and cookies are never touched.
  - The list route keeps `limit=25`.

  _(C1, Q2, ADR-013, patterns 04, 07)_

## Out of scope

- Add Contribution in the heading, the Completed lock line and the refresh after an Add (FR-022
  AC 1, CF-02, epic §5 Goal Details, CON-AC-15, CON-AC-16, BR-010, BR-011) belong to US-04-12-web
  (Q5). Keys stay under `['contributions']` for that refresh; every Goal state renders the same (R8).
- Goal, Project and Actions columns (FR-023, CON-AC-33) belong to the List; the design README
  decides the section (context → Drift).
- No api change; `/api/contributions` (25 rows) and the total route are unchanged.

## Design — web

### Route

- **Page**: `app/[locale]/(protected)/goals/[id]/page.tsx` stays non-async (pattern 06). It renders
  `<GoalDetailsGate params={params} contributions={<GoalContributions params={params} />} />`
  (from `@/features/contributions`); composition only (§8).
- **Slot** (D-04-29): `GoalDetailsGate` gets `contributions: ReactNode` and passes it to
  `GoalDetails`, which renders it after `GoalProgress` in place of today's empty `<section>`.
  - A Goal that does not load (404, 403 or load Error) renders no slot.
  - The slot is the whole `<section>`, heading included (US-04-12-web adds Add there).
  - `features/goals` imports nothing from `features/contributions`.
- **Preload**: `features/goals/utils/require-today.ts` adds `preloadToday(): void`, a `void` call on
  the same `cache`d `readToday`. `GoalDetailsGate` calls it before `await requireGoal`, so today
  and the Goal are read together (pattern 06).
- **Today**: `requireToday(locale)` from `@/features/goals` (D-04-16); `null` gives the section
  Error. The web never computes today (ADR-014, ADR-020).
- **BFF**: `app/api/contributions/latest/route.ts`, `GET` only (no `withSameOrigin`, pattern 11).
  - It follows `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`
    (`GET(request: NextRequest)`, `request.nextUrl`).
  - A later `[id]` segment does not shadow the static `latest` segment.
- **Today retry**: `useRetryLoad` (`router.refresh()`, `…/03-api-reference/04-functions/use-router.md`)
  re-renders the gate, which reads today again.

### Components

New files in `features/contributions/`:

- `components/goal-contributions.tsx`: a Server Component, exported from `index.ts`. Props are
  `{ params: Promise<{ locale: string; id: string }> }`. It renders `<Suspense
fallback={<GoalContributionsSkeleton />}><GoalContributionsGate params={params} /></Suspense>`.
- `components/goal-contributions-gate.tsx`: an async Server Component. It resolves `locale` and
  `id`, calls `await requireToday(locale)`, then renders `<GoalContributionsView goalId={id}
today={today} />`.
- `components/goal-contributions-frame.tsx`: `<section aria-labelledby="contributions-title"
className="card section-card">` with a heading row (`flex flex-wrap items-center
justify-between gap-3`) and `h2#contributions-title.section-title`, then `children`.
- `components/goal-contributions-view.tsx`: `'use client'`, with one `useGoalContributions(goalId,
today)` call. It renders the frame and one of these bodies: the skeleton, `ContributionListError
inline`, the Empty `StateBlock`, or the populated body (line, table, link).
- `components/goal-contribution-table.tsx`: AC-1 table, `{ locale, entries: LatestContribution[] }`.
- `components/goal-contributions-skeleton.tsx`: `'use client'` (`useI18n`). The frame, one
  skeleton line, three `.data-table-skeleton-row` rows (`td` cells), and `<p role="status"
className="sr-only">` `common.loading`. Used by Suspense and the query Loading state.
- `hooks/use-goal-contributions.ts`: `useGoalContributions(goalId: string, today: string | null):
GoalContributionsState` (see States).
- `requests/get-latest-contributions.ts`: `getLatestContributions({ goalId, to },
redirectIfEnded): Promise<LatestContributionsOutcome>`. One `fetch`, shape-checked, never
  rejects.
- `utils/latest-contributions-query.ts`: `latestContributionsQueryOptions({ goalId, to },
redirectIfEnded)` with key `[...CONTRIBUTION_LATEST_QUERY_KEY, { goalId, to }]`. `failed` is
  data and `session_ended` throws, as in `contributionTotalQueryOptions`.
- `utils/goal-contributions-href.ts`: `goalContributionsHref(locale, goalId, today): string`.
- `utils/to-latest-contributions.ts`: `toLatestContributions(page: ContributionPage):
LatestContribution[]` keeps `id`, `date`, `durationMinutes` and `note`. Exported by `server.ts`.

Changed:

- `constants.ts`: `CONTRIBUTION_LATEST_QUERY_KEY = ['contributions', 'latest']`, under
  `['contributions']` and outside `'list'` and `'total'`.
- `types.ts`:
  - `LatestContribution = Pick<ContributionRow, 'id' | 'date' | 'durationMinutes' | 'note'>`.
  - `LatestContributionsOutcome = { kind: 'items'; items } | { kind: 'session_ended' } | { kind:
'failed' }`.
  - `GoalContributionsState`.
- `components/contribution-list-error.tsx`: an optional `inline?: boolean` passed to `StateBlock`,
  as in `GoalListError`.
- `features/goals`:
  - `goal-details-gate.tsx` and `goal-details.tsx` take `contributions: ReactNode`.
    `goal-details.tsx` drops the empty section and its `Calendar` and `StateBlock` imports.
  - `goal-details-fallback.tsx` gains a third card.
  - `require-today.ts` gains `preloadToday`.
- `lib/api/list-contributions.ts`: `listContributionPage(query, limit = PAGE_SIZE)`. The list
  route is unchanged (25), and the latest route passes `5` with no `cursor`.
- `styles/components.css`: new `.section-card` (`flex flex-col gap-4 p-6`), used as `card
section-card` like `card form-card` (§9). It is declared after `.card`, next to `.form-card`,
  with a one-line comment, so its `p-6` wins over `.card`'s `p-5`.
- `components/ui/details-skeleton.tsx`: each card's `card flex flex-col gap-4 p-6` becomes `card
section-card`.

Reused as they are: `StateBlock`, `Button`, `GuardedLink`; `contributionTotalQueryOptions`,
`useSessionClearRedirect`, `useRetryLoad`; formatters from `@/features/i18n`; `.data-table*`,
`.skeleton`. No new token; one new class, `.section-card`.

### States (`useGoalContributions`)

Both queries are `enabled: today !== null`. The total query is
`contributionTotalQueryOptions({ goalId, to: today }, redirectIfEnded)`.

Precedence, first match wins: `error` → `empty` → `populated` → `loading`.

1. `error`: `today === null`, or the total or the entries data is `{ kind: 'failed' }`, whatever
   the other query holds (a `count === 0` too).
2. `empty`: total `{ kind: 'total' }` with `count === 0`; entries pending or `items`.
3. `populated`: total `count > 0` and entries `{ kind: 'items' }` give
   `{ totalText, countText, entries, href }`. With `items: []` (deleted between the reads) it is
   still `populated`: the line and the link, no table.
4. `loading`: anything else, including a query that threw `session_ended` (AC-6).

Try again:

- `retry.onRetry` calls `useRetryLoad().retry` when today is `null`. Otherwise it calls `refetch()`
  on every failed query.
- `retry.isPending` is the refresh's `isPending`, or true while any refetched query is fetching.

No `keepPreviousData`: the key never changes, and a refetch keeps the shown data. No automatic retry (`QueryProvider` `retry: false`, D-03-42).

### Design

- **Mockup**: `docs/design/mockups/epic-04-contributions/07-goal-details.html` (Active with
  contributions, No contributions, Completed, Archived goal, Project archived): the section only,
  without Add or the lock line; heading, line, table, link (`gap-4`). Corrections: design README → From Goal Details; EPIC-03 §6.1 correction 8 (no tabs,
  no Activity feed); formats per ADR-020.
- **Line**: `<p className="text-sm text-muted-foreground">`, the `totalTime` text, then `<span
className="numeric font-medium text-foreground">` with the duration, then `· {countText}`.
- **Table**:
  - `table.data-table` with `aria-labelledby="contributions-title"`. It has no `data-table-card`,
    because it is already inside the card.
  - Head `.data-table-head` with `th scope="col"`: Date `w-32`, Duration `w-28`, Note `hidden
sm:table-cell` (`contributions.list.columns.*`).
  - Rows are `group data-table-row align-top`, keyed by `id`.
- **Cells**:
  - Date is `th scope="row"` with `numeric text-left font-normal`. The date text alone is in a
    `<span className="block whitespace-nowrap">`: `nowrap` is inherited, so it is on no ancestor
    of the Note line.
  - Below `sm`, a present Note follows that span as `.data-table-meta line-clamp-2 wrap-anywhere
sm:hidden`, wrapping and clamped to two lines at 320 px (R6, NFR-006; Foundations → Mobile
    wins over the mockup, which only hides it).
  - Duration is a `td` with `numeric whitespace-nowrap`.
  - The Note `td` holds `line-clamp-2 wrap-anywhere`, or a muted `—` with `aria-hidden` when empty
    (R6). Notes are never translated.
- **Link**: inside `<p className="text-sm">`, a `GuardedLink className="link inline-flex
items-center gap-1"` with the text and an `ArrowRight` icon (`aria-hidden`, `size-4`). It is
  `next/link` underneath (`…/03-api-reference/02-components/link.md`). The mockup's monospace URL
  hint is not built.
- **Error**: `CircleAlert` with `bg-muted text-destructive` and an `outline` Try again with
  `RefreshCw`. It is never orange (NFR-007).
- **Empty**: `Calendar` with `bg-muted text-muted-foreground`, as built in EPIC-03.

### Strings

New keys under `contributions.goalSection`:

- `totalTime`: `en` "Total time:", `uk` "Усього часу:".
- `count`: `en` one "{count} contribution", other "{count} contributions"; `uk` one "{count}
  внесок", few "{count} внески", many "{count} внесків", other "{count} внеску".
- `viewAll`: `en` "View all in Contributions", `uk` "Переглянути всі у Внесках".

Reused: `goals.details.contributionsTitle`, `contributionsEmptyTitle`, `contributionsEmptyText`;
`contributions.list.columns.{date,duration,note}`; `contributions.list.loadError.*`;
`common.loading`.

### BFF and data

- **`GET /api/contributions/latest`** (new, AC-7):
  - It parses `contributionFiltersSchema.parse(searchParamsRecord(…))` and keeps `{ goalId, to }`.
  - It calls `listContributionPage({ goalId, to }, 5)` and then `toLatestContributions`.
  - A throw becomes `bffErrorResponse(unexpectedFailure)`.
  - NestJS is called as `GET /api/v1/contributions?limit=5&goalId=&to=` (US-04-05-api, order `date
desc, id desc`). It returns the first page, and `nextCursor` is dropped.
- **`GET /api/contributions/total`** (unchanged): `{ goalId, to: today }` → NestJS
  `/api/v1/contributions/total` (US-04-06-api AC-1: finalized weeks and archived Goals or Projects
  count).
- **In the UI**: `401 session_*` → `useSessionClearRedirect` (AC-6); any other `400`, `5xx`,
  network error or bad body → `failed` → section Error.
- **Session effects**: none; GET reads may renew the token, never end the session (07, 11).

### Accessibility

- The section heading names the table (D-03-08). Date is the row header. Cells have no arrow keys
  and rows are not clickable (NFR-005).
- Tab reaches the link and Try again, with `link` / `focus-ring` states (§9a). The arrow is
  `aria-hidden`, so the link's name is its text.
- Loading announces `common.loading` (`role="status"`). Error is a state block, not a toast or
  alert.
- At 320 px: two columns, the Note under the Date, no horizontal scroll (NFR-006, Foundations →
  Mobile). Manual check with the keyboard pass (R11, pattern 12).

### Tests (for the plan's matrix; Vitest + Testing Library, ADR-001)

- **Route** `app/api/contributions/latest/route.spec.ts` (AC-7): only `goalId` and `to` reach
  NestJS, with `limit=5`; a malformed value is dropped, other keys ignored; `no-store` and the
  picked fields; `401 session_*` passed through; a throw gives `500`.
- **Adapter**: `limit=25` by default and `5` when passed (AC-7).
- **Utils**: `goalContributionsHref` (AC-2), `toLatestContributions`, and the
  `latestContributionsQueryOptions` key, with `failed` as data and `session_ended` thrown.
- **Request**: `getLatestContributions` for a 200, a bad body, a 401 ended session, a 500 and a
  network error.
- **Hook**: `useGoalContributions` through `renderHook` with a test `QueryClient` (AC-1, AC-3 to
  AC-6): every state, the precedence (`count 0` + entries `failed` → `error`; `items: []` →
  `populated`), retry targets, today `null`, an ended session staying `loading`.
- **Components** (AC-1 to AC-5):
  - The view in each state: queried by role and name, plural in `en` and `uk`, the count taken
    from `count`, no row actions, and the link href.
  - `GoalContributionTable`: the narrow-screen Note line has no ancestor up to its row with
    `whitespace-nowrap` (the `th` included), and the date text's own element has it.
  - The gate: a `null` today shows Error.
  - `GoalDetails` renders its slot after Progress.
  - `GoalDetailsGate` passes the slot on, calls `preloadToday`, and renders no slot on a load
    Error.
  - The fallback has three cards; the page passes `GoalContributions`.
- **Messages**: `messages.spec.ts` checks parity and the plural categories.
- **Existing specs changed**: `goal-details.spec.tsx` (empty-section assertions move to the view),
  `goal-details-fallback.spec.tsx` (three cards), `goal-details-gate.spec.tsx` and
  `goals/[id]/page.spec.tsx` (slot), `contribution-list-error.spec.tsx` (`inline`).
- **Manual**: the 320 px and keyboard pass on Goal Details with five entries and long Notes.

## Open points

- Skeleton bar widths are the plan's choice; below `sm`, percentages (§9). Join them with
  `cn('skeleton h-4', width)` (review F3).
- The plan may check that `features/goals` never imports `@/features/contributions`; no lint rule
  catches that cycle (context Q1).

## Feedback addressed

- **F1**: Design → Cells moves `whitespace-nowrap` from the Date `th` to a span on the date text;
  Tests → Components asserts it.
- **F2**: Components → Changed places `.section-card` after `.card`, by `.form-card`.
