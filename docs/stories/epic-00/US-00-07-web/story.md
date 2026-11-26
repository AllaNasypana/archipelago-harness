---
id: US-00-07-web
epic: EPIC-00
layer: web
title: Read the session inside Suspense on protected pages
risk: high
depends_on: null
brd_refs: [FR-003, NFR-001, NFR-002]
epic_refs: [D-01-37, D-01-25, EPIC-01 SES-AC-08]
version: 1
---

# US-00-07-web — Read the session inside Suspense on protected pages

**As** a signed-in user **I want** protected pages to open without waiting for the session check
before anything appears **so that** navigation in the app feels instant, while an ended session
still never shows protected content.

- **AC-1** Given a signed-in user who navigates to Dashboard, Account or Welcome, then the page's
  frame and loading state appear without waiting for the session verdict; no page under
  `(protected)` or `(onboarding)` sets `instant = false` for the session. _(D-01-37)_
- **AC-2** Given a request with the session cookie but an ended session, when a protected page is
  opened, then it is still redirected on the server to Session Expired with the reason and the
  return path (D-01-25), and no protected data of that page reaches the browser. _(D-01-37,
  EPIC-01 SES-AC-08, NFR-002)_
- **AC-3** Given a request without the session cookie, then the protected page still redirects
  to Login as before (web-patterns §2). _(FR-003)_
- **AC-4** Given the sidebar's stored collapsed state, then the app shell still renders it with no
  flash (US-00-04-web behavior kept). _(D-01-37)_

Notes: carry-over from EPIC-01 (D-01-37). Moves the existing pages (Dashboard, Account, Welcome)
and rewrites web-patterns §6 (Suspense and transitions) for `(protected)` and `(onboarding)` in
this story; the new rule is what every Projects page follows, so it is delivered before them.
Whether the layout keeps `instant = false` for the sidebar cookie is settled at SPECIFICATION.
`risk: high`: changes how the session verdict gates page rendering.
