---
id: US-01-06-web
epic: EPIC-01
layer: web
title: Verify email pages
risk: high
depends_on: US-01-06-api
brd_refs: [FR-005]
epic_refs: [EV-AC-04, EV-AC-10, EV-AC-11, EV-AC-12, UI-10, UI-11]
version: 2
---

# US-01-06-web — Verify email pages

**As** a user who opened the verification link **I want** to confirm with one click and see the
result **so that** link scanners cannot verify for me.

- **AC-1** Given `/<locale>/verify-email?token=<token>` is opened signed in or out, then Verify
  Your Email shows one **Verify Email** button and nothing is posted, so the token is not used; a
  missing token shows the invalid/used state. _(EV-AC-04, EV-03, UI-10, D-01-29)_
- **AC-2** Given Verify Email (or Try Again) is pressed, then the button shows the verifying state
  and the token is posted once to the same-origin BFF, which calls `POST /api/v1/auth/verify-email`.
  _(UI-10, UI-AC-04)_
- **AC-3** Given success, then Email Verified shows exactly one action: **Continue to App** with an
  active session, otherwise **Go to Login**. _(EV-AC-10, EV-06)_
- **AC-4** Given an expired or invalid/used outcome, then a signed-in user whose account is Verified
  sees Email Already Verified with Continue to App, and everyone else the neutral expired or
  invalid/used state with one action (Continue to App signed in, Go to Login signed out) and a
  pointer to the Account page; a server error shows Try Again; nothing on the page requests a new
  email. _(EV-AC-11, EV-AC-12, EV-06, EV-07, UI-11, D-01-30)_
- **AC-5** Given these pages, then they send `Referrer-Policy: no-referrer`, load no third-party asset
  or analytics, never log the token, and replace the URL without the token after a final result.
  _(§7.8, D-01-29)_

UI: `docs/design/mockups/epic-01-auth/email-verification.png` (content area only). Strings: `en` +
`uk`.

Notes: `features/auth`; public pages that work signed in or out: `(public)` route group, `/verify-email` in `PUBLIC_PATHS`
only. Mockup correction: no secondary "Go to Login" link under the buttons (CLARIFICATION C5). Resend lives on the Account page
(US-01-08-web).
