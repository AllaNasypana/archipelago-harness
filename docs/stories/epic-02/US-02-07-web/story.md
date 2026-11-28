---
id: US-02-07-web
epic: EPIC-02
layer: web
title: Ask before leaving a changed Create Project form
risk: normal
depends_on: null
brd_refs: [FR-050, FR-012, NFR-005, BR-032]
epic_refs: [PRJ-AC-043, PRJ-AC-044, PRJ-AC-045, PRJ-BR-025, D-02-23, D-02-24]
version: 2
---

# US-02-07-web — Ask before leaving a changed Create Project form

**As** a signed-in user filling in a new Project **I want** to be asked before the page is left
with my entries **so that** a stray click does not silently throw them away.

- **AC-1** Given Create Project whose values differ from the ones it opened with, when I start to
  leave inside the application by a link (the back link, the sidebar, the header logo, any other
  in-app link) or the browser Back button, then the Unsaved Changes dialog opens with **Stay on
  Page** and **Discard Changes** and no Save action, and the page and its URL stay until I
  choose. _(FR-050 bullet 1; PRJ-AC-043, PRJ-BR-025)_
- **AC-2** Given the dialog, when I choose Stay on Page, press Escape or click outside it, then it
  closes, every value and field error is kept, and focus returns to the control that started the
  exit (to the page title when that control is gone or the exit was browser Back); when I choose
  Discard Changes, then the navigation I started completes and the entries are dropped.
  _(FR-050 bullet 1; PRJ-AC-043; NFR-005; D-02-24)_
- **AC-3** Given the same changed form, when I press the language toggle or Log out, then the same
  dialog opens; Discard Changes performs that action as delivered, Stay on Page keeps the form in
  the current language and signed in. _(FR-050 bullet 1; PRJ-AC-043)_
- **AC-4** Given the same changed form, when I close or reload the tab or leave the
  application (a typed URL, an external link), then the browser's own confirmation is shown.
  _(FR-050 bullet 2; PRJ-AC-044)_ Checked manually at acceptance in a real browser (close, reload,
  typed URL).
- **AC-5** Given Cancel, or values equal to the ones the form opened with (also when changed back),
  or a Project just created (the page goes to Details), or an exit the application starts itself
  (session ended, signed out in another tab), then the page is left with no dialog and no browser
  confirmation. _(FR-050 bullets 3, 4; PRJ-AC-045, PRJ-BR-021; D-02-24)_

UI: no mockup (design README → EPIC-02 "Unsaved changes": "No mockup yet"). The dialog follows
Foundations "Templates": a centered dialog (`max-w-md`) over a dimmed page, the existing
`ConfirmDialog`. Strings: dialog title, text and both actions in `en` + `uk` (copy: D-02-24);
Stay on Page is `outline` and first, Discard Changes is `default`. Keyboard: focus moves into the dialog and returns on Stay (NFR-005).

Notes: feature `projects` is the first consumer; the guard itself is built reusable for later
create and edit forms (D-02-23; EPIC-03 Goal forms), outside `features/projects`. Justified size
exception: FR-050 names exits owned by the shell and other features (sidebar and header in
`components/layout` / `features/app-shell`, `LocaleToggle` in `features/i18n`, Log out in
`features/auth`), so they consult the guard in this story. The guard only holds the Log out click;
it does not change sign-out or session handling (normal risk). Edit Project gets the guard in
US-02-08-web. Forms in dialogs are out of scope (BRD §14, before EPIC-04). If the spec or plan
cannot fit, PLANNING proposes splitting browser Back off.

Candidate questions for CLARIFICATION:

- **C1** Dialog copy (`en` + `uk`), and which action is the primary one (Foundations "Actions":
  one `default` action per dialog).
- **C2** Does the guard stay silent on an exit the application makes itself (session ended →
  Session Expired, D-01-25)? FR-050 speaks of the user starting to leave.
- **C3** Where focus goes after Stay on Page (back to the control that started the exit, or to
  the form), and whether Escape counts as Stay on Page.
- **C4** The onboarding step that reuses the form (D-01-09, EPIC-06): does it get the guard there,
  or is that settled in EPIC-06?
