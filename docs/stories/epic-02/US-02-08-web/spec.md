---
artifact_type: specification
story: US-02-08-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-28T17:30:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-28T16:52:41Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-28T17:01:33Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-08-web — Ask before leaving a changed Edit Project form

## Summary

The Edit Project form arms the leave guard of US-02-07-web: a changed form asks Stay on Page / Discard Changes before any in-app exit and gets the browser's confirmation on close, reload or leaving the application. Cancel, an unchanged form, a successful Save and the exits the application makes itself stay silent and leave no extra history entry. One shared-guard change (D-02-25, Guard change).

## Acceptance criteria

- **AC-1** Given Edit Project whose raw values (Name, Priority, Description) differ from the Project the form opened with, when I start to leave by a link (incl. the back link), the sidebar, the nav drawer, the brand link, browser Back, the language toggle or Log out, then the Unsaved Changes dialog opens (Stay on Page first and `outline`, initial focus; Discard Changes the `default` action; no Save), and the page, URL and values stay until I choose. Stay, Escape and a click outside keep every value and field error; Discard Changes completes the exit I started. Same dialog and strings as Create. _(FR-050 bullet 1; PRJ-AC-043, PRJ-BR-025; D-02-23, D-02-24; NFR-005)_
- **AC-2** Given the same changed form, when I close or reload the tab or leave the application (a typed URL, an external link), then the browser's own confirmation is shown; with an unchanged form it is not. _(FR-050 bullet 2; PRJ-AC-044; C3)_ Unit on `beforeunload`; manual at acceptance.
- **AC-3** Given Cancel (a plain click), or values equal to the opening ones (also when changed back), or a successful Save, then the page goes to the return target (D-02-20) with no dialog and no browser confirmation, and the guard leaves no extra history entry: Back on the page reached goes to the page before Edit, and a form changed back to its opening values leaves with one Back. A Ctrl/Cmd/middle-click on Cancel stays a plain link. After Discard Changes the guard leaves no entry either; one Back on the page reached lands as without a guard: a link, the back link, the sidebar, the drawer, the brand link or the language toggle → Edit (the page left, back at its opening values, R6); browser Back → Discard itself lands on the page before Edit (one press); Log out replaces Edit, so Back goes to the page before Edit. _(FR-050 bullets 1, 3, 4; PRJ-AC-045; D-02-20; C3)_ Unit tests on the history calls; manual check at acceptance.
- **AC-4** Given a save the application answers by leaving the page (`409 project_archived` → warning toast, then Details; the archived gate → Details), then the page goes to Details with no dialog and no browser confirmation; and given the Unsaved Changes dialog is open while a save in flight answers `updated`, `project_archived` or `stale_write`, then the dialog closes and its held exit is dropped (Discard can no longer run it); a Discard already under way when such an answer lands does not run its exit afterwards, and only one history step is taken. _(FR-050 "the user starts to leave"; FR-014; UF-03 step 6; D-02-17, D-02-20, D-02-24, D-02-25; C1)_
- **AC-5** Given a changed form and a `409 stale_write`, then the guard takes its history entry off before the re-read and otherwise stays armed while the form is locked for it: an in-app exit (link, sidebar, drawer, brand link, toggle, Log out) opens the dialog and close/reload gets the browser's confirmation; browser Back in that window leaves Edit with no question (owner decision F9, Open points). A reloaded new version is the new starting point: no question, no listeners and no sentinel until I change a value again; changing one asks again. If the re-read ends without a new version (the existing same-version or failed branch of `useEditProject`), the form keeps its edits and its history entry comes back at once. No extra Edit entry remains: one Back after the reload leaves Edit. _(FR-050 bullets 1, 2, 4; D-02-17, D-02-25; ADR-012 Web; C2)_

## Out of scope

- Forms in dialogs (FR-050 "Not covered", §14); Weekly Focus (FR-030); Reflection autosave (FR-042).
- Cancelling a save in flight on Discard: its outcome is dropped once the page is hidden (existing `isVisible`, context R8).
- New strings, mockup, route, BFF handler or api call (R1, design README "No mockup yet"); FR-049/BR-032 met by reuse (no success toast; `unsavedChanges.*` exist in `en`/`uk`).
- Promoting the Edit wiring into `web-patterns` §8: done at acceptance if the review asks.

