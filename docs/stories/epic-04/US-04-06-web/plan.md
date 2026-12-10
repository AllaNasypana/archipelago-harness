---
artifact_type: implementation_plan
story: US-04-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T12:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-06-web — Plan

Paths are under `apps/web/src/` unless absolute. "Spec" = `spec.md`. AC numbers are the spec's.

## Approach

One Client Component line sits in the `(list)` layout between the filter slot and the list, behind
a Server Component gate that reads the api's week (`requireTodayWeek`). A layout does not rerender
on a search navigation, so the observer keeps `keepPreviousData` across filter changes. One hook
parses the URL, runs one `useQuery` over a new BFF `GET /api/contributions/total` and returns the
formatted range and a total view. The BFF route mirrors the list route; the adapter mirrors
`lib/api/list-contributions.ts` minus `limit`. The only new i18n code is the named style
`formatCalendarRange`. No new dependency, class, token or primitive.

## Changes

Order: i18n → types → constants → utils → requests → hook → components → exports → BFF → layout.
Format: `#. file` — what (AC).

1. `features/i18n/utils/format-date.ts` (modify) — `formatCalendarRange(locale: Locale, from: string, to: string): string`: `dateStyle: 'medium'`, `timeZone: 'UTC'`, `formatRange` over `T00:00:00Z` dates; vectors in Spec → Strings (7).
2. `features/i18n/index.ts` (modify) — export `formatCalendarRange` (7).
3. `features/i18n/messages/en.json`, `uk.json` (modify) — `contributions.list.range.{thisWeek, upTo, from, total, totalUnavailable}`, texts in Spec → Strings (1, 2, 5, 7).
4. `lib/api/get-contribution-total.ts` (create) — `getContributionTotal(query: ContributionTotalQuery): Promise<Result<ContributionTotal>>`; types `ContributionTotal = { totalMinutes; count }`, `ContributionTotalQuery = { from?; to?; projectId?; goalId? }`; details in Spec → BFF and data (2, 5).
5. `features/contributions/types.ts` (modify) — `ContributionTotal` (re-export of #4), `ContributionTotalOutcome`, `ContributionRange`, `ContributionRangeTotalView` with its total view (Spec → Components) (1–6).
6. `features/contributions/constants.ts` (modify) — `CONTRIBUTION_TOTAL_QUERY_KEY = ['contributions', 'total'] as const` (4).
7. `features/contributions/utils/date-range-order-response.ts` (create) — `dateRangeOrderResponse(): Response`, the AC-3 `400` body moved out of the list route (3).
8. `features/contributions/utils/contribution-range.ts` (create) — `contributionRange(filters: ContributionFilters, week: Today): ContributionRange | null`, pure (1–3).
9. `features/contributions/requests/get-contribution-total.ts` (create) — `getContributionTotal(filters, redirectIfEnded): Promise<ContributionTotalOutcome>` via `contributionFilterParams`; shape-checks `200`; `401` + handler → `session_ended`; else `failed`; never rejects (2, 5).
10. `features/contributions/utils/contribution-total-query.ts` (create) — `contributionTotalQueryKey(filters)` = `[...CONTRIBUTION_TOTAL_QUERY_KEY, filters]`; `contributionTotalQueryOptions(filters, redirectIfEnded)` with `enabled: isDateRangeOrdered(filters)`, `queryFn` per D1 (2–5).
11. `features/contributions/hooks/use-contribution-range-total.ts` (create) — `useContributionRangeTotal(week: Today): ContributionRangeTotalView`: `searchParamsRecord` + `contributionFiltersSchema`; `useQuery` + `placeholderData: keepPreviousData`; `useSessionClearRedirect`; formats with `formatCalendarRange`, `formatCalendarDate`, `formatMessage`, `formatDuration` (1–7).
12. `features/contributions/components/contribution-range-total.tsx` (create) — `ContributionRangeTotal({ week }: { week: Today })`: one hook call, the `<p>` of Spec → Design, `aria-busy` on the total span, no `role`/`aria-live`, `null` when no range (1–3, 5, 6).
13. `features/contributions/components/contribution-range-total-gate.tsx` (create) — `async ContributionRangeTotalGate({ locale }: { locale: Locale }): Promise<ReactElement | null>`: `requireTodayWeek(locale)`, `null` → `null`; as `contribution-filter-gate.tsx` (1).
14. `features/contributions/index.ts` (modify) — export the gate (1).
15. `features/contributions/server.ts` (modify) — export `dateRangeOrderResponse` (3).
16. `app/api/contributions/total/route.ts` (create) — `GET(request: NextRequest): Promise<Response>` per Spec → BFF and data; `catch` → `unexpectedFailure`; no `withSameOrigin` (2, 3, 5).
17. `app/api/contributions/route.ts` (modify) — list `GET`: inline `400` body → `dateRangeOrderResponse()`; behavior unchanged (3).
18. `app/[locale]/(protected)/contributions/(list)/layout.tsx` (modify) — `<Suspense fallback={null}><ContributionRangeTotalGate locale={locale} /></Suspense>` between `{children}` and the list `<Suspense>`; fix the doc comment "reads no data" (1).

## Impact

- List `GET`: only the helper call changes; `route.spec.ts` and `route.int-spec.ts` keep their
  expectations (same `400` body). No test is marked `update`; no existing test needs new setup.
- Add already invalidates `CONTRIBUTIONS_QUERY_KEY` (`use-contribution-form.ts`); the total key lies
  under it, outside `'list'`: nothing changes there (AC-4).
- `layout.spec.tsx` order tests (header → page → list) hold; cases are added, none edited.
- `server-entries.spec.ts`: #7 imports no client code. `intl-scan.spec.ts`: the new `Intl` call is
  in `features/i18n`.
- The gate has its own `fallback={null}`: a slow week read never delays the rows.
- Promote at acceptance (Spec → Open points): pattern 04 "invalidates the list prefix" → the
  feature prefix; the module-map `contributions` row (range and total). Not edited here.

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                                                                                                        |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | React Compiler | no `useMemo`/`useCallback`; values derived in render (#11)                                                                                                 |
| 4   | URL filters    | URL parsed by the Zod schema into the key, no state copy; `enabled` false on a reversed pair; BFF `400` before NestJS (#8, #10, #11, #16)                  |
| 6   | Suspense       | async gate in its own `<Suspense fallback={null}>`, no `loading.tsx` (#13, #18)                                                                            |
| 7   | BFF errors     | `GET` returns `bffErrorResponse`, never `sessionFailureResponse`; client leaves by `useSessionClearRedirect` (#9, #11, #16)                                |
| 8   | File roles     | UI renders only; query and formatting in the hook; `fetch` in `requests/`, helpers in `utils/`; the route imports `features/contributions/server` (#5–#16) |
| 9   | Styles         | the line's classes occur once (`grep items-baseline src`: none) so stay inline in #12; `numeric` exists; dim is a token swap; no `style={{}}`              |
| 10  | Localization   | keys in both files; named style in `features/i18n`, no `Intl` outside it; `{date}` via `formatMessage` (#1–#3, #11)                                        |
| 11  | BFF session    | `GET`: no `withSameOrigin`, no cookie write (#16)                                                                                                          |
| 12  | Tests          | `server-only` alias, `vi.stubGlobal('fetch')`, route spec `@vitest-environment node` (matrix)                                                              |

## Migration

None. `GetContributionTotalData` and `ContributionTotalResponseDto` exist in `packages/api-client`;
nothing to regenerate.

## Decisions

- **D1 — a failed read is data; only a session end is an error.** `queryFn` returns the
  `ContributionTotalOutcome` as data for `total` and `failed`, and throws a plain `Error` for
  `session_ended` only. Why: TanStack Query 5.107 resets `status` to `pending` and clears the error
  when a query with no data refetches (`query-core` `fetchState`), so a thrown failure would show
  nothing during a refetch; the spec (AC-5, UI states 1) needs "Total unavailable" to stay, and
  `placeholderData` carries data across a key change. The spec's error class with `kind: 'failed'`
  is therefore not built. `staleTime` stays 0, so a remount re-reads. UI states become:
  1. `data.kind === 'failed'`, also while fetching → "Total unavailable".
  2. no data (first read, or a `session_ended` error with none) → nothing.
  3. `total` with `isFetching || isPlaceholderData` → dimmed, `aria-busy`; nothing if `count` 0.
  4. `total`, idle → "Total: …"; nothing if `count` 0.

  A `session_ended` error with data (spec-review F1) falls to 3 or 4: old total, not busy, no
  "unavailable"; covered by a test.

- **D2 — `keepPreviousData`** is set in the hook, not in the options util (as the list's options).
  `retry: false` is the provider default (D-03-42).
- **D3 — `Today`** is imported type-only from `@/lib/api/get-today` into client files, as
  `contribution-filter-bar.tsx` does.
- **D4 — `200` shape checked in both** `lib/api` and `requests/`, as the list is (Spec → Open
  points). The echoed `from`/`to` are not read.
- **D5 — no new library.** Next.js docs relied on, under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`:
  `03-file-conventions/layout.md` (Query params: layouts do not rerender, read the URL in a Client
  Component), `03-file-conventions/route.md` (`GET` handler), `04-functions/use-search-params.md`
  (Client Component under `<Suspense>`, which #18 provides).

## AC → test matrix

Spec AC → story AC (review F2): 1→1; 2→2; 3→2 (reversed pair); 4→3; 5, 6, 7→4. Format:
`AC (spec / story) | level | file` — cases.

- 7 / 4 | unit | `features/i18n/utils/format-date.spec.ts` (add) — the 5 vectors in `en` and `uk` (same month, cross-month, cross-year, same day, week), whitespace normalized.
- 7 / 4 | unit | `messages.spec.ts`, `intl-scan.spec.ts` (run only) — key parity; no `Intl` outside i18n.
- 1–3 / 1, 2 | unit | `features/contributions/utils/contribution-range.spec.ts` — none → week; Project/Goal only → week; `to` alone; `from` alone; both; `from` = `to`; reversed → `null`.
- 3 / 2 | unit | `utils/date-range-order-response.spec.ts` — 400; `validation_failed`; `date_range_order` on `from` and `to`.
- 4 / 3 | unit | `utils/contribution-total-query.spec.ts` — key under `CONTRIBUTIONS_QUERY_KEY`, not under `'list'`, holds the filters; `enabled` false for reversed; `total` and `failed` returned as data; `session_ended` throws.
- 2, 5 / 2, 4 | unit | `requests/get-contribution-total.spec.ts` — query string of present filters only; `200` → total; string total / null body → failed; `401` + handler true → `session_ended`, false → failed; `500`; fetch throws.
- 2, 5 / 2, 4 | unit | `lib/api/get-contribution-total.spec.ts` — only the four keys, never `limit`; path; Bearer; no token; expected `401` codes; `400` fields; bad `200` → unexpected; timeout/throw.
- 2, 3, 5 / 2, 4 | route | `app/api/contributions/total/route.spec.ts` — parsed filters forwarded; malformed dropped; `limit`/`cursor`/`excludeId` ignored; reversed → 400, adapter not called; `no-store`; `401 session_*`, `500` mapped; adapter throw → unexpected.
- 3 / 2 | route | `app/api/contributions/route.spec.ts` (run only) — list reversed `400` unchanged after #17.
- 1, 2 / 1, 2 | component | `features/contributions/components/contribution-range-total.spec.tsx` (real `QueryClient`, `fetch` stub, `I18nProvider`, `useSearchParams` mock; follow `use-contribution-list.spec.tsx`) — "This week · …" with a total above the loaded rows' sum (`en`, `uk`); Project/Goal only keeps "This week"; `to` alone; `from` alone; both; `count` 0 → range only; request carries exactly the parsed filters.
- 3 / 2 | same file — reversed URL → no line, zero `fetch`; a pick not applied keeps the last line.
- 4 / 3 | same file — `invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY })` refetches and shows the new total.
- 5 / 4 | same file — `500`, network error, unreadable `200` → range + "Total unavailable" / "Загальний час недоступний", no toast, no button or link; refetch after error keeps it; failed refetch after a total → unavailable; `401 session_expired` → redirect, no "unavailable"; `session_ended` refetch with data keeps the old total, not busy (F1).
- 6 / 4 | same file — first read → range only; in flight with a shown total → dimmed class + `aria-busy="true"`; idle → no `aria-busy`; filter change keeps the previous total busy; no `role="status"`/`aria-live`.
- 1 / 1 | component | `components/contribution-range-total-gate.spec.tsx` — week `null` → nothing; week → `ContributionRangeTotal` with `week`.
- 1 / 1 | layout | `app/[locale]/(protected)/contributions/(list)/layout.spec.tsx` (add case) — gate with `locale` in `Suspense fallback={null}` after the page child, before the list boundary, `en` and `uk`.
- 1–6 / 1–4 | manual | recorded in `tests.md` — `/contributions` at 320 px in `en` and `uk`, Default and Only To (`?goalId=…&to=…`): line wraps, no horizontal scroll; filter change keeps the previous total dimmed; api stopped → range + "Total unavailable". Evidence: screenshots.

## Checks

Beyond `pnpm lint`, `typecheck`, `test`, `build` of `@archipelago/web` (after `pnpm --filter @archipelago/web prisma:generate`):

- `pnpm --filter @archipelago/web test:int` (list `route.int-spec.ts` after #17; needs `pnpm db:up`).
- `pnpm format:check`.
