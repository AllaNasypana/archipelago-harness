---
id: US-01-11-web
epic: EPIC-01
layer: web
title: Continue with Google buttons and flow
risk: high
depends_on: US-01-16-api
brd_refs: [FR-047, NFR-001, NFR-004, NFR-006]
epic_refs: [GOOG-AC-01, GOOG-AC-04, GOOG-AC-08, GOOG-AC-10, UI-19, UF-08]
version: 2
---

# US-01-11-web — Continue with Google buttons and flow

**As** a visitor **I want** Continue with Google on Login, Registration and Session Expired **so
that** I can use my Google account in one click.

- **AC-1** Given Login, Registration or Session Expired, then **Continue with Google** is at the
  top, above an "or" divider and the email form; on Registration the consent line "By continuing
  with Google, you agree to the Terms of Service and Privacy Policy" sits directly under the button.
  _(GOOG-AC-01, GOOG-01, GOOG-03)_
- **AC-2** Given the button is pressed, then it shows "Signing in with Google…" disabled with a
  spinner and the page's other submit buttons are disabled; the BFF starts the flow with `state`,
  `nonce` and PKCE kept server-side in a `bff` record that a short-lived HttpOnly flow cookie points
  to, together with the timezone, locale, starting page and (from Session Expired) the return
  destination. _(UI-19, GOOG-02, UF-08, NFR-001, C1)_
- **AC-3** Given the flow succeeds, then a BFF session is established and a new account opens
  Welcome, an existing one Dashboard, a recovery the validated return destination. _(GOOG-AC-04,
  GOOG-06)_
- **AC-4** Given a cancel, provider error, `state` mismatch, expired flow or failure outcome, then
  the starting page shows the dismissible message "Couldn't sign in with Google. Try again or use
  your email."; given the callback is rate-limited, then it shows the dismissible "Too many sign-in
  attempts." message instead; neither clears the email form. _(GOOG-AC-08, GOOG-07, GOOG-06, C2,
  C3)_
- **AC-5** Given the flow, then no Google code or token reaches browser storage, client code, a URL
  after the callback, or logs. _(GOOG-AC-10, §7.13, NFR-004)_

UI: `docs/design/mockups/epic-01-auth/google-sign-in-screens.png` (reference; content area only);
corrections in `docs/design/README.md` → "Continue with Google — corrections": Google branding
(not orange), "or" divider, Session Expired "Log in with Email", entered email-form values kept on
error. Strings: `en` + `uk`. Login stays usable at 360 px (NFR-006).

Notes: `features/auth` and BFF handlers per ADR-002 (D-01-08); pages from US-01-01-web,
US-01-03-web, US-01-04-web; session from US-00-02-web. Linking (US-01-17-api) changes no web
contract.
