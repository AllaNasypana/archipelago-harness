---
id: US-01-10-api
epic: EPIC-01
layer: api
title: Reset the password
risk: high
depends_on: null
brd_refs: [FR-006, BR-002, BR-003, BR-004, NFR-003]
epic_refs:
  [
    RESET-AC-02,
    RESET-AC-05,
    RESET-AC-06,
    RESET-AC-07,
    RESET-AC-08,
    RESET-AC-09,
    RESET-AC-10,
    SES-AC-12,
  ]
version: 2
---

# US-01-10-api — Reset the password

**As** a user with a reset link **I want** to set a new password **so that** I regain access and
every old session ends.

- **AC-1** Given a valid, unused, not superseded token before its expiry and a compliant password
  with a matching confirmation, then in one transaction the token is consumed and the new
  password hash stored; the current password may be reused; the answer is `204`.
  _(RESET-AC-05, RESET-AC-06, RESET-AC-07)_
- **AC-2** Given success, then every session and refresh credential of the account is refused
  afterwards, no new session is issued, an Unverified email becomes Verified, and the `sign_in`
  account throttle counter of that email is cleared. _(RESET-AC-08, RESET-AC-09, SES-AC-12,
  RESET-03, D-01-34)_
- **AC-3** Given a token at or after its 30-minute expiry, then the outcome is
  `password_reset_link_expired`; given an unknown, used or superseded token, then
  `password_reset_link_invalid`; in both cases nothing changes. _(RESET-AC-02, RESET-AC-10)_
- **AC-4** Given a password that breaks BR-002 or a mismatched confirmation, then it is rejected;
  the tests iterate the `password` vector set of US-01-03-api. _(RESET-AC-05, ADR-004)_
- **AC-5** Given two concurrent submissions with one token, then exactly one changes the password.
  _(RESET-AC-07, NFR-003)_

Notes: module `identity`; session revocation bumps `session_generation` as sign-in does
(ADR-010); no throttle on this endpoint (clarification C1).
