---
id: US-01-14-api
epic: EPIC-01
layer: api
title: Resend the verification email
risk: high
depends_on: null
brd_refs: [FR-005, BR-004, NFR-008]
epic_refs: [EV-AC-06, EV-AC-07, EV-AC-12]
version: 2
---

# US-01-14-api — Resend the verification email

**As** an Unverified user **I want** a new verification email **so that** I can verify when the
first link is lost or expired.

- **AC-1** Given a signed-in Unverified user, when resend is requested at least 60 seconds after the
  last accepted request for a verification email (registration or resend), then `204` is answered,
  one verification-email event is enqueued in the outbox, and when it is sent every earlier unused
  link stops working. _(EV-AC-07, EV-04, D-01-32)_
- **AC-2** Given a resend within 60 seconds of the last accepted request, then it is refused with
  `429 rate_limited` and `Retry-After` = the remaining seconds, and nothing changes. _(EV-AC-06)_
- **AC-3** Given more than 5 accepted resends per account or 20 per client IP within the counter
  window, then further resends are refused with `429` and a growing wait (15 min up to 1 h), even
  after the cooldown. _(EV-AC-06, NFR-008)_
- **AC-4** Given a request without a valid session, then no token is issued, whatever link the
  caller holds. _(EV-AC-12, EV-07)_
- **AC-5** Given a Verified user, then the answer is `409 email_already_verified` and nothing is
  enqueued or counted. _(EV-AC-09 "eligible")_

Notes: module `identity`; reuses token issuance and the email of US-01-06-api and the throttling
mechanism of US-01-12-api. Cooldown anchor D-01-32 (migration in `app`); limits CLARIFICATION C2. Email locale per
D-01-04.
