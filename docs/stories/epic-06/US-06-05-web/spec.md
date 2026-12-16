---
artifact_type: specification
story: US-06-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T18:18:10Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T18:17:27Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-05-web — Show Expected Attention while planning

## Summary

The reusable `PlanForm` (feature `focus`) gains an Expected column. For the draft's Goals in row
order it reads `GET /api/v1/focus/expected-attention` (US-06-05-api) through a new same-origin BFF
`GET` and shows each api percentage beside the Planned field. It reads again whenever the
selection or the order changes. The web never computes Expected (D-06-07), never writes it into a
field (WF-AC-34), and a failed read only shows "—" (BR-023 advisory).

## Acceptance criteria

- **AC-1** Given 1–5 rows in the plan form, then the form reads Expected with the rows' Goal IDs
  in row order. Each row shows its api `expectedAttention` through `formatPercent`: in the
  Expected column from `sm`, and on a muted "Expected: 50%" line under the Goal name below `sm`.
  The values are the api's integers, never recomputed, rounded or summed by the web. With 0 rows
  there is no read. _(WF-AC-33, FR-031, BR-023, Glossary Expected
  Attention, epic §3, §4.5, §7 state 02, D-06-07, D-06-15, ADR-020; R1, R2, R6)_
- **AC-2** Given the selection or the order of the IDs changes (a Goal added or removed, or the
  same IDs in another order), then Expected is read again for the new ordered list. Until that
  answer arrives, no row shows a number of another selection or order. Returning to an earlier
  selection reads again and never shows a cached answer. An answer whose `goalId`s are not the
  requested ones in order is treated as failed. Typing a Planned value and a refused-row mark
  (US-06-04-web) do not read again. The order is proven at hook level; the move controls are
  US-06-06-web. _(WF-AC-33, D-06-07, D41; C1, C2; R3)_
- **AC-3** Given any rows, with values or empty, then Expected never fills or changes a Planned
  field or the confirm body: the fields keep what the user typed before and after the answer
  arrives, and the form has no control that copies Expected. _(WF-AC-34, BR-023, Glossary, epic §4.5, decision 10;
  R9)_
- **AC-4** Given the read is in flight, then each row's Expected (cell and line) shows a muted
  "—" with the accessible text "Expected: not available", and the cell carries
  `aria-busy="true"`. _(BR-023; C4)_
- **AC-5** Given the read fails (network error, timeout, `5xx`, `400`, `401` of any code, `403`,
  `404`, or an unreadable `200`), then each row shows the same "—" without `aria-busy`. No toast,
  error line, Retry or session redirect appears. The form stays usable, and Confirm is neither
  blocked nor delayed by the read. _(BR-023 advisory, FR-049; C3; R8)_
- **AC-6** Given at least one row, then the hint line "Expected is a recommendation…" shows under
  the status line, also while loading and after a failure; with no row it is absent. There is no
  live region for Expected. _(epic WF-01 step 3; C5, C6; R7)_
- **AC-7** BFF `GET /api/focus/expected-attention?goalId=…`: 1–5 `goalId` values are forwarded in
  order as repeated `goalId` parameters, and every other key is ignored. 0 or more than 5 values
  answer `400 { code: 'validation_failed' }` without calling NestJS. A `200` answers
  `{ items: [{ goalId, expectedAttention }] }` with `Cache-Control: no-store`. Every failure
  answers `bffErrorResponse`: `session_*` included, never `sessionFailureResponse`, never
  `endSession` or a cookie. _(D-06-15, ADR-008, ADR-010, pattern §7, §11)_

## Out of scope

- BR-023 formula, largest remainder, ties; epic decisions 25, 31; WF-AC-33: Computed by the api (US-06-05-api AC-1, AC-2); the web shows the answer (D-06-07)
- FR-031 second AC, epic §9 "priority changed": Api read uses current priorities (US-06-05-api AC-3); the web shows them on its next read
- BR-020 / D41 / epic §3 order, §4.1 reorder: The move controls are US-06-06-web; here only the read keyed on the order (C1)
- README Plan form: below `sm` the row stacks (handle, Goal, Remove, field): The row layout and the drag handle belong to US-06-06-web; only the Expected line is added under the Goal here
- README Confirmed view: no Expected column; mockup `08-plan-confirmed.html`: `PlanTable` is unchanged (R5)
- D-01-09 onboarding reuse; mockup `ui-17-set-weekly-focus.html`: no onboarding step renders
  `PlanForm` yet; a later reuse gets Expected with the form, no change needed here
