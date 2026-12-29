---
id: US-00-42-api
epic: EPIC-00
layer: api
title: Admit simultaneous registrations within the free attempts
risk: high
depends_on: null
brd_refs: [FR-001, NFR-003, NFR-008]
epic_refs: [EPIC-01 LOGIN-04, EPIC-01 REG-AC-07, D-01-16, D-08-07]
version: 2
---

# US-00-42-api — Admit simultaneous registrations within the free attempts

**As** a visitor **I want** my registration accepted when someone behind the same address registers
at the same moment **so that** I am not told to wait although nobody has failed too often.

- **AC-1** Given one client that still has free attempts, when several valid registrations with
  different emails, no more than the free attempts left, arrive at the same moment, then every one
  creates its account and none gets `429 rate_limited`, also when the attempt that started first
  reaches the counter last. _(FR-001; D-08-07)_
- **AC-2** Given one client whose free attempts are used up, when more registrations arrive, one
  after another or at the same moment, then the limit holds as before: at most one is admitted per
  wait, the others get `429 rate_limited` with `Retry-After`, and every failed attempt is counted; a
  wait that has started holds until its end, also when a registration that ran at the same moment
  succeeds and the count is back within the free attempts. _(US-01-03-api AC-3; D-01-16; C2)_
- **AC-3** Given sign-in, Google sign-in, the resend of the verification email and the password
  reset, when attempts within the free attempts arrive at the same moment, then none is refused
  because of the order in which they read the time and reach the counter; their free attempts, waits,
  cooldowns and every other answer are as before, also exactly one of two simultaneous resends or
  resets for one account. _(NFR-008; EPIC-01 LOGIN-04; D-01-32; D-01-33; C1)_

Notes:

- Module `identity`, api pattern 09 (Attempt throttling). `risk: high`: it touches authentication
  and its abuse protection.
- Cause, read in the code by US-00-40-web (`implementation.md` → Cause found) and not reproduced by a
  test: `AccountRegistration.begin` takes `now` before `AttemptThrottle.reserve` locks the counter. A
  free attempt stores its own `now` as the end of the wait, so an attempt with an earlier `now` that
  gets the lock later sees a wait of some milliseconds and is refused. The first test reproduces it
  with a clock order that differs from the lock order, not by luck in a parallel run; if it cannot,
  the story is `BLOCKED`.
- The way of the fix is settled at PLANNING; US-00-40-web names two: take the time after the lock, or
  let a counter within its free failures never wait. The time still comes from `Clock` (ADR-006). No
  limit, configuration value, endpoint or migration changes.
- Settled at CLARIFICATION: the fix is in the shared `AttemptThrottle` and holds for all five actions
  (C1); a wait that has started holds (C2).
- That registration is throttled per client comes from US-01-03-api (C6); NFR-008 does not name it.
- It repairs delivered stories, so its commit names them (AGENTS.md §8, Fixes after acceptance):
  US-01-12-api (the throttle) and US-01-03-api (registration).
- US-00-40-web depends on it: after it, that story repeats its whole search and both proof commands.
