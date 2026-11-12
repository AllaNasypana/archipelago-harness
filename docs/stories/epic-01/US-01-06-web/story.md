---
id: US-01-06-web
epic: EPIC-01
layer: web
title: Verify email pages
risk: high
depends_on: US-01-06-api
brd_refs: [FR-005]
epic_refs: [EV-AC-04, EV-AC-10, EV-AC-11, EV-AC-12, UI-10, UI-11]
version: 1
---

# US-01-06-web — Verify email pages

**As** a user who opened the verification link **I want** to confirm with one click and see the
result **so that** link scanners cannot verify for me.

- **AC-1** Given the link is opened, then Verify Your Email shows a **Verify Email** button and the
  token is not used. _(EV-AC-04, EV-03, UI-10)_
- **AC-2** Given Verify Email is pressed, then a verifying state shows and the verification is
  posted once. _(UI-10, UI-AC-04)_
- **AC-3** Given success, then exactly one action is shown: **Continue to App** with an active
  session, otherwise **Go to Login**. _(EV-AC-10, EV-06)_
- **AC-4** Given an expired, invalid/used or server-error outcome, then the matching neutral state
  is shown with a safe next step; the link alone never triggers a new email. _(EV-AC-11, EV-AC-12,
  EV-07, UI-11)_
- **AC-5** Given these pages, then the token does not leak through referrers, third-party assets or
  analytics. _(§7.8)_

UI: `docs/design/mockups/epic-01-auth/email-verification.png` (content area only). Strings: `en` +
`uk`.

Notes: `features/auth`; public pages that work signed in or out. Resend lives on the Account page
(US-01-08-web).
