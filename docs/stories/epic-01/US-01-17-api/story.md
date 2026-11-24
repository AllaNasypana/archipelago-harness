---
id: US-01-17-api
epic: EPIC-01
layer: api
title: Link Google to an existing account
risk: high
depends_on: null
brd_refs: [FR-047, FR-002, FR-006, BR-033, BR-003, BR-005]
epic_refs: [GOOG-AC-05, GOOG-AC-06, GOOG-AC-07, GOOG-AC-11, GOOG-AC-12]
version: 2
---

# US-01-17-api — Link Google to an existing account

**As** a user who registered with email **I want** Google sign-in to reach my existing account
**so that** I keep one account whichever way I sign in.

- **AC-1** Given no account has this Google subject, an account has the same email in any letter
  case and Google reports `email_verified`, then Google is linked to it, the email becomes Verified,
  pending verification tokens are invalidated and the user is signed in. _(GOOG-AC-05, GOOG-04)_
- **AC-2** Given that account was Unverified, then its password is removed and all its sessions are
  revoked before signing in. _(GOOG-AC-06, GOOG-04)_
- **AC-3** Given a linked account whose Google email later changes, then sign-in finds it by subject
  and no second account is created; one Google identity belongs to one account and an account has at
  most one. _(GOOG-AC-07, GOOG-05)_
- **AC-4** Given an account without a password, then email and password sign-in returns the same
  invalid-credentials outcome. _(GOOG-AC-11, LOGIN-01)_
- **AC-5** Given an account without a password, then Forgot Password is neutral and sends a reset
  link; completing it sets the first password and Google stays linked. _(GOOG-AC-12, RESET-05)_

Notes: module `identity`; builds on US-01-16-api, US-01-01-api, US-01-09-api and US-01-10-api. Flow
per ADR-002 (D-01-08); replaces US-01-16-api's `account_exists` refusal with the link; no email on
link (C1). AC-4 and AC-5 are existing behaviour, covered by tests here.
