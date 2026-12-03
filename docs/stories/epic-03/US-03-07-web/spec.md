---
artifact_type: specification
story: US-03-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T20:34:09Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T20:33:33Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-07-web — Archive and restore on Goal Details

## Summary

Goal Details (`/goals/[id]`) gets Archive (a confirmation dialog listing the consequences) and
Restore Goal (immediate, no notification). Each calls a new same-origin BFF `POST`; the page is
then re-read on the server and shows the new state. The behavior copies Archive / Restore Project,
plus the `409 project_archived` case (D-03-28). Goal Details always mounts the actions island, so
a call in flight survives a re-read that shows no actions (C1).

## Acceptance criteria

- **AC-1** Given a non-archived Goal of an Active Project, then Goal Details shows Edit and Archive
  (`outline`, `archive` icon, never red, no Delete anywhere); Archive opens a dialog (local state,
  no route) listing the consequences (R3) with the focus on Cancel; its confirm button is the
  default variant. A non-archived Goal of an archived Project shows no actions. _(GOAL-AC-27,
  GOAL-AC-28, GOAL-AC-37, FR-020, epic §2.3 items 2, 3, 5, §6.1 corrections 7, 9, R1, R5)_
- **AC-2** Given the dialog, when I cancel (Cancel, Escape, outside click), then nothing changes,
  no call is made and the focus returns to Archive; when I confirm, then one
  `POST /api/goals/:id/archive` runs, the page is re-read, the dialog closes, the Archived state
  shows with the focus on the page title and no notification. A failure (`400`, `403`, `404`,
  `5xx`, network) shows an alert inside the dialog, which stays open with the focus kept; the page
  is re-read and, if it now shows Archived, the dialog closes (focus → title) with an error toast
  instead. _(GOAL-AC-43, FR-049, NFR-005, ADR-016 §6, R7, R9, R11, D-02-22)_
- **AC-3** Given an archived Goal of an Active Project, then Restore Goal (`default`,
  `archive-restore` icon) is the only action; it runs at once with no dialog and no notification,
  the re-read shows the earlier status and progress, and the focus moves to the page title. A
  failure shows an error toast (`errors.unexpected`) through `showErrorToast`; the Goal stays
  Archived and the focus stays on Restore Goal. _(GOAL-AC-33, FR-049, epic §2.3 items 6, 7, R6,
  R7)_
- **AC-4** Given an archived Goal of an archived Project, then Restore Goal is visible but disabled
  (`aria-disabled`, focusable, `aria-describedby` the "both archived" banner), pressing it makes no
  call, and the banner says to restore the Project first. _(GOAL-AC-34, BR-011, epic §2.4, §6
  screen 16, README "Archived parent")_
- **AC-5** Given a pending Archive or Restore, then its button shows pending (`isLoading`; Archive:
  Cancel disabled and the dialog not dismissible; Restore: `keepFocus`) and a second call cannot
  start until the re-read ends; after any outcome the page shows the current state; a repeat on a
  target state already reached is a success (`200`); no horizontal scroll at 320 px; every string
  in `en` and `uk`. _(NFR-003 D30, ADR-016 §4, §6, D-03-27, NFR-006, BR-032, GOAL-AC-42, R8, R10)_
- **AC-6** Given Archive or Restore answers `409 project_archived` (Project archived in another
  tab), then the page is re-read and a `warning` toast says the goal wasn't archived / restored,
  without "try again". Archive: when the re-read ends, the dialog closes, the focus moves to the
  page title, and only then the toast is shown (never while the modal is open, where it would sit
  behind `aria-hidden`). Restore: the focus stays on the now-disabled Restore Goal, or moves to the
  page title when the re-read shows the Goal not archived. _(D-03-28, D-03-07, D-03-25, D-03-08,
  NFR-005, BR-011, GOAL-AC-42)_

## Out of scope

- The Archived warning inside Weekly Focus (EPIC-06, R14); the dialog bullet is the only mention.
- Archive / Restore as Goals List row actions (R13; README "List row actions").
- Reopen, Mark as Completed (US-03-08-web); Delete Goal (GOAL-AC-37).
- Any api change: the contract is `US-03-07-api` spec (`archiveGoal`, `restoreGoal`, no body, no
  vector set). No TanStack query reads Goals, so no `QueryClient` invalidation (context → Caches);
  the re-read is `router.refresh()`. BR-010 and BR-032 need no extra code beyond AC-1, AC-5.

