---
artifact_type: test_report
story: US-06-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T18:29:18Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-05-web — Tests

Paths under `apps/web/src`. ACs are the spec's (AC-1..AC-7). In jsdom the cell and the line both
render, so a row has two "Expected: not available" texts while loading or unavailable.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 7 | `lib/api/get-expected-attention.spec.ts` | URL, repeated `goalId` in order, Bearer, no-store, signal; absent/ended token no fetch; items only; 8 bad `200` shapes; 4 mapped failures; `400` `goalId` fields; other field, 500, abort → unexpected; no log | unit |
| 7 | `app/api/focus/expected-attention/route.spec.ts` | forwards in order, other keys ignored; 0 / 6 values → `400` no fetch; `200` + `no-store`; 401/403/404/400 pass-through, no `endSession` or cookie; `session_missing`; 500 / bad body / throw → `500 unexpected`; no log | unit |
| 7 | `features/focus/utils/parse-expected-attention-query.spec.ts` | 1 and 5 in order; repeat and odd shape kept; other keys ignored; 0, other keys only, 6 → `validation_failed` without fields | unit |
| 1, 2, 5 | `features/focus/requests/get-expected-attention.spec.ts` | URL in row order; `200` → items; reordered, missing, extra, other Goal, none → `failed`; uppercase echo accepted; 9 bad shapes, unreadable; 400/401x3/403/404/500 → `failed`, one call; network, timeout → `failed` | unit |
| 1, 2, 4, 5 | `features/focus/hooks/use-expected-attention.spec.tsx` | `[]` no read; loading then values; `['b','a']` loading, no old number; remove; `[a,b]`→`[a]`→`[a,b]` at once loading, 3 reads; same after cache removal; `refetchQueries` → loading; failed → unavailable, one read; throw; missing item | hook |
| 1, 2, 3 | `features/focus/hooks/use-plan-form.spec.tsx` | no read with no row; IDs follow add/remove, 3 reads; `expectedOf` loading → value; unavailable; typing and a refusal read no more, rows untouched | hook |
| 2 | `use-plan-form.spec.tsx` (`update`) | setup only: `vi.mock` of the request, default `failed`; no expectation changed | hook |
| 1 | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | header order Goal, Expected, Planned, Actions (en, uk); values in cell and line per row, read in row order (en, uk); invalid Planned row still shows Expected | component |
| 2 | same | adding a Goal reads again, row 1 shows no old number, waits then new numbers; removing reads again | component |
| 3 | same | fields keep typed / empty text after values arrive; no Expected-named button; confirm body has no Expected | component |
| 4 | same | loading: busy `td`, `—`, accessible text in cell and line (en, uk) | component |
| 5 | same | failed: no `aria-busy`, `—`, no toast, alert or Retry (en, uk); Confirm posts after failure; Confirm posts at once while the read never answers | component |
| 6 | same | hint with a row while loading, absent with no row (en, uk); hint beside values; hint after failure; no Expected text in `[aria-live]`, `status`, `alert` while loading, with values, after failure | component |
| 5 | same file `update`; `weekly-plan-create.spec.tsx` `update` | setup only: `vi.mock('../../requests/get-expected-attention')`, default `failed`; confirm assertions unchanged | component |
| 1, 4–6 | `features/i18n/utils/messages.spec.ts` (existing) | key parity; passes once Changes 1, 2 add the keys | unit |

`update` rows keep every assertion; they pass on entry because only the setup changed.

## Stubs

Files created only so tests compile; each throws `not implemented` (IMPLEMENTATION fills them):

- `lib/api/get-expected-attention.ts` (starts with `import 'server-only'`; exports `ExpectedAttentionItem`)
- `app/api/focus/expected-attention/route.ts` (`GET`)
- `features/focus/utils/parse-expected-attention-query.ts`
- `features/focus/requests/get-expected-attention.ts`
- `features/focus/hooks/use-expected-attention.ts`

Edited production files (smallest compile surface, to replace):

