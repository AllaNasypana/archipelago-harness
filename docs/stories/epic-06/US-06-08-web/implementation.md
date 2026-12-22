---
artifact_type: implementation_report
story: US-06-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T23:12:04Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
---

# US-06-08-web — Implementation

Paths under `apps/web/src/features/focus/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| hooks/use-plan-form.ts | `useUnsavedChangesGuard(edit ? planChange !== 'unchanged' : rows.length > 0, onDiscard)`; `leave()` awaited before `onConfirmed`, `edit.onSaved`, `onPlanExists` and in async `handleCancel` (not while saving); new `handleReload` (`leave()` then `edit.onReload()`); no guard call on stale, refusals, failed | AC-1, 2, 3, 5, 6 |
| types.ts | `PlanFormProps.onDiscard` | AC-1 |
| hooks/use-weekly-plan-create.ts | `discard` closes with no Cancel focus mark; `remarkSentinel()` on the true to false edge of the re-read transition | AC-1, 6 |
| hooks/use-weekly-plan-edit.ts | `discard` is `end()` (no focus move); `remarkSentinel()` on the true to false edge of `isRefreshing || stale.isRefreshing` | AC-1, 5, 6 |
| components/week-tab-gate/plan-form.tsx | Reload Current Plan uses `handleReload` | AC-5 |
| components/week-tab-gate/weekly-plan-create.tsx, weekly-plan-edit.tsx | pass `onDiscard={discard}` | AC-1 |

Stubs of tests.md removed (`discard` throwing, `handleReload` resolving at once). No new string, no api or BFF change.

## Deviations from the plan

None. The sentinel stays up through the conflict (spec: deviation from §8, promotion candidate in the spec's Open points).

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 668 files, 12373 tests passed, 0 failed.
- `node scripts/pattern-check.mjs --gate`: nothing found. `pnpm format:check`: pass.
- Lint: 0 errors; 3 warnings, none in a file of this story (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`).

## Test repairs

All technical: Cancel, Reload and the saves now finish after an awaited `leave()` (a history step), and the specs had no guard provider or asserted before the async close. No expectation, count or case changed.

| File | Change | Why technical |
| ---- | ------ | ------------- |
| hooks/use-plan-form.spec.tsx | `renderPlanForm`, `renderOffline` and the edit-mode case wrap in `guardWrapper(fakeLeaveGuard())`; `onDiscard: vi.fn()` in props; offline case `await act(async ...)` around `handleCancel()` | `usePlanForm` now needs the guard context and the new required prop; missing await |
| components/week-tab-gate/plan-form.spec.tsx | `onDiscard` in props; Cancel `onCancel` assertions (5 places) wrapped in `waitFor` | new required prop; assertion before the async close |
| components/week-tab-gate/weekly-plan-create.spec.tsx | Empty state / Create button awaited after Cancel (2 tests) | missing await |
| components/week-tab-gate/weekly-plan-edit.spec.tsx | `waitFor` on the closed form after Cancel (3 tests) and after Reload (1) | missing await |
| components/week-tab-gate/index.spec.tsx | same after Cancel (1 test) | missing await |
| components/week-tab-gate/weekly-plan-guard.spec.tsx (new, TEST_FIRST) | `afterEach` resolves the pending `reading` in `act` | teardown: an unresolved async `router.refresh()` transition of one test kept the next test's transition pending (conflict cases) |
| hooks/use-weekly-plan-create.spec.tsx (new, TEST_FIRST) | `beforeEach` with braces | the arrow returned the mock, which Vitest ran as teardown and hung 10 s |

## Notes for review

- AC-3 (c) and D-02-25: `leave()` is awaited inside `onSubmit` after the lock is held, so Save keeps its loading through the history step.
- Real-browser Back, tab close and focus: deferred (tests.md → Deferred manual checks), not made here.
- No Next.js API used beyond the plan's (`router.refresh()`, unchanged).
