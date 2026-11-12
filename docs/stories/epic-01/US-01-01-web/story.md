---
id: US-01-01-web
epic: EPIC-01
layer: web
title: Sign-in page
risk: high
depends_on: US-01-12-api
brd_refs: [FR-002, NFR-006]
epic_refs: [LOGIN-AC-01, LOGIN-AC-02, LOGIN-AC-03, LOGIN-AC-04, LOGIN-AC-05, UI-02]
version: 1
---

# US-01-01-web — Sign-in page

**As** a registered user **I want** a sign-in page **so that** I can open my Dashboard.

- **AC-1** Given a visitor opens sign-in, then Email, Password (hidden, Show/Hide), Sign In, a
  Forgot Password link and a link to registration are shown. _(LOGIN-AC-01, UI-AC-01)_
- **AC-2** Given valid credentials, then a BFF session is established and Dashboard opens.
  _(LOGIN-AC-03, LOGIN-02)_
- **AC-3** Given invalid credentials, then "Invalid email or password" is shown and the entered
  email is kept. _(LOGIN-AC-02, LOGIN-AC-04, LOGIN-01)_
- **AC-4** Given the attempt is throttled, then a rate-limited message with retry guidance is
  shown. _(LOGIN-AC-05, UI-02, LOGIN-04)_
- **AC-5** Given a 360 px wide viewport, then the page is fully usable without horizontal page
  scroll. _(NFR-006)_

UI: `docs/design/mockups/epic-01-auth/login-page.png`, `sign-in-states.png` (content area only).
Corrections: no Remember Me; the rate-limit wait shown in the mockup is illustrative, not fixed
(UI-02). Strings: `en` + `uk`.

Notes: `features/auth`; layout and fields from US-00-03-web, session from US-00-02-web, errors per
web-patterns §7. Depends on US-01-12-api because the throttled response completes the sign-in
contract of US-01-01-api. Fields are only required: no email-syntax or strength rule (PWD-02), so
no vector set is imported. Signed-out confirmation is US-01-05-web, recovery sign-in US-01-04-web,
Google US-01-11-web.
