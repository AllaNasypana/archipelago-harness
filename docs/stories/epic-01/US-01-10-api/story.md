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
version: 1
---

# US-01-10-api — Reset the password

**As** a user with a reset link **I want** to set a new password **so that** I regain access and
every old session ends.

- **AC-1** Given a valid, unused token before its expiry and a compliant password, then the
  password is updated and the token consumed in one transaction; the current password may be
  reused. _(RESET-AC-05, RESET-AC-06, RESET-AC-07)_
- **AC-2** Given success, then every session and refresh credential of the account is refused
  afterwards and no new session is issued. _(RESET-AC-08, RESET-AC-09, SES-AC-12, RESET-03)_
- **AC-3** Given a token at or after 30 minutes, used or unknown, then the password does not change
  and the outcome is expired or invalid. _(RESET-AC-02, RESET-AC-10)_
- **AC-4** Given a password that breaks BR-002 or a mismatched confirmation, then it is rejected;
  the tests iterate the `password` vector set of US-01-03-api. _(RESET-AC-05, ADR-004)_
- **AC-5** Given two concurrent submissions with one token, then exactly one changes the password.
  _(RESET-AC-07, NFR-003)_

Notes: module `identity`; session revocation reuses the mechanism of US-01-01-api.
