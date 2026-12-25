---
artifact_type: clarification
story: US-00-42-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-25T15:57:58Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
---

# US-00-42-api — Clarification

## Questions

### Q1 [scope] — Which throttled actions the fix covers

- **Status:** answered
- **Question:** AC-1 names registration only. Must simultaneous attempts within the free attempts also
  be let through by the throttle for sign-in, Google sign-in, and for the resend and the password reset
  of **different** accounts behind one address? A second request for the same account or email within
  60 s stays refused by the cooldown (D-01-32, D-01-33).
- **Why it matters:** all five share one throttle and have the same defect (context R3). A fix in the
  shared code also removes their false refusals, which reads against "answers are as before" in AC-3; a
  fix for registration alone would leave the defect in them.
- **Recommended:** yes, fix the shared throttle for all five. AC-3 then means: the free attempts, waits,
  cooldowns and real refusals stay, also "exactly one" of two simultaneous resends or resets for one
  account; only the false refusal goes. Test the rule once at the shared throttle, for the account and
  the client scope, and the registration path of AC-1 on its own; the existing tests of the other
  actions prove AC-3.
- **Answer:** "All five (Recommended)"
- **Decision:** C1 — the fix is in the shared `AttemptThrottle` and holds for all five actions.

### Q2 [concurrency] — A running wait and a concurrent success

- **Status:** answered
- **Question:** Nine failures are counted. A valid registration (the tenth) is still running when an
  eleventh attempt starts a 30 s wait; then the valid one succeeds and the count falls to ten, which is
  within the free failures. Does the wait still hold?
- **Why it matters:** today it holds. One of the two fixes would drop it (context R6), so the answer
  limits PLANNING.
- **Recommended:** yes, it holds, because AC-2 says "the limit holds as before".
- **Answer:** "Yes, it holds (Recommended)"
- **Decision:** C2 — a wait that has started holds until its end, also when a concurrent success
  brings the count back within the free failures.

## Decisions

- C1 (Q1): the false refusal is removed in the shared `AttemptThrottle`, so for all five actions:
  registration, sign-in, Google sign-in, and the resend and the password reset of different accounts
  behind one address. Free attempts, waits, the 60 s cooldowns and every real refusal stay, also
  "exactly one" of two simultaneous resends or resets for one account (D-01-32, D-01-33).
- C2 (Q2): a wait that has started holds until its end, also when a concurrent success brings the
  count back within the free failures. A fix that lets a counter within its free failures never wait
  must still tell a real wait from a free failure (context R6).

## Assumptions

- A1 (Q1): the rule is tested once at the shared throttle, for the account scope and the client scope,
  and the registration path of AC-1 on its own; the existing tests of the other four actions are the
  proof of AC-3. Recommended with Q1 and accepted with it; PLANNING may add a level, not drop one.

## Out of scope

- Any change to a limit, a configuration value, an endpoint, an answer body or the schema (context R9).
- The 60 s cooldown of the resend and the password reset.
- Which of the two fixes is taken: settled at PLANNING, within C2.

## Needs an ADR

- None.

## Spec checklist

- The rule in one sentence: an attempt within the free attempts is never refused because of the order
  of clock readings and lock turns; for which scopes (account, client) and all five policies (C1).
- The red test: two attempts whose clock order differs from their lock order, with a controlled clock
  (context R4, R5); the story is `BLOCKED` if it cannot be made to fail.
- Registration path (AC-1): N ≤ free attempts left, simultaneous, different emails, all `201`.
- At the limit (AC-2): at most one admitted per wait, `429 rate_limited` with `Retry-After`, every
  `409` counted, a `400`, `429` and `201` not (context R7, R8).
- C2: a new test with a running wait and a count back within the free failures; the wait refuses.
- Regression (AC-3): the existing throttle tests of the five actions pass unchanged in what they
  assert; name those whose construction or `now` argument changes with the fix.
- Time from `Clock` (ADR-006); whether signatures named in api pattern 09 change, and then the
  pattern text.
- No endpoint, DTO, error code, config or migration change; the commit trailers for US-01-12-api and
  US-01-03-api.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given one client whose free attempts are used up, when more registrations arrive,
  one after another or at the same moment, then the limit holds as before: at most one is admitted per
  wait, the others get `429 rate_limited` with `Retry-After`, and every failed attempt is counted; a
  wait that has started holds until its end, also when a registration that ran at the same moment
  succeeds and the count is back within the free attempts. _(US-01-03-api AC-3; D-01-16; C2)_
- AC-3 changed to: Given sign-in, Google sign-in, the resend of the verification email and the
  password reset, when attempts within the free attempts arrive at the same moment, then none is
  refused because of the order in which they read the time and reach the counter; their free attempts,
  waits, cooldowns and every other answer are as before, also exactly one of two simultaneous resends
  or resets for one account. _(NFR-008; EPIC-01 LOGIN-04; D-01-32; D-01-33; C1)_
- Note "For CLARIFICATION: …" replaced by: Settled at CLARIFICATION: the fix is in the shared
  `AttemptThrottle` and holds for all five actions (C1); a wait that has started holds (C2).
