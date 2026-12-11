---
artifact_type: specification
story: US-04-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T11:40:37Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-06-web — Show the range and total time of the list

## Summary

The Contributions List gets one line under the filter bar. It names the applied range from the
URL dates, or the api's week when the URL has no date. It shows the total time of every
Contribution matching the filters, read from the new BFF `GET /api/contributions/total` (over
US-04-06-api), never summed from the loaded rows. The total refreshes with the list after Add,
and a failed total read leaves the range and the rows usable.

## Acceptance criteria

- **AC-1** Given no `from` and no `to` in the URL (Project/Goal filters or none), when the page
  has loaded, then the line reads "This week · Nov 23 – 29, 2026" (the `weekStart`/`weekEnd` of
  `requireTodayWeek`) and "Total: <duration>" with the `totalMinutes` of the total read, also when
  it exceeds the loaded rows' sum. When the read answers `count: 0` the line shows the range alone.
  _(FR-023, D15, D-04-08, README → Range and total, R1, R7, C3, C4)_
- **AC-2** Given `to` alone the range reads "Up to Nov 28, 2026"; `from` alone "From Nov 9,
  2026"; both, the range of the two dates ("Nov 9 – 28, 2026"; `from` = `to` → one date); none of
  them has "This week". The total read sends exactly the present parsed `from`, `to`,
  `projectId`, `goalId` (a malformed URL value is dropped by `contributionFiltersSchema`), so
  Project and Goal narrow the total; the BFF forwards only those four keys to NestJS, never
  `limit`, `cursor` or `excludeId`. _(D-04-04, CON-AC-35, D-04-25, R4, C2)_
- **AC-3** Given a URL with `from` later than `to`, then the line is not rendered and no total
  request is sent (`enabled: false`); the BFF answers such a request
  `400 { code: 'validation_failed', fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] } }`
  without calling NestJS. Given a reversed pair picked in the bar (not applied, URL unchanged),
  the line keeps the last valid range and its total. _(D-04-02, R5, C5)_
- **AC-4** Given a Contribution is added on the page, when the save settles, then the total query
  is refetched with the list (Add invalidates `CONTRIBUTIONS_QUERY_KEY`, and the total key lies
  under it, outside `'list'`), and the line shows the new total. _(CON-AC-30, ADR-019, R3)_
- **AC-5** Given the total read fails (`5xx`, timeout, network, an unreadable `200`), including a
  refetch after an earlier total, then the range stays and a muted "Total unavailable" /
  "Загальний час недоступний" takes the total's place; no toast, no retry control, no automatic
  retry; the rows, filters and Add stay usable. Given a `401` with `session_invalid`,
  `session_expired` or `session_missing`, then the page is replaced through
  `useSessionClearRedirect` and the line shows no "Total unavailable". _(BR-032, FR-049, ADR-016
  §6, pattern 07, R6, C1)_
- **AC-6** Given the first total read is in flight, then the line shows the range alone. Given a
  read is in flight while an earlier total is shown (a filter change with `keepPreviousData`, or
  the refetch of AC-4), then that total stays, dimmed, with `aria-busy="true"` on the total
  element; when no read is in flight there is no `aria-busy`. The line is not a live region.
  _(C6, NFR-005)_
- **AC-7** Given `en` or `uk`, then the range and the dates are formatted by `features/i18n`
  (ADR-020): a new date-range style `formatCalendarRange` with the vectors under **Strings**, the
  lone dates with `formatCalendarDate`, the total with `formatDuration`; `intl-scan.spec.ts`
  stays green and both message files keep parity. _(BR-032, ADR-020, ADR-017, R9)_

## Out of scope

- A retry control for the total (C1); epic §6 "retry on load error" is the list's Error state,
  unchanged.
- Edit and Delete refreshing the total: US-04-07-web, US-04-08-web invalidate
  `CONTRIBUTIONS_QUERY_KEY` (R3, clarification → Out of scope).
- `excludeId`, Goal Details and the day-total warning (US-04-10-web, US-04-18-web).
- An "all dates" mode (D-04-26): with no date the total is the current week, as the list.
- The list's Empty, Loading, Error states (CON-AC-42) and the Error-with-retry of §6: delivered
  by US-04-05-web, not changed.
