---
artifact_type: implementation_report
story: US-08-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-27T21:22:41Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T20:38:12Z, from: REVIEW, key: implementation_issues }
---

# US-08-07-web — implementation

## Feedback addressed

Round of 2026-12-27T20:38:12Z, `review.md` version 1.

| Finding | Change |
|---|---|
| F1 | `hooks/use-answers-autosave.ts`: the comment reads "Text still to be saved holds the page re-read." |
| F2 | `ANSWERS_ROUTE` is exported from `e2e/answers-conflict.ts` and imported in both browser specs; no other copy of the pattern in `e2e` |
| F3 | `focusWindow` lives in `src/test/your-reflection-harness.tsx`; both specs import it |

## Changes

Paths under `apps/web/src/features/reflections/`.

| File | Change | AC |
|---|---|---|
| `types.ts` | `loadLatest`, `takeLatest` on the hooks; `UseLoadLatest` | 1, 2, 4, 5 |
| `utils/answers-autosave.ts` | Conflict starts on a read that matches no sent save; `change` refused in it; `takeLatest`, `markFinalized` replace the stubs | 1, 2, 4, 5 |
| `hooks/use-week-answers.ts` | `readAgain` | 2, 4 |
| `hooks/use-answers-autosave.ts` | `isFinalized` marked in a layout effect; returns `takeLatest`; comment on the hold reworded (F1) | 2, 5 |
| `hooks/use-your-reflection.ts` | `loadLatest`: `failed` only when the store still accepts the failure | 2, 4, 5 |
| `hooks/use-load-latest.ts` (new) | Busy state, toast, focus to the section heading through `useRetryButton` | 2, 4, 5 |
| `components/reflection-view/draft-conflict.tsx` (new) | Warning `Banner` with the Load button | 1, 2, 4 |
| `components/reflection-view/reflection-answers.tsx` | Banner in `conflict`; fields read-only in `conflict` and `locked` | 1, 2, 5 |
| `../i18n/messages/{en,uk}.json` | `conflict.description`: the text of spec v3 → Strings, word for word | 1 |

The `conflict` status and the other `en` / `uk` strings came with TEST_FIRST. No stub is left.

The owner's check (spec → Feedback addressed), selecting and copying the text under the banner: no code change, the fields are `readOnly`; the browser case "lets the text of a read-only field be copied in a conflict" passed in Chromium, Firefox and WebKit.

## Deviations from the plan

None.

Checked in `@tanstack/query-core` 5.107.1 (`query.ts`, silent `CancelledError`): a Load read that a page re-read cancels follows the replacing fetch, so it never returns the older data (R6).

## Green run

| Command | Result |
|---|---|
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 806 test files, 14881 tests passed, 0 failed; story files: store 47, conflict 21, saving 39 (web lint, typecheck, test: cache miss, run now) |
| `pnpm --filter @archipelago/web test:int` | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (full suite) | exit 0; 447 passed, Chromium, Firefox, WebKit, the 320 px conflict cases in `en` and `uk` with the new text included (the `✘` lines of `sign-up-failure` are its intentional child failures) |
| `node scripts/pattern-check.mjs --gate` | exit 0; nothing found |
| `pnpm format:check` | exit 0 |

## Test repairs

Paths under `apps/web/`. Each only moves a repeated definition to one home; no expectation, case or call count changed. Made in an earlier round; `tests.md` v2 records the resulting hashes, and all seven files still match them. No test file was edited in this round.

| File | What changed | Why it is technical |
|---|---|---|
| `e2e/answers-conflict.ts` | `ANSWERS_ROUTE` exported | same value, now shared (F2) |
| `e2e/reflection-answers.browser-spec.ts` | own `ANSWERS_ROUTE` removed, imported | same value (F2) |
| `e2e/no-horizontal-scroll.browser-spec.ts` | the local `route` of the US-08-06-web test and the literal of the US-08-07-web test replaced by the import | same value (F2) |
| `src/test/your-reflection-harness.tsx` | `focusWindow` added | setup, same body (F3) |
| `…/reflection-view/your-reflection-conflict.spec.tsx`, `your-reflection-saving.spec.tsx` | own `focusWindow` removed, imported | setup (F3) |

## Notes for review

- §9a exception (spec → Accessibility, C4): a focus on Load goes to the section `h2`, not to the page title.
- §10a exception (spec → How Load reads): Load is not a `useMutation` and has no `useRef` lock; `useRetryButton` ignores a second press.
- Unit run stderr: `not wrapped in act(...)` warnings from some cases of the conflict spec; the cases pass; their expectations were not changed.
- The 3 lint warnings (`priority-field`, `edit-goal.spec`, `edit-project.spec`) are in files this story did not change.
- At acceptance: the `reflections` row of the module map (plan → Impact).
- F5 (spec-review): resolved by the owner's banner text. The mockup (`reflection.js`) keeps the old wording until acceptance (spec → Open points).
