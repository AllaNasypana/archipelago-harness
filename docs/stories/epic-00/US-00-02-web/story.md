---
id: US-00-02-web
epic: EPIC-00
layer: web
title: BFF session store and cookie
risk: high
depends_on: null
brd_refs: [NFR-001, NFR-004]
epic_refs: [SES-05, SES-AC-04, '§7.1']
version: 3
---

# US-00-02-web — BFF session store and cookie

**As** a user **I want** my session kept on the server behind an opaque cookie **so that** no
credential ever reaches my browser.

- **AC-1** Given the BFF establishes a session from credentials NestJS returned, then the
  credentials are stored server-side in the `bff` schema under a SHA-256 hash of a new random
  session identifier, and the browser receives only that identifier in a `Secure`, `HttpOnly`,
  `SameSite=Lax`, `Path=/` cookie whose `Max-Age` ends no later than the session's 30-day
  absolute deadline; any previous session cookie of that browser is replaced. _(SES-05,
  SES-AC-04, SES-02, §7.1, NFR-001, clarification C4, C5)_
- **AC-2** Given any BFF response, rendered page, client props or client cache, then it never
  contains an access or refresh credential. _(SES-AC-04, AGENTS.md §3.3)_
- **AC-3** Given a request with an unknown or deleted session identifier, then it is treated as
  signed out and the cookie is cleared; ending a session deletes its record and clears the cookie.
  _(SES-04, fail closed)_
- **AC-4** Given a state-changing BFF route handler request (POST, PUT, PATCH, DELETE under
  `app/api`) whose `Origin` is missing or is not the application's own origin, then it is
  rejected with no effect. _(§7.1, clarification C6, C7)_
- **AC-5** Given no session cookie on a protected page, then the user is redirected to
  `/<locale>/login`; given a session cookie on `/<locale>/login` or `/<locale>/register`, then to
  `/<locale>/dashboard`; the locale prefix is kept. _(web-patterns §2, §10, D-01-13)_

Notes: `lib/auth`, `lib/db`; the `bff` schema and its migration are owned by `apps/web`
(AGENTS.md §3.4). The redirects of AC-5 are optimistic only (web-patterns §2); the existing locale
redirect runs first. The session identifier is never logged (NFR-004). No NestJS call here:
sign-in (US-01-01-web), registration (US-01-03-web), renewal (US-01-15-web), logout
(US-01-05-web) and Google (US-01-11-web) use this store. Routes per D-01-13; cookie and CSRF
policy per clarification C4–C7; no encryption at rest (C5). Session or account state never
changes in a Server Action (C7).
