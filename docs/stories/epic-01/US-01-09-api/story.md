---
id: US-01-09-api
epic: EPIC-01
layer: api
title: Request a password reset
risk: high
depends_on: null
brd_refs: [FR-006, BR-004, BR-005, NFR-004, NFR-008]
epic_refs: [RESET-AC-01, RESET-AC-02, RESET-AC-03, RESET-AC-04]
version: 1
---

# US-01-09-api — Request a password reset

**As** a user who forgot the password **I want** a reset link by email **so that** I can set a new
password.

- **AC-1** Given any email, then the response is the same neutral outcome whether an account exists
  or not. _(RESET-AC-01, RESET-01, BR-005)_
- **AC-2** Given an existing account, then a reset email with a one-time link valid 30 minutes is
  sent after commit through the outbox, in the request's locale (`en` fallback); only the token's
  hash is stored and the token never appears in logs. _(RESET-AC-02, D-01-04, NFR-004)_
- **AC-3** Given a new request, then every earlier unused reset link stops working.
  _(RESET-AC-03)_
- **AC-4** Given a request within 60 seconds of the previous one or beyond the rate limit, then no
  email is sent and the refusal is the same for known and unknown emails. _(RESET-AC-04, BR-005,
  NFR-008)_
- **AC-5** Given a malformed email, then it is rejected by the email rule whose tests iterate the
  `email` vector set of US-01-03-api. _(ADR-004)_

Notes: module `identity`; throttling mechanism from US-01-12-api. Google-only accounts:
US-01-17-api (GOOG-AC-12).