- `features/focus/types.ts`: adds `ExpectedAttentionOutcome` and `ExpectedCell` as the spec gives them (final).
- `features/focus/hooks/use-plan-form.ts`: a throwing local `expectedOf` returned from the hook, so the hook spec compiles. IMPLEMENTATION replaces it with `useExpectedAttention(rows.map(...))`. Rendering does not call it yet (`PlanForm` does not use it), so existing specs stay green.

Not stubbed: `constants.ts` key (the hook spec writes the key literal `['focus','expected-attention']` from the spec), `server.ts` re-export, `utils/expected-attention-query.ts` (covered through the hook), `PlanFormRow`/`PlanFormHint` props, i18n keys.

## Red run

`pnpm exec vitest run` in `apps/web` (whole unit suite): exit 1, 11963 tests, 11851 passed, 112
failed. Every failure is in a file of this story; no other spec changed state.

- `lib/api/get-expected-attention.spec.ts`: 25 of 25 fail at the stub call (`not implemented`).
- `app/api/focus/expected-attention/route.spec.ts`: 17 of 17 fail at the stub call.
- `utils/parse-expected-attention-query.spec.ts`: 7 of 7 fail at the stub call.
- `requests/get-expected-attention.spec.ts`: 28 of 28 fail at the stub call (`resolves` got a rejection).
- `hooks/use-expected-attention.spec.tsx`: 10 of 10 fail at the hook stub call.
- `hooks/use-plan-form.spec.tsx`: 4 of 5 new fail: read IDs (`toHaveBeenLastCalledWith(['goal-3'])` → never called), `expectedOf` (stub call), `never reads again` (`toHaveBeenCalledTimes(2)` → 0 times). `reads nothing with no row` passes on entry (a negative guard: nothing reads today); it fails once a read fires with no row.
- `plan-form.spec.tsx`: 21 of the new 21 fail at their assertion: header list (`['Focus Goal','Planned','Actions']` → expects `Expected` second), missing `67%` / `33%` / `100%` text, missing `Expected: not available`, missing `aria-busy="true"`, missing hint text, `toHaveBeenLastCalledWith` of the grown ID list.
- `plan-form.spec.tsx` pre-existing 113 and `weekly-plan-create.spec.tsx` 19 pass (setup change only).

`pnpm exec tsc --noEmit` (apps/web): clean. `eslint` on the changed files: 0 warnings.
`node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 1, 6 (NFR-006) | Sign in, open Weekly Focus on a week with no plan, click Create Weekly Plan, add 3 Goals. At 320 px width, then at 640 px, in `en` and in `uk` | At 320 px each Goal shows a muted "Expected: N%" line under its Project and the Expected column is absent; at 640 px the Expected column shows the number and the line is absent; the hint line sits under the status line; no horizontal scroll at 320 px | Screenshots at 320 px and 640 px in `en` and `uk`; note of the numbers against the api |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/lib/api/get-expected-attention.spec.ts` | 7417f07aa5c5288c11ec53b64091f5290d978abe8c68b57f71d85081ea73fbe8 |
| `apps/web/src/app/api/focus/expected-attention/route.spec.ts` | 57ff40902afa44646a549e6d8353404d86d03633ff6cf1ef7c8d7a8a32598135 |
| `apps/web/src/features/focus/utils/parse-expected-attention-query.spec.ts` | 8f46966a1a6f6aee31e760e31f744cfb9fe9634cd6e1762f12b42ae50e532a2a |
| `apps/web/src/features/focus/requests/get-expected-attention.spec.ts` | 3eea999b731bdb3fff2352235ace475f9842bbc8a502231a04954868b039ebd3 |
| `apps/web/src/features/focus/hooks/use-expected-attention.spec.tsx` | c6aff28a64088b321f2ac939fe2b721e80aaa431117e56aeeedd41e871c7d5b0 |
| `apps/web/src/features/focus/hooks/use-plan-form.spec.tsx` | f5e04f47706b0eedab241c2cfae1f3fd08b8c3d5e4437bb845be63a3e2a65eb0 |
| `apps/web/src/features/focus/components/week-tab-gate/plan-form.spec.tsx` | 89fba3cdae46c20221d6c3709efc949a0a0bbaad15a7825d97e0799cf4278b23 |
| `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | 31c48293eab9d889f7493454779bfbf9af3c67feb9b9ae8a520d600231393f9c |
