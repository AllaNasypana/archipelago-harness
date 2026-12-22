---
artifact_type: test_report
story: US-06-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T23:03:41Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
---

# US-06-08-web — Tests

Paths are under `apps/web/src/features/focus/`. Component specs render the real
`LeaveGuardProvider` and dialog; hook specs use `fakeLeaveGuard` / `guardWrapper`.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | components/week-tab-gate/weekly-plan-guard.spec.tsx | asks on a link, Stay keeps the row and its value, Discard shows the Empty state and leaves | component (new) |
| AC-1 | same | drops the draft for good: Create pressed again opens a form with no row | component |
| AC-1 | same | asks on a link with a changed number; Stay keeps it; Discard shows the read view and leaves | component |
| AC-1 | same | shows the opened plan, not the dropped change, when Edit Plan is pressed again | component |
| AC-1 | same | asks on a link when only the order changed | component |
| AC-1 | same | opens the dialog on browser Back with a changed draft, and Stay puts the sentinel back | component |
| AC-1 | same | holds a click on a tab / on Previous week: the dialog opens and nothing is pushed | component |
| AC-1 | hooks/use-week-calendar.spec.tsx | asks for another week while armed…; does nothing for a day of the shown week…; pushes at once when not armed | unit (hook, new) |
| AC-1 | hooks/use-plan-form.spec.tsx | arms with onDiscard once a Create row exists and not before; arms an Edit only once the draft differs | unit (hook) |
| AC-1 | hooks/use-weekly-plan-create.spec.tsx | discard closes the form without the Cancel focus mark; cancel still focuses Create | unit (hook, new) |
| AC-1, AC-5 | hooks/use-weekly-plan-edit.spec.tsx | discard ends the session with no request and no focus move; discard clears a raised conflict | unit (hook) |
| AC-2 | components/week-tab-gate/weekly-plan-guard.spec.tsx | prevents beforeunload for a changed draft and not after Cancel | component |
| AC-3 (a) | same | Cancel on a changed draft asks nothing and closes the form | component |
| AC-3 (a) | hooks/use-plan-form.spec.tsx | lets the guard go before it calls onCancel on a changed draft; does not let the guard go nor cancel while the save is pending | unit (hook) |
| AC-3 (b) | components/week-tab-gate/weekly-plan-guard.spec.tsx | asks nothing on a link for an untouched Create, nor after a row is added and removed; asks nothing when a Goal is removed and added back at the same place | component |
| AC-3 (c) | hooks/use-plan-form.spec.tsx | lets the guard go before onConfirmed after a 201; shows the toast, then lets the guard go before onPlanExists; lets the guard go before edit.onSaved after a 200 | unit (hook) |
| AC-3 D-02-25 | components/week-tab-gate/weekly-plan-guard.spec.tsx | closes the dialog and drops the held exit when the create lands; …when the save of an edit lands | component |
| AC-4 | same | returns the focus to the control that started the exit after Stay | component |
| AC-5 | same | asks on a link in the conflict, before and after the re-read that ends on the opened version; Reload Current Plan asks nothing and closes the form | component |
| AC-5 | hooks/use-plan-form.spec.tsx | Reload lets the guard go before edit.onReload; keeps the guard on a stale_write, a refusal and a failure | unit (hook) |
| AC-5, AC-6 | hooks/use-weekly-plan-edit.spec.tsx | puts the sentinel back once when the refused-Goals / the conflict re-read ends, not while pending | unit (hook) |
| AC-6 | hooks/use-weekly-plan-create.spec.tsx | puts the sentinel back once when the re-read of refused Goals ends, not while pending | unit (hook) |
| AC-6 | components/week-tab-gate/weekly-plan-guard.spec.tsx | still asks while the save is pending; still asks after the save ends as goals_refused / week_refused / failed | component |

AC-1 sidebar, language, Log out and AC-4 initial focus, Esc / outside click: existing specs named in
spec → Tests, unchanged; no row here.

## Stubs

Only so the tests reach their assertion; IMPLEMENTATION fills or replaces them.

- `hooks/use-weekly-plan-create.ts`, `hooks/use-weekly-plan-edit.ts`: `discard` that throws `not implemented`.
- `hooks/use-plan-form.ts`: `handleReload` that resolves at once (a rejecting stub left an unhandled rejection).

`PlanFormProps.onDiscard` is not added to `types.ts` (it would break the typecheck of existing specs
and components before IMPLEMENTATION); the new specs pass it through a cast.

## Red run

`pnpm exec vitest run` on the 5 files in `apps/web`: exit 1, 34 failed of 105 (the rest are the
existing tests of the same files). Each new test below fails at its assertion or stub call:

- weekly-plan-guard (all 21 cases):
  `Unable to find role="button" and name "Stay on Page" / "Discard Changes"` (the dialog never
  opens: nothing arms the guard); the `beforeunload` cases: `expected false to be true`.
  The AC-3 "asks nothing" and the Reload cases carry a positive control (`unloadPrevented()` true or
  a later dialog) so they are red for the same reason.
- use-plan-form (7): `arm` / `leave` expected 1 call, got 0.
- use-weekly-plan-create (2): `remarkSentinel` expected 1 call, got 0; `discard` → `not implemented`.
- use-weekly-plan-edit (4): `remarkSentinel` expected 1 call, got 0 (2); `discard` → `not implemented` (2).

## Green on entry

The code already does these; they guard against regression.

- `use-week-calendar.spec.tsx` (3 cases): `handleChoose` already calls `request` while armed (AC-1
  calendar is existing behaviour; the new spec only adds the missing unit test).
- `use-plan-form.spec.tsx` "does not let the guard go nor cancel while the save is pending" and
  "keeps the guard on a stale_write, a refusal and a failure": negative cases (nothing calls
  `leave` today).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1, AC-2, AC-4 | Chrome, Firefox, Safari: open `/en/weekly-focus` on a future plannable week, press Create Weekly Plan, add a Goal (or Edit Plan and change a number). Then press Next week, the Comparison tab, browser Back, and reload the tab, one at a time. After each in-app exit press Stay on Page. | Unsaved changes dialog on every in-app exit and on Back (Stay on Page focused first); the browser's own confirmation on reload; Stay keeps the draft; the focus returns to the control that started the exit, or to the page title after Back. | Screenshot per browser of the dialog and of the browser confirmation; the focused element after Stay. |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `hooks/use-plan-form.spec.tsx` | 1f8b2d7e73adb142e79fd58936f1af26e2eb34f42e2b68be0cb9a84e2e9721a8 |
| `hooks/use-weekly-plan-edit.spec.tsx` | fd9aef6d45dc8ce8027d9c5d55b02a715697a1150c3d5e778592d1c51a23ae34 |
| `hooks/use-weekly-plan-create.spec.tsx` | 5fcc2becd0e5263d5a2f5f0c3d6c80a3166c489b06826d5ea086cbd96f3f38ae |
| `hooks/use-week-calendar.spec.tsx` | 7bf86fb557dd55c69d49cd46c0e795a6dc4abde19fcc5a40877b8fce48081e84 |
| `components/week-tab-gate/weekly-plan-guard.spec.tsx` | cbc0dbfd8fef914e7a340dce785e6de3d178db01dc8625a60643074683126efb |
