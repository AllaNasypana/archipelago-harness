---
artifact_type: specification
story: US-00-42-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T16:07:36Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-25T16:06:06Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-00-42-api — Admit simultaneous registrations within the free attempts

## Summary

People behind one address who act at the same moment no longer refuse each other: an attempt gets
`429 rate_limited` only while a wait that has really started is running, never because it read the
clock before another attempt and reached the counter after it. The repair is in the shared
`AttemptThrottle`, so it holds for registration, sign-in, Google sign-in, resend and password reset.
Limits, waits and answers stay as they are.

**Terms.** _Free attempts_: the policy's `freeFailures`. _Inverted order_: attempt A starts at t1 and
is held just before it takes a counter lock; the clock moves on to t2; attempt B reserves at t2; then
A takes the lock. The clock never runs backwards.

## Acceptance criteria

- **AC-1** Given one client with free attempts left, when valid registrations with different emails,
  no more than the free attempts left, arrive at the same moment, then every one creates its account
  and none gets `429`, also in inverted order, and afterwards the client's failure count is what it
  was before. _(story AC-1; FR-001, REG-AC-07, D-08-07, C1)_
- **AC-2** Given one client whose free attempts are used up and no wait is running, when more
  registrations that fail with `409` arrive, one after another or at the same moment, also in inverted
  order, then exactly one is admitted, is counted and starts the wait; until the wait ends every other
  one gets `429 rate_limited` with `Retry-After` and changes no counter. A `400`, a `429` and a
  `201` are not counted. _(story AC-2; US-01-03-api AC-4 and C6, D-01-16)_
- **AC-3** Given a failed attempt has started a wait on a counter where a success gives back only its
  own reservation (the client counter of registration, sign-in and Google sign-in), when other
  attempts that were running at the same moment succeed and the count is back within the free attempts,
  then attempts are still refused until the wait ends and admitted from its end on, also when all of
  them read the same millisecond. Unchanged exception: the `sign_in` account counter, which a
  successful sign-in or a completed password reset deletes together with its wait (T4).
  _(story AC-2 and AC-3; C2, US-01-12-api C3)_
- **AC-4** Given sign-in, Google sign-in, and the resend and the password reset of different accounts
  behind one client, when attempts within the free attempts of every scope arrive at the same moment
  in inverted order, at the account counter or at the client counter, then the throttle refuses none
  of them. _(story AC-3; C1, NFR-008, LOGIN-04, LOGIN-AC-05, GOOG-06, EV-04, RESET-02)_
- **AC-5** Given the same four actions, when attempts are made as before this story, then their free
  attempts, waits, cooldowns and answers are unchanged; of two simultaneous resends or resets for one
  account exactly one is accepted, for resets also in inverted order, and the other gets
  `429 rate_limited` with `Retry-After`.
  _(story AC-3; C1, BR-004, D-01-32, D-01-33, US-01-12-api AC-1 and AC-6)_

## Out of scope

- Any limit, configuration value, endpoint, answer body, error code, log line or schema change
  (context R9); the 60 s cooldown itself.
- Which of the two fixes is taken: PLANNING decides, within the Domain rules below.
- Clock steps backwards (an operating-system time correction): the story is about the order of
  readings and lock turns, not about a wrong clock.
- Quoted in the packet, kept true by not being touched: FR-002 and LOGIN-AC-06 (no permanent
  lockout), BR-005 (no enumeration), US-01-12-api C2, C3 and A5 (curve, recovery, atomic counting),
  ADR-008 (error format). NFR-003 is met through the unchanged row locks.

## Design — api

| Section | Content |
| --- | --- |
| Endpoints | None added or changed. Affected: `POST /api/v1/auth/register` and the sign-in, Google sign-in, resend and password reset endpoints |
| Request DTO, Response DTO | None changed; the OpenAPI document and the generated client stay as they are |
| Authorization | Unchanged. The client key still comes only from `X-Client-Ip` (D-01-16) |
| Persistence | No model, constraint, index or migration change. `app.throttle_counters` keeps its columns and their meaning |
| Side effects | None new. An accepted registration, resend or reset enqueues its event as today |
| Shared vectors | None: no rule a form mirrors |

### Errors

| Status | Code | When |
| --- | --- | --- |
| `429` | `rate_limited`, header `Retry-After` (whole seconds, at least 1) | a started wait is running (T1), or the 60 s cooldown of the resend or the reset. The false refusal goes away; nothing else about this answer changes |

