---
id: US-01-12-api
epic: EPIC-01
layer: api
title: Throttle sign-in attempts
risk: high
depends_on: null
brd_refs: [FR-002, BR-005, NFR-004, NFR-008]
epic_refs: [LOGIN-AC-05, LOGIN-AC-06]
version: 2
---

# US-01-12-api — Throttle sign-in attempts

**As** an account owner **I want** repeated failed sign-ins slowed down **so that** my password
cannot be guessed by brute force, while I am never locked out for good.

- **AC-1** Given 5 failed sign-ins for one account (or 20 from one client, identified by the IP the
  BFF forwards, D-01-16) within the counting window, when the next attempt fails, then further
  attempts are refused with `429 rate_limited` and a `Retry-After` of 30 s that doubles with each
  further failure up to 15 minutes, without checking the password. _(LOGIN-AC-05, LOGIN-04)_
- **AC-2** Given the wait has passed, then the correct password signs in and clears the account's
  counter; no account is ever locked permanently, and a counter expires 15 minutes after its last
  failure. _(LOGIN-AC-06)_
- **AC-3** Given a throttled attempt, then the response is the same whether the email belongs to an
  account or not. _(BR-005, §7.4, §7.5)_
- **AC-4** Given an attempt is refused, then one `warn` log line records the scope, failure count
  and retry-after, without email, IP, key hash, user ID, password or any credential. _(§7.5,
  NFR-004)_

Notes: module `identity`, on the sign-in of US-01-01-api. Thresholds, retry semantics and
telemetry (epic §9.3, D-01-03) are settled in this story's clarification (C2, C3, C6); all values
are configurable. Counters live in PostgreSQL under a keyed hash (C4). The throttle is
policy-driven and reused by US-01-14-api, US-01-09-api and US-01-16-api with their own policies
(C7); the library choice is made at PLANNING.
