---
artifact_type: test_report
story: US-03-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T21:54:08Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T21:53:13Z, from: IMPLEMENTATION, key: test_gap }
---

# US-03-08-web — Tests

Paths are under `apps/web/src/`. "New" = new file; "ext" = existing spec extended.

## Tests

| AC | Test file | Test name (group) | Level |
|---|---|---|---|
| 1, 4 | features/goals/utils/goal-view-state.spec.ts (ext) | `canCompleteGoal`, `canReopenGoal` tables | unit |
| 1, 4 | features/goals/components/goal-details.spec.tsx (ext) | Complete and Reopen actions: order, variants, hints, absent at 99 / archived / project archived, en + uk | component |
| 1, 4 | features/goals/components/goal-state-actions.spec.tsx (ext) | lifecycle buttons: order with Edit child, icons, outline, absent cases, en + uk | component |
| 2 | features/goals/components/complete-goal-dialog.spec.tsx (new) | content (name, four bullets, percent via `formatPercent`, en + uk), focus on Cancel, outline / default, icon, close asks | component |
| 2, 3 | features/goals/components/goal-state-actions.spec.tsx | Complete dialog: Cancel focus; Cancel / Esc / outside close and focus return; Tab wrap; aria-hidden outside; focus pulled back | component |
| 3, 8 | goal-state-actions.spec.tsx | confirm: POST, busy, Cancel disabled, Esc / outside ignored, re-read, title focus, no toast; second click one call | component |
| 5 | goal-state-actions.spec.tsx | Reopen: no dialog, POST, loading + focus kept, success to title, no toast | component |
| 6 | goal-state-actions.spec.tsx | Complete failure: alert en / uk in dialog, close + destructive toast when Complete gone; Reopen failure toast, focus stays | component |
| 7 | goal-state-actions.spec.tsx | Complete 409 (3 codes, en / uk): no toast while open, then close, title, warning toast; Reopen 409 toasts | component |
| F4 | goal-state-actions.spec.tsx | Archive pending on a Completed Goal leaves Reopen not `aria-busy` | component |
| 2-8 | features/goals/hooks/use-goal-state.spec.tsx (ext) | Complete dialog / done / failure / 409 order; Reopen done / failure / 409 / focus; lock across all four actions; 401 redirect; Activity; `busyAction`; existing Archive / Restore cases renamed to `dialog`, `hasDialogError` | hook |
| 7, 9 | features/goals/requests/post-goal-transition.spec.ts (ext) | complete / reopen URL and body; 409 codes to `goal_changed`; archive / restore never `goal_changed`; 401; other failures | unit |
| 9 | lib/api/call-goal-transition.spec.ts (ext) | extra expected 409 codes; default `[]`; project_archived and 401 kept; other status | unit |
| 9 | lib/api/complete-goal.spec.ts, lib/api/reopen-goal.spec.ts (new) | path and per-endpoint 409 codes passed to `callGoalTransition` | unit |
| 9 | app/api/goals/[id]/complete/route.spec.ts, .../reopen/route.spec.ts (new) | origin, forwarding, body unread, 200 `{ id }`, failures, 409 codes with own `code` (Reopen refuses `goal_progress_below_100`), 401, privacy | route handler |
| 10 | component specs above | `uk` rendering of every new label, bullet, alert and toast; locale parity spec (existing) stays the key-set check | component |
| 10 | manual | 320 px, Goal Details with the Complete dialog open: no horizontal scroll. Steps: run the app, open a Goal at 100%, set the viewport to 320 px, press Mark as Completed. Evidence: screenshot or recorded width. Status: **not met** (HUMAN_ACCEPTANCE) | manual |
| 3, 5 | manual | Set a Goal to 100% (`UPDATE app.goals SET progress = 100 WHERE id = '<id>'`, local dev DB), then Complete → Reopen in the browser. Evidence in `implementation.md`. Status: **not met** | manual |

## Stubs

Created so imports resolve; each throws `not implemented` and is replaced by IMPLEMENTATION:

- `lib/api/complete-goal.ts`, `lib/api/reopen-goal.ts` (`completeGoal` / `reopenGoal`)
- `app/api/goals/[id]/complete/route.ts`, `.../reopen/route.ts` (`POST`)
- `features/goals/components/complete-goal-dialog.tsx` (`CompleteGoalDialog`)

`canCompleteGoal` / `canReopenGoal` are not stubbed: the missing export fails the test as "not a function".

## Existing specs changed

