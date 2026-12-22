---
artifact_type: implementation_report
story: US-06-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T18:38:06Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T18:36:44Z, from: REVIEW, key: implementation_issues }
---

# US-06-05-web — Implementation

Paths under `apps/web/src`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Expected `td` now composes `` `${CELL} hidden text-muted-foreground numeric sm:table-cell` ``; no copied set left |
| F2 | New flat part `week-tab-gate/expected-unavailable.tsx`; the line passes `formatMessage(text.expectedLine, { percent: '—' })`, the cell `'—'` |
| F3 | Non-blocking; kept as the reviewer advised (day-total precedent) |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `features/i18n/messages/en.json`, `uk.json` | `focus.plan.form`: `expected`, `expectedLine`, `expectedUnavailable`, `expectedHint` | 1, 4–6 |
| `features/focus/constants.ts` | `EXPECTED_ATTENTION_QUERY_KEY` | 2 |
| `features/focus/types.ts` | `ExpectedAttentionOutcome`, `ExpectedCell` (from TEST_FIRST, unchanged) | 1–5 |
| `lib/api/get-expected-attention.ts` | server adapter: repeated `goalId`, Bearer, `no-store`, timeout, four expected failures, body shape check | 7 |
| `features/focus/utils/parse-expected-attention-query.ts`, `server.ts` | 1–5 `goalId` in order, else `validation_failed`; re-exported | 7 |
| `app/api/focus/expected-attention/route.ts` | BFF `GET`: parse, adapter, `{ items }` + `no-store`, else `bffErrorResponse`; no session effect | 7 |
| `features/focus/requests/get-expected-attention.ts` | browser read; checks `goalId`s equal the request in order (case-insensitive); every failure is `failed` | 1, 2, 5 |
| `features/focus/utils/expected-attention-query.ts` | query options: key on ordered IDs, `staleTime`/`gcTime` 0, enabled with rows | 1, 2 |
| `features/focus/hooks/use-expected-attention.ts` | `isFetching` → `loading`; error or missing item → `unavailable`; else value | 1, 2, 4, 5 |
| `features/focus/hooks/use-plan-form.ts` | stub replaced by `useExpectedAttention(rows.map(goalId))`; returns `expectedOf` | 2, 3 |
| `components/week-tab-gate/plan-form-hint.tsx` | optional `icon` prop (default `Info`) | 6 |
| `components/week-tab-gate/plan-form-row.tsx` | `expected` prop; Expected `td` (`${CELL} …`, `aria-busy` while loading) and below-`sm` line | 1, 4, 5 |
| `components/week-tab-gate/expected-unavailable.tsx` | `ExpectedUnavailable({ visible })`: `aria-hidden` visible text + `sr-only` `expectedUnavailable`; used by the line and the cell | 4, 5 |
| `components/week-tab-gate/plan-form.tsx` | Expected `th`, `expected={expectedOf(...)}`, `Lightbulb` hint after the status line when rows exist | 1, 4–6 |

All five TEST_FIRST stubs are replaced.

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 654 files, 11963 passed, 0 failed |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |
| `pnpm exec prettier --check` (focus feature, adapter, route) | clean |

After the F1/F2 fix the same command: exit 0, 654 files, 11963 passed. Red run was 112 failed of 11963; all now pass. Lint shows 3 warnings, none in files of this story
(existing code).

## Test repairs

None.

## Notes for review

- Deferred manual check (320 px / 640 px, `en` and `uk`) stays in `tests.md`; not made here.
- Spec Open points F3 (`pt-5` alignment) and F4 (loading text) built as written.
- `lib/api/get-expected-attention.ts` and the browser request each shape-check the body; the two sit
  on different sides of the BFF boundary, so they are not shared.
