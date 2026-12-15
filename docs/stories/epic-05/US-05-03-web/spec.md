---
artifact_type: specification
story: US-05-03-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-12T19:37:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T18:58:19Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-12T19:06:00Z, from: HUMAN_SPEC_APPROVAL, comment: "з врахуваннят 1-4" }
  - { at: 2026-12-12T19:35:18Z, from: HUMAN_SPEC_APPROVAL, comment: "b (F8 option b)" }
---

# US-05-03-web — Show a stale or refused save in Update Progress

## Summary

The Update Progress dialog (US-05-02-web) learns the `409` answers of US-05-02-api and
US-05-03-api: a stale save shows the re-read percentage and Reload Current Progress; a refused one
locks the dialog. Nothing is retried (ADR-012 Web, ADR-016 §6).

## Acceptance criteria

- **AC-1** Given a save answered `409 stale_write`, then the dialog stays open and busy (Save
  `isLoading`, Cancel and every close blocked) while the page is re-read; when the re-read brings a
  `version` other than the one the dialog sent, it shows the stale state: the warning Banner with
  that re-read percentage and **Reload Current Progress**, the value it stood on struck through
  with an **Outdated** badge, the slider and the field disabled with the typed value kept, the Note
  editable, Save `aria-disabled`. One PATCH only. _(story AC-1; PRG-AC-36, 37; PF-06; §3.3; §6 row
  08; NFR-003; ADR-012; R3, R6)_
- **AC-2** Given the stale state, when Reload Current Progress is pressed, then the Goal is read
  again (C2) while the button shows Reloading (`isLoading`, label kept; only Reload is pending:
  Cancel and every close path stay as in the stale state, AC-5); then the current value, the
  slider and the field take that read's percentage, the dialog stands on its `version`, the Note
  is kept, the Banner is gone, an `sr-only` status says "Current progress reloaded: {percent}",
  and Save stays blocked until the value differs from it; the next save sends that `version`.
  _(story AC-2; PRG-AC-37; §3.3; §6 row 16, §6 correction; R4; C2)_
- **AC-3** Given a save answered `409 goal_completed`, `goal_archived` or `project_archived`, or a
  re-read of AC-1 or AC-2 that finds the Goal not updatable (`canUpdateGoalProgress` false, C3),
  then the dialog shows one warning Banner, the slider and the field are disabled, the Note is
  read-only (its text kept, focusable, selectable and copyable, not editable), and **Close** is
  the only action; after Close — also when Close comes before the page re-read ends — Goal
  Details shows the Goal's new state with no Update Progress, and the focus is on the page title.
  _(story AC-3; PRG-AC-24, 26, 27, 39; BR-009, BR-010, BR-011; §2.1 rules 7–8; §3.1; R7, R8; C3;
  owner 3, 4)_
- **AC-4** Given the stale state the focus is on Reload Current Progress; given the locked state,
  on Close; after a completed Reload, on the slider; every new text exists in `en` and `uk`.
  _(story AC-4; NFR-005; BR-032; R1, R2; C4)_
- **AC-5** Given Esc, an outside click or the close control: locked → closes with no question;
  stale → Stay on Page / Discard Changes when the percentage or the Note differs from the opening
  values; after a Reload the reloaded percentage is the baseline and a non-empty Note still counts
  as a change; Cancel never asks. Browser Back asks by the same rule at every moment, also while
  the re-read of AC-1 or the Reload of AC-2 runs. _(story AC-5; FR-050; §3.2; C5; owner 2)_
- **AC-6** Given the re-read of AC-1 brings the `version` the dialog sent, then the stale state is
  not shown: a destructive Banner `errors.unexpected` appears inside the dialog, the input is kept
  and Save is enabled again. _(R9; pattern 07)_
- **AC-7** Given `409 week_finalized`, a timeout, a network error or a `5xx`, then the existing
  `saveFailed` Banner shows, the input is kept, no stale or locked state, and nothing is repeated.
  _(R5, R10; C14, §2.3 rule 4; NFR-003; ADR-016 §6)_

## Out of scope

- A BFF `GET` of one Goal and a Goal query (C1); a state of its own for `week_finalized` (R5).
- Keyboard, Back and 320 px browser rows (NFR-005 Browsers, NFR-006): deferred to US-05-07-ops
  (R11, D-05-06; see Accessibility).
- ADR-001 (test levels): the plan's; D-05-01 item 5: this story's placement.
- Locking the dialog when the page is re-read for another reason (no stale or lifecycle answer):
  the opening stays fixed (US-05-02-web R9); C3 binds only the re-reads of AC-1 and AC-2.
