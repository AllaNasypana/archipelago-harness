---
id: US-01-12-api
epic: EPIC-01
layer: api
title: Throttle sign-in attempts
risk: high
depends_on: null
brd_refs: [FR-002, BR-005, NFR-004, NFR-008]
epic_refs: [LOGIN-AC-05, LOGIN-AC-06]
version: 1
---

# US-01-12-api — Throttle sign-in attempts

**As** an account owner **I want** repeated failed sign-ins slowed down **so that** my password
cannot be guessed by brute force, while I am never locked out for good.

- **AC-1** Given repeated failed sign-ins for one account or from one client, then later attempts
  are slowed progressively and then refused with a retry-after indication. _(LOGIN-AC-05,
  LOGIN-04)_
- **AC-2** Given the wait has passed, then the correct password signs in; no account is ever
  locked permanently. _(LOGIN-AC-06)_
- **AC-3** Given a throttled attempt, then the response is the same whether the email belongs to an
  account or not. _(BR-005, §7.4, §7.5)_
- **AC-4** Given throttling takes effect, then it is observable in logs without the email address,
  the password or any credential. _(§7.5, NFR-004)_

Notes: module `identity`, on the sign-in of US-01-01-api. Thresholds, retry semantics and
telemetry (epic §9.3) are settled in this story's CLARIFICATION (D-01-03); the 30-second example
is illustrative, not a policy (LOGIN-04). The mechanism is reused by US-01-14-api, US-01-09-api and
US-01-16-api; the library choice is made at PLANNING.
