---
id: US-00-07-web
epic: EPIC-00
layer: web
title: Read the session inside Suspense on protected pages
risk: high
depends_on: null
brd_refs: [FR-003, NFR-001, NFR-002]
epic_refs: [D-01-37, D-01-25, EPIC-01 SES-AC-08, D-02-05]
version: 2
---

# US-00-07-web — Read the session inside Suspense on protected pages

**As** a signed-in user **I want** protected pages to open without waiting for the session check
before anything appears **so that** navigation in the app feels instant, while an ended session
still never shows protected content.

- **AC-1** Given a signed-in user who navigates to Dashboard, Account or Welcome, then the page's
  frame and loading state appear without waiting for the session verdict; no page under
  `(protected)` or `(onboarding)` sets `instant = false` for the session. _(D-01-37)_
- **AC-2** Given a request with the session cookie but an ended session, when a protected page is
  opened, then the server render redirects to Session Expired with the reason and the return path
  (D-01-25), and no account or page data reaches the browser; a brief paint of the shell and the
  page's static frame on a first load is allowed. _(D-01-37, D-02-05, EPIC-01 SES-AC-08,
  NFR-002)_
- **AC-3** Given a request without the session cookie, then the protected page still redirects
  to Login as before (web-patterns §2). _(FR-003)_
- **AC-4** Given the sidebar's stored collapsed state, then the app shell still renders it with no
  flash (US-00-04-web behavior kept). _(D-01-37)_

Notes: carry-over from EPIC-01 (D-01-37). Moves the existing pages (Dashboard, Account, Welcome)
and rewrites web-patterns §6 (Suspense and transitions) for `(protected)` and `(onboarding)` in
this story; the new rule (D-02-05) is what every Projects page follows, so it is delivered before
them. Also rewrites web-patterns §11 L24–27 to match, and `(onboarding)/layout.tsx` drops
`instant = false`. AC-1 is proven by structural unit tests plus a recorded Navigation Inspector
dev check.
Whether the layout keeps `instant = false` for the sidebar cookie is settled at SPECIFICATION.
`risk: high`: changes how the session verdict gates page rendering.