### Domain rules

Owner: module `identity`, `domain/attempt-counter.ts` (the rule) and
`application/attempt-throttle.ts` (locks and time). They bind whichever fix PLANNING takes.

| # | Rule | Today, read in the code |
| --- | --- | --- |
| T1 | A scope refuses an attempt only while a started wait is running. A free failure and a fresh counter start no wait, whatever the order of clock readings and lock turns. Holds for both scopes and all five policies (C1) | `freshCounter` and a free `reserve` store `waitUntil = now`; `decide` refuses on `waitUntil - now > 0`, so an earlier reading is refused for the difference, also after B has succeeded and `release` put the fresh state back |
| T2 | T1 depends on the wait, not on the count. With the free attempts used up and no wait running, the next attempt is admitted, also in inverted order. A count within the free attempts does not cancel a running wait (C2). A started wait also refuses an attempt that read the time before the wait started and takes the lock after it | `waitUntil` is later than `lastFailureAt` only when a wait was started; `release` keeps both times when it only lowers the count. For an earlier reading `decide` finds the whole wait still ahead and refuses |
| T3 | Giving back a reservation never ends a wait that **another** attempt started (C2) | Breached in one case: `release` takes the row as untouched when count and `lastFailureAt` match and does not compare `waitUntil`. Example under Same millisecond |
| T4 | What ends a wait early stays as it is: the attempt that started it succeeds with nothing written since (its own reservation goes back, context R7); a successful sign-in deletes the account counter (`clearAfterSuccess`); a completed password reset clears the `sign_in` account counter (`clearCounter`) | unchanged |
| T5 | Every time still comes from `Clock` (ADR-006), never from SQL; the lock order `users` → account → client, the rollback of a refused reservation and the best-effort cleanup stay (api-patterns §9) | unchanged |

**Same millisecond (T3).** Registration, 8 failures counted, all readings equal t. Valid Y reserves
(9), valid A reserves (10), X fails (11) and starts a wait to t + 30 s. Y succeeds: 10, the wait is
kept. A succeeds: the row now equals A's own reservation in count and time, so A's earlier state comes
back and the wait X started is gone. After the fix the count is 9 and the wait still holds.

**Resend and password reset** read their own time and call `reserveInTransaction` (reset also
`lockCounter`), not `reserve`: a fix that reaches only `reserve` leaves them broken.

## Tests

"Red" must fail before the fix; "guard" passes today and must keep passing, so its green first run is
not a failed reproduction. A `Promise.all` under the constant `FakeClock` never shows the defect
(context R4).

