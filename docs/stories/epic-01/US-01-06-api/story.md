---
id: US-01-06-api
epic: EPIC-01
layer: api
title: Verify email
risk: high
depends_on: null
brd_refs: [FR-005, BR-004, NFR-003, NFR-004]
epic_refs: [EV-AC-01, EV-AC-03, EV-AC-04, EV-AC-05, EV-AC-11, UI-14]
version: 2
---

# US-01-06-api — Verify email

**As** a new user **I want** a verification link by email **so that** I can confirm my address
when I choose to.

- **AC-1** Given a committed registration of an Unverified account, then the
  `identity.user_registered` handler issues a new token and sends one verification email through
  the outbox in the event's locale (`en` fallback), linking
  `<WEB_BASE_URL>/<locale>/verify-email?token=<token>` valid 24 hours, with a fallback URL and a
  security note; for an account that is already Verified or missing it sends nothing.
  _(EV-AC-01, EV-01, UI-14, D-01-04, D-01-12, D-01-29, C2)_
- **AC-2** Given a verification token, then it is cryptographically random, only its hash is
  stored, and it never appears in logs. _(EV-AC-03, §7.3, NFR-004)_
- **AC-3** Given a valid, unused token before its expiry, when verification is posted, then the
  email becomes Verified and the token is consumed; using it again cannot verify again.
  _(EV-AC-04, EV-AC-05)_
- **AC-4** Given a token at or after its expiry, then nothing changes and the outcome is
  `verification_link_expired`; given an unknown or already used token, then nothing changes and
  the outcome is `verification_link_invalid`; neither reveals anything about the account.
  _(EV-AC-11, EV-06, §7.4, D-01-30)_
- **AC-5** Given concurrent verification requests with one token, then exactly one succeeds.
  _(EV-AC-05, NFR-003)_

Notes: module `identity`, consuming the registration event of US-01-03-api through the outbox
(US-00-02-api). The api never answers "already verified" for a token (D-01-30). The verify POST
is public and not rate-limited (clarification A1, C1). Accounts created by Google are Verified and get no email
(US-01-16-api).

Out of scope: resend and its cooldown (US-01-14-api); a rate limit on the verify POST; cleanup of
old token rows.
