---
id: US-01-09-web
epic: EPIC-01
layer: web
title: Forgot password and Check your inbox
risk: normal
depends_on: US-01-09-api
brd_refs: [FR-006]
epic_refs: [RESET-AC-01, RESET-AC-04, RESET-AC-11, UI-06, UI-07]
version: 1
---

# US-01-09-web — Forgot password and Check your inbox

**As** a user who forgot the password **I want** to request a reset link **so that** I can get back
into my account.

- **AC-1** Given a valid email is submitted, then Check your inbox opens with the same neutral text
  for any email. _(RESET-AC-01, UI-06, UI-07)_
- **AC-2** Given an invalid email, then an inline error is shown, accepting and rejecting exactly
  the shared `email` vector set; given a server error, then an error with retry is shown and the
  email is kept. _(UI-06, RESET-AC-11)_
- **AC-3** Given Check your inbox, then Resend is unavailable until the server cooldown ends, then
  shows loading and the result. _(RESET-AC-04, UI-07)_
- **AC-4** Given a request in progress, then the button shows loading and submits once.
  _(UI-AC-04, RESET-AC-11)_

UI: `docs/design/mockups/epic-01-auth/forgot-password-states.png` (content area only). Strings:
`en` + `uk`.

Notes: `features/auth`; imports the `email` vector set written by US-01-03-api (ADR-004).
