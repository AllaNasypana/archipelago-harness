---
id: US-01-09-api
epic: EPIC-01
layer: api
title: Request a password reset
risk: high
depends_on: null
brd_refs: [FR-006, BR-004, BR-005, NFR-004, NFR-008]
epic_refs: [RESET-AC-01, RESET-AC-02, RESET-AC-03, RESET-AC-04]
version: 2
---

# US-01-09-api — Request a password reset

**As** a user who forgot the password **I want** a reset link by email **so that** I can set a new
password.

- **AC-1** Given any well-formed email, whether an account exists or not and whether it is
  Verified or not, then the answer is the same `204` with no body. _(RESET-AC-01, RESET-01,
  BR-005, D-01-33)_
- **AC-2** Given an existing account, then exactly one outbox event (type, user ID, locale) is
  enqueued in the request's transaction; at dispatch a new one-time token is issued (only its hash
  stored) and the link `<WEB_BASE_URL>/<locale>/reset-password?token=…`, valid strictly less than
  30 minutes from issue, is emailed in the request's locale (`en` fallback). No token, link or
  email appears in logs. _(RESET-AC-02, RESET-02, D-01-04, D-01-12, D-01-29, NFR-004)_
- **AC-3** Given a new accepted request, then when its email is dispatched every earlier unused
  reset link of the account stops working. _(RESET-AC-03, D-01-12)_
- **AC-4** Given a request for the same normalized email within 60 s of the last accepted one, or
  while the `password_reset` throttle wait runs (5 per email / 20 per client, 900 → 3600 s), then
  the answer is `429 rate_limited` + `Retry-After` and nothing is enqueued — identically for known
  and unknown emails; of two simultaneous requests exactly one is accepted. _(RESET-AC-04, BR-004,
  BR-005, NFR-008, D-01-33)_
- **AC-5** Given a malformed email, then it is rejected by the email rule whose tests iterate the
  `email` vector set of US-01-03-api. _(ADR-004)_

Notes: module `identity`; throttling mechanism from US-01-12-api. Google-only accounts: treated
like any account here; first password is US-01-17-api (GOOG-AC-12). Completing the reset:
US-01-10-api.