`use-goal-state.spec.tsx`: `dialogOpen` → `dialog`, `openDialog()` → `openDialog('archive')`, `hasArchiveError` → `hasDialogError`, `renderState` takes `archived / canComplete / canReopen` (plan row 14). `goal-state-actions.spec.tsx`: renders the new props and an Edit child. Archive / Restore assertions are otherwise untouched. `goal-details.spec.tsx`: the US-03-07-web case for a Completed Goal of an Active Project now expects `['Reopen Goal', 'Archive']` (this story's AC-4; renamed "shows Reopen Goal, then Archive, for a Completed Goal of an Active Project (AC-1; US-03-08-web AC-4)"); the other existing cases (e.g. only Archive for an Active Goal at 72%) stay valid.

## Red run

Command: `pnpm exec vitest run src/features/goals src/lib/api src/app/api/goals` (apps/web), exit 1; 11 files failed, 93 passed; 183 tests failed.

- complete / reopen `route.spec.ts` (28 each): `Error: not implemented` from the route stub.
- `complete-goal-dialog.spec.tsx` (17), `complete-goal.spec.ts`, `reopen-goal.spec.ts`: `not implemented` from the stubs.
- `goal-view-state.spec.ts` (14): `canCompleteGoal / canReopenGoal is not a function`.
- `post-goal-transition.spec.ts` (3): 409 `goal_archived` / `goal_progress_below_100` give `unexpected`, not `goal_changed`.
- `call-goal-transition.spec.ts` (2): extra 409 code not passed through (500 unexpected).
- `goal-details.spec.tsx` (4), `goal-state-actions.spec.tsx` (30): Mark as Completed / Reopen Goal buttons not found.
- `use-goal-state.spec.tsx` (55): `dialog`, `hasDialogError`, `completeButton`, `complete()`, `reopen()` undefined; the renamed Archive / Restore cases fail on the same missing names.

Pass on entry (negative or unchanged behavior, expected): absent-button cases, `archive` / `restore` never `goal_changed`, unchanged Archive / Restore component cases, locale parity.

## Green on entry

Re-entry round 2 (`test_gap`): the corrected `goal-details.spec.tsx` case passes on entry, because `GoalDetails` already renders Reopen Goal for a Completed Goal (implementation row 9, 10). Run: `pnpm exec vitest run src/features/goals src/lib/api src/app/api/goals` (apps/web), exit 0, 104 files, 2469 tests passed; full `pnpm exec vitest run` (apps/web), exit 0, 379 files, 6465 tests passed.

## Feedback addressed

- **test_gap** (`goal-details.spec.tsx`, "shows Archive for a Completed Goal of an Active Project (AC-1)"): expectation changed from `['Archive']` to `['Reopen Goal', 'Archive']` and the name updated to cite AC-4; no other test changed. `goal-state-actions.spec.tsx` hash differs from version 1 because of IMPLEMENTATION's recorded F4 selector repair (`implementation.md` → Test repairs), not this round.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| features/goals/components/goal-details.spec.tsx | c823d1aa4bc0403863ec546de046b8e79aab2bf837f42d654383ade1b64287c3 |
| features/goals/components/goal-state-actions.spec.tsx | 1f0d91b6c438648da42c2509b6bf2e74b70e35dcbc582925b56980d6e6b7f85e |
| features/goals/components/complete-goal-dialog.spec.tsx | 693b43ee0473e50a462f7e272c445047b8fea551a1a21aaf7bcba06a597be53c |
| features/goals/hooks/use-goal-state.spec.tsx | 939d65042eabf211e2461b9d50788693e044b8b4e8f5e323c54791e4b8c0825c |
| features/goals/requests/post-goal-transition.spec.ts | bc9a4259efa58e01585b09169e5f3550b0a9ddb220732dd8956fc8b437a1b11f |
| features/goals/utils/goal-view-state.spec.ts | 271662295914cdfd93fb8928c96abe045c8024b99985494ed625ae1d0083ead5 |
| lib/api/call-goal-transition.spec.ts | aeb19c5214fc1f09ef76c80f7f2e9f967712be375f3d46af7d69b122568f74d1 |
| lib/api/complete-goal.spec.ts | 3c4401887ae655ffcc2ff3fd24c252d85398f451d4a00e1d7c02a759deefe959 |
| lib/api/reopen-goal.spec.ts | 59e925a42ff4db237e7465040c044053925b11122b63f874020376a90696c0cd |
| app/api/goals/[id]/complete/route.spec.ts | 89eed3c52e090dca948d408b588b53406b9e81a8b76f978fbaaffd1d428a84cd |
| app/api/goals/[id]/reopen/route.spec.ts | aca741b509725d59ed34d50012f4eab64ff0b4172e29a774d90808311b589e65 |
