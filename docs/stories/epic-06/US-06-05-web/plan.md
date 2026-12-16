---
artifact_type: implementation_plan
story: US-06-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T18:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-05-web — Plan

## Approach

Follow the day-total precedent (`contributionDayTotalQueryOptions`, `requests/get-contribution-total.ts`,
`app/api/contributions/total/route.ts`, `lib/api/get-contribution-total.ts`) for a background read
whose failure is a value. A server adapter calls `GET /api/v1/focus/expected-attention`; a no-`withSameOrigin`
BFF `GET` forwards it; a browser request returns `ExpectedAttentionOutcome`; one query keyed on the
ordered Goal IDs (`staleTime: 0`, `gcTime: 0`) feeds `useExpectedAttention`, which maps the query state to an
`ExpectedCell`. `usePlanForm` calls that hook with `rows.map(goalId)` and returns `expectedOf`; `PlanForm` and
`PlanFormRow` only render it. `PlanRow`, the Zod schema and the confirm body do not change, so Expected cannot
reach a field (AC-3) and Confirm's `isBlocked` stays `planAllocationOf(rows)` (AC-5). This is the smallest
change: no new store, no new class, no new dependency.

## Changes

Order: types, constants → utils → requests → hook → components → BFF.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `features/i18n/messages/en.json` (modify) | `focus.plan.form`: `expected`, `expectedLine`, `expectedUnavailable`, `expectedHint` (spec → Strings) | 1, 4, 5, 6 |
| 2 | `features/i18n/messages/uk.json` (modify) | the same four keys in `uk` (spec → Strings); parity spec already exists | 1, 4, 5, 6 |
| 3 | `features/focus/constants.ts` (modify) | `EXPECTED_ATTENTION_QUERY_KEY = ['focus', 'expected-attention'] as const` | 2 |
| 4 | `features/focus/types.ts` (modify) | `ExpectedAttentionOutcome` and `ExpectedCell` (spec → Components); `import type { ExpectedAttentionItem } from '@/lib/api/get-expected-attention'` like `EligibleGoal`. `PlanRow`, `PlanFormProps` unchanged | 1–5 |
| 5 | `lib/api/get-expected-attention.ts` (create, `import 'server-only'`) | `getExpectedAttention(goalIds: string[]): Promise<Result<ExpectedAttentionItem[]>>`; `type ExpectedAttentionItem = { goalId: string; expectedAttention: number }`. Copy the shape of `get-contribution-total.ts`: `PATH satisfies GetExpectedAttentionData['url']`, repeated `goalId`, `Bearer`, `no-store`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure` with the four expected pairs and `fields: ['goalId']`, body shape check else `unexpectedFailure`. Starts with `import 'server-only'` (checked by `server-only.spec.ts`) | 7 |
| 6 | `features/focus/utils/parse-expected-attention-query.ts` (create) | `parseExpectedAttentionQuery(params: URLSearchParams): { ok: true; goalIds: string[] } \| { ok: false; error: BffError }`: `getAll('goalId')`, 1..`MAX_PLAN_GOALS`, else `validation_failed` with no `fields`. Same error construction as `parse-confirm-plan-body.ts` (read it and reuse its helper/shape) | 7 |
| 7 | `features/focus/server.ts` (modify) | also `export { parseExpectedAttentionQuery }` | 7 |
| 8 | `app/api/focus/expected-attention/route.ts` (create) | `GET(request: NextRequest): Promise<Response>`: parse → `getExpectedAttention` → `Response.json({ items }, { headers: { 'Cache-Control': 'no-store' } })` or `bffErrorResponse(result)`; a throw → `bffErrorResponse(unexpectedFailure)`. No `withSameOrigin`, no `sessionFailureResponse`, no `endSession` | 7 |
| 9 | `features/focus/requests/get-expected-attention.ts` (create) | `getExpectedAttention(goalIds: string[]): Promise<ExpectedAttentionOutcome>`: one `fetch('/api/focus/expected-attention?…')` with `URLSearchParams.append('goalId', id)` in order. A `200` is shape-checked (items array, string `goalId`, integer `expectedAttention`) and its `goalId`s must equal the request's in order, compared lower-cased; anything else, a non-`200` or a throw is `{ kind: 'failed' }`. Never rejects, never redirects, no `redirectIfEnded` | 1, 2, 5 |
| 10 | `features/focus/utils/expected-attention-query.ts` (create) | `expectedAttentionQueryOptions(goalIds: string[])`: key `[...EXPECTED_ATTENTION_QUERY_KEY, goalIds]`, `enabled: goalIds.length > 0`, `staleTime: 0`, `gcTime: 0`, no `placeholderData`, `queryFn: () => getExpectedAttention(goalIds)`. Doc comment says why it never caches (Q2, D-06-07) | 1, 2 |
| 11 | `features/focus/hooks/use-expected-attention.ts` (create) | `useExpectedAttention(goalIds: string[]): (goalId: string) => ExpectedCell`: `useQuery(expectedAttentionQueryOptions(goalIds))`; `isFetching` → `{ kind: 'loading' }` whatever `data` holds; else `data?.kind !== 'expected'` or no item for the Goal → `unavailable`; else `{ kind: 'value', percent }`. With `goalIds: []` the query is disabled (not fetching): every Goal is `unavailable` and none is rendered | 1, 2, 4, 5 |
| 12 | `features/focus/hooks/use-plan-form.ts` (modify) | `const expectedOf = useExpectedAttention(rows.map((row) => row.goalId))`; add `expectedOf` to the returned object. Nothing else changes (typing and refusal alter no ID, so no read; `rows.map` is a fresh array each render, equal by the structural query key) | 2, 3 |
| 13 | `components/week-tab-gate/plan-form-hint.tsx` (modify) | optional prop `icon?: LucideIcon` (default `Info`); `PlanFormHintProps = { children: ReactNode; icon?: LucideIcon }` | 6 |
| 14 | `components/week-tab-gate/plan-form-row.tsx` (modify) | prop `expected: ExpectedCell`; Expected `td` between Goal and Planned (spec → Design: `hidden px-2 py-3 sm:table-cell sm:px-4`, `numeric text-muted-foreground`, `aria-busy` while loading) and the below-`sm` `<p className="data-table-figures mt-0.5 sm:hidden">` after the Project `data-table-meta`; `—` is `aria-hidden` with `sr-only` `expectedUnavailable`; value via `formatPercent(locale, percent)` and `formatMessage(text.expectedLine, …)`. The rendering of the two views per state is the spec's UI-states table | 1, 4, 5 |
| 15 | `components/week-tab-gate/plan-form.tsx` (modify) | destructure `expectedOf` from `usePlanForm`; `th scope="col"` `hidden w-28 px-2 text-left sm:table-cell sm:px-4` with `text.expected` between Goal and Planned; pass `expected={expectedOf(row.goalId)}`; after `PlanStatusLine`, `rows.length > 0 ? <PlanFormHint icon={Lightbulb}>{text.expectedHint}</PlanFormHint> : null`. No live region | 1, 4, 5, 6 |

`PlanTable`, `PlanRow`, `confirmPlanBodySchema`, `usePlanForm`'s confirm path and `QUERY_DEFAULTS` are not touched.
Nothing is regenerated (`GetExpectedAttentionData`, `ExpectedAttentionResponseDto` exist in `packages/api-client`).

## Impact

- `plan-form.spec.tsx`, `weekly-plan-create.spec.tsx`, `use-plan-form.spec.tsx` (the three `update` rows) stub the global `fetch` and
  assert its total calls (`toHaveBeenCalledTimes(1)`, `not.toHaveBeenCalled`, `mock.calls[0]`), which the Expected
  `GET` would now break. Setup change, no expectation change: each of the three `vi.mock`s
  `../../requests/get-expected-attention` (`../requests/…` in the hook spec) with a `vi.fn` that by default returns
  `{ kind: 'failed' }`, so `fetchMock` still sees only the confirm request. The new Expected cases in
  `plan-form.spec.tsx` and `use-plan-form.spec.tsx` set that mock per test. TEST_FIRST makes these setup edits; no expectation changes.
- Behavior that must not change: the confirm body and call count, Add/Remove focus handling, the status line,
  the Total live status, Tab order (no focusable element added), Enter and leave-guard handling.
- `server-entries.spec.ts` stays green: `server.ts` re-exports a pure util that imports a type only from `lib/api`.
- Spec Open points F3 (`pt-5` alignment) and F4 (loading text) are owner choices: the plan builds the spec as written.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| §1 | React Compiler | No `useMemo`/`useCallback`; the hook returns a plain function; no effect added: 11, 12 |
| §7 | BFF errors | Route answers `bffErrorResponse`, never `sessionFailureResponse` or `endSession`; the browser maps every non-`200` to `failed`, `401` never redirects (day-total exception): 5, 8, 9 |
| §8 | File roles | types/constants → utils (pure) → requests (one `fetch`, never rejects) → hook (the only `useQuery`) → components render only, no new hook in `plan-form-row`; `server.ts` re-exports pure util: 3, 4, 6–15 |
| §9 | Styles | Reuses `data-table-figures`, `numeric`, `hint-line`, `data-table-meta`; no new class set, no new token: 14, 15 |
| §9a | Interactive elements | Nothing focusable added; Expected is text: 14, 15 |
| §10 | Localization | `en` + `uk` keys; the number goes through `formatPercent`, the sentence through `formatMessage`; nothing hard-coded: 1, 2, 14, 15 |
| §10a | Form primitives | The form's fields and Enter/leave handling are not touched; Expected is not a field: 12, 15 |
| §11 | BFF session | A read `GET`: no `withSameOrigin`, `Cache-Control: no-store`, token from `getLiveAccessToken()`: 5, 8 |
| §12 | Tests | Vitest; `renderHook` with a test `QueryClient`; route and adapter unit specs; `server-only` alias is existing: matrix |

## Migration

None: no Prisma, no `bff` schema, no dependency (`Lightbulb` exists in the installed `lucide-react`).

## Decisions

- **TanStack Query for the read** over `useEffect` + state: it is already the client-read mechanism
  (day total, US-04-10-web), keys on the ordered IDs and gives `isFetching`; `ADR-019` does not apply (not a list).
- **`staleTime: 0`, `gcTime: 0`, no `placeholderData`, and the cell follows `isFetching`**: AC-2 and AC-4 rest on
  the `isFetching` mapping (spec review F1), not on cache eviction. `retry: false` comes from `QUERY_DEFAULTS` (D-03-42).
- **Mock the request, not `fetch`, in the three existing specs**: the one setup change that keeps the confirm
  assertions unmodified. The request's own behavior has its unit spec.
- **No new Next.js API**: a Route Handler `GET` with `request.nextUrl.searchParams`, as `app/api/contributions/total/route.ts`
  and `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` describe.
- No library, ADR or convention is introduced. At acceptance the spec proposes generalizing the "background hint read never redirects" line of §7.

## AC → test matrix

Paths under `apps/web/src`. In jsdom the cell and the line both render: a component query finds two texts per row.

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| 1, 2, 5 | unit | `features/focus/requests/get-expected-attention.spec.ts` | URL with repeated `goalId` in order; `200` → items; reordered / missing / extra `goalId`, uppercase echo accepted, non-integer, bad shape → `failed`; `401`, `403`, `404`, `500`, `400`, unreadable body, a throw → `failed`; never rejects |
| 7 | unit | `features/focus/utils/parse-expected-attention-query.spec.ts` | 1 value; 5 values in order; 0 → `validation_failed`; 6 → `validation_failed`; other keys ignored; a repeated value is kept |
| 1, 2, 4, 5 | hook | `features/focus/hooks/use-expected-attention.spec.tsx` | `[]` → no fetch; loading then values; `['b','a']` after `['a','b']` → loading then new values, never the old between; `[a,b]`→`[a]`→`[a,b]` with the old key cached: first render `loading`, read again; same after the old key is gone; `client.refetchQueries` of a key with values → `loading` until it settles; failure → `unavailable`, one fetch, no redirect; item missing → `unavailable` |
| 2, 3 | hook | `features/focus/hooks/use-plan-form.spec.tsx` (extend) | read IDs follow `rows` (add, remove); typing a Planned value and a refusal make no new read; `rows` order change (via `setRows` path covered at `useExpectedAttention`; here add/remove only) |
| 2 | hook | `update` `features/focus/hooks/use-plan-form.spec.tsx` | setup only: `vi.mock` of the request returning `failed`; no expectation changes |
| 1, 3, 4, 5, 6 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` (extend) | column header + values per row (`en`, `uk`); the below-`sm` line text; `—` with "Expected: not available" and `aria-busy` while loading; failure → `—` without `aria-busy`, no toast, Confirm posts; Confirm posts at once while the `GET` never answers; hint with values / pending / failed, absent with no row; no Expected text inside `[aria-live]`, `role="status"`, `role="alert"` in loading, value and failed; an invalid-Planned row still shows its Expected; Planned fields keep empty/typed values after the answer; confirm body has no Expected |
| 5 | component | `update` `plan-form.spec.tsx`, `weekly-plan-create.spec.tsx` | setup only: `vi.mock('../../requests/get-expected-attention')` default `failed`; all existing confirm assertions unchanged |
| 7 | unit | `lib/api/get-expected-attention.spec.ts` | URL with repeated `goalId` in order, `Bearer`, `no-store`, timeout signal; `200` items; bad `200` shapes → `unexpected`; `401 session_invalid`/`session_expired`, `403`, `404 goal_not_found` mapped; `400` with `goalId` field errors; abort → `unexpected`; `absent`/`ended` token → no fetch |
| 7 | unit | `app/api/focus/expected-attention/route.spec.ts` | 0 and 6 values → `400 validation_failed`, adapter not called; other keys ignored; order kept; `200` + `no-store`; `401 session_invalid` → `bffErrorResponse`, `endSession` and cookies untouched; adapter throw → `500 unexpected` |
| 1, 4–6 | unit | `features/i18n/utils/messages.spec.ts` (existing) | key parity of the four keys in `en` and `uk` (passes by Changes 1, 2) |
| 1, 6 | manual, deferred | at 320 px, `sm`, and `uk` | open the plan form in a browser at 320 px and 640 px: the Expected line shows under the Goal below `sm`, the column from `sm`, no horizontal scroll; evidence: screenshots, `en` and `uk`. Only next to the automated rows of AC-1, AC-6 (NFR-006) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` before typecheck.
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`; read lint warnings for changed files.
- `pnpm --filter @archipelago/web exec vitest run src/lib/auth/server-only.spec.ts src/features/server-entries.spec.ts src/features/i18n`
- `node scripts/pattern-check.mjs --gate`
- `pnpm format:check` over the changed files.