- FR-050 (leave guard), FR-051 (Enter), NFR-005 keyboard: Expected is not a field and not focusable; the form's guard and Enter rule are unchanged
- FR-049 toasts, README Messages: A background read is not an action: no toast (AC-5)
- ADR-016 §6: A `GET`; no repeat of its own (`retry: false`, D-03-42)
- ADR-019: Not a list. TanStack Query fits a client read keyed on client state, like the day total (US-04-10-web)
- NFR-006, NFR-007, README Mobile: Met by AC-1's breakpoint split; muted text uses tokens; no new color
- BR-032: Met by the new `en` / `uk` keys; the number is formatted, not translated

## Design — web

### Route

No new page. The new BFF Route Handler is `app/api/focus/expected-attention/route.ts`, `GET` only
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`:
`request.nextUrl.searchParams`). It has no `withSameOrigin`, because a read changes no state
(§11).

### Components and files (`features/focus`, §8)

- `constants.ts` (change): `EXPECTED_ATTENTION_QUERY_KEY = ['focus', 'expected-attention'] as const`
- `types.ts` (change): `ExpectedAttentionOutcome = { kind: 'expected'; items: ExpectedAttentionItem[] } | { kind: 'failed' }` (type imported from `@/lib/api/get-expected-attention`, as `EligibleGoal`); `ExpectedCell = { kind: 'loading' } | { kind: 'unavailable' } | { kind: 'value'; percent: number }`. `PlanRow` is unchanged (AC-3)
- `requests/get-expected-attention.ts` (new): `getExpectedAttention(goalIds: string[]): Promise<ExpectedAttentionOutcome>`: one `fetch` with repeated `goalId`. `200` is shape-checked and its `goalId`s must equal the request's in order (case-insensitive), else `failed`; any other status or a throw → `failed`. Never rejects, never redirects
- `utils/expected-attention-query.ts` (new): `expectedAttentionQueryOptions(goalIds)`: key `[...EXPECTED_ATTENTION_QUERY_KEY, goalIds]`, `enabled: goalIds.length > 0`, `staleTime: 0`, `gcTime: 0`, no `placeholderData`, `queryFn` → the request
- `utils/parse-expected-attention-query.ts` (new): `parseExpectedAttentionQuery(params: URLSearchParams)` → `{ ok: true; goalIds } | { ok: false; error: BffError }`: `getAll('goalId')`, 1–`MAX_PLAN_GOALS` values, else `validation_failed` without fields; reads `getAll` directly, not `searchParamsRecord` (a lone value would become a string)
- `server.ts` (change): also exports `parseExpectedAttentionQuery`
- `hooks/use-expected-attention.ts` (new): `useExpectedAttention(goalIds: string[]): (goalId: string) => ExpectedCell`: `useQuery(expectedAttentionQueryOptions(goalIds))`. `isFetching` → `loading`, whatever `data` holds (a first read, a stale key re-read on mount, a reconnect refetch: AC-2, AC-4); else `failed`, an error or a missing item → `unavailable`; else the item's value
- `hooks/use-plan-form.ts` (change): calls `useExpectedAttention(rows.map((row) => row.goalId))` and returns `expectedOf`; nothing else changes
- `components/week-tab-gate/plan-form.tsx` (change): Expected `th scope="col"` between Goal and Planned; passes `expected={expectedOf(row.goalId)}`; the Expected hint after `PlanStatusLine` when `rows.length > 0`
- `components/week-tab-gate/plan-form-row.tsx` (change): prop `expected: ExpectedCell`; the Expected `td` and the below-`sm` line; no hook added
- `components/week-tab-gate/plan-form-hint.tsx` (change): optional `icon` prop (a lucide icon, default `Info`); the Expected hint passes `Lightbulb`, as in the mockup
- `lib/api/get-expected-attention.ts` (new, `server-only`): `getExpectedAttention(goalIds: string[]): Promise<Result<ExpectedAttentionItem[]>>`; type `ExpectedAttentionItem = { goalId: string; expectedAttention: number }`
- `app/api/focus/expected-attention/route.ts` (new): `GET(request: NextRequest)`: parse → adapter → `Response.json({ items }, no-store)` or `bffErrorResponse`; a throw → `bffErrorResponse(unexpectedFailure)`

Reused: `formatPercent`, `formatMessage`, `.data-table-figures`, `.numeric`, `.hint-line`,
`QUERY_DEFAULTS` (`retry: false`), the `lib/api` helpers named under BFF and data.

### Form

The Zod schema and the confirm body are unchanged. Expected is display only: it is not a field,
not registered, and not part of `PlanRow` or `ConfirmPlanBody`. Confirm's `isBlocked` stays
`planAllocationOf(rows)` alone (AC-5).

### UI states (per row, cell and line)

| State       | Column cell (`sm` and up)                                                          | Line under the Goal (below `sm`)                                                          |
| ----------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| loading     | `aria-busy="true"`; `<span aria-hidden>—</span>` + `sr-only` `expectedUnavailable` | the visible `expectedLine` with `—`, all `aria-hidden`, + `sr-only` `expectedUnavailable` |
| value       | `formatPercent(locale, percent)`                                                   | `formatMessage(expectedLine, { percent: formatPercent(locale, percent) })`                |
| unavailable | as loading, without `aria-busy`                                                    | as loading                                                                                |
| refused row | the same as other rows: the api counts it (R4)                                     | the same; the line sits above the refused-goal warning                                    |
| no rows     | no table, no read, no hint                                                         | —                                                                                         |

### Design

- Mockup `01-plan-draft.html`, states `draft`, `max`, `full`, `field-error` (markup:
  `weekly-focus.js` → `planForm`). Column header: `th scope="col"`,
  `hidden w-28 px-2 text-left sm:table-cell sm:px-4`. Cell:
  `hidden px-2 py-3 sm:table-cell sm:px-4`, text `numeric text-muted-foreground`. The line is
  `<p className="data-table-figures mt-0.5 sm:hidden">`, right after the Project
  `data-table-meta`.
- Hint: `PlanFormHint` with the `Lightbulb` icon, `expectedHint` text, placed after
  `PlanStatusLine` and before `.form-actions`.
- README Plan form (an Expected column), Confirmed view (none, unchanged), Tables (`th`
  headers, `hidden sm:table-cell` keeps the table display), Mobile (the hidden column becomes a
  muted line). No new token or class.

### Strings (`focus.plan.form`)

| Key                   | en                                                                                                               | uk                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `expected`            | Expected                                                                                                         | Очікувана                                                                                                    |
| `expectedLine`        | Expected: {percent}                                                                                              | Очікувана: {percent}                                                                                         |
| `expectedUnavailable` | Expected: not available                                                                                          | Очікувана: недоступна                                                                                        |
| `expectedHint`        | Expected is a recommendation from the priorities of the goals and their projects. It never changes your numbers. | Очікувана увага — це рекомендація за пріоритетами цілей та їхніх проєктів. Вона ніколи не змінює ваші числа. |

### BFF and data

- Browser → BFF: `GET /api/focus/expected-attention?goalId=<a>&goalId=<b>` (row order, `URLSearchParams.append`)
- BFF input: `parseExpectedAttentionQuery`: 0 or > 5 values → `400 { code: 'validation_failed' }`, NestJS not called; repeats and UUID shape are left to the api (D-06-15)
- Adapter: `GET ${API_BASE_URL}/api/v1/focus/expected-attention` (path `satisfies GetExpectedAttentionData['url']`), repeated `goalId` in order, `Bearer` from `getLiveAccessToken()`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, no `X-Client-Ip`
- `200`: body checked against `ExpectedAttentionResponseDto`: `items` an array, each `goalId` a string and `expectedAttention` an integer; else `unexpectedFailure`; returns the items only
- Failures (`apiFailure`): expected `[401, 'session_invalid']`, `[401, 'session_expired']`, `[403, 'forbidden']`, `[404, 'goal_not_found']`; `fields: ['goalId']` for `400 validation_failed`; anything else → `500 unexpected`; `absent` / `ended` token → `session_missing` / `session_expired`
- BFF → browser: `200 { items }` + `Cache-Control: no-store`; a failure → `bffErrorResponse(result)`, status and `{ code, fieldErrors? }`
- Client: every non-`200` → `failed` → "—" (AC-5); `401` never redirects (C3, the day-total exception of §7); no invalidation, no mutation
- Session effects: none: no `endSession`, no cookie; an ended session is handled by the next Confirm (US-06-02-web)

### Accessibility

- Expected is read with its column header from `sm`, and below `sm` in the row header line
  ("Expected: 50%"). Only one of the two is rendered visibly at each width (`hidden` /
  `sm:hidden`).
- No focusable element is added, so the Tab order is unchanged. There is no live region (C5); the
  Total stays the polite status.
- "—" is never the only information: its `sr-only` text names the state (NFR-005, not color
  alone). `aria-busy` is set only while loading.
- At 320 px the added text is one short muted line inside the Goal cell; no horizontal scroll
  (NFR-006).

## Tests (for planning)

ADR-001 Decision 2. Paths under `apps/web/src`, feature files under `features/focus/`. In jsdom the cell and the
line both render, so a component spec finds two texts per row.

- `lib/api/get-expected-attention.spec.ts` (unit): URL with repeated `goalId` in order, `Bearer`, `no-store`, timeout; `200` items; bad `200` shapes → unexpected; each expected failure; `400` with `goalId` field errors; abort → unexpected; `absent` / `ended` token, no fetch (AC-7)
- `app/api/focus/expected-attention/route.spec.ts` (unit): 0 and 6 values → `400` and the adapter not called; other keys ignored; order kept; `200` + `no-store`; `401 session_invalid` → `bffErrorResponse`, `endSession` not called; throw → `500 unexpected` (AC-7)
- `utils/parse-expected-attention-query.spec.ts` (unit): 1 and 5 pass in order; 0 and 6 fail (AC-7)
- `requests/get-expected-attention.spec.ts` (unit): query built in order; `200` → items; mismatched or reordered `goalId`s, a missing item, a non-integer → `failed`; `401`, `500`, a throw → `failed`; never rejects (AC-2, AC-5)
- `hooks/use-expected-attention.spec.tsx` (hook: `renderHook`, a test `QueryClient` with `QUERY_DEFAULTS`): `[]` → no fetch; loading then values; rerender `['b','a']` → loading then new values, no old number between; `[a,b]` → `[a]` → `[a,b]` at once (old key still cached) is `loading` on the first render and reads again, never the cached numbers; the same after the old key is gone; a refetch of the current key that has values (`client.refetchQueries`, as a reconnect does) → `loading`, not the old numbers, until it settles; failure → `unavailable`, one fetch (no retry), no redirect (AC-1, AC-2, AC-4, AC-5)
- `hooks/use-plan-form.spec.tsx` (extend, hook): typing a Planned value and a refusal do not read again; the read's IDs follow `rows` (AC-2)
- `components/week-tab-gate/plan-form.spec.tsx` (extend, component): the column header and the values per row (`en`, `uk`); the line text; "—" with `Expected: not available` and `aria-busy` while loading; failure → "—" without `aria-busy`, no toast, Confirm posts; Confirm posts its body at once while the Expected `GET` is still pending (a stub that never answers) (AC-5); the `expectedHint` text with rows showing values, while the `GET` is pending, and after it failed, and absent with no row (AC-6); no Expected text (`Expected: not available`, a value line, the column values) inside an `[aria-live]`, `role="status"` or `role="alert"` element, in the loading, value and failed states (AC-6); a row with an invalid Planned value still shows its Expected; Planned fields stay empty or typed after values arrive, and the confirm body has no Expected (AC-1, AC-3–AC-6)
- `features/i18n/utils/messages.spec.ts` (existing): parity: the four keys in both files

## Open points

- **Existing specs this story breaks.** `components/week-tab-gate/plan-form.spec.tsx`,
  `components/week-tab-gate/weekly-plan-create.spec.tsx` and `hooks/use-plan-form.spec.tsx` stub
  the global `fetch` and assert its total calls (`not.toHaveBeenCalled`,
  `toHaveBeenCalledTimes`), or read the confirm request from `fetchMock.mock.calls[0]`. With rows
  present, the Expected `GET` now also calls `fetch`. The plan scopes these assertions to the
  confirm request. Either the stub answers by URL and the assertions filter calls to
  `/api/focus/plans/`, or those specs `vi.mock` `requests/get-expected-attention`. Their expected
  confirm calls, bodies and outcomes stay as they are: this is a setup change, not a loosened
  expectation, and the plan lists it under Changes.
- `gcTime: 0` only keeps memory small; AC-2 and AC-4 do not rest on it, since the cell follows
  `isFetching` and `staleTime: 0` re-reads a cached key on mount. `refetchOnWindowFocus` is
  already off (`QUERY_DEFAULTS`); a reconnect refetch stays on and shows "—" while it runs.
- Owner choices left from SPEC_REVIEW v1 (non-blocking): F3, the mockup cell's `pt-5` (number
  aligned with the Planned input) versus the row padding used here; F4, the loading state reads
  "Expected: not available" (C4 literal) versus a separate loading key.

## Feedback addressed

- **F1** (SPEC_REVIEW v1): `useExpectedAttention` now maps `isFetching` to `loading` whatever
  `data` holds; the hook spec adds a re-add while the old key is cached and a refetch of the
  current key with values. The `gcTime` open point no longer carries AC-2.
- **F2**: the `plan-form.spec.tsx` bullet names the hint cases (values, pending, failed, no
  row), Confirm posting while the `GET` is pending, and no Expected text in a live region.
- **F3, F4** (non-blocking): unchanged, listed under Open points for the owner.
- Pattern candidate at acceptance: a background hint read in a form never redirects (§7 names
  the day total); generalize it there.