- Met unchanged by US-05-02-web / US-05-06-web: FR-026, BR-016, FR-049, FR-051 Enter, NFR-005
  Dialogs (FormDialog focus trap), NFR-007; ADR-020 by `formatPercent`; NFR-006 / Mobile gate by
  the dialog layout (Banner action `w-full xs:w-auto`).
- §3.2 "show error with retry available" for a stale or locked answer: superseded by §3.3 and
  README Conflict.

## Design — web

### Route

No change; local `FormDialog` on `/[locale]/goals/[id]` (pattern 03). Re-read = `router.refresh()`
(pattern 13; `next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`): fresh `goal`
prop, `useState` kept; it ends on the edge where its transition stops pending.

### Components (pattern 08)

Under `features/goals/` unless noted:

- `types.ts`: `UpdateProgressGoal` + `canUpdate: boolean`; `UpdateGoalProgressOutcome` +
  `{ kind: 'stale' }`, `{ kind: 'locked' }`.
- `components/goal-details-gate/goal-details.tsx`: passes `canUpdate: canUpdateGoalProgress(goal)`
  in the dialog's `goal` (server-side; no rule in the client).
- `utils/to-update-goal-progress-outcome.ts`: by `code`, `stale_write` → `stale`;
  `goal_completed`, `goal_archived`, `project_archived` → `locked`; else as today.
- `hooks/use-update-progress-form.ts`: the states below; `current` (`progress`, `version`) the
  dialog stands on, from the opening; save sends `current.version`; one own `useTransition` for
  every re-read (owner 1, F8); returns `isStale`, `isLocked`, `isReloading`, `latestProgress`,
  `handleReload`, `reloadRef`, `closeRef`, the reloaded status.
- `components/goal-details-gate/update-progress-form.tsx`: markup of UI states; a disabled
  `fieldset` around slider + field (stale, locked); the Note `readOnly` when locked; Close-only.
- `src/components/ui/description-field/index.tsx`: optional `readOnly?: boolean`, passed to
  `Textarea`; callers unchanged; a case in its `index.spec.tsx`.
- Leave guard (owner 2), `src/providers/`: `LeaveGuard` (`leave-guard-context.ts`) gains
  `remarkSentinel(): void`, built in `leave-guard-provider/use-leave-guard-state.ts` (marking
  helper in `history-sentinel.ts`), a spy in `src/test/fake-leave-guard.tsx`. Armed, and the
  current entry is the sentinel it pushed last (not popped since) → puts the marker back; else
  nothing; never pushes or goes back. `dropSentinel` and its callers are unchanged.

Reused: `Banner` (`action`), `Button` (`keepFocus`, `isLoading`), `useLeaveGuard`,
`useUnsavedChangesGuard`, `forgetOpener` (`useFormDialogValue`), `formatPercent`,
`formatMessage`, `badge-warning`, `inline-row`, `RefreshCw`.

### Dialog states (hook)

| State | Entered by | Left by |
| --- | --- | --- |
| rereading | `stale` outcome: re-read of kind `answer` in the own transition | edge → stale, locked or unchanged (AC-6) |
| stale | edge: prop `version` ≠ `current.version` (the sent one) and `canUpdate`; `latestProgress` = prop `progress` | Reload |
| reloading | `handleReload`: re-read of kind `reload` in the same transition (C2) | edge → reloaded or locked; or a close (unmount) |
| reloaded | adopt prop: `current` = `{ progress, version }`, slider + field = `progress`, Note kept, stale cleared | next save (normal flow) |
| locked | `locked` outcome, or either edge with `canUpdate` false (C3) | Close only; terminal |

- The kind (`answer` / `reload` / `settle`) is state: `isBusy` and the pending button differ by it.
- At every edge, in order: `remarkSentinel()`; kind `settle` stops there; then `canUpdate` (false → locked, whatever the
  `version`, C3); then the `version` judgment. A page re-read before the stale answer (after an
  earlier failure) leaves the page `version` newer than the sent one: still stale. Test: "shows
  the stale state when the page was already re-read before the stale answer".
- Unchanged (AC-6): kind cleared, `errors.unexpected` Banner, guard still armed.
- `onSettled`: both invalidations for every non-session outcome; refresh: `updated` as today;
  `unexpected`, `field_errors` → kind `settle` (F8; blocks nothing); none for `stale`, `locked`
  (below). Test (hook spec): "after %s the page re-read marks the sentinel again".
