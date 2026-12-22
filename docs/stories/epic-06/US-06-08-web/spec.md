---
artifact_type: specification
story: US-06-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-19T22:55:17Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
feedback:
  - { at: 2026-12-19T22:54:35Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-08-web — Ask before unsaved plan changes are lost

## Summary

The plan form (Create of US-06-02-web, Edit of US-06-07-web) arms the shared leave guard
(D-02-23) while its draft differs from what it opened with. Every in-app exit of the Weekly Focus
page then asks Stay on Page / Discard Changes, and closing or reloading the tab shows the browser
confirmation. Cancel, Reload Current Plan, an untouched draft and a just-saved plan ask nothing.
No new string, no api change.

## Acceptance criteria

"Changed" (R3, R4, D-06-32): Create — the form has at least one row (an empty-valued row
too); back to no rows is unchanged. Edit — `planChangeOf(edit.current.goals, rows)` is not
`unchanged` (an order-only change is changed; a Goal removed and added back with the same number
at the same place is unchanged).

- **AC-1** Given a changed Create or Edit draft, when an in-app exit starts — a link of the page
  or the shell (sidebar, brand), a tab (Plan → Comparison / History), Previous / Next week, "Go
  to the current week", a calendar day of another week, the language
  toggle, Log out, browser Back — then the Unsaved Changes dialog (D-02-24 texts, no Save action)
  opens and the exit has not happened. **Stay on Page** closes it; the form, its rows, values,
  order and Save state are as before, and the exit never runs. **Discard Changes** closes the
  form (Create → the Empty state; Edit → the closed read view), moves no focus of its own, then
  runs the exit; the dropped draft never comes back. _(WF-AC-17; WF-10; FR-030; FR-050; epic
  §2.2 14, §4.3, §7 state 16, §9; README Forms, Tabs, Week control; D-02-23)_
- **AC-2** Given a changed draft, when the tab is closed or reloaded, then the browser's own
  confirmation is asked (`beforeunload` prevented); after the guard is let go (AC-3) it is not.
  _(FR-050; D-02-23)_
- **AC-3** Given any of these, then no dialog and no browser confirmation:
  (a) Cancel, also on a changed draft; (b) an untouched draft: Create opened with no row added,
  or every row removed again; Edit unchanged; (c) a plan just saved: the `confirmed`, `saved`
  and `plan_exists` outcomes. For (a) and (c) the form lets the guard go (`leave()`, which also
  takes the history sentinel off) and only then closes or starts its re-read (D-06-25). When the
  dialog is open at the moment of (c), it closes and its held exit never runs (D-02-25); the
  focus is not restored by the dialog (`disarm` sets `isFocusKept`, `use-leave-guard-state.ts`)
  and goes where the save puts it: the page title once the re-read lands (Create: the
  `useWeeklyPlanCreate` unmount cleanup, US-06-02-web AC-3; Edit: `useWeeklyPlanEdit` after the
  re-read, US-06-07-web AC-2). The untouched carried draft is US-06-09-web. _(WF-AC-16; BRD
  Glossary Draft; epic §3 Draft; §10 QA unsaved navigation; FR-050; D-02-24, D-02-25; D-06-32)_
- **AC-4** Given the dialog, then Stay on Page has the initial focus; after Stay (also Esc or a
  click outside) the focus returns to the control that started the exit when it is still
  focusable, otherwise to the page title (browser Back). _(NFR-005 Dialogs; README Dialogs;
  D-02-24; C1)_
- **AC-5** Given a `409 stale_write` (conflict warning shown, changed draft locked), when an
  in-app exit starts, including browser Back after the conflict re-read has ended, then Unsaved
  Changes asks; this holds whether the re-read brings a newer version (warning stays) or the
  opened one (draft editable again). **Reload Current Plan** asks nothing: the guard is let go,
  then the form closes (US-06-07-web AC-5). _(FR-050; C2; README Conflict)_
- **AC-6** Given a changed draft whose save is in flight, or was refused (`goals_refused`,
  `week_refused`) or failed, then the guard stays armed and an exit asks; after the re-read of
  refused Goals has ended, browser Back still asks. _(FR-050; R6, R11)_

## Out of scope

- The untouched carried draft and any pre-filled opening of Create: US-06-09-web (D-06-32,
  BR-021). This story adds no opening-rows input (AGENTS.md §5).
- FR-050 dialog-form bullet (Esc / outside click on a form dialog): the plan form is a page form.
- The onboarding step 3 (D-01-09, R10): US-06-15-web reuses `PlanForm` and gets the guard from
  it; it passes its own `onDiscard`; no test here.
- D-02-26 (Back during a re-read leaves without asking in Edit Goal): here the sentinel stays up,
  so Back asks; the remaining risk, Next dropping the pending refresh, is not handled (Open points).
- Epic §7 Navigation and §10 QA Back/Forward (week URL, refresh, Forward): unchanged here; Back with
  a changed draft is AC-1.
- README Conflict "the unsaved numbers are lost": the numbers are not saved and are lost by
  Reload or Discard; until then C2 (FR-050, higher source) keeps asking.
- FR-051, NFR-005 Forms (Tab order, Enter): unchanged from US-06-02/07-web; the dialog's own
  keyboard is the shared `UnsavedChangesDialog`.
- NFR-006 (320 px), NFR-007: no new layout or colour; the dialog is the shared one.
- BR-032: the dialog's existing `unsavedChanges.*` keys in `en` and `uk`; no new key.
- Real-browser proof of Back, tab close and the visible focus: deferred to US-06-16-ops (Tests).
- ADR-001 Decision 2: met by the Tests section.

## Design — web

### Route

`/[locale]/weekly-focus?week=…` (Plan tab), unchanged. No new Next.js API: the re-reads stay
`router.refresh()` in `useRefreshTransition`
(`01-app/03-api-reference/04-functions/use-router.md` → `refresh()`); page Activity as in
`01-app/02-guides/preserving-ui-state.md`. Every AC-1 exit already goes through the guard:
`WeekMarkedLink` → `GuardedLink` (tabs, week steps, current week, beyond link),
`useWeekCalendar` `handleChoose` (`guard.request`), sidebar / brand `GuardedLink`, locale menu,
Log out (`request`), Back (provider sentinel), tab close (`attachUnloadConfirm`).

### Components and files (`features/focus/`, web-patterns §8)

- `hooks/use-plan-form.ts` (changed) — the one place that arms:
  - `hasChanges`: `edit ? planChange !== 'unchanged' : rows.length > 0`.
  - `useUnsavedChangesGuard(hasChanges, onDiscard)` (`src/hooks`, `'page'` scope). Its effect
    arms while dirty and calls `leave()` when dirty turns false; unmount only `disarm`s
    (`use-unsaved-changes-guard.ts` `useUnsavedChangesGuard`).
  - `leave` from `useLeaveGuard()`; awaited before: `props.onConfirmed()` (`confirmed`),
    `props.onPlanExists()` (`plan_exists`, after the toast), `edit.onSaved()` (`saved`), so the
    history pop ends before any `router.refresh()` starts.
  - `handleCancel` becomes async: when not saving, `await leave()`, then `onCancel()`.
  - `handleReload` (new, returned): `await leave()`, then `edit.onReload()`.
  - `stale`, `goals_refused`, `week_refused`, `failed`: no guard call (AC-5, AC-6).
- `components/week-tab-gate/plan-form.tsx` (changed): Reload `onClick={handleReload}` instead of
  `edit.onReload`. Nothing else.
- `types.ts` (changed): `PlanFormProps` base gains `onDiscard: () => void`.
- `hooks/use-weekly-plan-create.ts` (changed):
  - `discard`: `setIsOpen(false)` without the Cancel focus mark (no focus move).
  - Reads `isPending` of its `useRefreshTransition`; on its true → false edge calls
    `remarkSentinel()` (from `useLeaveGuard()`; a no-op unless armed with the sentinel up —
    `use-leave-guard-state.ts` `remarkSentinel`).
- `components/week-tab-gate/weekly-plan-create.tsx` (changed): passes `onDiscard={discard}`.
- `hooks/use-weekly-plan-edit.ts` (changed):
  - `discard`: `end()` (session over, conflict flag cleared), no focus move.
  - On the true → false edge of `isRefreshing || stale.isRefreshing` (refused-Goals re-read,
    conflict re-read, the after-save re-read) calls `remarkSentinel()`.
- `components/week-tab-gate/weekly-plan-edit.tsx` (changed): passes `onDiscard={discard}`.

Unchanged and reused: `LeaveGuardProvider`, `UnsavedChangesDialog`, `GuardedLink`,
`useUnsavedChangesGuard`, `useLeaveGuard`, `restoreFocus`, `useStaleEdit`, `useWeekCalendar`.

Why these choices (code read):

- **Discard closes at once** (dialog-form precedent `useUnsavedChangesGuard(…, close, 'dialog')`
  in `use-update-progress-form.ts`), not on Activity hide as `use-create-goal-form.ts`
  `isDiscarded` does: the sidebar "Weekly Focus" link (`nav-items.ts`, `/weekly-focus`) from
  `?week=<current week>` keeps the same page and the same `key={view.weekStart}`, so neither a hide
  nor a remount would drop the draft. The close renders the Empty state / read view for the time
  of the history pop (mockup `unsaved`: Discard → `future` Empty). The unmount that follows calls
  `disarm()` after Discard's `leave()`; `disarm` changes `version` only while armed, so the exit
  still runs (`use-leave-guard-state.ts` `disarm`, `handleDiscard`).
- **Sentinel kept through the conflict — a deviation from §8** (`08-file-roles.md`): §8 says a
  page edit form answering `409 stale_write` awaits `dropSentinel()` before the re-read and arms
  again if it brings no new version; it keeps the sentinel and calls `remarkSentinel()` only for
  "a dialog whose re-read is `router.refresh()`". The plan form is a page form, yet it follows
  the dialog rule: its conflict re-read is `router.refresh()` (`useStaleEdit` →
  `useRefreshTransition`), not a query as in Edit Goal, and the changed draft stays in both
  outcomes (C2), so the guard must stay armed with the sentinel up and Back must ask during the
  whole conflict state; `dropSentinel()` would leave Back unguarded until the re-arm. Widening
  §8 to "a form whose re-read is `router.refresh()`" is a promotion candidate (Open points).
- **`leave()` before the own exits**: `leave` disarms, closes a held question and pops the
  sentinel; `disarm` alone leaves the sentinel, so the next Back would seem to do nothing
  (`use-leave-guard-state.ts` `leave`, `popSentinel`). A `history.back()` landing during a
  pending refresh can make Next drop the refresh (comment in `use-progress-reread.ts`), hence the
  await before `onConfirmed` / `onPlanExists` / `onSaved`.

### Form

Fields, schema, submit lock: unchanged (US-06-02-web, US-06-07-web). Save / Confirm keep
`isLoading` through the awaited `leave()` (the lock is already held at that point).

### UI states

| State                                                                       | Guard     | Exit                                                                            |
| --------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| Create closed (Empty), Create open with no row, Edit closed, Edit unchanged | not armed | runs at once                                                                    |
| Create with rows; Edit order-only or substantive                            | armed     | dialog (AC-1)                                                                   |
| Saving (create or edit)                                                     | armed     | dialog; on `confirmed` / `saved` / `plan_exists` it closes, exit dropped (AC-3) |
| Refused (Goals, week), failed                                               | armed     | dialog (AC-6)                                                                   |
| Conflict, before and after the re-read                                      | armed     | dialog; Reload asks nothing (AC-5)                                              |
| After Cancel, Reload, Discard, a save                                       | let go    | runs at once                                                                    |

Dialog: the shared one, `scope: 'page'` → `unsavedChanges.description`.

### Design

- Mockup `01-plan-draft.html` state `unsaved` (dialog over `future-draft`; Stay →
  `future-draft`, Discard → `future` Empty) and `08-plan-confirmed.html` `edit-changed`,
  `edit-reordered`, `conflict` (forms that ask).
- README Precedence: mockups decide layout and copy only; behavior from BRD, epic, decisions.
- README Forms, Dialogs (Radix modal, focus rules), Actions (Stay `outline`, Discard `default` —
  the shared dialog), Tabs, Week control, Carry Forward (untouched carried draft → US-06-09-web),
  Conflict. No new token or class.

### Strings

None new. Reused `unsavedChanges.title`, `.description`, `.stay`, `.discard` (D-02-24), both
locales.

### BFF and data

No request is added or changed. Session: the silent application exits (session ended,
session cleared, signed out in another tab) keep calling `disarm()` (D-02-24), unchanged.

### Accessibility

- Dialog: Radix modal, focus trapped, page behind inert, Stay first with the initial focus (AC-4).
- Focus after Stay: `restoreFocus(origin)` (`lib/utils/restore-focus.ts`): the origin when still
  connected and enabled, else `main h1` (page title). Discard: no restore (`isFocusKept`).
- Keyboard path: every AC-1 exit is reachable by keyboard and asks the same way.

## Tests

| Case                                                               | Level            | The test asserts                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 Create: a row added, a `GuardedLink` outside the form clicked | component        | the dialog opens, no push; Stay → dialog gone, row and value kept, no push; again + Discard → Empty state shown, push called once; Create pressed again → the form has no row (the draft is gone)                                                                                    |
| AC-1 Edit: a number changed; order only                            | component        | each opens the dialog on the link; Discard → read view, push once, focus not on Edit Plan; Edit Plan pressed again → the rows show the opened plan (numbers and order), not the dropped change                                                                                       |
| AC-1 Create Discard focus                                          | component        | after Discard the focus is not on Create                                                                                                                                                                                                                                             |
| AC-1 browser Back                                                  | component        | with the provider and a changed draft, `popstate` opens the dialog                                                                                                                                                                                                                   |
| AC-1 tab and week links (`WeekMarkedLink`)                         | component        | while armed a click on a tab and on Previous week opens the dialog, no push                                                                                                                                                                                                          |
| AC-1 calendar                                                      | unit (hook)      | `useWeekCalendar` `handleChoose` with another week while armed calls `request`, no push until the request runs                                                                                                                                                                       |
| AC-1 sidebar                                                       | component        | existing: `guarded-link/index.spec.tsx` "holds a click while armed and runs the push only when the request is let through (AC-1)"                                                                                                                                                    |
| AC-1 language                                                      | component        | existing: `locale-menu/index.spec.tsx` "opens Unsaved changes, switches nothing, and Stay on Page returns the focus to the button"                                                                                                                                                   |
| AC-1 Log out                                                       | component        | existing: `shell-profile-menu/index.spec.tsx` "opens Unsaved changes when armed; Stay on Page returns the focus to the button"                                                                                                                                                       |
| AC-2                                                               | component        | with a changed draft a dispatched `beforeunload` is `defaultPrevented`; after Cancel it is not. Existing: `use-leave-guard-state.spec.tsx` "prevents beforeunload while armed and not after disarm (AC-4)"                                                                           |
| AC-3 (a) Cancel on a changed draft                                 | component        | no dialog; `leave` resolved before `onCancel` is called (fake guard)                                                                                                                                                                                                                 |
| AC-3 (b) untouched                                                 | component        | Create opened then a link: no dialog; a row added then removed: no dialog; Edit Goal removed and added back: no dialog                                                                                                                                                               |
| AC-3 (c) `confirmed`, `saved`, `plan_exists`                       | component        | `onConfirmed` / `onSaved` / `onPlanExists` not called until `leave` resolves (fake guard), then once                                                                                                                                                                                 |
| AC-3 D-02-25                                                       | component        | link clicked during a pending save → dialog; the `201` (create) / `200` (edit) lands → dialog gone, push never called                                                                                                                                                                |
| AC-4 initial focus                                                 | component        | existing: `unsaved-changes-dialog/index.spec.tsx` "focuses Stay on Page when it opens (AC-2)"                                                                                                                                                                                        |
| AC-4 Esc, click outside = Stay                                     | component        | existing: `unsaved-changes-dialog/index.spec.tsx` "treats Escape and a click outside as Stay, not Discard (AC-2)"                                                                                                                                                                    |
| AC-4 focus after Stay                                              | component        | Stay after a tab-link click → focus on that link; existing: `use-leave-guard-state.spec.tsx` "Stay pushes the sentinel again and returns focus to the page title" (Back)                                                                                                             |
| AC-5 conflict                                                      | component        | `isStale` true with the changed draft: a link opens the dialog; `isStale` false again: still opens it; Reload → no dialog, `leave` resolved before `onReload`                                                                                                                        |
| AC-5, AC-6 sentinel                                                | unit (hook)      | `useWeeklyPlanEdit`: `remarkSentinel` called once when the refused-Goals re-read ends and once when the conflict re-read ends; `useWeeklyPlanCreate`: once when `refreshGoals` ends                                                                                                  |
| AC-6                                                               | component        | while the save is pending, and after `goals_refused`, `week_refused`, `failed`: a link opens the dialog                                                                                                                                                                              |
| AC-1, AC-2, AC-4 real browser                                      | manual, deferred | US-06-16-ops row "Unsaved Changes on a week switch and a tab change": Chrome, Firefox, Safari; changed draft, then Next week, Comparison tab, Back, reload → dialog (browser confirmation on reload), Stay keeps the draft, focus on the control or page title; evidence per browser |

## Open points

- D-02-26 (accepted): Back while a focus re-read is pending asks (the sentinel is up), but Next
  may drop that pending refresh; the conflict check would then end on the opened version (toast,
  draft editable). Not handled here, as in Edit Goal.
- `onDiscard` is required on `PlanFormProps`; existing specs that render `PlanForm` pass a
  `vi.fn()` (PLANNING lists them).
- A save outcome that lands while Discard's exit is still pending (the history pop) runs the
  form's `leave()`, which cancels that exit: the application's result wins (D-02-25, `leave` /
  `handleDiscard` in `use-leave-guard-state.ts`). No extra code and no own test: the guard
  specs cover `leave()` during the pending leave of Discard.
- US-06-09-web measures "changed" against the carried rows; it changes the Create `hasChanges`.
- Promotion candidate (HUMAN_ACCEPTANCE): widen `08-file-roles.md` §8 so the
  `remarkSentinel()` rule covers any form, page or dialog, whose re-read is `router.refresh()`
  (Design → "Sentinel kept through the conflict").

## Feedback addressed

- F1: Design names the sentinel choice a deviation from §8's page-form sentence, with its reason (`router.refresh()` re-read, C2); Open points lists widening §8 as a promotion candidate.
- F2: Tests — the AC-1 Create row reopens Create after Discard and sees no row; the Edit row reopens Edit and sees the opened plan.
- F3: Tests — new AC-4 row citing `unsaved-changes-dialog/index.spec.tsx` "treats Escape and a click outside as Stay, not Discard (AC-2)".
- F4, F5 (non-blocking owner choices): spec unchanged; Open points already state the save-during-Discard result.
