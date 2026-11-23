---
id: US-01-08-web
epic: EPIC-01
layer: web
title: Email status on the Account page
risk: normal
depends_on: US-01-14-api
brd_refs: [FR-005, FR-011, NFR-005]
epic_refs: [EV-AC-06, EV-AC-09, UI-13]
version: 2
---

# US-01-08-web — Email status on the Account page

**As** a signed-in user **I want** to see my email status and resend the link from Account **so
that** I can verify at any time.

- **AC-1** Given the Account page (`/<locale>/account`), then one Email card shows the address and
  its status, Verified or Unverified, with an icon and text, not by color alone; a failed account
  read shows a neutral error and no status. _(EV-AC-09, NFR-005, D-01-06)_
- **AC-2** Given an Unverified user, then **Resend verification email** is offered; pressing it
  posts once through the BFF with a loading state; `204` shows the sent state; an unexpected
  failure shows a toast and allows a retry; `409 email_already_verified` refreshes the page to
  Verified with a toast. _(EV-AC-09, UI-13)_
- **AC-3** Given a resend was just accepted (`204`, 60 s) or refused with `429` (`Retry-After`),
  then the button is disabled and shows the remaining seconds until the wait ends; a `429` also
  shows a toast. The server enforces the cooldown; a fresh page load shows the button enabled.
  _(EV-AC-06, UI-13, D-01-20)_
- **AC-4** Given a Verified user, then no resend is offered. _(EV-AC-09)_
- **AC-5** Given an Unverified user, then the Dashboard banner links to Account (**Go to
  Account**, × kept), and on the verify page the signed-in expired and invalid/used states offer
  **Go to Account** as their one action. _(EV-05, EV-06, EV-AC-09)_

UI: Account panel of `docs/design/mockups/epic-01-auth/email-verification.png`,
`account-settings-profile.png` (content area only). Corrections: no avatar (D5); the timezone row
belongs to Settings (A9). Strings: `en` + `uk`.

Notes: `features/auth`; in EPIC-01 the `/account` page holds only this section (D-01-06); the rest
is EPIC-09. Status from US-01-13-api. Countdown on the button as "({seconds}s)" / "({seconds} с)"
(web-patterns §10a), no plural ADR. Cooldown on page load is not shown (CLARIFICATION C1). Touches
US-01-07-web banner and US-01-06-web verify states (C2).
