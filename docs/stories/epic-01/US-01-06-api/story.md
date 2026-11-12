---
id: US-01-06-api
epic: EPIC-01
layer: api
title: Verify email
risk: high
depends_on: null
brd_refs: [FR-005, BR-004, NFR-003, NFR-004]
epic_refs: [EV-AC-01, EV-AC-03, EV-AC-04, EV-AC-05, EV-AC-11, UI-14]
version: 1
---

# US-01-06-api — Verify email

**As** a new user **I want** a verification link by email **so that** I can confirm my address
when I choose to.

- **AC-1** Given a committed registration of an Unverified account, then one verification email is
  sent after commit through the outbox, in the request's locale (`en` fallback), with a link valid
  24 hours, a fallback URL and a security note. _(EV-AC-01, EV-01, UI-14, D-01-04)_
- **AC-2** Given a verification token, then it is cryptographically random, only its hash is
  stored, and it never appears in logs. _(EV-AC-03, §7.3, NFR-004)_
- **AC-3** Given a valid, unused token before its expiry, when verification is posted, then the
  email becomes Verified and the token is consumed; using it again cannot verify again.
  _(EV-AC-04, EV-AC-05)_
- **AC-4** Given a token at or after its expiry, already used or unknown, then nothing changes and
  the outcome is a safe expired or invalid state that reveals nothing about the account.
  _(EV-AC-11, EV-06, §7.4)_
- **AC-5** Given concurrent verification requests with one token, then exactly one succeeds.
  _(EV-AC-05, NFR-003)_

Notes: module `identity`, consuming the registration event of US-01-03-api through the outbox
(US-00-02-api). Whether "Email Already Verified" can be shown without leaking account state is
settled in CLARIFICATION (EV-06). Accounts created by Google are Verified and get no email
(US-01-16-api).