- The echoed `from`/`to` of the total response: not used (C3); the web computes no week or
  "today" (ADR-014 → Web, ADR-017, D-04-14, BR-018 — the api's week is shown as given).
- ADR-011 (foreign IDs → `200` with `count: 0`): an api rule; the web shows AC-1's range alone
  (D-04-06, R8).
- FR-049 success rule: the refreshed total is the confirmation, no notification.
- A banner or state block for the failed total (README Foundations → Messages): the failure
  replaces one value, so it is inline text (C1).

## Design — web

Each subsection is the row of the Design table, written as a list to fit the size limit.

### Route

- No new page. `(list)/layout.tsx` gets `<Suspense fallback={null}><ContributionRangeTotalGate locale={locale} /></Suspense>` between `{children}` (the filter slot) and the list's `<Suspense>`.
- Why the layout, not `ContributionFilterGate` (C3 asked for "with the bar"): a layout does not rerender on a search-params navigation, and its Client Components read the current URL with `useSearchParams` (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md` → Query params). The page slot re-renders per search, so a query observer there would lose `keepPreviousData` on a filter change (C6, AC-6). C3's rules hold: range from URL or the api's week, route gives only the total, no week → no line.
- New BFF `app/api/contributions/total/route.ts`, `GET` only (`…/03-file-conventions/route.md`), a static segment beside `api/contributions/route.ts`.

### Components (`features/contributions/`, web-patterns §8)

- `components/contribution-range-total-gate.tsx`: async Server Component; `requireTodayWeek(locale)` (`@/features/goals`, `React.cache`d, shared with the filter gate); `null` → renders nothing.
- `components/contribution-range-total.tsx`: `'use client'`, props `{ week: Today }`, one `useContributionRangeTotal(week)` call, renders the line.
- `hooks/use-contribution-range-total.ts`: parses `useSearchParams` (`searchParamsRecord` + `contributionFiltersSchema`); `useQuery(contributionTotalQueryOptions(filters, redirectIfEnded))` with `placeholderData: keepPreviousData`; `useSessionClearRedirect`; formats; returns `{ range: string | null, isThisWeek: boolean, total: { kind: 'none' } | { kind: 'value'; text; isBusy } | { kind: 'unavailable' } }`.
- `utils/contribution-range.ts`: pure `contributionRange(filters, week)` → `{ kind: 'week' | 'between'; from; to } | { kind: 'upTo'; to } | { kind: 'from'; from } | null` (reversed pair).
- `utils/contribution-total-query.ts`: `contributionTotalQueryKey(filters)` = `[...CONTRIBUTION_TOTAL_QUERY_KEY, filters]`, the parsed filters in the key (CON-AC-39, epic §5 Query keys); `contributionTotalQueryOptions` with `enabled: isDateRangeOrdered(filters)`; a read error class with `kind: 'session_ended' | 'failed'` (as `ContributionListReadError`).
- `requests/get-contribution-total.ts`: `fetch('/api/contributions/total?…')` with `contributionFilterParams`; → `{ kind: 'total'; total: ContributionTotal } | { kind: 'session_ended' } | { kind: 'failed' }`; shape-checks the `200`; never rejects.
- `constants.ts`: `CONTRIBUTION_TOTAL_QUERY_KEY = ['contributions', 'total']`. `types.ts`: `ContributionTotal = { totalMinutes: number; count: number }`, the outcome and range types. `index.ts`: exports `ContributionRangeTotalGate`.
- No new `components/ui` primitive.

### Form

- None.

### UI states

No line: the week read failed, or the URL has a reversed pair (no request, AC-3). Otherwise the
range is shown and the total part is the first match, in this order:

1. Query status `error` (a `failed` read), also while a new read is in flight → muted "Total unavailable" (AC-5).
2. No data and no placeholder (first read, or after `session_ended` while the page is replaced) → nothing.
3. Data or placeholder shown with `isFetching || isPlaceholderData` → that total, `aria-busy="true"`, value `text-muted-foreground` instead of `text-foreground`; nothing when its `count` is 0 (AC-6).
4. Idle success → "Total: <duration>"; nothing when `count` is 0 (AC-1, C4).

### Design

- Mockup `01-contributions-list.html` → `listPage` `summary`; states Default, Filtered, Only To, Range error (last valid range), Empty and Loading (range only). Corrections: none. Its `total(rows)` is sample code (R1).
- Markup as the mockup: `<p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">`; left span: `font-medium` "This week" + " · " (week only) + `text-muted-foreground` range; right span `text-muted-foreground`: "Total:" + `numeric font-medium text-foreground` duration.
- The "·" separator is literal, the same in both locales (as in `goal-details.tsx`).
- No new token or shared class. The dim is a token swap, not opacity, so the text stays ≥ 4.5:1 (`theme.spec.ts`: `muted-foreground` on `background`).

### Strings

- `contributions.list.range.thisWeek`: "This week" / "Цей тиждень"
- `contributions.list.range.upTo`: "Up to {date}" / "До {date}"
- `contributions.list.range.from`: "From {date}" / "З {date}"
- `contributions.list.range.total`: "Total:" / "Разом:"
- `contributions.list.range.totalUnavailable`: "Total unavailable" / "Загальний час недоступний"
- `{date}` via `formatMessage` + `formatCalendarDate`; the total via `formatDuration`.
- New style `formatCalendarRange(locale, from, to)` in `features/i18n/utils/format-date.ts` (`dateStyle: 'medium'`, both dates read as UTC, `Intl.DateTimeFormat#formatRange`), exported from `@/features/i18n`. Vectors, compared with normalized whitespace:

| from – to               | `en`                       | `uk`                            |
| ----------------------- | -------------------------- | ------------------------------- |
| 2026-11-23 – 2026-11-29 | Nov 23 – 29, 2026          | 23–29 лист. 2026 р.             |
| 2026-11-09 – 2026-11-28 | Nov 9 – 28, 2026           | 9–28 лист. 2026 р.              |
| 2026-11-30 – 2026-12-06 | Nov 30 – Dec 6, 2026       | 30 лист. – 6 груд. 2026 р.      |
| 2026-12-28 – 2027-01-03 | Dec 28, 2026 – Jan 3, 2027 | 28 груд. 2026 – 3 січ. 2027 рр. |
| 2026-11-28 – 2026-11-28 | Nov 28, 2026               | 28 лист. 2026 р.                |

### BFF and data

- `GET /api/contributions/total`: `contributionFiltersSchema.parse(searchParamsRecord(request.nextUrl.searchParams))`, every other key ignored; reversed pair → AC-3 `400`, no NestJS call; else `getContributionTotal(filters)` → `200 { totalMinutes, count }`, `Cache-Control: no-store`; failure → `bffErrorResponse(result)` (a GET never ends the session, pattern 07); a throw → `bffErrorResponse(unexpectedFailure)`. No `withSameOrigin` (GET, pattern 11).
- Adapter `lib/api/get-contribution-total.ts`: `import 'server-only'`; path `/api/v1/contributions/total` `satisfies GetContributionTotalData['url']`; `getLiveAccessToken`; `cache: 'no-store'`; `AbortSignal.timeout(API_TIMEOUT_MS)`; sends only the present `from`, `to`, `projectId`, `goalId` (no `limit`: the api refuses it, US-04-06-api AC-5); `apiFailure` with expected `401 session_invalid` / `session_expired` and those four fields; a `200` shape-checked against `ContributionTotalResponseDto` → `Result<ContributionTotal>` (the echoed range dropped, C3); never throws, retries or logs.
- Client: `401` + `session_*` → `useSessionClearRedirect` (AC-5); any other failure → `unavailable`. Queries keep `retry: false` (D-03-42, ADR-016 §6).

### Accessibility

- One `<p>`, no `role="status"` / `aria-live` (C6); no focusable element added.
- Not by color alone: "Total unavailable" is text; the busy total carries `aria-busy` (NFR-005).
- Wraps at 320 px (`flex-wrap`, no fixed width), no horizontal scroll (NFR-006).
- Muted text is `muted-foreground`, never orange or `destructive` (NFR-007).

## Tests (for the plan's matrix)

- Unit `format-date.spec.ts`: the 10 range vectors (AC-7).
- Unit `contribution-range.spec.ts`: week, `to` alone, `from` alone, both, `from` = `to`, reversed
  → `null` (AC-1–AC-3).
- Unit `get-contribution-total.spec.ts` (request): query string per filters, `200` → total,
  unreadable `200` → failed, `401 session_*` → `session_ended`, `500`/throw → failed (AC-2, AC-5).
- Unit `lib/api/get-contribution-total.spec.ts`: only the four keys sent, no `limit`; token
  absent/ended; timeout; `401` codes; `400` fields; bad `200` → `unexpected` (AC-2, AC-5).
- Route `app/api/contributions/total/route.spec.ts`: forwards parsed filters, drops malformed and
  unknown keys, reversed pair → `400` with no adapter call, `no-store`, failure mapping (AC-2,
  AC-3, AC-5); an `int-spec` only if the plan needs the session path against the DB.
- Hook/component `contribution-range-total.spec.tsx` with a `QueryClient` and stubbed `fetch`:
  each state of **UI states** in its order, in `en` and `uk` (AC-1, AC-2, AC-5, AC-6), a refetch
  after an error keeps "Total unavailable", a failed refetch after a total, no request for a
  reversed URL (AC-3), invalidating `CONTRIBUTIONS_QUERY_KEY` refetches the total (AC-4), no
  `aria-live`.
- Gate `contribution-range-total-gate.spec.tsx`: week `null` → nothing.
- Layout `(list)/layout.spec.tsx`: the line sits between the filter slot and the list.
- Existing `intl-scan.spec.ts`, `messages.spec.ts` green (AC-7).
- Manual (stage-contract → Manual checks): the line at 320 px in `en` and `uk`, Default and Only
  To, no horizontal scroll; the previous total stays dimmed during a filter change.

## Open points

- The reversed-pair `400` body is now built in two routes (`api/contributions`,
  `api/contributions/total`): the plan extracts one helper in `features/contributions` (exported
  via `server.ts`) instead of copying it.
- Whether the BFF total response needs a `200` shape check in `requests/` and in `lib/api` both:
  follow `get-contribution-list-page.ts`, which checks both sides.
- Promote at acceptance (R3): pattern 04 "every mutation of a row's data invalidates the list
  prefix" → the feature prefix (`['contributions']`), so totals and other reads under it refresh.
- `formatCalendarRange` output comes from ICU; the vectors were taken from Node 24's ICU. A
  different ICU spacing is covered by the normalized-whitespace comparison.
