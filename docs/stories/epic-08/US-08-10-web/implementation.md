---
artifact_type: implementation_report
story: US-08-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T10:09:56Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-10-web — Implementation

## Changes

Paths under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| File | Change | AC |
| --- | --- | --- |
| `FR/requests/post-finalize-week.ts` | `week_review_changed` → `refused`, by the code | 1, 2 |
| `FR/utils/finalize-outcome.ts` | outcome and banner of an attempt (was a stub) | 1, 2, 5, 6 |
| `FR/utils/finalize-state.ts` | row states `retrying`, `unchecked`, `retry` | 2, 3, 5 |
| `FR/hooks/use-finalize-week.ts` | attempt, retry, judging (also waiting for a later review), latches, focus | 1-7 |
| `FR/hooks/use-your-reflection.ts` | takes `review`, calls `useFinalizeWeek`, hides unread answers, ends a retry at an edit | 3, 4, 6, 7 |
| `RV/finalize-outcome-banner.tsx` (new) | the `Banner` of an outcome | 1, 2, 5 |
| `RV/finalize-week.tsx` | Retry button, retry status, banner through a portal | 1-3, 5 |
| `RV/finalize-dialog.tsx` | error step removed | 1, 2 |
| `RV/reflection-answers.tsx` | passes `review` and `finalize`; read-only during a retry | 3, 7 |
| `RV/week-review-gate.tsx` | the banner slot under the header | 1, 2, 5 |
| `FR/types.ts`, `FR/constants.ts` | types of the above, slot id | — |
| `features/i18n/messages/en.json`, `uk.json` | `dialog.errorTitle` / `errorText` removed (new keys came with the tests) | 2 |

## Deviations from the plan

| Plan | Done | Why |
| --- | --- | --- |
| `slot: HTMLElement \| null` | `Element \| null` | what `querySelector` returns |
| `FinalizeAnswer`, `FinalizeSender` not named | in `types.ts` | §8; the settle step is told what sent the call, since the dialog state is stale after an await |

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 815 files, 15069 tests passed; lint 0 errors, 3 warnings in files the story does not touch |
| `pnpm --filter @archipelago/web test:int` | 23 files, 383 tests passed |
| `caffeinate -d -u pnpm exec playwright test reflection-finalize no-horizontal-scroll -g "Finalize\|Finalization\|finaliz\|AC-1\|AC-5"` (in `apps/web`, Chromium, Firefox, WebKit) | 120 passed |
| `node scripts/pattern-check.mjs` and `--gate` | nothing found |

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `src/test/finalize-week-harness.tsx` | `afterEach` of `setUpFinalizePage` ends refreshes until none is left, not once | Teardown only. A failed call now closes the dialog, so the re-read `PageRereadListener` held back (D-05-19) starts after the single ending; its never-ended transition kept every later one pending and six later tests of `finalize-week.spec.tsx` failed (after "sends the versions of the opening, once for two presses"); all pass once every refresh is ended. No expectation changed |

## Notes for review

- A failed call now leaves the answers marked unread until a read succeeds (spec → Your Reflection): a
  pending week keeps them shown, and a later finalized review shows the load error instead.
- The effects of `use-finalize-week.ts` without a dependency list are deliberate: one acts on the end of
  the refresh, one on a new `review` object while an attempt waits (held in a ref, cleared first).
- Open for the human, built as the spec says: `plan.md` → Impact (F3, F6).