| Case | Level | First run | The test asserts |
| --- | --- | --- | --- |
| AC-1 | integration | red | `RegisterAccount`, one client without earlier failures, 10 valid registrations with different emails; one is held just before its counter lock until the other 9 have reserved at a later time. All 10 resolve, all 10 users exist, the client's failure count is 0 |
| AC-1, AC-4: T1 at the shared throttle | unit | red | `AttemptThrottle` in inverted order: A is admitted and counted, with B's reservation still held and with B's reservation given back. Once with A held at the account lock (one account, two clients), once with A held at the client lock (two accounts, one client) |
| AC-4: resend, reset | unit | red | `RequestVerificationEmail` and `RequestPasswordReset`, each with two accounts behind one client and A held at the client lock: both are accepted and enqueue their event |
| AC-2: T2 | unit | red | nine failures counted, the tenth reserved at t2; an attempt that started at t1 and locks after it is admitted as the eleventh and starts a 30 s wait; the next one, which reads the time at t2, is refused |
| AC-2: T2, the limit in inverted order | unit | guard | ten failures counted, no wait; A reads t1 and is held at the lock; B reserves at t2, some milliseconds later, as the eleventh and starts the 30 s wait; A takes the lock with the clock still at t2: A is refused with `ThrottledError`, the count stays 11, the wait still ends at t2 + 30 s, `retryAfterSeconds` is 30 or 31 (Open points) |
| AC-2: at the same moment | integration | guard | `RegisterAccount`, 10 failures counted, no wait, 5 simultaneous registrations of a taken email: one is refused as already registered, four with `ThrottledError`; the count is 11 |
| AC-2: one after another, `Retry-After`, not counted | e2e, existing | guard | `auth-register-throttle.e2e-spec.ts`: "answers 429 rate_limited after eleven counted 409s, with an integer Retry-After, nothing computed or written, the counter untouched and one warn line", "admits the client again once Retry-After has passed", "never counts a 400 and leaves the counter absent", "never counts a 201 and keeps the failures made earlier" |
| AC-3: count back within the free attempts | unit | guard | nine failures counted, a tenth attempt pending, an eleventh starts a 30 s wait at a later time, the tenth gives its reservation back: count 10; refused one millisecond before the end of the wait, admitted at its end |
| AC-3: T3 | unit | red | the Same millisecond example: after Y and A gave back their reservations the count is 9 and the next attempt is refused with 30 s |
| AC-3: the exception (T4) | integration, existing | guard | `sign-in-throttle.int-spec.ts`: "deletes the account row and leaves the client count, wait and expiry as before the attempt"; `confirm-password-reset.int-spec.ts`: "deletes the sign_in account counter and keeps the other policies and the client counter (AC-3)" |
| AC-5: one account, reset in inverted order | unit | guard | two resets for one email, A held at its first account lock, t2 some milliseconds after t1: B is accepted, A is refused with code `rate_limited` and `retryAfterSeconds` 60 or 61 (Open points), one event is enqueued. The error class is not asserted: it may change with the fix |
| AC-5: one account, resend and reset | integration, existing | guard | `request-verification-email.int-spec.ts`: "accepts exactly one and refuses the other with the cooldown, leaving one event and one counted failure (AC-7)"; `request-password-reset.int-spec.ts`: "accepts exactly one and refuses the other with the cooldown, counting one failure (AC-5)" |
| AC-5: limits, waits and answers | existing | guard | the throttle and cooldown cases of `sign-in-throttle.int-spec.ts`, `auth-sign-in-throttle.e2e-spec.ts`, `auth-google-sign-in-throttle.e2e-spec.ts`, `account-verification-email.e2e-spec.ts` and `auth-password-reset.e2e-spec.ts` pass with what they assert unchanged |

The inverted order must hold A at the lock itself (`lockOrCreate`), after A has read the time it reads
today. Two calls one after the other with a clock set back are not this case: a fix that reads the
time after the lock would still refuse the second. Sign-in and Google sign-in have no row of their
own: both call `AttemptThrottle.reserve`, as registration does, and A1 accepts the shared test plus
their existing tests. If the AC-1 or the T1 case cannot be made red, the story is `BLOCKED` (story
Notes).

## Open points

- **Red cases checked.** The refusals behind T1 and T2 and the lost wait of T3 were reproduced at this
  stage with the real `AttemptThrottle` and domain code on an in-memory repository, not on PostgreSQL.
- **Time after the lock** must be read after the last lock of the scopes, while `lockOrCreate` needs a
  time before it for a missing row. It does not cure T3 by itself: two lock turns can fall in one
  millisecond.
- **A free counter never waits** must be decided on the started wait (T2), not on the count.
- **Clarification checklist, "name the tests whose construction or `now` argument changes":** left to
  PLANNING, which owns the list of changed tests and depends on the fix. Such a test may change how it
  builds or calls the throttle, never what it expects.
- **api-patterns §9** names `reserveInTransaction(policy, keys, now, tx)` and
  `lockCounter(policy, 'account', key, now, tx)`. If the fix changes a signature or adds a rule another
  module must follow, the text is updated at acceptance.
- **`Retry-After` of a real refusal in inverted order** can be one second more than the wait today,
  because `decide` and `resendCooldown` round up from the earlier reading: 31 for a started 30 s wait,
  61 for the cooldown of one email. It is not part of this story; a fix that reads the time after the
  lock makes them 30 and 60, so the tests accept both.
- **Commit trailers:** `Story: US-01-12-api`, `Story: US-01-03-api`, `Defect: escaped`.

## Feedback addressed

SPEC_REVIEW of version 1:

- **F1** → T2 states that a started wait also refuses an attempt that read the time before the wait
  started; new guard row "AC-2: T2, the limit in inverted order" (refused, count 11, wait unchanged,
  `retryAfterSeconds` 30 or 31). The T2 row above it now says when its last attempt reads the time.
- **F2** → AC-3 is limited to counters where a success gives back only its own reservation; the
  clearing of the `sign_in` account counter is named as the unchanged exception (T4), with a row of
  existing tests.
- **F3** → the inverted reset row also asserts `retryAfterSeconds` 60 or 61.
