---
artifact_type: implementation_report
story: US-03-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T22:20:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-web/tests.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T21:53:13Z, from: IMPLEMENTATION, key: test_gap }
---

# US-03-08-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
|---|---|---|
| features/goals/types.ts | `GoalTransition` += complete / reopen; outcome `goal_changed` | 5-9 |
| features/goals/utils/goal-view-state.ts | `canCompleteGoal`, `canReopenGoal` | 1, 4 |
| features/goals/requests/post-goal-transition.ts | 409 `goal_archived` / `goal_progress_below_100` → `goal_changed` for complete / reopen only | 7, 9 |
| lib/api/call-goal-transition.ts | optional `expected409` codes | 9 |
| lib/api/complete-goal.ts, reopen-goal.ts | stubs replaced by adapters with per-endpoint 409 codes | 9 |
| app/api/goals/[id]/complete/route.ts, reopen/route.ts | stubs replaced; copy of `archive/route.ts` | 9 |
| features/goals/hooks/use-goal-state.ts | `dialog`, `hasDialogError`, `busyAction`, `complete()`, `reopen()`, `completeButton`; Complete judged on the re-read edge, Reopen toasts in `run()` | 2-8 |
| features/goals/components/complete-goal-dialog.tsx | stub replaced; shaped like `archive-goal-dialog.tsx`, `formatPercent` | 2, 3, 6, 8 |
| features/goals/components/goal-state-actions.tsx | lifecycle buttons, `children` (Edit link), both dialogs | 1-8 |
| features/goals/components/goal-details.tsx | passes `progress`, `canComplete`, `canReopen`; Edit link as `children` | 1, 4 |
| features/i18n/messages/en.json, uk.json | new `goals.details` keys of the spec | 10 |

## Deviations from the plan

None. `GoalStateActions` stays whole (about 125 lines).

## Green run

From `apps/web`, after tests.md v2 (spec hashes match its table).

- `pnpm lint`: exit 0, 0 errors (3 pre-existing warnings in untouched files).
- `pnpm typecheck`: exit 0.
- `pnpm test`: exit 0, 379 files, 6465 passed, 0 failed.
- `pnpm format:check` (root): exit 0.
- Not run: `pnpm build`, the two manual checks of `tests.md` (need a browser and a Goal set to 100% in the dev DB): both stay `not met`.

## Test repairs

- `features/goals/components/goal-state-actions.spec.tsx`, F4 case: selector `getByRole('button', { name: /^Reopen Goal/, hidden: true })` → `getByText('Reopen Goal').closest('button')`. Technical: while the modal is open the page behind is `aria-hidden` and its buttons have an empty accessible name, so the name selector cannot find the button. The expectation (`not aria-busy`) is unchanged.

## Feedback addressed

- **test_gap**: tests.md v2 corrects the `goal-details.spec.tsx` case to `['Reopen Goal', 'Archive']`; it now passes with no code change. No open test gap.

## Notes for review

- `onCloseFocus` returns focus to the trigger of the dialog opened last (`lastDialog` ref), else the page title; `closeDialog` also clears `hasDialogError`.
- `busyAction` is state, cleared on the re-read edge, on session end and on Activity cleanup.
- Next.js docs consulted as the plan cites (route.md, use-router.md); no new API used.
