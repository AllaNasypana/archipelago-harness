---
artifact_type: test_report
story: US-08-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T22:37:54Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
---

# US-08-09-web — Tests

Paths are under `apps/web`; `FR` = `src/features/reflections`, `RV` = `FR/components/reflection-view`.

## Tests

| AC | Test file | Test name (or describe) | Level |
| --- | --- | --- | --- |
| AC-1 | `FR/utils/finalize-state.spec.ts` | `finalizeRowStateOf`: every row of the row table and its order | unit |
| AC-1 | `RV/finalize-week.spec.tsx` | `Finalize row in en/uk`; `without a plan, time or answers`; `that is not there` | component |
| AC-1 | `e2e/reflection-week.browser-spec.ts` | `replaces the current week with the overview…` | browser, existing, unchanged |
| AC-2 | `RV/finalize-week.spec.tsx` | `Finalize dialog`: texts en/uk, focus and trap, Cancel/Esc/outside, closed by the page | component |
| AC-3 | `RV/finalize-week.spec.tsx` | `Finalizing a week`; `Leaving the page while finalizing` | component |
| AC-3, AC-5 | `RV/finalize-week.spec.tsx` | `Finalizing and an ended session` | component |
| AC-5 | `RV/finalize-week.spec.tsx` | `A failed finalization`: 409, 500, network, found finalized, review or answers unread, offline | component |
| AC-3, AC-5 | `FR/requests/post-finalize-week.spec.ts` | `postFinalizeWeek`: each browser outcome | unit |
| AC-3, AC-5 | `src/app/api/reflections/weeks/[week]/finalize/route.spec.ts` | `POST finalize`: origin, body and bounds, 204, 409, session | route handler |
| AC-3, AC-5 | `src/lib/api/finalize-week.spec.ts` | `finalizeWeek` | unit |
| AC-3, AC-4 | `src/lib/api/get-week-review.spec.ts` | `fields of Finalize Week`; the four `toStrictEqual` cases now expect the three fields | unit, `update` |
| AC-4 | `RV/finalized-week.spec.tsx` | `Finalized banner`; `A finalized week` | component |
| AC-4 | `RV/week-review-gate.spec.tsx` | `shows the answers of a finalized week as text`; `turns the fields into text…` (replace `is not on a finalized week…`) | component, `update` |
| AC-6 | `RV/finalized-week.spec.tsx` | `A finalized week that cannot be read again` | component |
| AC-7 | `RV/finalized-week.spec.tsx` | `Text kept after a finalization elsewhere` | component |
| AC-7 | `RV/your-reflection-saving.spec.tsx` | banner en/uk, unsaved text under a finalized review (both changed); refused on Retry, opened again (new) | component, `update` |
| AC-7 | `RV/your-reflection-conflict.spec.tsx` | the `finalized` title is `answers.finalizedTitle` | component, `update` |
| AC-7 | `e2e/no-horizontal-scroll.browser-spec.ts` | `Your Reflection … in any state`: locked title | browser, `update` |
| AC-2, AC-3, AC-5 | `e2e/reflection-finalize.browser-spec.ts` | `finalizes with the keyboard, a success / a failed call` (NFR-005) | browser |
| AC-3, AC-4 | `e2e/reflection-finalize.browser-spec.ts` | `finalizes a week while an older one is pending…` | browser |
| AC-1–AC-5 | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, en/uk: row and dialog; row in a conflict; finalized with a long answer, without plan and answers (NFR-006) | browser |

Setup changes: `src/test/answers-bff.ts` answers `POST` (`204`; `reply`, `hold`, `posts()`); `src/test/fixtures/week-review.ts` returns `ReviewFixture` (`WeekReview` + `timeZone`, `finalizedAt`, `reviewVersion`); `src/test/your-reflection-harness.tsx` and `your-reflection.spec.tsx` pass `review` for `status`; new `src/test/finalize-week-harness.tsx` (the gate, a refresh that ends when the test says, `tick` that advances twice).

## Stubs

| File | What it is |
| --- | --- |
| `FR/utils/finalize-state.ts`, `FR/requests/post-finalize-week.ts`, `src/lib/api/finalize-week.ts`, `src/app/api/reflections/weeks/[week]/finalize/route.ts` | planned signature, throws `not implemented` |
| `FR/types.ts` | `FinalizeReview`, `FinalizeWeekBody`, `FinalizeWeekOutcome`, `FinalizeRowState` |
| `RV/your-reflection.tsx`, `RV/week-review-gate.tsx` | prop `review` passed as its status only; the gate gives `reviewVersion: ''` |
| `src/features/i18n/messages/en.json`, `uk.json` | the new keys of spec → Strings (the browser specs read them). `answers.finalizedDescription` keeps its old text: the implementor changes it |

`getWeekReview` and its type are unchanged.

## Red run

1. `pnpm exec vitest run` (in `apps/web`): exit 1; 122 failed, 14872 passed. All failures are the new or changed cases:

