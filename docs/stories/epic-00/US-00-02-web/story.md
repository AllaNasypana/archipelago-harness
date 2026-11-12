---
id: US-00-02-web
epic: EPIC-00
layer: web
title: BFF session store and cookie
risk: high
depends_on: null
brd_refs: [NFR-001, NFR-004]
epic_refs: [SES-05, SES-AC-04, '§7.1']
version: 1
---

# US-00-02-web — BFF session store and cookie

**As** a user **I want** my session kept on the server behind an opaque cookie **so that** no
credential ever reaches my browser.

- **AC-1** Given the BFF establishes a session from credentials NestJS returned, then the
  credentials are stored server-side in the `bff` schema and the browser receives only a new random
  opaque session identifier in a `Secure`, `HttpOnly` cookie with a restrictive `SameSite` and
  path. _(SES-05, SES-AC-04, §7.1, NFR-001)_
- **AC-2** Given any BFF response, rendered page, client props or client cache, then it never
  contains an access or refresh credential. _(SES-AC-04, AGENTS.md §3.3)_
- **AC-3** Given a request with an unknown or deleted session identifier, then it is treated as
  signed out and the cookie is cleared; ending a session deletes its record and clears the cookie.
  _(SES-04, fail closed)_
- **AC-4** Given a state-changing BFF request that does not come from the application's own
  origin, then it is rejected without effect. _(§7.1)_
- **AC-5** Given no session cookie on a protected page, then the user is redirected to the sign-in
  page in the same locale; given a session cookie on the sign-in or registration page, then into
  the app. _(web-patterns §2, §10)_

Notes: `lib/auth`, `lib/db`; the `bff` schema and its migration are owned by `apps/web`
(AGENTS.md §3.4). The redirects of AC-5 are optimistic only (web-patterns §2); the existing locale
redirect runs first. The session identifier is never logged (NFR-004). No NestJS call here:
sign-in (US-01-01-web), registration (US-01-03-web), renewal (US-01-15-web), logout
(US-01-05-web) and Google (US-01-11-web) use this store.
