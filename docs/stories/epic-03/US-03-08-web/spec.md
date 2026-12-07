---
artifact_type: specification
story: US-03-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T21:41:22Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T21:40:54Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-08-web — Complete and reopen on Goal Details

## Summary

Goal Details gains **Mark as Completed** (primary, behind a confirmation dialog) for an Active Goal at 100% and **Reopen Goal** (immediate) for a Completed Goal, both through new same-origin BFF `POST` routes to the delivered `completeGoal` / `reopenGoal` endpoints. The Archive / Restore machinery of US-03-07-web is widened, not duplicated.

## Acceptance criteria

- **AC-1** Given an Active, non-archived Goal at progress 100 of an Active Project, then the header shows **Mark as Completed** (primary, `circle-check`), Edit, Archive in that order and the Progress section shows the `at-max` hint. Below 100, for an archived Goal, or under an archived Project, Mark as Completed is not rendered. _(GOAL-AC-23, FR-019, BR-010, BR-011)_
- **AC-2** Given Mark as Completed is pressed, then a confirmation dialog opens with the focus on Cancel and lists four consequences. Cancel, Escape or an outside click close it, change nothing and return the focus to Mark as Completed. _(GOAL-AC-23, GOAL-AC-24, GOAL-AC-43, NFR-005, README → Dialogs)_
- **AC-3** Given the dialog is confirmed and the call succeeds, then after the re-read the dialog is closed, the page shows Completed with the focus on the page title, and no toast is shown. _(GF-05, FR-049, R5)_
- **AC-4** Given a Completed, non-archived Goal of an Active Project, then the actions are **Reopen Goal** (`rotate-ccw`), Edit, Archive, all `outline`, and the Progress section shows the `locked` hint. Reopen Goal is not rendered for an Active Goal, an archived Goal or under an archived Project. _(GOAL-AC-25, §6.1 correction 4)_
- **AC-5** Given Reopen Goal is pressed, then it runs at once with no confirmation; on success the re-read page shows Active with the same progress, the focus is on the page title and no toast is shown. _(GOAL-AC-26, GF-06, FR-049, R6)_
- **AC-6** Given an unexpected failure (any error that is not an expected `409` or an ended session), then: Complete keeps the dialog open with a destructive `Banner` inside it and no toast; Reopen shows a destructive `errors.unexpected` toast, the Goal stays Completed and the focus stays on Reopen Goal. The re-read still runs and nothing is retried. If the re-read no longer offers Complete, the dialog closes (focus to title), then the destructive toast `completeDialog.error` appears, as for Archive. _(FR-049, ADR-016 §6, R7, R8)_
- **AC-7** Given a `409` with `project_archived` (Complete, Reopen), `goal_archived` (Complete, Reopen) or `goal_progress_below_100` (Complete), then the page is re-read, one `warning` toast (strings below) is shown with no "try again", and the re-read page offers what is possible now. Complete: when the re-read ends the dialog closes, the focus moves to the page title, and only then the toast appears; never while the modal is open (as Archive, US-03-07-web AC-6). Reopen (no modal): the toast appears when the call answers; the focus stays on Reopen Goal while it is still rendered, otherwise goes to the page title. _(D-03-08, D-03-28, D-03-30, C1, R9, NFR-005)_
- **AC-8** Given a call is pending, then Mark as Completed's confirm and Reopen Goal show `isLoading`, Cancel is disabled, Escape and an outside click do not close the dialog, and a second press starts no second call until the re-read ends; the BFF or the hook never repeats a call on its own. A `200` for a Goal already in the target state is shown as the re-read state. _(NFR-003, ADR-016 §4, §6, D-03-27, D-03-29, R10, R11)_
- **AC-9** Given `POST /api/goals/[id]/complete` and `/reopen`, then each: rejects a cross-origin request before any API call; never reads the browser body; answers `200 { id }` on success; maps `401` / ended session through `sessionFailureResponse`; passes `409` with the codes of AC-7 as an expected failure (own `code` in the BFF body); every other failure is `unexpected`. _(AGENTS.md §3.3, §3.5, patterns 07, 11)_
- **AC-10** Given `en` and `uk`, then every new string exists in both, and no screen has horizontal scroll at 320 px (dialog included). _(BR-032, NFR-006, GOAL-AC-42)_

## Out of scope

