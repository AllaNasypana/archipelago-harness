---
artifact_type: implementation_report
story: US-05-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T20:09:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/tests.md, version: 2 }
feedback:
  - { at: 2026-12-12T20:05:43Z, from: REVIEW, key: test_gap }
---

# US-05-03-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/update-goal-progress.ts` | `expected` gains the four `409` codes; `week_finalized` stays unexpected | 1, 3, 7 |
| `features/goals/utils/to-update-goal-progress-outcome.ts` | `stale_write` → `stale`; three lifecycle codes → `locked` | 1, 3 |
| `features/goals/types.ts` | `canUpdate`; outcomes `stale`/`locked`; `ReReadKind`, `ProgressDialogStatus` | 1-3 |
| `features/goals/hooks/use-progress-reread.ts` (new) | own transition + kind; edge effect (remark sentinel, `settle` stops, then judge); `popstate` during a re-read restarts it | 1, 2, 5 |
| `features/goals/hooks/use-update-progress-form.ts` | `current`, status `open/stale/locked`, `judge` (canUpdate, then reload adopt / version), Reload, lock on outcome (`forgetOpener`, `await leave()`, plain refresh), focus effects, baseline = `current.progress`, guard `hasChanges && !isLocked`, body `current.version`, `settle` re-read after `unexpected`/`field_errors`; `onSettled` invalidates both queries for every outcome but `session_ended` (stale included) | 1-7 |
| `features/goals/components/goal-details-gate/update-progress-form.tsx` | struck-through current + Outdated badge, disabled `fieldset`, stale/locked Banners, Reload action, Close-only actions, locked Note read-only, `sr-only` status, AC-6 banner | 1-4, 6 |
| `features/goals/components/goal-details-gate/goal-details.tsx` | `canUpdate: canUpdateGoalProgress(goal)` | 3 |
| `components/ui/description-field/index.tsx` | `readOnly` passed to `Textarea` | 3 |
| `providers/leave-guard-provider/history-sentinel.ts`, `use-leave-guard-state.ts` | `markSentinel`; `remarkSentinel` (armed, sentinel pushed last and not popped, entry unmarked) | 5 |
| `features/i18n/messages/en.json`, `uk.json` | the seven keys of spec → Strings | 4 |

All stubs of `tests.md` are removed (hook returns, `canUpdate`, `remarkSentinel`, `markSentinel`, `readOnly`).

## Deviations from the plan

- Hook split done as the plan allowed: re-read machinery in `use-progress-reread.ts`.
- `locked` reached at a re-read edge calls no explicit `leave()`: `useUnsavedChangesGuard(hasChanges && !isLocked)` leaves the guard (pops the sentinel). The `locked` outcome awaits `leave()` explicitly, as the spec says.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; tests 585 files, 10593 passed, 0 failed (after F2). Lint: 0 errors, 3 warnings, all in files this story does not touch (radio `aria-invalid`, two unused `_goal`/`_project`).
- `pnpm --filter @archipelago/web test:int -- src/app/api/goals`: exit 0; 20 files, 340 passed.
- `node scripts/pattern-check.mjs --gate`: nothing found. `prettier --check` on changed files: clean.

## Feedback addressed

- F1 (test, `test_gap`): done by TEST_FIRST (v2 of `tests.md`); the case now expects both invalidations.
- F2: `onSettled` no longer returns early for `stale`, so it invalidates the Progress History and the Goals List; no refresh for it (`save()` already starts `reread('answer')`). The earlier Deviation about no invalidation is removed.
- F3, F4 (non-blocking): left; F4 goes to the deferred browser pass.

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `features/goals/components/goal-details-gate/update-progress-states.spec.tsx` | `holdReread` records each held promise; `afterEach` resolves them (in `act`) before unstubbing | Many tests leave a held `router.refresh()` promise pending; React keeps that async transition pending across the file's later renders, so from "Cancel closes while Reloading" on every re-read edge never fired (25 failures; each passes alone). Teardown only; no expectation, call count or case changed. |

## Notes for review

- Next 16 docs read: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` (`router.refresh()` inside a transition). Next's `HistoryUpdater` / restore behaviour is taken from the spec; not re-verified in `node_modules` internals.
- `reloaded` is an object so a second Reload with the same percentage still re-focuses the slider.
- A Reload that finds the same `version` still adopts the read (the spec's state table: reloading → reloaded or locked).
- Existing `use-stale-edit` (pattern 07 `reread`) and `dropSentinel` wording: Promote points of the spec, untouched.
- Deferred manual checks of `tests.md` are left untouched.
