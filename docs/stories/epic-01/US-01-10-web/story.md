---
id: US-01-10-web
epic: EPIC-01
layer: web
title: Reset password form and result
risk: normal
depends_on: US-01-10-api
brd_refs: [FR-006, BR-002]
epic_refs: [RESET-AC-05, RESET-AC-09, RESET-AC-11, UI-08, UI-09]
version: 1
---

# US-01-10-web — Reset password form and result

**As** a user with a reset link **I want** a clear form and result **so that** I know when I can
sign in with the new password.

- **AC-1** Given the reset link, then the form shows New Password and Confirm Password (hidden,
  Show/Hide) with the password checklist, accepting and rejecting exactly the shared `password`
  vector set. _(RESET-AC-05, UI-08, UI-AC-01)_
- **AC-2** Given success, then sign-in opens with a password-updated confirmation and the user is
  not signed in. _(RESET-AC-09, UI-09)_
- **AC-3** Given an expired or invalid/used link, then the matching state offers a new reset
  request. _(UI-09, RESET-AC-11)_
- **AC-4** Given the update is in progress, then the button shows loading and submits once; a
  server error offers retry. _(RESET-AC-11, UI-AC-04)_

UI: `docs/design/mockups/epic-01-auth/password-reset-states.png` (content area only). Corrections:
checklist per BR-002. Strings: `en` + `uk`.

Notes: `features/auth`; imports the `password` vector set written by US-01-03-api (ADR-004).