- `isBusy` (blocks every close) = saving or kind `answer` pending; reloading (mockup 16): Cancel
  closes, the other paths ask per AC-5, a close unmounts the dialog and its edge is ignored. Save
  `isLoading` while saving or rereading; blocked while stale, reloading or locked (`onSubmit`
  too). Test: "while Reloading, Cancel closes the dialog".
- Focus (`useEffect` on the state, as `use-edit-contribution-form`): stale → `reloadRef`; locked →
  `closeRef`; reloaded → the slider.

### Back during a re-read (owner 2)

- The sentinel and the Back listener stay up through every re-read (no `dropSentinel`). The
  refresh replaces the current entry without custom keys (`next/dist/client/components/`
  `app-router.js` `HistoryUpdater`; `app-router-state.js` `preserveCustomHistoryState: false`),
  stripping the marker; `remarkSentinel()` at the edge, before the state change, restores it, so a
  later `leave()` (locked, Cancel, clean) pops exactly one entry, also after an AC-7 failure.
- A Back meanwhile pops the sentinel and the guard asks Stay / Discard. Next's restore discards
  the pending refresh (`app-router-instance.js`), so after a `popstate` during a re-read (effect
  subscription, pattern 13) the hook starts the same kind of re-read again at its edge instead of
  judging it.
- `locked` outcome: the hook awaits `leave()` (the guard is clean once locked), then runs
  `router.refresh()` in a plain transition, also when the dialog was closed meanwhile.
- Tests (dialog spec): "browser Back asks while the stale answer is re-read", "browser Back asks
  while Reloading", "Stay after a Back during the re-read reads the page again", "browser Back
  asks while stale and after a Reload with a kept Note"; guard spec (`describe('remarkSentinel')`):
  marks a stripped sentinel again; nothing after a Back popped it, when not armed, or when already
  marked; never pushes.

### Locked Close focus (owner 3, review F5)

On entering the locked state the hook calls `forgetOpener()`, so every close of the locked dialog
(Close, close control, Esc, outside click) returns the focus to `main h1` through `restoreFocus`,
whether or not the page re-read has ended. Test: "after a lifecycle 409, Close before the page
re-read ends puts the focus on the page title" (and `router.refresh` is still called).

### Form

No new field or Zod rule (no new vector set; US-05-03-api adds none). `isSameValue` and `hasChanges`
compare with `current.progress` instead of the opening (AC-2, AC-5); `hasChanges` still counts a
non-empty Note; the guard is `useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog')`.
Submit body: `{ progress, note, version: current.version }`.

### UI states

- **rereading:** as the pending save: values kept, Save `isLoading`, no Banner.
- **stale:** `Current progress:` value `line-through text-muted-foreground` + the
  `badge-warning` badge `outdated`, in `.inline-row`; slider and field disabled; Note editable;
  same-value hint hidden; warning Banner `stale.title` / `stale.text`, its `action` the outline
  `reload` Button with `RefreshCw` (`keepFocus`, `w-full xs:w-auto`); Save `aria-disabled`.
- **reloading:** as stale; Reload `isLoading` (spinner, `aria-busy`, label kept).
- **reloaded:** no Banner, no badge; current = slider = field = reloaded value; same-value hint
  shown; `sr-only role="status"` with the `reloaded` text.
- **locked:** warning Banner `locked.title` / `locked.text`; slider and field disabled; Note
  `readOnly` with the typed text, outside the disabled `fieldset`, same field look; the only
  action is the outline `close` Button (`closeRef`, `keepFocus`, `onClick` = dismiss).
- **unexpected:** destructive Banner `saveFailed` (AC-7) or `errors.unexpected` (AC-6) above
  `.form-actions`, as today.

Locked and stale Banners replace the failure Banner (one Banner at a time, as Edit Contribution).

A failed gate read during a re-read: `GoalLoadError` replaces Goal Details, the dialog unmounts;
nothing was saved; no handling added (C1 known edge).

### Design

Mockups `epic-05-progress/02-update-progress.html` (`progress.js` `form()`) states 08, 16
Reloading, Conflict · reloaded, Goal no longer updatable; `01-goal-details.html` after Close.
Corrections: README → EPIC-05 Conflict, EPIC-04 Edit (locked), Foundations → Messages; EPIC-05
§6. Owner 4 overrides "the fields disabled" (README → EPIC-05 Conflict, EPIC-04 Edit; mockup)
for the locked Note: read-only. No new token or class.

### Strings (`goals.details.progressDialog.*`, both files)

