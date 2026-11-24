---
id: US-01-04-web
epic: EPIC-01
layer: web
title: Session Expired and recovery
risk: high
depends_on: US-01-04-api
brd_refs: [FR-003]
epic_refs: [SES-AC-09, SES-AC-10, SES-AC-11, UI-03]
version: 2
---

# US-01-04-web — Session Expired and recovery

**As** a user whose session ended **I want** to know why and to sign in again **so that** I return
to where I was.

- **AC-1** Given the session ended after inactivity or the 30-day limit, then Session Expired says
  so; given it was replaced, then it says I signed in on another device. _(SES-AC-09, SES-AC-11,
  UI-03)_
- **AC-2** Given Session Expired, then it offers only **Log in with Email**, which reveals the
  email + password form on the same page, and no link into protected pages. _(SES-04, C1)_
- **AC-3** Given re-authentication on Session Expired succeeds, then the return destination opens
  if it is an internal app path, with its locale replaced by the current locale; otherwise
  Dashboard. Login itself always opens Dashboard. _(SES-AC-10, LOGIN-02, UF-03, C2, D-01-26)_
- **AC-4** Given a return destination that is external, protocol-relative, malformed or a redirect
  chain, then it is ignored and Dashboard opens. _(SES-AC-10, §6.4)_
- **AC-5** Given re-authentication is in progress, then the button shows loading and submits once.
  _(UI-03, UI-AC-04)_

UI: `docs/design/mockups/epic-01-auth/session-management-flow.png`, Session Expired panel of
`google-sign-in-screens.png` (content area only). Corrections: add the "signed in on another
device" text for a replaced session; the email path is labelled **Log in with Email**; the Google
button arrives with US-01-11-web. Strings: `en` + `uk`.

Notes: `features/auth`; re-authentication uses the sign-in of US-01-01-api; the reason and return
destination come from US-01-15-web. Return paths keep the locale prefix (web-patterns §10).
`/session-expired` joins `PUBLIC_PATHS` and `AUTH_PATHS` (C4); a missing or unknown `reason` shows
the inactivity text (C3); no "Secure return flow" box.
