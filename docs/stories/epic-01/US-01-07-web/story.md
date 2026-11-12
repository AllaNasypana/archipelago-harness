---
id: US-01-07-web
epic: EPIC-01
layer: web
title: Unverified banner on Dashboard
risk: normal
depends_on: US-01-13-api
brd_refs: [FR-005, NFR-005]
epic_refs: [EV-AC-08, UI-12]
version: 1
---

# US-01-07-web — Unverified banner on Dashboard

**As** an Unverified user **I want** a quiet reminder on Dashboard **so that** I remember to verify
without being blocked.

- **AC-1** Given an Unverified user on Dashboard, then a nonintrusive banner says the email is not
  verified. _(EV-AC-08, EV-05)_
- **AC-2** Given the banner is dismissed, then it stays hidden until the current session ends and
  shows again in a new session. _(EV-AC-08, UI-12)_
- **AC-3** Given a Verified user, then no banner is shown. _(EV-05)_
- **AC-4** Given the banner, then its meaning does not rely on color alone and dismissing it works
  by keyboard. _(NFR-005)_

UI: Dashboard banner panel of `docs/design/mockups/epic-01-auth/email-verification.png`. Strings:
`en` + `uk`.

Notes: `features/auth` on the placeholder Dashboard of US-00-04-web; status from US-01-13-api.
Where the dismissal is kept is decided at SPECIFICATION; if it lives in the `bff` session record,
risk becomes `high`.