| Key | `en` | `uk` |
| --- | --- | --- |
| `stale.title` | Progress was changed somewhere else | Прогрес змінили в іншому місці |
| `stale.text` | The current progress is now {percent}. Reload it to choose a new value. | Поточний прогрес тепер {percent}. Завантажте його, щоб обрати нове значення. |
| `outdated` | Outdated | Застаріле |
| `reload` | Reload Current Progress | Завантажити поточний прогрес |
| `reloaded` | Current progress reloaded: {percent}. | Поточний прогрес завантажено: {percent}. |
| `locked.title` | This goal's progress can no longer be updated | Прогрес цієї цілі більше не можна оновити |
| `locked.text` | The goal was completed or archived, or its project was archived. Your change was not saved. | Ціль виконано чи архівовано або її проєкт архівовано. Вашу зміну не збережено. |

`{percent}` = `formatMessage(text, { percent: formatPercent(locale, value) })`. Existing keys
reused: `close`, `saveFailed`, `errors.unexpected`, `unsavedChanges.*`.

### BFF and data

- `lib/api/update-goal-progress.ts`: `expected` + `[409, 'stale_write']`,
  `[409, 'goal_completed']`, `[409, 'goal_archived']`, `[409, 'project_archived']`;
  `week_finalized` stays `500 unexpected`.
- No change to `app/api/goals/[id]/progress/route.ts` (`sessionFailureResponse` answers
  `409 { code }`) or `requests/patch-update-goal-progress.ts`; no DTO change; a `409` never ends
  the session.

### Changed existing tests (expectations this story moves; ADR-008 codes now expected)

- `lib/api/update-goal-progress.spec.ts` "returns unexpected for %s until US-05-03-web adds it":
  the `409 stale_write`, `goal_archived`, `project_archived` rows move to a new "returns the 409
  %s as is" (+ `goal_completed`); a `409 week_finalized` row joins the unexpected list.
- `app/api/goals/[id]/progress/route.spec.ts` "answers 500 unexpected for %s, with no NestJS text
  and the session kept" and `route.int-spec.ts` "answers 500 unexpected for a NestJS %s and keeps
  the session (C1)": the `409` rows move to a new case answering `409 { code }`, session kept;
  each gains a `409 week_finalized` → `500 unexpected` row (AC-7).
- `requests/patch-update-goal-progress.spec.ts` "maps a %s to unexpected (AC-4, C1)" and
  `utils/to-update-goal-progress-outcome.spec.ts` "maps %s to unexpected": the `409` rows move to
  `stale` / `locked`.
- `hooks/use-update-progress-form.spec.tsx` "after %s flags the failure, stays open and settles
  the queries" and `update-progress-dialog.spec.tsx` "keeps the dialog open with values kept, a
  banner and the focus on Save after %s": the `a 409` row is dropped (the adapter makes
  `week_finalized` a `500`, covered by the `a 500` row and the adapter and route rows).

### Accessibility

- Banners: warning = `role="alert"` (announces stale and locked); Reload is a `<button>` inside it;
  status not by color alone (line-through + Outdated text). Reloaded: polite `sr-only` status.
- Disabled controls skipped by Tab and Enter; locked Tab stops: the Note (announced read-only),
  Close, the close control. Tests: "the locked Note is read-only, keeps the typed text and takes
  focus"; "Ctrl+Enter from the locked Note sends nothing".
- Deferred manual checks (US-05-07-ops, D-05-06), Chrome, Firefox, Safari: focus on Reload
  (stale), the slider (reloaded), Close (locked), the page title after Close; Back during the
  stale re-read and during Reload asks, after Stay the dialog reaches stale, locked or unexpected
  with the input kept, and later one Back leaves Goal Details (no extra entry, also after
  Cancel following a `saveFailed`); the locked Note can be copied; no horizontal scroll at 320 px.

## Open points

- C1's "`useStaleEdit` with a `reread`" is replaced by the hook's own transition (owner 1); the
  decision (router refresh, no BFF `GET`) stands. Patterns 07 (`useStaleEdit` `reread`) and 08
  (`dropSentinel` first) describe the other forms; their wording is a Promote point at acceptance.
- US-05-03-api F4: a Complete or Archive just before the write answers `stale_write`; C3 locks.
- README → EPIC-05 Conflict "the fields disabled": the Note wording is a Promote point (owner 4).

## Feedback addressed

- F8 (b): kind `settle` (Dialog states, Back during a re-read, deferred row).
- F9: already a Promote point.
