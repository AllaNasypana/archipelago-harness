---
id: US-01-01-api
epic: EPIC-01
layer: api
title: Sign in with email and password
risk: high
depends_on: null
brd_refs: [FR-002, BR-003, BR-005, NFR-004]
epic_refs: [LOGIN-AC-02, LOGIN-AC-07, LOGIN-AC-08, SES-AC-08, SES-AC-11]
version: 2
---

# US-01-01-api — Sign in with email and password

**As** a registered user **I want** to sign in with my email and password **so that** I get one
current session.

- **AC-1** Given an account with a password, when its email (surrounding spaces and any letter
  case ignored, D-01-15) and the correct password are submitted, then NestJS issues an access
  credential and a refresh credential for a new session. _(FR-002, SES-05)_
- **AC-2** Given an unknown email, a wrong password or an account without a password, then the
  response is the same invalid-credentials outcome, with the same status and body, and each runs
  one password verification (a dummy hash for an unknown email). _(LOGIN-AC-02, LOGIN-01,
  BR-005)_
- **AC-3** Given the user signs in again on any device, then every credential of the earlier
  sessions is refused on protected operations. _(LOGIN-AC-07, SES-AC-08, SES-AC-11, SES-01, §6.3)_
- **AC-4** Given an Unverified account, then sign-in succeeds the same way. _(LOGIN-AC-08,
  LOGIN-03)_
- **AC-5** Given any sign-in, then no strength rule is applied to the submitted password, and
  neither the password nor a credential appears in logs. _(PWD-02, NFR-004)_

Notes: module `identity`; this story introduces the user account with its password hash and the
check every protected operation uses (the first real one is US-01-13-api). Throttling is
US-01-12-api, refresh and lifetime US-01-04-api, Google-only accounts US-01-17-api. Technical
items of epic §9.1, §9.4, §9.5 are settled here (D-01-03). Needs the password hashing, session
versioning and API error format ADRs before SPECIFICATION is approved (backlog → Open questions).
Access credential lifetime 15 min by default (`JWT_ACCESS_TTL`, C3). Tests create users through
fixtures; no registration endpoint here (C2).
