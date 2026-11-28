---
artifact_type: context
story: US-02-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-28T16:36:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 8857df1c5fcb }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 0d5fa89999ae }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-02-08-web — Context

## Story in one line

Arm the shared leave guard (delivered for Create Project) on the Edit Project form: a changed
form asks Stay on Page / Discard Changes before any in-app exit and gets the browser's own
confirmation on close or reload, while Cancel, an unchanged form, a successful Save and the exits
the application makes itself (`409 project_archived` → Details, session ended, `stale_write`
reload) stay silent (FR-050, PRJ-BR-025, D-02-23, D-02-24).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-050 — Unsaved changes in create and edit forms

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-050 — Not covered

> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042); forms in dialogs — see §14.

#### FR-014 — Edit Project

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### FR-049 — failure toast

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — no success toast

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-025

> | PRJ-BR-025 | Leaving Create or Edit Project with unsaved changes asks **Stay on Page** / **Discard Changes**; Cancel leaves without a question (BRD FR-050). |

#### PRJ-AC-043

> - **PRJ-AC-043:** Leaving Create or Edit Project with changed values by an in-app navigation (link, navigation, browser Back, language toggle, Log out) shows the Unsaved Changes dialog: Stay on Page keeps the edits, Discard Changes leaves.

#### PRJ-AC-044

> - **PRJ-AC-044:** Closing or reloading the tab with changed values shows the browser's confirmation.

#### PRJ-AC-045

> - **PRJ-AC-045:** Cancel, an unchanged form and a saved form leave without a question.

#### UF-03 step 6

> 6. If the Project has become Archived before save, reject the update and show its current state.

#### §11 QA row

> | Leave Create or Edit Project with changed values | Stay on Page / Discard Changes dialog; Cancel leaves without it |

### docs/stories/epic-02/decisions.md

#### D-02-23 — Unsaved-changes guard on create and edit forms

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
>   guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
>   Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
>   Forms in dialogs are not covered (BRD §14, open before EPIC-04).

#### D-02-24 — The Unsaved Changes dialog: copy, actions, closing, silent exits

> - **Decision:** The dialog of D-02-23 reads, en: "Unsaved changes" / "You have changes that are
>   not saved. If you leave this page, they will be lost." / **Stay on Page** / **Discard Changes**;
>   uk: "Незбережені зміни" / "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде
>   втрачено." / **Залишитися на сторінці** / **Відхилити зміни**. Stay on Page is `outline`, comes
>   first and gets the initial focus; Discard Changes is the one `default` (primary) action. Escape
>   and a click outside count as Stay on Page. After Stay, focus returns to the control that started
>   the exit when it is still focusable, otherwise to the page title. The guard is silent (no
>   dialog, no browser confirmation) on an exit the application starts itself: the session-ended
>   redirect to Session Expired (D-02-05), the signed-out redirect from another tab, and the
>   navigation after a successful save.

#### D-02-20 — Edit Project returns to where Edit was started

