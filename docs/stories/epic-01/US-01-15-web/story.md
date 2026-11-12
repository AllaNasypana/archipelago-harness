---
id: US-01-15-web
epic: EPIC-01
layer: web
title: Renew and end sessions in the BFF
risk: high
depends_on: US-01-04-api
brd_refs: [FR-003, NFR-001]
epic_refs: [SES-AC-03, SES-AC-08, UF-03]
version: 1
---

# US-01-15-web — Renew and end sessions in the BFF

**As** a signed-in user **I want** the BFF to renew my credentials quietly and to end my session
when NestJS refuses it **so that** I am neither signed out early nor left with a dead session.

- **AC-1** Given the access credential has expired but the session is valid, when a page loads or
  the browser calls the BFF, then the BFF renews the credentials server-side and the request
  succeeds. _(SES-05, SES-AC-03)_
- **AC-2** Given NestJS refuses renewal or a protected call because the session expired or was
  replaced, then the BFF deletes its session, clears the cookie and returns no protected content.
  _(SES-AC-08, §6.3)_
- **AC-3** Given that refusal on a page, then the user is sent to Session Expired with the reason
  and the current internal path as the return destination, in the same locale. _(SES-04, UF-03,
  web-patterns §10)_
- **AC-4** Given two tabs need renewal at the same time, then the user stays signed in. _(epic §10
  multiple tabs)_

Notes: `lib/auth`, `lib/api`; a `401` from the BFF follows web-patterns §7. The Session Expired page
is US-01-04-web. No UI of its own.
