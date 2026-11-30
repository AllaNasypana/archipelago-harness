---
id: US-00-14-web
epic: EPIC-00
layer: web
title: Move the focus with Enter in create and edit forms
risk: normal
depends_on: null
brd_refs: [FR-051, NFR-005]
epic_refs: [D-03-01, EPIC-02 PRJ-AC-005, EPIC-02 PRJ-AC-016]
version: 3
---

# US-00-14-web — Move the focus with Enter in create and edit forms

**As** a user filling a create or edit form **I want** Enter to take me to the next field instead
of sending the form **so that** I never submit a half-filled form by accident.

- **AC-1** Given Create Project or Edit Project, when I press Enter in a single-line field or in
  the Priority group, then the focus moves to the next field of the form and the form is not
  submitted; from a group of options the focus leaves the group (the arrow keys still choose
  inside it). The next field is the next `input`, `select` or `textarea` of the same form;
  disabled, hidden and read-only fields, buttons and links are skipped; a radio group is one
  stop. Shift+Enter and Alt+Enter act as Enter. _(FR-051 bullet 1, D36)_
- **AC-2** Given the last single-line field or group of options with no field after it, when I
  press Enter, then the focus moves to the submit button and the form is not submitted; Enter on
  the button submits it. On both Project forms, Cancel is drawn above Submit below `sm`, and the
  Tab order of Cancel and Submit follows their drawn order at every width (NFR-005). _(FR-051
  bullet 2, D37)_
- **AC-3** Given the Description field, then Enter adds a new line. _(FR-051 bullet 3)_
- **AC-4** Given any field of the form, when I press Ctrl+Enter or Cmd+Enter (both, on every
  platform), then the form is submitted through its normal validation and guard; Enter is left
  alone on a button, a link and a native `select`, and while an input method is composing text.
  While Submit is busy, Enter in the last field keeps the focus and submits nothing. A held Enter
  does not submit: its repeats on the submit button are ignored; only a new press submits. _(FR-051
  bullet 4; design README → Foundations "Forms")_
- **AC-5** Given sign in, registration, Forgot Password and the password reset form, then Enter
  still submits them as before. _(FR-051 bullet 5)_

UI: no new mockup; `docs/design/README.md` → Foundations "Forms" and EPIC-02 "Enter"; the
Project forms of `docs/design/mockups/epic-02-projects/02-create-project.html` and
`04-edit-project.html`. Strings: none.

Notes: one shared form behaviour outside any feature folder (the form primitives of
web-patterns §10a), applied to `features/projects` Create and Edit; the Goal forms (US-03-01-web,
US-03-06-web) reuse it, as later form stories do. The Tab order stays the visual order
(NFR-005). The EPIC-01 auth forms are not touched (EPIC-10 HARD-11). Promotes the rule to
`10a-form-primitives.md` (epic → Carried over: keyboard accessibility).
AC-2 is tested on a test-only form; the Goal stories test it on their real forms.