> - **Decision:** Save, Cancel and the back link of the Edit Project page return to the page Edit was
>   started from. Edit on a Projects list row → the Projects list in the filter it showed (Active or
>   All), and the back link reads "Projects". Edit on Details, an edit URL opened directly, or an
>   unknown or tampered origin → the Project's Details. `409 project_archived` and the archived-gate
>   redirect always go to Details. Overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4, epic §4 ("Save or
>   Cancel → `/projects/[id]`") and C8 of US-02-04-web for the list origin only; D-02-13 and D-02-14
>   are unchanged.

#### D-02-17 — 409 project_archived

> An edit of an Archived Project is `409 project_archived` in the ADR-008 format,
> with no `fieldErrors` and no copy of the current state.

#### D-02-17 — web re-read

> The web re-reads the
> Project in both cases and shows its current state (UF-03 step 6).

#### D-02-22 — Notifications only for errors

> A toast is shown only when an action fails (form-level, server or unexpected
> error); field errors stay under their fields.

#### D-02-25 — An application exit closes an open Unsaved Changes dialog

> - **Decision:** When the Unsaved Changes dialog is open (an exit is held) and the application
>   itself then leaves the page or resets the form — a save in flight succeeds, is refused with
>   `409 project_archived`, or the `409 stale_write` reload makes the form clean again — the dialog
>   closes and the held exit is dropped: the application's result wins and Discard never runs the
>   held exit from the new page. One change in the shared leave guard, so every guarded create and
>   edit form behaves the same.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3 — code rules

> - no manual memoization for render performance;
> - components and hooks follow the Rules of React (pure render, no mutation, hooks at the top
>   level);

### docs/design/README.md

#### EPIC-02 — Unsaved changes

> - **Unsaved changes** (BRD FR-050): leaving Create or Edit with changed values opens the Unsaved
>   Changes dialog (Stay on Page / Discard Changes); Cancel leaves without it. No mockup yet.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

## Existing code

All under `apps/web/src/`. The guard was delivered by US-02-07-web (commit 8857df1); its rules
for a form are web-patterns §8 (line "A create or edit page form arms the leave guard…") and §13
(leave-guard row, `GuardedLink` bullet).

| What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Where                                                                                                                                                                                     | Use                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `useUnsavedChangesGuard(isDirty, onDiscard)` — dirty → `arm`, cleanup `disarm`; clean → `void leave()`                                                                                                                                                                                                                                                                                                                                                                                    | `hooks/use-unsaved-changes-guard.ts`                                                                                                                                                      | call from `useEditProjectForm`; do not duplicate               |
| `useLeaveGuard()` → `{ arm, disarm, leave, request, isArmed }`                                                                                                                                                                                                                                                                                                                                                                                                                            | `hooks/use-leave-guard.ts`, `providers/leave-guard-context.ts`                                                                                                                            | `leave()` before every router exit the form makes itself       |
| Guard state: one history sentinel (`pushState`), `popstate` = Back, `beforeunload` while armed; `leave()` = disarm + `history.back()` from the sentinel, resolves on `popstate` (500 ms fallback)                                                                                                                                                                                                                                                                                         | `hooks/use-leave-guard-state.ts`, `lib/utils/history-sentinel.ts`, `lib/utils/leave-listeners.ts`                                                                                         | reuse unchanged unless Q4 is answered "change"                 |
| `LeaveGuardProvider` (one dialog for every page)                                                                                                                                                                                                                                                                                                                                                                                                                                          | `providers/leave-guard-provider.tsx`, mounted in `app/[locale]/layout.tsx`                                                                                                                | nothing to add                                                 |
| `UnsavedChangesDialog` and strings `unsavedChanges.{title,description,stay,discard}` (en, uk)                                                                                                                                                                                                                                                                                                                                                                                             | `components/ui/unsaved-changes-dialog.tsx`, `features/i18n/messages/*.json`                                                                                                               | reuse; no new string                                           |
| Focus after Stay: origin if focusable, else `main h1`                                                                                                                                                                                                                                                                                                                                                                                                                                     | `lib/utils/restore-focus.ts`                                                                                                                                                              | Edit's `h1` is `ProjectPageHeader`'s title (`tabIndex={-1}`)   |
| Already guarded exits: back link (`ProjectPageHeader` → `GuardedLink`), sidebar, nav drawer, brand link, locale toggle (`request`), Log out (`request`); session-ended and signed-out redirects `disarm()` first                                                                                                                                                                                                                                                                          | `features/projects/components/project-page-header.tsx`, `components/layout/*`, `features/i18n/hooks/use-locale-toggle.ts`, `features/auth/hooks/*`, `hooks/use-session-ended-redirect.ts` | AC-1 exits need no change                                      |
| Create wiring (reference): raw `hasChanges` from `useWatch`; `await leave()` before `router.replace` on success; Cancel `handleCancel` = `preventDefault` + `await leave()` + `router.push`, skipped on a modified click (`isModifiedClick`)                                                                                                                                                                                                                                              | `features/projects/hooks/use-create-project-form.ts`, `components/create-project-form.tsx`                                                                                                | mirror on Edit                                                 |
| `useEditProjectForm({ project, returnHref, isStale, onStale, onSubmitStart })` — no guard yet; `defaultValues` = `project.name`, `project.priority`, `project.description ?? ''`; `useWatch` only on `description`; `leaveFor(href)` = `router.replace` with **no** `leave()` (outcomes `updated` → `returnHref`, `archived` → warning toast `projects.edit.archivedNotSaved` + Details); resets form and mutation on **every** Activity hide; drops an outcome that arrives while hidden | `features/projects/hooks/use-edit-project-form.ts`                                                                                                                                        | the story's main change                                        |
| `EditProjectForm` — Cancel is a plain `ButtonLink href={returnHref}` (no handler)                                                                                                                                                                                                                                                                                                                                                                                                         | `features/projects/components/edit-project-form.tsx`                                                                                                                                      | Cancel must `leave()` first (§8)                               |
| `EditProject` — form keyed by `project.version`; `useEditProject` sets `isStale`, `router.refresh()`, banner; remount shows the reloaded values                                                                                                                                                                                                                                                                                                                                           | `features/projects/components/edit-project.tsx`, `hooks/use-edit-project.ts`                                                                                                              | AC-5: the remounted form opens clean                           |
| `EditProjectGate` — server `redirect(Details, RedirectType.replace)` for an Archived Project                                                                                                                                                                                                                                                                                                                                                                                              | `features/projects/components/edit-project-gate.tsx`                                                                                                                                      | AC-4 gate path                                                 |
| `editReturnTarget` — list (Active/All) or Details                                                                                                                                                                                                                                                                                                                                                                                                                                         | `features/projects/utils/edit-return-target.ts`                                                                                                                                           | the return target of AC-3                                      |
| Test helpers: `fakeLeaveGuard()`, `guardWrapper(guard)`; `renderWithI18n` wraps `LeaveGuardProvider`                                                                                                                                                                                                                                                                                                                                                                                      | `test/fake-leave-guard.tsx`, `test/render-with-i18n.tsx`                                                                                                                                  | hook specs with a spy guard; component specs with the real one |

Risks for the plan (unverified):

- **Sentinel on silent exits.** `leaveFor` replaces without `leave()`: on a dirty form the
  replace overwrites the sentinel entry, so Back after Save or after `project_archived` would
  return to the Edit URL. `await leave()` before `router.replace` fixes it (as Create does).
- **`stale_write` remount.** The old form's cleanup `disarm()`s; the remounted clean form runs
  `void leave()`, i.e. `history.back()` shortly after `router.refresh()`. Whether that
  `popstate` shows the refreshed payload or the pre-refresh one is not checked; the plan reads
  the Next.js docs (`01-app/01-getting-started/04-linking-and-navigating.md`, Native History API)
  and tests the order.
- **Archived gate after the re-read.** With a changed form the gate can be reached only through
  that `router.refresh()` (Project archived between the `stale_write` and the re-read). The
  server redirect does not pass the guard, so the sentinel may stay behind.
- **Held exit vs an application exit.** `leave()` / `disarm()` do not clear the held request
  (`held`) in `use-leave-guard-state.ts`; no case in `use-leave-guard-state.spec.tsx` covers it.
  See Q4.

## Answered by the repository

| #   | Question                                          | Answer                                                                                                                                                 | Source                                                            |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| R1  | Edit-specific dialog text?                        | No: the same dialog and strings; nothing new in `en`/`uk`                                                                                              | D-02-24 (Affects US-02-08-web), `unsavedChanges.*` keys           |
| R2  | What counts as "values differ"?                   | Raw form values against the opening ones (`project.name`, `project.priority`, `project.description ?? ''`); no normalization, so an added space counts | web-patterns §8 guard line; FR-050 bullet 1                       |
| R3  | How does Cancel avoid the question?               | Cancel calls `leave()` before it navigates to `returnHref`; a modified click stays a plain link                                                        | web-patterns §8; Create `handleCancel`                            |
| R4  | Which exits are guarded?                          | The ones listed in AC-1 are already guarded app-wide; Edit adds none                                                                                   | §13 `GuardedLink` bullet; Existing code                           |
| R5  | Browser confirmation on close/reload?             | `beforeunload` prevented while armed, by the shared guard                                                                                              | `lib/utils/leave-listeners.ts`; §13 row                           |
| R6  | What does Discard do to the Edit values?          | Nothing extra: the form resets on every Activity hide, so `onDiscard` needs no reset flag (Create's `isDiscarded`)                                     | web-patterns §10a (US-02-04-web line); `use-edit-project-form.ts` |
| R7  | Session-ended / signed-out redirects?             | Silent: they `disarm()` before `window.location.replace`                                                                                               | D-02-24; §8 guard line; `use-session-ended-redirect.ts`           |
| R8  | Exit while a save is in flight?                   | The dialog opens as for any exit; Discard does not cancel the request; an outcome that arrives after the page is hidden is dropped                     | `use-edit-project-form.ts` (`isVisible`); same behavior as Create |
| R9  | Is the `stale_write` reload a new starting point? | The form remounts with `key={project.version}` and new `defaultValues`; the edits before the conflict are gone, so it opens clean                      | ADR-012 Web; `edit-project.tsx`                                   |

## Questions for the human

### Q1 [acceptance] — non-blocking (story C1)

- **Question:** Confirm AC-4: when a save is answered by leaving the page — `409 project_archived`
  (warning toast, then Details) or the archived gate after a re-read — the page goes to Details
  with no dialog and no browser confirmation.
- **Why it matters:** these are exits the application makes; the form must `leave()` before
  them, not `request()`.
- **Recommended:** yes. D-02-24 makes every exit the application starts itself silent; the user
  did not choose to leave, and the edits were refused anyway (D-02-17, D-02-20).

### Q2 [states] — non-blocking (story C2)

- **Question:** Confirm AC-5: after `409 stale_write` the reloaded Project is the new starting
  point; no question until a value is changed again.
- **Why it matters:** decides whether the guard disarms on the remount or keeps asking about
  edits that are already gone.
- **Recommended:** yes (R9). The pre-conflict edits are dropped by the remount (ADR-012 Web,
  US-02-04-web); asking about them would offer to "discard" nothing.

### Q3 [acceptance] — non-blocking

- **Question:** Add two ACs the story lacks: (a) FR-050 bullet 2 "or leaves the application" (a
  typed URL, an external link) also shows the browser's confirmation; (b) after Cancel, Save or
  Discard, Back on the page reached goes to the page before Edit, and a form changed back to the
  opening values leaves with one Back and no dialog — the guard leaves no extra history entry.
- **Why it matters:** (a) is in FR-050 but not in story AC-2. (b) is real for Edit: `leaveFor`
  replaces without `leave()` (Risks), so without the AC a stale sentinel would bring Back to Edit.
- **Recommended:** add both; (a) manual with AC-2, (b) unit tests on the history calls plus a
  manual check in a real browser at acceptance.

### Q4 [states] — non-blocking

- **Question:** The Unsaved Changes dialog is open (an exit was held) and the save in flight then
  answers by leaving (`updated`, `project_archived`) or by the `stale_write` reload. What happens
  to the dialog?
- **Why it matters:** `leave()` does not clear the held exit today, so the dialog could stay over
  Details or the list, and Discard would then run the held exit from there. Fixing it changes the
  shared guard (`use-leave-guard-state.ts`), which Create also uses.
- **Recommended:** an application exit closes the dialog and drops the held exit (the saved or
  refused result wins); for the `stale_write` reload, the dialog closes too, since the form is
  clean again. One change in the shared guard, covered by its spec, with Create unchanged
  otherwise.

## Needs an ADR

None.

## Drift

- `EPIC-02 §4 / PRJ-BR-022 vs D-02-20` — D-02-20 (owner decision) overrides the epic's "Save or
  Cancel → `/projects/[id]`" for the list origin: Save and Cancel return to the list when Edit was
  started there; `project_archived` and the archived gate always go to Details.
- `Story AC-2 vs FR-050 bullet 2` — the BRD also names "leaves the application"; see Q3 (a).

## Mockups (web)

- `docs/design/mockups/epic-02-projects/04-edit-project.html` — the Edit page frame (Default,
  Changed elsewhere) only. The Unsaved Changes dialog has no mockup (design README EPIC-02
  "Unsaved changes"); it is the shared `ConfirmDialog` per Foundations "Actions" and D-02-24.