## Design — web

### Route

- Same route `/[locale]/(app)/goals/[id]`; no new page, no search param (pattern 03, epic §3.2).
  `GoalDetails` stays a Server Component and renders the client island `GoalStateActions`.
- `router.refresh()` inside `startTransition` (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).
- BFF routes `app/api/goals/[id]/archive/route.ts` and `restore/route.ts`, `POST` only
  (`.../03-file-conventions/route.md`).

### Components

- `features/goals/components/goal-details.tsx` — change: `actions` is always `<div className="flex flex-wrap gap-2 empty:hidden">` (no stray gap when empty) holding `GoalEditLink` (when `isGoalEditable`) then `<GoalStateActions>`; mounted for every state, same tree position (C1)
- `features/goals/components/goal-state-actions.tsx` — new, client, UI only. Props `{ id, name, archived, projectArchived }`; one `useGoalState` call. Archive (`outline`, `Archive`) when `!archived && !projectArchived`; Restore Goal (`ArchiveRestore`, `keepFocus`, `isLoading=isBusy`) when `archived`, `aria-disabled` + `aria-describedby=GOAL_BANNER_ID` when `projectArchived`; nothing else. Always renders `ArchiveGoalDialog`
- `features/goals/components/archive-goal-dialog.tsx` — new, client. `ConfirmDialog` (`isBusy`, `onCloseAutoFocus`), Cancel (`outline`, `keepFocus`, disabled while busy) + confirm (`default`, `Archive` icon, `isLoading`), the four consequence bullets as `<ul>`, `Banner tone="destructive"` when `hasError`; shape of `archive-project-dialog.tsx`
- `features/goals/components/goal-banner.tsx` — change: the `both-archived` banner gets `id={GOAL_BANNER_ID}`
- `components/ui/banner.tsx` — change: optional `id?: string` prop put on the root `div` (needed for `aria-describedby`)
- `features/goals/hooks/use-goal-state.ts` — new. Args `{ id, archived }`. TanStack `useMutation` with `mutationFn: postGoalTransition` (pattern 06), no `onSettled` invalidation (no Goals query; `isBusy` = `isPending` or the re-read). Same lifecycle as `useProjectState` (ref lock until the re-read ends, `visit` counter + `useLayoutEffect` cleanup for Activity, `useTransition` + `router.refresh()`, outcome judged on the edge where the re-read ends, toasts through `showErrorToast`, cleared at the next call). Returns `{ dialogOpen, openDialog, closeDialog, archive, restore, isBusy, hasArchiveError, archiveButton, onCloseFocus }`. Rules below
- `features/goals/requests/post-goal-transition.ts` — new. `postGoalTransition(id, action, redirectIfEnded): Promise<GoalTransitionOutcome>`; `fetch` `POST /api/goals/${id}/${action}`, no body; by status/`code`: `200` → `done`; `401` → `session_ended` if `redirectIfEnded(json)` else `unexpected`; body `code: 'project_archived'` → `project_archived`; anything else or a throw → `unexpected`. Never rejects
- `features/goals/types.ts` — add `GoalTransition` (`'archive'` or `'restore'`); `GoalTransitionOutcome` (`done`, `project_archived`, `session_ended`, `unexpected`); `PendingGoalCall = { action: GoalTransition; outcome: 'done' | 'project_archived' | 'unexpected' }`
- `features/goals/constants.ts` — add `GOAL_BANNER_ID = 'goal-both-archived-banner'`
- `lib/utils/focus-page-title.ts` (+ `.spec.ts`) — `focusPageTitle()`: `document.getElementById(PAGE_TITLE_ID)?.focus()`. A second feature now needs it, so it moves from `features/projects/utils/focus-project-title.ts` (pattern 08: shared code used by ≥2 features moves; no local copy). Its one importer, `features/projects/hooks/use-project-state.ts`, switches to it; `focus-project-title.ts` is deleted (it has no spec). The plan lists both projects files under Changes
- `lib/api/call-goal-transition.ts` — new, server-only: one body-less authenticated `POST` (shape of `call-project-transition.ts`), `200` body checked with `isGoalBody` → `{ ok: true, data: { id } }`; `apiFailure` `expected`: `[401, session_invalid]`, `[401, session_expired]`, `[409, project_archived]`; no retry, no log
- `lib/api/archive-goal.ts`, `lib/api/restore-goal.ts` — new, server-only: `PATH` `'/api/v1/goals/{id}/archive'` / `.../restore` `satisfies ArchiveGoalData['url']` / `RestoreGoalData['url']`; `(id) => callGoalTransition(id, PATH)`
- `app/api/goals/[id]/archive/route.ts`, `restore/route.ts` — new, copy of the project routes: `withSameOrigin`, body never read, `200 { id }`, failure through `sessionFailureResponse` (so `409 { code: 'project_archived' }` reaches the browser), `catch` → `unexpectedFailure`

