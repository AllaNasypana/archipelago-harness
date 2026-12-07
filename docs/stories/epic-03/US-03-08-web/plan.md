---
artifact_type: implementation_plan
story: US-03-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T21:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
---

# US-03-08-web — Plan

## Approach

Widen the US-03-07-web Archive / Restore machinery instead of copying it. `callGoalTransition` takes extra expected 409 codes; two thin adapters and two route handlers copy `archive` / `restore`. `postGoalTransition` learns one new outcome, `goal_changed`, for `complete` / `reopen` only. `useGoalState` swaps `dialogOpen` / `hasArchiveError` for a `dialog` kind and one error flag, adds `complete()` / `reopen()` and judges Complete on the re-read edge like Archive. A new `CompleteGoalDialog` mirrors `ArchiveGoalDialog`; `GoalStateActions` renders the lifecycle buttons and takes the Edit link as `children`, so the spec's order (Complete/Reopen, Edit, Archive) holds. No new dependency, route, token or style class.

## Changes

Order: types → utils → requests → adapters → hook → components → BFF → i18n.

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | modify `features/goals/types.ts` | `GoalTransition` += `'complete' \| 'reopen'`; `GoalTransitionOutcome` += `{ kind: 'goal_changed' }`; `PendingGoalCall.outcome` += `'goal_changed'` | 5-9 |
| 2 | modify `features/goals/utils/goal-view-state.ts` | add `canCompleteGoal(goal: Goal): boolean` (active, progress 100, `isGoalEditable`) and `canReopenGoal(goal: Goal): boolean` (completed, `isGoalEditable`) | 1, 4 |
| 3 | modify `features/goals/requests/post-goal-transition.ts` | on `409`: `project_archived` as now; `goal_archived` / `goal_progress_below_100` → `{ kind: 'goal_changed' }` only when `action` is `complete` / `reopen`, else `unexpected` | 7, 9 |
| 4 | modify `lib/api/call-goal-transition.ts` | signature `callGoalTransition(id: string, path: string, expected409: readonly string[] = [])`; adds `[409, code]` per extra code to `expected`. Archive / Restore callers unchanged | 9 |
| 5 | create `lib/api/complete-goal.ts` | `completeGoal(id: string): Promise<Result<{ id: string }>>`; `PATH satisfies CompleteGoalData['url']`; extra codes `goal_archived`, `goal_progress_below_100` | 9 |
| 6 | create `lib/api/reopen-goal.ts` | `reopenGoal(id: string): Promise<Result<{ id: string }>>`; `PATH satisfies ReopenGoalData['url']`; extra code `goal_archived` | 9 |
| 7 | modify `features/goals/hooks/use-goal-state.ts` | args `{ id, archived, canComplete, canReopen }`. State `dialog: 'archive' \| 'complete' \| null`, one `hasDialogError`, new `busyAction: GoalTransition \| null` (set in `run`, cleared on the re-read edge and every early return). Returns `dialog`, `openDialog(kind)`, `closeDialog()`, `archive/restore/complete/reopen()`, `isBusy`, `busyAction`, `hasDialogError`, `archiveButton`, `completeButton`, `onCloseFocus`. Judging per spec → `useGoalState` | 2, 3, 5-8 |
| 8 | create `features/goals/components/complete-goal-dialog.tsx` | `CompleteGoalDialog(props: { name; progress: number; open; isBusy; hasError; onOpenChange; onConfirm; onCloseFocus })`, shaped like `archive-goal-dialog.tsx`; four bullets, `formatPercent(locale, progress)`, confirm icon `circle-check` | 2, 3, 6, 8 |
| 9 | modify `features/goals/components/goal-state-actions.tsx` | new props `progress`, `canComplete`, `canReopen`, `children`. Render: Restore \| Mark as Completed (primary, ref `completeButton`) \| Reopen Goal (`outline`, `keepFocus`, `isLoading={busyAction === 'reopen'}`, aria disabled via lock only) \| `children` \| Archive. Mounts both dialogs | 1-8 |
| 10 | modify `features/goals/components/goal-details.tsx` | pass `progress`, `canComplete={canCompleteGoal(goal)}`, `canReopen={canReopenGoal(goal)}`; Edit link becomes `children` (conditional on `isGoalEditable`). `GoalEditLink` unchanged | 1, 4 |
| 11 | create `app/api/goals/[id]/complete/route.ts` | `POST = withSameOrigin(...)`, copy of `archive/route.ts` with `completeGoal` | 9 |
| 12 | create `app/api/goals/[id]/reopen/route.ts` | same with `reopenGoal` | 9 |
| 13 | modify `features/i18n/messages/en.json`, `uk.json` | keys of spec → Strings under `goals.details` (`complete`, `reopen`, `completeDialog.*`, `completeProjectArchived`, `reopenProjectArchived`, `goalChangedNotCompleted`, `goalChangedNotReopened`) | 10 |
| 14 | modify callers of `GoalStateActions` / `useGoalState` and their specs (`goal-state-actions.spec.tsx`, `use-goal-state.spec.tsx`, `goal-details.spec.tsx`) | only where the widened props or return names break them (`dialogOpen` → `dialog`, `hasArchiveError` → `hasDialogError`); no behavior change for Archive / Restore | 1-8 |