## Design — web

### Route

No new route. Edit Project page (`app/[locale]/(protected)/projects/[id]/edit`), `EditProjectGate` (server `redirect(..., RedirectType.replace)`) and `EditProject` stay as they are. Exits use `router.replace` (`next/navigation`) as today; `window.history` is touched only by the shared guard (web-patterns §13; Next.js `01-app/01-getting-started/04-linking-and-navigating.md` → Native History API).

### Components

Files under `apps/web/src/`:

- `hooks/use-leave-guard-state.ts`: D-02-25 (Guard change below)
- `hooks/use-leave-guard-state.spec.tsx`: new cases for D-02-25
- `features/projects/hooks/use-edit-project-form.ts`: arms the guard; `leaveFor` becomes async with `await leave()`; new `handleCancel`; returns it
- `features/projects/hooks/use-edit-project-form.spec.tsx`: guard cases (spy guard via `fakeLeaveGuard()` / `guardWrapper`)
- `features/projects/components/edit-project-form.tsx`: Cancel `ButtonLink` keeps `href={returnHref}`; its click runs `handleCancel` unless it is a modified click (`isModifiedClick`), as Create
- `features/projects/components/edit-project-form.spec.tsx`, `edit-project.spec.tsx`: component cases with the real `LeaveGuardProvider`

Reused (the same-version re-arm may touch `useUnsavedChangesGuard`; plan): `useUnsavedChangesGuard`, `useLeaveGuard`, `LeaveGuardProvider`, `UnsavedChangesDialog`, `GuardedLink` exits (`ProjectPageHeader`, sidebar, drawer, brand link, locale toggle, Log out), `restoreFocus`, `isModifiedClick`, `editReturnTarget`, `EditProjectGate`. No `useMemo`/`useCallback` (§1); the hook holds logic, the component renders (§8).

### Form wiring (`useEditProjectForm`)

