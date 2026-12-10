---
artifact_type: test_report
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:08:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-10-web — Tests

Paths under `apps/web/src/`; `F` = `features/contributions`.

## Tests

| AC      | Test file                                | Test name (short)                                                                                                                                                                                                                      | Level     |
| ------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1, 2, 3 | `F/utils/exceeded-day-total.spec.ts`     | 1439+1 null; 1440+1 → 1441; 1380+60 null; 1380+61 → 1441; 0+1440 null; `duration_range` / `minutes_range` with T=1440 null                                                                                                             | unit      |
| 1, 5, 6 | `F/utils/contribution-day-total-query.spec.ts` | key `['contributions','day-total',date]` under the prefix, not list/total; `enabled` false for `''`; request is `from=to=date` only; `401 session_*`, 400, 500, malformed 200, network → `failed`, never throws                  | unit      |
| 1-3,5,6 | `F/hooks/use-day-total-warning.spec.tsx` | loading null; `en` + `uk` sentence (date, T+D); 1440 null; 1380+1 min null; Duration back to 1440 null; empty/zero/`60`/`24 h 01`/over-24/non-digit null; 500/400/401×3/malformed/network null; Date change null then own total; cached Date at once; empty Date reads nothing | hook      |
| 1, 2, 7 | `F/components/day-total-warning.spec.tsx` | null → empty always-mounted status, no icon; text → status holds it, icon `aria-hidden`; same element across text changes                                                                                                              | component |
| 1       | `F/components/contribution-form.spec.tsx` | `en`/`uk` warning in the status above the actions, no submit; follows Hours/Minutes typing, reads `from=to=today` only                                                                                                                 | component |
| 2       | same                                     | 1440 none / 1441 shown, falls back when Minutes cleared; lower total of another Date removes it                                                                                                                                        | component |
| 3       | same                                     | empty Duration, Minutes `60`, `24 h 01 min`, non-digit: no warning at T=1440, no Duration error before submit                                                                                                                          | component |
| 4       | same                                     | Save with the warning posts the same body (61 min, today) and closes; Enter in Hours still moves to Minutes                                                                                                                            | component |
| 5       | same                                     | total read 500 / network / 400 / malformed 200 / 401 ×3: empty status, no alert, no `location.replace`, dialog open, Save posts and closes                                                                                             | component |
| 6       | same                                     | new Date loading: empty status; then the sentence with its own total (1400+61)                                                                                                                                                         | component |
| 7       | same                                     | `500` on Save: status, then `saveFailed` alert, then the Add button in DOM order                                                                                                                                                       | component |
| 4 (update) | `test/contribution-form-harness.tsx`  | `routeBff`, `reply`, `fails`, `postCalls`, `sentBody` added (plan #10): `fetch` answered by URL, a fresh `Response` per call                                                                                                            | update    |
| 4 (update) | `F/components/contribution-form.spec.tsx`, `F/components/add-contribution.spec.tsx`, `F/hooks/use-contribution-form.spec.tsx`, `F/hooks/use-contribution-form-saved.spec.tsx` | Same assertions through `routeBff` and `postCalls(fetchMock)`: the dialog now also does a `GET` total on open, so call counts and indexes shifted; no expected value, status, body or outcome changed | update    |
| 1       | `F/utils/to-duration-minutes.spec.ts`, `features/i18n/messages` parity | Unchanged; the key `dayTotalOver` is proven by the `en`/`uk` text assertions of the hook and form specs (red until both files have it)                                                                                  | existing  |
| M1      | manual                                   | 320 px dialog (`pnpm dev`, signed in, a Date whose total is over 24 h with the entry): the warning wraps inside the dialog scroll area, no horizontal scroll (NFR-006). Evidence: screenshot at 320 px. **not met**                       | manual    |
| M2      | manual                                   | Screen reader (name it): type Hours/Minutes until the warning appears; it is announced politely once and does not interrupt typing (NFR-005). Evidence: reader name and observed announcement. **not met**                              | manual    |

## Stubs

Created only so tests compile; IMPLEMENTATION fills them (the throwing ones) per plan #1, #3-#5, #7.

- `F/constants.ts`: `CONTRIBUTION_DAY_TOTAL_QUERY_KEY`, `DAY_MINUTES` (final values, not a throw).
- `F/utils/exceeded-day-total.ts`, `F/utils/contribution-day-total-query.ts`, `F/hooks/use-day-total-warning.ts`, `F/components/day-total-warning.tsx`: planned signatures, throw `not implemented`.

`use-contribution-form.ts`, `contribution-form.tsx` and the i18n files are not touched, so the form shows no warning yet.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/contributions src/features/i18n`: exit 1, 64 failed, 1095 passed. All 64 failures are new tests, in the 5 new or extended files; every updated existing test passes (the refactor keeps their behaviour). `tsc --noEmit`, `eslint` (harness + `features/contributions`, no warnings) and `prettier --check` are clean.

- `exceeded-day-total.spec.ts` (8): stub call, `not implemented`.
- `contribution-day-total-query.spec.ts` (10): stub call, `not implemented`.
- `use-day-total-warning.spec.tsx` (23): stub call, `not implemented`.
- `day-total-warning.spec.tsx` (3): stub call, `not implemented`.
- `contribution-form.spec.tsx` (20, the "daily total" describe): 7 at `getByRole('status')` (region not mounted: Unable to find role="status"); 13 at `settle()` (`totalCalls().length` expected > 0, received 0: the dialog makes no total read yet).

## Green on entry

None (first entry).

## Test file hashes

| Test file                                                       | SHA-256                                                          |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/test/contribution-form-harness.tsx`               | b37558c9d93ee41014845fa41731f192bc3d998266add64be1239d91aa0118fb |
| `apps/web/src/features/contributions/components/contribution-form.spec.tsx` | a621205d4873b19d466fe30ef0202d39e1c95e7316896d5d67e375a54c8b3363 |
| `apps/web/src/features/contributions/components/add-contribution.spec.tsx`  | 78f25a6767392e440c7bb9ea7a8f00bc3adb286f71e7ce551a04f2cbf5c15245 |
| `apps/web/src/features/contributions/components/day-total-warning.spec.tsx` | 00477b170955b2fb1bcf4bebad4a56b9c74e033cd8e408e0c113033c5a53619e |
| `apps/web/src/features/contributions/hooks/use-contribution-form.spec.tsx`  | 9e789a6b9eacca2185229ee73b7200c507bc610381c13e60a731552816bfe2d3 |
| `apps/web/src/features/contributions/hooks/use-contribution-form-saved.spec.tsx` | ab394805eb8db7f1d93e870e8c727b0f1e039d36855c0c279cf73db1b61539bb |
| `apps/web/src/features/contributions/hooks/use-day-total-warning.spec.tsx`  | 0518e36c17ebf463f10f55f7f987f300b6499db1ecd1ff47e745ffef40c535c0 |
| `apps/web/src/features/contributions/utils/exceeded-day-total.spec.ts`      | 63b858c035fdf102c5ff00e874347356f0d9c688c5848188f26786f4ca6a4959 |
| `apps/web/src/features/contributions/utils/contribution-day-total-query.spec.ts` | 9de2c5724744ddcf9ff92632f8930c791b7fc2e9d6aa1b88e1c7e12acd40a67c |