No `index.ts` or `server.ts` change (the island is imported by `goal-details.tsx` directly). The
projects `useProjectState` is otherwise untouched.

#### `useGoalState` rules (judged once, on the re-read-ended edge, against the `archived` prop then shown)

- archive / `done`: now refresh; after the re-read: close dialog, focus title
- archive / `project_archived`: now refresh only (no toast, no alert); after the re-read: hook-driven close (`closeToTitle` set, dialog closed), focus title, then `warning` toast `archiveProjectArchived` in that same step, as the precedent's archive-error toast (D-03-28, D-03-08)
- archive / `unexpected`: now alert in the dialog, refresh; after the re-read: `archived` now true → hook-driven close, focus title, `destructive` toast `archiveDialog.error`; else the alert stays
- restore / `done`: now refresh; after the re-read: focus title
- restore / `project_archived`: now `warning` toast `restoreProjectArchived` (no modal is open), refresh; after the re-read: `archived` now false → focus title; else focus stays on the disabled Restore (D-03-28 "or the page title when the control is gone")
- restore / `unexpected`: now `destructive` toast `errors.unexpected`, refresh; after the re-read: `archived` now false → focus title; else focus stays on Restore
- any / `session_ended`: now `useSessionEndedRedirect` redirects; no refresh, no toast; after the re-read: —

- `onCloseFocus`: after a hook-driven close (`closeToTitle` ref, set by the three archive rows
  that close), focus the title even if the Archive button came back; after a user close (Cancel,
  Escape, outside click) focus `archiveButton`, or the title when that button no longer exists
  (NFR-005).
- The `isLocked` ref blocks a second call; a Restore press while `projectArchived` calls nothing
  (component guard, plus `aria-disabled`).

### Form

None. No input, no Zod schema, no shared vectors (US-03-07-api spec → Shared vectors).

### UI states

- Active / Completed, Project Active → Edit, Archive (`outline`)
- Archived, Project Active → Restore Goal (`default`) only; the existing "archived" banner
- Archived, Project archived → Restore Goal visible, disabled, described by the "both archived" banner
- Not archived, Project archived → no actions; the existing project-archived banner
- Archive dialog open → title, intro, four bullets, Cancel (focused), Archive Goal
- Archive pending / Restore pending → spinner + sr-only loading text on the button; Cancel disabled, Escape and outside click ignored / `aria-busy`
- Archive failed → destructive `Banner` with the dialog error under the bullets; dialog stays
- Restore failed / `409 project_archived` → error toast / warning toast (top right, 10 s, existing `Toaster`); page shows the re-read state
- Page loading / load error / not found → unchanged (existing gate, fallback, `goal-load-error`, `goal-not-found`)

### Design

- Mockup `docs/design/mockups/epic-03-goals/09-goal-details.html`: Archive dialog (+ pending,
  error), Archived, Restore (pending, restored, error), Project archived, Goal and Project
  archived. Corrections applied: §6.1 6, 7, 9 (no "remove it in Reflection" text; Archive never
  looks like Delete); README Foundations "confirmation", "Actions", "Dialogs", "Messages", EPIC-03
  "Details actions", "Dialogs", "Archived parent". The README wins over the mockup.
- Reused, no new token or class: `ConfirmDialog`, `Button`, `Banner`, `error-toast`; icons
  `Archive`, `ArchiveRestore` (as the project precedent). App shell untouched.
- Header actions wrap on a phone (`flex-wrap`); the dialog is `max-w-md`; no fixed widths, so no
  horizontal scroll at 320 px (NFR-006, epic mobile gate).

### Strings

New keys in `features/i18n/messages/en.json` and `uk.json` under `goals.details` (the copy is
from mockup 09, R3, R4). `{name}` is the Goal name.