- A control that sets progress, Progress Events, Progress History, blocking Contributions (GOAL-AC-22, 25, 29; EPIC-04/05, D-03-05). `locked` / `at-max` hints already exist; only their rendering is tested.
- Edit of a Completed Goal (US-03-06-web); Archive / Restore behavior stays unchanged (no regression).
- A seed script or test-only endpoint for a Goal at 100% (C2).
- Shared validation vectors: no input (api spec → Shared vectors: none).

## Design — web

### Route

No new page; `/goals/[id]` stays a Server Component read (ADR-019), client part `GoalStateActions`. Two new route handlers per `route.ts` (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`). Re-read: `router.refresh()` in `startTransition` (`.../04-functions/use-router.md`). The dialog is local state, not a URL dialog (pattern 03; R4).

### Components

By file role (pattern 08), under `apps/web/src/`:

- `app/api/goals/[id]/complete/route.ts` (handler): new; copy of `archive/route.ts` with `completeGoal`
- `app/api/goals/[id]/reopen/route.ts` (handler): same with `reopenGoal`
- `lib/api/complete-goal.ts`, `lib/api/reopen-goal.ts` (adapter): new; `PATH … satisfies CompleteGoalData['url']` / `ReopenGoalData['url']`; `completeGoal(id)` / `reopenGoal(id)` return `Result<{ id: string }>` and pass the 409 codes of their endpoint
- `lib/api/call-goal-transition.ts` (adapter): `callGoalTransition(id, path, expected409?: readonly string[])`: `expected` keeps the 401s and `[409,'project_archived']` and adds `[409, code]` per extra code. Archive and Restore pass nothing (unchanged). Complete passes `['goal_archived','goal_progress_below_100']`, Reopen `['goal_archived']` (D-03-30)
- `features/goals/types.ts` (types): `GoalTransition` adds `'complete' | 'reopen'`; outcome adds `{ kind: 'goal_changed' }`; `PendingGoalCall.outcome` adds `'goal_changed'`
- `features/goals/requests/post-goal-transition.ts` (request): for `complete` / `reopen` only, a `409` with `goal_archived` or `goal_progress_below_100` → `{ kind: 'goal_changed' }`; for `archive` / `restore` any such code stays `unexpected`, so `goal_changed` reaches only Complete and Reopen (F2)
- `features/goals/utils/goal-view-state.ts` (util): add `canCompleteGoal(goal)` = `status === 'active' && progress === 100 && isGoalEditable(goal)`; `canReopenGoal(goal)` = `status === 'completed' && isGoalEditable(goal)` (R1, R2)
- `features/goals/hooks/use-goal-state.ts` (hook): widened (below)
- `features/goals/components/complete-goal-dialog.tsx` (UI): new; shaped like `archive-goal-dialog.tsx`: `ConfirmDialog`, `.consequence-list`, destructive `Banner` on error, Cancel `keepFocus`, confirm primary with `circle-check` and `isLoading`; props `name`, `progress`, `open`, `isBusy`, `hasError`, `onOpenChange`, `onConfirm`, `onCloseFocus`; percent via `formatPercent(locale, progress)`
- `features/goals/components/goal-state-actions.tsx` (UI): widened (below)
- `features/goals/components/goal-details.tsx` (UI): passes `progress`, `canComplete`, `canReopen` and the Edit link as `children` of `GoalStateActions` (replaces the separate `GoalEditLink` sibling)
- `features/i18n/messages/en.json`, `uk.json`: keys below

Reused unchanged: `ConfirmDialog`, `Button`, `Banner`, `focusPageTitle`, `showErrorToast`, `formatPercent`, `GoalProgress`.

**`GoalStateActions`** (always mounted, so a call survives the re-read) props: `id`, `name`, `archived`, `projectArchived`, `progress`, `canComplete`, `canReopen`, `children`. Render order: Restore Goal (archived, as now) | Mark as Completed (`canComplete`, primary, opens the dialog, ref `completeButton`) | Reopen Goal (`canReopen`, `outline`, `keepFocus`, `isLoading={isBusy}`, `onClick` → `reopen()`); then `children` (Edit link); then Archive (as now).

**`useGoalState({ id, archived, canComplete, canReopen })`** (`archived` stays the Archive / Restore judge):

- `dialog: 'archive' | 'complete' | null` replaces `dialogOpen`; `openDialog(kind)`, `closeDialog()`; one `hasDialogError` replaces `hasArchiveError` (reset on open, close, each run and Activity cleanup, as now). Return adds `complete()`, `reopen()` and `completeButton`; `onCloseFocus` returns focus to the trigger of the dialog that was open (`archiveButton` / `completeButton`), else the page title, and honors `closeToTitle` as now.
- `run(action)` keeps the synchronous lock and `visit` guard. It shows a toast only for the actions without a modal: `restore` / `reopen` → `unexpected` destructive `errors.unexpected`; `project_archived` warning `restoreProjectArchived` / `reopenProjectArchived`; `goal_changed` (reopen) warning `goalChangedNotReopened`. `archive` / `complete` only set the dialog error on `unexpected`; their toasts wait for the re-read edge.
- Judging on the re-read edge: `archive` unchanged. `complete`: `unexpected && canComplete` → dialog stays with its alert; any other outcome → `closeByHook()` (dialog closed, focus to title), then one toast: `project_archived` → warning `completeProjectArchived`, `goal_changed` → warning `goalChangedNotCompleted`, `unexpected` → destructive `completeDialog.error`, `done` → none. No toast while a modal is open (D-03-08, US-03-07-web AC-6). `reopen`: `done || !canReopen` → `focusPageTitle()`; otherwise focus stays on Reopen Goal.
- `isBusy` unchanged (`mutation.isPending || isRefreshing`).

### Form

None: no body, no `version` (api spec → Request DTO; ADR-012). Submit guard: AC-8.

### UI states

- Active, 100%: Mark as Completed (primary), Edit, Archive; `at-max` hint
- Active, below 100: Edit, Archive
- Completion dialog: title, intro with the Goal name, four bullets, Cancel (focused) + confirm
- Completing / Reopening: `isLoading`; Cancel disabled; dialog not dismissible
- Completion error: destructive `Banner` inside the open dialog; confirm usable again
- Completed: Reopen Goal, Edit, Archive (`outline`); `locked` hint
- Reopened: Active, same progress; no toast
- Reopen error: destructive toast `errors.unexpected` (existing toast); Goal stays Completed
- Refused (project archived / goal changed): page re-read, dialog closed, then warning toast; no retry
- Archived Goal and/or Project: unchanged; no lifecycle action

### Design

Mockup `docs/design/mockups/epic-03-goals/09-goal-details.html` (Active at 100%, Completion dialog + Completing / error, Completed, Reopening, Reopened, Reopen error, Project archived). README → EPIC-03 "Details", "Dialogs" (one primary; no confirmation or success notice for Reopen), Foundations → Messages, Mobile; §6.1 correction 4. App shell untouched; no new token or class.

### Strings

`goals.details` (en / uk). Existing `restore`, `archiveDialog`, `errors.unexpected`, `progressLocked`, `progressAtMax` are reused.

- `complete`: en "Mark as Completed" / uk "Позначити виконаною"
- `reopen`: en "Reopen Goal" / uk "Відкрити знову"
- `completeDialog.title`: en "Mark this goal as completed?" / uk "Позначити цю ціль виконаною?"
- `completeDialog.intro`: en "“{name}” will be marked as completed." / uk "Ціль «{name}» буде позначено виконаною."
- `completeDialog.progressLocked`: en "Its progress stays at {percent} and is locked." / uk "Її прогрес залишиться на рівні {percent} і буде заблокований."
- `completeDialog.blocksWork`: en "You can't add contributions or update progress until you reopen it." / uk "Доки ви не відкриєте її знову, не можна додавати внески чи оновлювати прогрес."
- `completeDialog.weeklyFocus`: en "If it is in your current Weekly Focus, it stays there until you change the plan in Weekly Focus." / uk "Якщо вона є в поточному Тижневому фокусі, то залишиться там, доки ви не зміните план у Тижневому фокусі."
- `completeDialog.nothingDeleted`: en "Nothing is deleted. You can reopen the goal at any time." / uk "Нічого не видаляється. Ціль можна відкрити знову будь-коли."
- `completeDialog.cancel`: en "Cancel" / uk "Скасувати"
- `completeDialog.confirm`: en "Mark as Completed" / uk "Позначити виконаною"
- `completeDialog.error`: en "Couldn't mark the goal as completed. Try again." / uk "Не вдалося позначити ціль виконаною. Спробуйте ще раз."
- `completeProjectArchived`: en "This goal's project was archived, so the goal wasn't marked as completed." / uk "Проєкт цієї цілі заархівували, тому ціль не позначено виконаною."
- `reopenProjectArchived`: en "This goal's project was archived, so the goal wasn't reopened." / uk "Проєкт цієї цілі заархівували, тому ціль не відкрито знову."
- `goalChangedNotCompleted`: en "This goal was changed elsewhere, so it wasn't marked as completed." / uk "Цю ціль змінили в іншому місці, тому її не позначено виконаною."
- `goalChangedNotReopened`: en "This goal was changed elsewhere, so it wasn't reopened." / uk "Цю ціль змінили в іншому місці, тому її не відкрито знову."

Percent via `formatPercent` (ADR-020); `uk` keys = `en` keys.

### BFF and data

- Browser → BFF: `POST /api/goals/{id}/complete` and `/reopen` via `postGoalTransition(id, action, redirectIfEnded)`; `withSameOrigin`, body never read (pattern 11)
- BFF → api: `POST /api/v1/goals/{id}/complete` / `/reopen` through `callGoalTransition` (server-only, bearer token from the session, no retry, no log); `CompleteGoalData` / `ReopenGoalData` of `@archipelago/api-client` for the path type; no body, no `version`
- 200: body must pass `isGoalBody`; BFF answers `{ id }`. A target-state repeat is also `200` (D-03-27, D-03-29)
- 409 expected: `project_archived`; `goal_archived`; `goal_progress_below_100` (Complete only) → BFF body with that `code`, browser outcome `project_archived` / `goal_changed` (pattern 07, D-03-30)
- 401: `session_invalid` / `session_expired` → `sessionFailureResponse`; browser outcome `session_ended` → `redirectIfEnded`, no re-read
- 403, 404, 400, 5xx, timeout, malformed body: `unexpected` (a 404 re-read renders Not Found)
- After each call: one re-read; no TanStack cache of the Goal (R14)

### Accessibility

Buttons only; the dialog is the Radix modal (focus trapped, page behind `aria-hidden`, D-03-08), opens on Cancel, Escape closes unless busy; no toast while it is open. Focus returns to the opener on cancel, else to the page title (09a). Pending: `aria-busy` via `Button isLoading`. Icons `aria-hidden`; banner and toasts carry text, not color alone. 320 px: header actions wrap; `ConfirmDialog` (AC-10).

### Tests

Specs beside the code, by role and name (pattern 12); reads mocked at 100% (C2).

- 1, 4: `goal-view-state.spec.ts` (both predicates, all state combinations); `goal-details.spec.tsx` (action order, variants, hints); `goal-state-actions.spec.tsx`
- 2, 3: `goal-state-actions.spec.tsx` + `complete-goal-dialog.spec.tsx`, the full pattern 12 dialog set (F3): focus on Cancel; Tab / Shift+Tab wrap; outside content under `[aria-hidden="true"]`, dialog not; `.focus()` outside pulled back; Cancel / Escape / outside click; focus return; success close, no toast
- 5, 6: `goal-state-actions.spec.tsx`, `use-goal-state.spec.tsx`: Reopen success, destructive toast, banner in dialog, close-and-toast when the re-read no longer offers the action
- 7, 8: `use-goal-state.spec.tsx`: each 409 code, per action, focus, warning toast text; Complete: no toast while the dialog is open, toast only after it closed with the focus on the title; Archive / Restore never get `goal_changed` (`post-goal-transition.spec.ts`); double press, pending (Cancel disabled, Escape ignored), no automatic retry
- 9: `complete/route.spec.ts`, `reopen/route.spec.ts`, `complete-goal.spec.ts`, `reopen-goal.spec.ts`, `call-goal-transition.spec.ts` (extra 409 codes), `post-goal-transition.spec.ts`
- 10: locale parity spec (existing) plus `uk` rendering assertions in the component specs; 320 px is a manual check

Manual (human, `HUMAN_ACCEPTANCE`): at 320 px no horizontal scroll on Goal Details with the dialog open, and the full Complete → Reopen path on a Goal set to 100% by one SQL statement for the local dev database (`UPDATE app.goals SET progress = 100 WHERE id = '<id>'`), recorded in `implementation.md` (C2).

## Open points

- `GoalStateActions` keeps its name; the planner may split the lifecycle buttons into a sibling if the file outgrows pattern 08.
- The Weekly Focus bullet follows the mockup, not R12's paraphrase.

## Feedback addressed

- **F1** (blocking): Complete's `project_archived` / `goal_changed` toasts moved from `run()` to the re-read edge, after `closeByHook()` (useGoalState bullets); AC-7 states the order; test row 7, 8 asserts it. Reopen keeps its toast in `run()`.
- **F2**: `goal_changed` is produced only for `complete` / `reopen` (`post-goal-transition.ts`); tested.
- **F3**: test row 2, 3 names the full pattern 12 dialog set.
