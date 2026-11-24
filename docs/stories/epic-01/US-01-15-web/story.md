---
id: US-01-15-web
epic: EPIC-01
layer: web
title: Renew and end sessions in the BFF
risk: high
depends_on: US-01-04-api
brd_refs: [FR-003, NFR-001]
epic_refs: [SES-AC-03, SES-AC-08, UF-03]
version: 3
---

# US-01-15-web — Renew and end sessions in the BFF

**As** a signed-in user **I want** the BFF to renew my credentials quietly and to end my session
when NestJS refuses it **so that** I am neither signed out early nor left with a dead session.

- **AC-1** Given fewer than 30 s remain on the access credential (or its expiry is unknown) and the
  session is valid, when a page loads or the browser calls the BFF, then the BFF renews the
  credentials server-side before calling NestJS and the request succeeds. _(SES-05, SES-AC-03, C1)_
- **AC-2** Given NestJS answers a renewal or a protected call with `401 session_expired` or
  `401 session_invalid`, then the BFF deletes its session, clears the cookie and returns no
  protected content; a 5xx, network failure or 5 s timeout ends nothing. _(SES-AC-08, §6.3, C3, C5,
  D-01-24)_
- **AC-3** Given NestJS refuses the session on a page, or the request carries the session cookie but
  its local session is missing or past its 30-day cap, then the user is sent to
  `/<locale>/session-expired` with `reason=expired` (`session_expired`, local cap) or
  `reason=replaced` (`session_invalid`) and the current internal path as `returnTo`; a BFF route
  handler answers `401 { code }` and the client redirects the same way; a request without the cookie
  goes to Login. _(SES-04, FR-003, UF-03, web-patterns §10, C4, C6, D-01-25)_
- **AC-4** Given two requests of one session need renewal at the same time, then only one renews,
  the other uses the renewed credentials, and the user stays signed in. _(epic §10 multiple tabs,
  C2)_

Notes: `lib/auth`, `lib/api`; a `401` from the BFF follows web-patterns §7. The Session Expired page
is US-01-04-web. No UI of its own. Decisions: D-01-24, D-01-25, `clarification.md` C1–C6.