- **Dirty rule (context R2):** `useWatch` on all three fields replaces the description-only watch (its value still feeds `descriptionLength`). `hasChanges` is true when any raw value differs from the opening one (`project.name`, `project.priority`, `project.description ?? ''`); no trim or normalization (an added space counts). Not `formState.isDirty`: an unset or `null` radio would count as a change.
- **Arm:** `useUnsavedChangesGuard` gets `hasChanges` alone, also through the `stale_write` re-read (the form is still changed then; a falsy input there would run the clean effect's `leave()` and disarm everything), with an empty `onDiscard`. Because the input stays true, its effect does not re-run when `isStale` turns false: the same-version/failed branch brings the sentinel back explicitly (`stale` below; the plan picks how). Discard needs no reset flag: the Activity-hide cleanup already resets form and mutation on every hide (context R6).
- **Silent exits:** `leaveFor(href)` sets `hasLeft`, then `await leave()`, then `router.replace(href)`. Used by `updated` (→ `returnHref`) and `archived` (toast first, → Details). Unchanged form: `leave()` is a no-op, so no history call. After `leave()` pops the sentinel the `replace` overwrites the Edit entry, so Back from the page reached goes to the page before Edit (AC-3).
- **`handleCancel(event)`:** `event.preventDefault()`; `hasLeft` is not set; `await leave()`; `router.replace(returnHref)`. `replace` (not `push`) is what makes Back after Cancel skip Edit (AC-3); it also applies to a Cancel from an unchanged form. `href` stays on the link for modified clicks, middle-click and a no-script fallback.
- **`stale`:** `await` the guard's new sentinel-down operation (Guard change), then `onStale()`. Reason: a refresh `replace`s the current entry without custom keys (`next/dist/client/components/router-reducer/reducers/refresh-reducer.js:78`, `app-router-state.js:435-438`, `app-router.js:95-111`), so a sentinel left on top would stay as an unmarked extra Edit entry. `onStale()` runs only after the pop resolves. Unchanged form: no sentinel, no history call. During the re-read (form locked, Save loading):
  - in-app exits go through `request()` and open the dialog; `beforeunload` stays prevented (FR-050 bullets 1-2);
  - Discard from that dialog: `leave()` finds no sentinel, resolves, runs the exit (no `back()`);
  - browser Back: no sentinel and no Back listener, so it leaves Edit with no dialog; the Activity-hide resets the values and `isVisible` drops the late outcome. How Next's in-flight refresh meets that `popstate` is a plan point (Open points).
  - Remount (new `version`): the new form is clean; its clean effect's `leave()` closes a dialog opened in the window, drops its exit, finds no sentinel; nothing armed.
  - Same version or failed re-read: when `isStale` turns false with edits, the sentinel and the Back listener come back (exactly one `pushState`); an open dialog stays open.
- **Archived gate after the re-read:** the server `replace` takes the Edit entry (no sentinel left) and unmounts the form; Back on Details goes to the page before Edit.
- A save in flight is not touched by an open dialog (R8). Existing outcome handling, locking, `hasLeft` and `isVisible` guards stay.

### Guard change (`use-leave-guard-state.ts`, D-02-25)

Two additions (D-02-25); Create only gains that a success with an open dialog closes it:

- **Application exit:** `disarm()` (and so `leave()`) also clears the held request: `setHeld(null)` and `isFocusKept.current = true`, so `onCloseAutoFocus` does not pull focus to the old origin or the page title. `handleDiscard` is unaffected (it clears `held` before `leave()` and keeps its closure's action).
- **Sentinel down, still armed (new operation on `LeaveGuard`, for the `stale_write` re-read):** closes the dialog and drops the held exit, with focus restored as after Stay (origin or `h1`, D-02-24; F11: the remount then moves it to Name, the same-version branch keeps it there); pops the sentinel if on it, with the Back listener detached; `isArmed` and `beforeunload` stay on; resolves after the `popstate` like `leave()`. A later re-arm puts the sentinel and the Back listener back. The two closes differ only in focus.
- **Races** (read as covering review F6; the plan picks the mechanism): a `leave()` or sentinel pop called while another is pending makes no second `history.back()` and resolves with it; if another `disarm()`/`leave()` is called while Discard's `leave()` is pending, Discard does not run the held exit afterwards.

Otherwise `arm`, `request`, Stay and the US-02-07-web "Guard state" invariant are unchanged.

### UI states

- Clean (opening values, or changed back): no listeners, no sentinel; every exit passes
- Changed: `beforeunload` armed, one sentinel entry above Edit; guarded exits open the dialog
- Dialog open: `ConfirmDialog` over the dimmed page; focus on Stay on Page; values untouched
- After Stay / Escape / outside click: dialog closed, values and errors kept, focus per D-02-24
- Dialog open, save answers `updated` / `project_archived`: dialog closes, no focus change; page goes to the return target / Details
- Dialog open, save answers `stale_write`: dialog closes at the answer, focus as after Stay; then banner and reloaded values; focus in Name
- Re-reading after `stale_write` (changed form): Save loading; no sentinel; in-app exits open the dialog, `beforeunload` armed, Back leaves silently; new version → clean; same version or failure → toast, edits kept, sentinel back
- Dialog open, save answers `field_errors` / `unexpected`: dialog stays open, focus stays in it (Radix trap, `confirm-dialog.tsx`); errors under fields / toast; after Stay focus per D-02-24
- Save in flight, no dialog: submit button loading as today; a guarded exit opens the dialog
- Archived redirect: Details; warning toast `projects.edit.archivedNotSaved` only for `409 project_archived`

### Design

No mockup (design README → EPIC-02 "Unsaved changes"); the dialog is the shared `UnsavedChangesDialog` (Foundations "Actions": one `default` action, the other `outline`). No new token or class.

### Strings

None new (`unsavedChanges.{title,description,stay,discard}` and `projects.form.cancel` exist in `en`/`uk`; D-02-24 texts are already in the message files).

### BFF and data

No route handler or api change. `patchUpdateProject` outcomes (`updated`, `archived`, `stale`, `session_ended`, `field_errors`, `unexpected`) and their handling are unchanged. `session_ended` redirects already `disarm()` first, so they are silent (D-02-24).

### Accessibility

Cancel is a link (Enter); the existing modal: initial focus on Stay, Escape = Stay, after Stay focus to the origin or the `h1` (`ProjectPageHeader`); announced by the dialog primitive, not color alone (NFR-005). No layout change (360 px).

### Tests (what the plan maps to ACs)

- `use-leave-guard-state.spec.tsx`: `disarm()` and `leave()` with a held request close the dialog and Discard can no longer run it; focus is not restored after that close; a Stay still restores it; a second `leave()` while one is pending calls `history.back()` once; `leave()` during Discard's pending `leave()` → the held action never runs; sentinel-down op: closes the dialog with focus restored, one `back()`, `isArmed()` true, `beforeunload` prevented, a `popstate` opens no dialog, `request()` still holds; a re-arm pushes once; Create-style flows unchanged (AC-4, 5).
- `use-edit-project-form.spec.tsx` (spy guard): arms only when a raw value differs (each field; an added space; changed back → clean); `updated` and `archived` call `leave()` before `router.replace` (order asserted), replace once; `handleCancel` calls `leave()` then `replace(returnHref)`; a modified click does not; `stale` → sentinel-down op, `onStale` only after it resolves, `leave()`/`disarm()` not called while `isStale`; `isStale` back to false with edits → sentinel back; a remount with a new `project` is clean (AC-1, 3, 4, 5).
- Component specs with the real provider and spies on `history.pushState` / `back` / `replaceState` and the router: changed form + back link → dialog; Stay keeps values; `beforeunload` prevented only while changed; Cancel and Save push no entry and call `back()` once from a changed form, never from a clean or changed-back form; Discard from a link → `back()` once, then `router.push(href)`; Discard after a Back popstate → no extra `back()` before the held one; `stale_write` with the dialog open → dialog closes, `back()` before `router.refresh()`, the remounted form is clean and pushes nothing; changed form, `stale` answer, a sidebar click before the refresh ends → dialog; `beforeunload` prevented in the window; Back in the window → no dialog, no extra `back()`; same-version re-read → `pushState` once more; dialog open + `field_errors` → dialog stays, error under its field (AC-1…5).
- Manual at acceptance (real browser): AC-2 (close tab, reload, typed URL, external link); AC-3 history for Cancel and Save from list and Details origins (one Back reaches the page before Edit), a changed-back form (one Back leaves Edit) and Discard per exit kind; AC-5: after a `stale_write` reload one Back leaves Edit; a sidebar click during a slowed re-read opens the dialog.

## Open points

- **`leave()` fallback (500 ms):** if no `popstate` arrives, `leave()` resolves while possibly still on the sentinel, and the refresh would then strip it (F1 again). The plan states whether a real browser can hit it; no change planned unless it can.
- **Discard per exit kind (C3, F10, for the human at acceptance):** read as "the guard adds no entry", so Back after a link or toggle Discard returns to Edit as without a guard. Every Discard skipping Edit would be a new owner rule.
- **Decided (F9):** owner answer "a" (source: human, 2026-11-28): accept that browser Back during the `stale_write` re-read leaves Edit with no question; edits are lost only on the rare same-version/failed branch, within one server round trip (FR-050 bullet 1, PRJ-AC-043). Back is not guarded; no deeper shared-guard change.
- **Refresh vs Back (plan):** what Next's action queue does when Back's `popstate` lands while the refresh is in flight; cite the file.
- **Accepted window (F12):** during `await leave()` before `updated`/`archived`/Cancel a link click passes silently: `updated` has saved the edits, `project_archived` is the application's result that wins (D-02-25), Cancel is the user's own exit.
- **Cancel on a clean form** changes from push to replace (AC-3 asks Back to skip Edit); existing Cancel specs assert only the link, check them in the plan.

## Feedback addressed

- **F9**: arm input stays `hasChanges` through the re-read; new guard op takes only the sentinel down (D-02-25 change); in-app exits and tab close stay guarded; Back in the window stated (leaves silently) and accepted by the owner (a); AC-5, UI states, tests rewritten
- **F10**: kept; marked for the human at acceptance (Open points)
- **F11**: the `stale` close restores focus as Stay; the remount then focuses Name (Guard change)
- **F12**: window accepted with its reason (Open points)