| File | Failed | Where |
| --- | --- | --- |
| `finalize-state.spec.ts`, `post-finalize-week.spec.ts`, `finalize-week.spec.ts`, `route.spec.ts` | 13, 10, 10, 18 (all) | the stub's `not implemented` |
| `get-week-review.spec.ts` | 8 of 48 | expected the three fields, received none; a missing or wrong `reviewVersion` expected `unexpected`, received `ok: true` |
| `finalize-week.spec.tsx` | 36 (all) | no region `Finalization` / `Фіналізація`; `expect(queryRow()).not.toBeNull()`; in the two text cases, no `Finalize Week` button |
| `finalized-week.spec.tsx` | 17 (all) | no banner; no `Your Reflection` region on a finalized week; no `Finalization` row; no `Your last change was not saved`; answers of a finalized week not read (0 GETs, expected 1) |
| `week-review-gate.spec.tsx` | 2 of 53 | no `Your Reflection` region on a finalized week |
| `your-reflection-saving.spec.tsx` | 5 of 41 | new title not found; the section is gone after Retry, expected the text |
| `your-reflection-conflict.spec.tsx` | 3 of 21 | new title not found |

2. `caffeinate -d -u pnpm exec playwright test reflection-finalize.browser-spec.ts no-horizontal-scroll.browser-spec.ts -g "US-08-09|US-08-06-web NFR-006"` (dev server already running): exit 1; 39 of 39 failed (13 tests × Chromium, Firefox, WebKit):
   - keyboard (2), older week (1), long answer and no plan (4): `toBeEnabled` on the Finalize Week button;
   - row and dialog en/uk (2), conflict en/uk (2): the row's line is not visible;
   - `Your Reflection … in any state` en/uk (2): the new locked title is not visible.

The existing current-week check passes (3 of 3): it is the guard for WR-AC-03, not a red test.

`pnpm typecheck` passes; `pattern-check --gate` finds nothing; `pnpm lint` has 0 errors and 3 warnings, all in files this stage did not touch.

## Notes for IMPLEMENTATION

- The component specs expect: the row as a `region` named `finalize.label`; one `role="status"` in the dialog, empty until the confirm; only Cancel among its buttons in the error.
- Not verified against an implementation: the component specs stop at their first missing element, so their later steps have not run yet.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `e2e/no-horizontal-scroll.browser-spec.ts` | 1335bbd3c907e3cfad6c42fc39d9652e51f3ba7e66464f6c6daab7e05abe3318 |
| `e2e/reflection-finalize.browser-spec.ts` | 3841200420198e72c7ebc8000055816d49d32fd5d117f167f7f515f90b0557d9 |
| `src/app/api/reflections/weeks/[week]/finalize/route.spec.ts` | 52078a91ec3fa5e7f78a5fcea5d428fb762136370c090ad9382cf0d130a833d7 |
| `RV/finalize-week.spec.tsx` | 88e1ec54aadf936f7a8455a653144422f72dc140da88b94c29342dc55a3f1cac |
| `RV/finalized-week.spec.tsx` | dd0380f948b0e37ed86780a1bdc281cac9a021dff87ba38da3f18670b9662583 |
| `RV/week-review-gate.spec.tsx` | f0e4c569b5ce12b94f98492fabab0eab3fa84fc8db8bb71b97111a630ee95a7b |
| `RV/your-reflection-conflict.spec.tsx` | 1fbe10c9c2736585587b4c0e4bc882d3e51b54297cdbf0b42eb0a7b2e0d0093b |
| `RV/your-reflection-saving.spec.tsx` | b2c60853c4ef88b664a01eac248e929f216770c8eb6ba4a2aff62f133102c9d6 |
| `RV/your-reflection.spec.tsx` | 9a92e16a6ce5a281f3d6bdc1c775b44440ef8a25bc008e1b14e311e13cc6142d |
| `FR/requests/post-finalize-week.spec.ts` | d5c54925fe88d17054dc3cb4cd5fd648ccdf23aa64597f2452d46fc144ed66cd |
| `FR/utils/finalize-state.spec.ts` | e923a796f3bccff785afccc640b7fe4e845977d748d4478304028104ed0c3670 |
| `src/lib/api/finalize-week.spec.ts` | 5935c43a651245079c26509a704f192418e9f996d908b13f7853d063b481dd30 |
| `src/lib/api/get-week-review.spec.ts` | 0d6a70c7260913bfeab898c05dcad32a893a73c3a8965ccbdc612a2f0654ff31 |
| `src/test/answers-bff.ts` | bbb40cb8cb2a853bac4a9f54bfabd6a208e82117604d17aaefef7cef59df2c67 |
| `src/test/finalize-week-harness.tsx` | c3619fa6195dc426c78a4f11915a7f4b7ae1e0ece02ac0c784948c0a4528b3da |
| `src/test/fixtures/week-review.ts` | 01fe56b74fdc7676bb2fb47d31041d0b3e5693b31e7031a37244c4cc404a3402 |
| `src/test/your-reflection-harness.tsx` | 09c3000320e6846c8a9d296d3fe272bb0b8a7d3f494a9b9e1e2ad4f5e83c223e |
