---
artifact_type: test_report
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T22:01:55Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/plan.md, version: 1 }
---

# US-06-26-web — Tests

Paths under `apps/web/src/`. Counts come from `weeklyPlanVectors.goals` (ADR-004): accept 1, 2, 6, 100; reject `[]`, 101.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | `features/focus/hooks/use-plan-form.spec.tsx` | keeps every add up to %i rows (1, 2, 6, 100; `isAtMax` only at 100) | unit, update |
| AC-1 | same | adds no 101st row and is below the maximum again after a Remove (99 → 100 → 101st ignored → Remove) | unit, update |
| AC-1 | `features/focus/components/plan-form/index.spec.tsx` | still offers the Select and the counter after the sixth Goal (en, uk) | component, update |
| AC-1 | same | replaces Add a goal by the limit hint at the 100th Goal and focuses its field (Edit, 99 rows, en, uk) | component, update |
| AC-1 | same | offers Add a goal again after a Remove at 100 rows | component, update |
| AC-1 | same | shows the limit hint, not the none-left hint, at 100 rows with no Goal left (en, uk) | component, new |
| AC-1 | same | "all goals are in the plan" hint when none is left (existing, `maxGoals` absent; C1 literals) | component, update |
| AC-1 | same | moves from the last Planned field to an aria-disabled Confirm when no Add a goal is shown (AC-6): no-Select state now from two eligible Goals both added, expectation unchanged | component, update |
| AC-2 | same | posts six Goals in row order and reads their Expected in that order (one POST, `onConfirmed` once, six IDs, each row's number) | component, new |
| AC-2 | same | sends the opened version and six Goals in row order, then calls onSaved (PUT) | component, new |
| AC-3 | `features/focus/utils/parse-expected-attention-query.spec.ts` | accepts %i goalIds in order (1, 2, 6, 100); refuses no goalId, other keys, 101 with `validation_failed`, no `fieldErrors` | unit, update |
| AC-3 | `app/api/focus/expected-attention/route.spec.ts` | forwards the most goalIds (100) in order, once, ignoring other keys; 400 for none, other keys, 101, no api call, no cookie write | route handler, update |
| AC-4 | `features/focus/components/plan-form/index.spec.tsx` | C1 `en`/`uk` literals: `addGoalHint` (every counter test), `maxGoals`, `status.noGoals` at 1% / 100% | component, update |
| AC-4 | `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | C1 `empty.text`, en and uk (Empty state) | component, update |
| AC-4 | `features/focus/components/plan-form/index.spec.tsx` | has no "1–5", "of 5" or "at most 5" (uk: "з 5", "щонайбільше 5") under `focus.plan` (en, uk); digit-bounded | unit, new |

`weekly-plan-empty.spec.tsx` is unchanged: its `EMPTY.text` literal is never asserted (only `NO_PLAN` text and `EMPTY.title`/`create`), so the `empty.text` string is covered once, in `weekly-plan-create.spec.tsx`. Plan Impact row corrected.

## Stubs

None. No production file changed.

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole package): exit 1, 25 failed, 13797 passed; only these 5 files fail.

- `use-plan-form.spec.tsx` (3): add up to 6 → rows 5, expected 6; up to 100 → rows 5, expected 100; 99 → `isAtMax` true, expected false.
- `parse-expected-attention-query.spec.ts` (2): 6 and 100 goalIds → `{ ok: false }`, expected `ok: true`.
- `route.spec.ts` (1): 100 goalIds → api called 0 times, expected 1.
- `weekly-plan-create.spec.tsx` (2): Empty text is "Choose 1–5 …" / "Оберіть 1–5 …", expected C1.
- `plan-form/index.spec.tsx` (17): counter / `maxGoals` / `noGoals` text lookups of the C1 texts (start state, 1 row, Edit 99/100 rows, Total status, no-goals status, swap line); sixth Goal (en, uk) and the two six-row tests stop at "Select still offered after five rows" (`combobox` null, expected present); the AC-4 wording test finds "1–5", "of 5", "at most 5" (en) and the same in uk.

Typecheck, lint of `src/features/focus` and `src/app/api/focus`: clean. `node scripts/pattern-check.mjs --gate`: 0 lines. `prettier --check` on the 5 files: clean.

## Green on entry

Boundary guards that already hold and must stay:

- `parse-expected-attention-query.spec.ts`: 101 goalIds refused (the 5-bound refuses it too); no goalId, other keys (existing).
- `route.spec.ts`: 101 goalIds → 400 (same reason).
- `plan-form/index.spec.tsx`: "all goals are in the plan" hint with two eligible Goals (existing, `maxGoals` absent).
- The Enter test of AC-6 (two Goals both added): the code already focuses Confirm; it no longer relies on the five-row cap.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1 | Open Weekly Plan > Create (or Edit) with at least seven active Goals. Set the viewport to 320 px wide. Do it once in `en` and once in `uk`. Add six or more Goals. Reach "Add a goal" with Tab only and add one more with the keyboard. | No horizontal page scroll with more than five rows. The Select is reached and used by keyboard after the fifth Goal. | One screenshot per locale at 320 px; the keyboard steps taken. |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/web/src/features/focus/hooks/use-plan-form.spec.tsx` | 8cf4dfa6e556aa82a10eac821eb7a23dad96d9f71ec83781ef40e018a24d59db |
| `apps/web/src/features/focus/components/plan-form/index.spec.tsx` | f06b556930ccc43dfd40fc3ed9d575e77b516ebf0ad20da4092daf67f70d7917 |
| `apps/web/src/features/focus/utils/parse-expected-attention-query.spec.ts` | 9c11d2c87f50fb55083c97c9a355de7a1b90fa8eff573f3f6baa5e1f4ed0407d |
| `apps/web/src/app/api/focus/expected-attention/route.spec.ts` | 064fe09467cb303298f884b663970e5e4bf2059ffc544fad07667d5fe0af92e7 |
| `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | 10e934e932e1cd8175d25fa823745dcb7af6daadad1841434ca7b6a3e8c95f1f |