- `archive`: Archive / Архівувати
- `restore`: Restore Goal / Відновити ціль
- `archiveDialog.title`: Archive this goal? / Архівувати цю ціль?
- `archiveDialog.intro`: “{name}” will be archived. / Ціль «{name}» буде архівовано.
- `archiveDialog.readOnly`: It becomes read-only and keeps its status and progress. / Вона стане доступною лише для перегляду та збереже свій статус і прогрес.
- `archiveDialog.blocksWork`: You can't add contributions or update progress until you restore it. / Доки ви її не відновите, не можна додавати внески чи оновлювати прогрес.
- `archiveDialog.weeklyFocus`: If it is in your current Weekly Focus, it stays there, marked Archived. / Якщо вона є в поточному Тижневому фокусі, то залишиться в ньому з позначкою «Архівна».
- `archiveDialog.nothingDeleted`: Nothing is deleted. You can restore the goal at any time. / Нічого не видаляється. Ціль можна відновити будь-коли.
- `archiveDialog.cancel`: Cancel / Скасувати
- `archiveDialog.confirm`: Archive Goal / Архівувати ціль
- `archiveDialog.error`: Couldn't archive the goal. Try again. / Не вдалося архівувати ціль. Спробуйте ще раз.
- `archiveProjectArchived` (D-03-28): This goal's project was archived, so the goal wasn't archived. / Проєкт цієї цілі заархівували, тому ціль не архівовано.
- `restoreProjectArchived` (D-03-28): This goal's project was archived, so the goal wasn't restored. / Проєкт цієї цілі заархівували, тому ціль не відновлено.

Restore failure uses the existing `errors.unexpected`. The en/uk key parity of the new keys is
checked by the existing `features/i18n/utils/messages.spec.ts` ("en and uk have the same keys").

### BFF and data

- `POST /api/goals/:id/archive`: `POST /api/v1/goals/:id/archive` / `200 { id }`; failures as `bffErrorResponse` (`{ code }`)
- `POST /api/goals/:id/restore`: `POST /api/v1/goals/:id/restore` / same

- `401 session_invalid` / `session_expired`: same; `endSession()` runs / redirect through `useSessionEndedRedirect` (pattern 11)
- `409 project_archived`: `project_archived` (expected, D-03-28) / warning toast (AC-6)
- `400 validation_failed`, `403 forbidden`, `404 goal_not_found`, `5xx`, timeout, bad body: `unexpected` (R11) / dialog alert / error toast; the re-read then shows Not Found or Access Denied via `requireGoal`

- Same-origin check (`withSameOrigin`, CSRF), token only server-side, `Authorization` never
  reaches the browser; nothing is logged. A repeat on the target state answers `200` and is a
  success (D-03-27). The BFF and the hook never retry (ADR-016 §6); the user repeats the action.
- `isGoalBody` guards the `200` body; an unreadable body is `unexpected`.

### Accessibility

- Archive and Restore are native buttons; the dialog is the Radix modal of `ConfirmDialog`
  (focus trapped and looped, content behind `aria-hidden`, D-03-08), opens on Cancel, Escape and
  Cancel close it (NFR-005). Close focus rules: AC-2, AC-6.
- Disabled Restore stays focusable (`aria-disabled`) and is described by the banner; the pending
  state is announced by the button's `aria-busy` and sr-only text; toasts use the polite region.
- State is never color alone: the Archived badge and banner text remain; the confirm button has a
  text label and an icon.

## Open points

- The plan decides the exact test files (ADR-001): `goal-state-actions`, `archive-goal-dialog`,
  `use-goal-state` (focus, lock, Activity reset, the rules above), `post-goal-transition`, the two
  route handlers, `call-goal-transition`, `focus-page-title`, banner `id`, message parity. The
  real-browser focus and 320 px checks, if automated tests cannot prove them, are manual rows.
- Moving `focusProjectTitle` touches two projects files (pure move, behavior unchanged).

## Feedback addressed

- **F1** (blocking): the Archive `409 project_archived` toast is no longer shown "now"; it is shown
  when the re-read ends, after the hook closes the dialog and focuses the title (AC-6, rules row);
  the hook-driven close (`closeToTitle`) keeps `onCloseFocus` on the title.
- **F2**: Restore `project_archived` focuses the title when the re-read shows the Goal not archived.
- **F3**: `useGoalState` names `useMutation` with `postGoalTransition`, no invalidation.
- **F4**: local-copy option dropped; the one importer named; only the `.ts` is deleted.
- **F5**: the actions wrapper gets `empty:hidden`.
- **F6**: parity check is `features/i18n/utils/messages.spec.ts`.