## Impact

- Archive / Restore: same calls, toasts, focus and tests; only the hook's return names change (row 7, 14).
- `callGoalTransition` default `[]` keeps `archive-goal` / `restore-goal` and their specs untouched.
- Edit link moves inside `GoalStateActions`; its visibility rule (`isGoalEditable`) is unchanged, and the empty wrapper still hides via `empty:hidden`.
- F4 (spec-review): Reopen's `isLoading` follows `busyAction === 'reopen'`, not `isBusy`, so an Archive call on a Completed Goal leaves Reopen not `aria-busy`. The second-press lock stays on the ref lock and `isBusy`. Mark as Completed's confirm and Archive's confirm use `isBusy` inside their own dialog (only one dialog is open at a time).
- Generated `packages/api-client` is not edited; `CompleteGoalData` / `ReopenGoalData` already exist.
- No change to `bff` schema, no new env, no new dependency.

## Migration

None.

## Decisions

- Re-read: `router.refresh()` in `startTransition`, as today (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).
- Route handlers per `.../03-file-conventions/route.md`; same shape as `archive/route.ts`.
- Dialog is local state, not a URL dialog (pattern 03, spec R4).
- `busyAction` is state, not a ref read in render (pattern 01 React Compiler, ADR-003). No manual memoization.
- `GoalStateActions` is kept whole: with two dialogs it stays below the pattern 08 size; if the implementor finds it over, split the lifecycle buttons into a sibling (spec Open points). No new ADR needed.

## AC → test matrix

Specs sit beside the code (pattern 12); reads mocked at 100% (C2).

| AC | Level | Test file | Cases |
|---|---|---|---|
| 1, 4 | unit | `features/goals/utils/goal-view-state.spec.ts` | `canCompleteGoal`: active 100 / 99 / completed / archived / project archived; `canReopenGoal`: completed / active / archived / project archived |
| 1, 4 | component | `features/goals/components/goal-details.spec.tsx` | action order Complete, Edit, Archive; Reopen, Edit, Archive (`outline`); hints `at-max` / `locked`; absent at 99, archived, project archived; `uk` labels |
| 2, 3 | component | `features/goals/components/complete-goal-dialog.spec.tsx` | pattern 12 dialog set: focus on Cancel; Tab / Shift+Tab wrap; outside `aria-hidden`, dialog not; outside `.focus()` pulled back; Cancel / Escape / outside click close; percent via `formatPercent`; four bullets; `uk` |
| 2, 3 | component | `features/goals/components/goal-state-actions.spec.tsx` | open → Cancel focus returns to Mark as Completed; confirm → closed, focus on title, no toast |
| 5, 6 | component | `features/goals/components/goal-state-actions.spec.tsx` | Reopen runs without dialog; success: focus on title, no toast; unexpected: destructive toast, focus stays; banner inside dialog; Archive pending on Completed Goal → Reopen not `aria-busy` (F4) |
| 5-8 | hook | `features/goals/hooks/use-goal-state.spec.tsx` | complete: done; unexpected keeps dialog + alert; unexpected and `!canComplete` → close, then `completeDialog.error`; `project_archived`, `goal_changed` → close, focus title, then warning (never while open); reopen: unexpected toast, `project_archived`, `goal_changed` toasts, focus stays vs title when `!canReopen`; double press; pending (Cancel disabled, Escape ignored); no retry; 200 repeat = done; Activity cleanup |
| 7, 8 | unit | `features/goals/requests/post-goal-transition.spec.ts` | complete/reopen: 409 `goal_archived`, `goal_progress_below_100` → `goal_changed`; archive/restore: same codes → `unexpected`; `project_archived`; 401 ended; network error; 500 |
| 9 | unit | `lib/api/call-goal-transition.spec.ts` | extra 409 code passed as expected failure; default `[]` leaves unknown 409 `unexpected`; 401s; malformed 200 |
| 9 | unit | `lib/api/complete-goal.spec.ts`, `lib/api/reopen-goal.spec.ts` | path; per-endpoint 409 codes (Reopen refuses `goal_progress_below_100` as unexpected); 200 `{ id }` |
| 9 | route handler | `app/api/goals/[id]/complete/route.spec.ts`, `app/api/goals/[id]/reopen/route.spec.ts` | cross-origin → rejected before API call; body unread; 200 `{ id }`; 401 via `sessionFailureResponse`; 409 codes with own `code`; other → unexpected |
| 10 | unit | existing locale parity spec; `uk` assertions in the component specs above | every new key in `en` and `uk` |
| 10 | manual | `tests.md` row: 320 px, Goal Details with the dialog open, no horizontal scroll. Evidence: screenshot or recorded width | steps by `HUMAN_ACCEPTANCE`; recorded `not met` until made |
| 3, 5 | manual | `tests.md` row: Goal set to 100% by `UPDATE app.goals SET progress = 100 WHERE id = '<id>'` on the local dev DB, then Complete → Reopen | evidence in `implementation.md` (C2); recorded `not met` until made |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`, `lint`, `test`, `pnpm format:check`.
- `pnpm build` (two new route handlers).
- Archive / Restore specs (`archive-goal-dialog.spec.tsx`, `archive/route.spec.ts`, `restore/route.spec.ts`) pass unchanged: no regression.
