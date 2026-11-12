---
id: US-01-08-web
epic: EPIC-01
layer: web
title: Email status on the Account page
risk: normal
depends_on: US-01-14-api
brd_refs: [FR-005, FR-011, NFR-005]
epic_refs: [EV-AC-06, EV-AC-09, UI-13]
version: 1
---

# US-01-08-web — Email status on the Account page

**As** a signed-in user **I want** to see my email status and resend the link from Account **so
that** I can verify at any time.

- **AC-1** Given the Account page, then it shows the email and its status, Verified or Unverified,
  not by color alone. _(EV-AC-09, NFR-005)_
- **AC-2** Given an Unverified user, then **Resend verification email** is offered, with loading,
  sent and error states. _(EV-AC-09, UI-13)_
- **AC-3** Given the server cooldown is active, then resend is unavailable and the remaining wait
  is shown until it ends. _(EV-AC-06, UI-13)_
- **AC-4** Given a Verified user, then no resend is offered. _(EV-AC-09)_

UI: Account panel of `docs/design/mockups/epic-01-auth/email-verification.png`,
`account-settings-profile.png` (content area only). Corrections: no avatar (D5); the timezone row
belongs to Settings (A9). Strings: `en` + `uk`.

Notes: `features/auth`; in EPIC-01 the `/account` page holds only this section (D-01-06); the rest
is EPIC-09. Status from US-01-13-api. If the wait is shown as a counted number ("in 45 seconds"),
the plural-formatting ADR is needed first (backlog → Open questions).
