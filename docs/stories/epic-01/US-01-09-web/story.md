---
id: US-01-09-web
epic: EPIC-01
layer: web
title: Forgot password and Check your inbox
risk: normal
depends_on: US-01-09-api
brd_refs: [FR-006]
epic_refs: [RESET-AC-01, RESET-AC-04, RESET-AC-11, UI-06, UI-07]
version: 2
---

# US-01-09-web — Forgot password and Check your inbox

**As** a user who forgot the password **I want** to request a reset link **so that** I can get back
into my account.

- **AC-1** Given a well-formed email is submitted and the server answers `204`, then the page shows
  Check Your Inbox with the same text for any email: the typed email, "expires in 30 minutes",
  Resend, "Use a different email" and Back to Login; the email never appears in the URL.
  _(RESET-AC-01, UI-06, UI-07, C1, C2)_
- **AC-2** Given an invalid email, then the inline error accepts and rejects exactly the shared
  `email` vector set and clears when the field is edited; given a server or unexpected error, then
  an error toast is shown and the email is kept; given `429`, then a toast is shown and the
  submit button counts down from `Retry-After`. _(UI-06, RESET-AC-11, D-01-20)_
- **AC-3** Given Check Your Inbox, then Resend is disabled with a countdown from 60 s (or from
  `Retry-After` after a `429`); when pressed it shows loading, and a `204` shows an `info` toast
  and restarts the 60 s. _(RESET-AC-04, UI-07, C3)_
- **AC-4** Given a request in progress, then the button shows loading and submits once.
  _(UI-AC-04, RESET-AC-11)_
- **AC-5** Given `/<locale>/forgot-password`, then it is open without a session and a signed-in
  user is redirected to the Dashboard; the BFF route forwards the client IP and locale and maps
  the api answers per the BFF error format. _(D-01-13, D-01-16, C4)_

UI: `docs/design/mockups/epic-01-auth/forgot-password-states.png` (content area only; the
server-error panel becomes a toast, D-01-20). Check Your Inbox has no mockup (clarification C2).
Strings: `en` + `uk`.

Notes: `features/auth`; imports the `email` vector set written by US-01-03-api (ADR-004).
