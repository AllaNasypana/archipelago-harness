---
id: US-01-07-web
epic: EPIC-01
layer: web
title: Unverified banner on Dashboard
risk: normal
depends_on: US-01-13-api
brd_refs: [FR-005, NFR-005]
epic_refs: [EV-AC-08, UI-12]
version: 2
---

# US-01-07-web — Unverified banner on Dashboard

**As** an Unverified user **I want** a quiet reminder on Dashboard **so that** I remember to verify
without being blocked.

- **AC-1** Given an Unverified user (account read succeeds with `emailVerified: false`) opens
  Dashboard in a session where the banner was not dismissed, then a nonintrusive banner with an
  icon, a title and text says the email is not verified, with one dismiss (×) button and no other
  action. _(EV-AC-08, EV-05, UI-12)_
- **AC-2** Given the banner is dismissed, then it disappears at once and stays hidden on every
  Dashboard render until the session ends (sign-out, session end or browser restart), and shows
  again in a new session. _(EV-AC-08, UI-12, D-01-31)_
- **AC-3** Given a Verified user, or an account read that fails, then no banner is shown.
  _(EV-05)_
- **AC-4** Given the banner, then its meaning does not rely on color alone and dismissing it works
  by keyboard. _(NFR-005)_

UI: Dashboard banner panel of `docs/design/mockups/epic-01-auth/email-verification.png`. Strings:
`en` + `uk`.

Notes: `features/auth` on the placeholder Dashboard of US-00-04-web; status from US-01-13-api.
Dismissal: browser-session cookie (D-01-31). Mockup correction: no "Verify email" button on the
banner (CLARIFICATION C1); US-01-08-web may add a link to Account.
