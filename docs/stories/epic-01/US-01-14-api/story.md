---
id: US-01-14-api
epic: EPIC-01
layer: api
title: Resend the verification email
risk: high
depends_on: null
brd_refs: [FR-005, BR-004, NFR-008]
epic_refs: [EV-AC-06, EV-AC-07, EV-AC-12]
version: 1
---

# US-01-14-api — Resend the verification email

**As** an Unverified user **I want** a new verification email **so that** I can verify when the
first link is lost or expired.

- **AC-1** Given a signed-in Unverified user, when resend is requested at least 60 seconds after
  the last link, then a new email is sent through the outbox and every earlier unused link stops
  working. _(EV-AC-07, EV-04)_
- **AC-2** Given a resend within 60 seconds of the last link, then it is refused with the remaining
  wait. _(EV-AC-06)_
- **AC-3** Given resends beyond the rate limit, then they are refused even after the cooldown.
  _(EV-AC-06, NFR-008)_
- **AC-4** Given a request without a valid session, then no token is issued, whatever link the
  caller holds. _(EV-AC-12, EV-07)_
- **AC-5** Given a Verified user, then nothing is sent. _(EV-AC-09 "eligible")_

Notes: module `identity`; reuses token issuance and the email of US-01-06-api and the throttling
mechanism of US-01-12-api. Rate-limit numbers are settled in CLARIFICATION. Email locale per
D-01-04.
