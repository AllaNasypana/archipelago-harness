---
id: US-01-10-web
epic: EPIC-01
layer: web
title: Reset password form and result
risk: normal
depends_on: US-01-10-api
brd_refs: [FR-006, BR-002]
epic_refs: [RESET-AC-05, RESET-AC-09, RESET-AC-11, UI-08, UI-09]
version: 2
---

# US-01-10-web — Reset password form and result

**As** a user with a reset link **I want** a clear form and result **so that** I know when I can
sign in with the new password.

- **AC-1** Given `/<locale>/reset-password?token=…`, then the form shows New Password and Confirm
  Password (hidden, Show/Hide) with the password checklist; it accepts and rejects exactly the
  shared `password` and confirmation vector sets; field errors, including the server's
  `fieldErrors`, appear under the field at submit and clear when it is edited.
  _(RESET-AC-05, UI-08, UI-AC-01, D-01-20)_
- **AC-2** Given the server answers `204`, then Login opens with a password-updated notice and the
  user is not signed in; a visitor who had a session has it ended (cookie cleared).
  _(RESET-AC-09, RESET-03, UI-09, C1)_
- **AC-3** Given `password_reset_link_expired`, or `password_reset_link_invalid`, or no token in
  the link, then the matching expired or invalid view replaces the form with Request New Link
  (to Forgot Password) and Back to Login, and the token is removed from the URL.
  _(UI-09, RESET-AC-11)_
- **AC-4** Given the update is in progress, then the button shows loading ("Updating…") and
  submits once; given a server, unexpected or network error, then an error toast is shown, the
  fields are kept and the user can retry. _(RESET-AC-11, UI-AC-04, D-01-20, C2)_
- **AC-5** Given `/<locale>/reset-password`, then it opens with or without a session and is
  served with `Referrer-Policy: no-referrer`; the BFF route maps the api answers per the BFF error
  format and never logs the token or passwords. _(D-01-13, C1, web-patterns §2)_

UI: `docs/design/mockups/epic-01-auth/password-reset-states.png` (content area only). Corrections:
checklist per BR-002; the success and updating cards are not used (RESET-03, C2). Strings: `en` +
`uk`.

Notes: `features/auth`; imports the `password` vector set written by US-01-03-api (ADR-004).
