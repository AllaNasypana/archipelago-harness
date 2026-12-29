---
artifact_type: context
story: US-00-42-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T15:53:36Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/09-attempt-throttling.md, commit: 47cff18ab7f0 }
  - { path: docs/architecture/module-map.md, commit: 93270a2edd5d }
---

# US-00-42-api — Context

## Story in one line

Registrations of one client that arrive together, within its free attempts, must not refuse each
other because their clock readings and their turns at the counter lock are in a different order; the
limits themselves stay as they are.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-001

> - Given valid Full Name, Email, Password, Confirm and consent, when submitted, then User + Workspace + OWNER Membership exist and the user sees Welcome while Unverified.

#### FR-002

> - Given repeated failures, then server-side rate limiting/slowdown applies without permanent lockout.

#### BR-004

> - **Rule:** Verification link 24 h; reset link 30 min; both one-time, hashed, strictly before expiry; resend cooldown 60 s server-enforced; a new token invalidates prior unused ones. Verification consumed only by explicit POST.

#### BR-005

> - **Rule:** Login and Forgot Password responses never reveal whether an email exists. Exception (approved): registration shows "This email is already registered". Google linking (BR-033) reveals nothing extra: it needs control of the verified Google account for that email.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-008

> - **Requirement:** Server-side rate limiting and progressive slowdown on login, verification resend and reset; no permanent lockout.
> - **Requirement (cont., D63):** The start of a Google sign-in is limited as well (10 free starts per client, then a wait from 30 s up to 900 s); a refused start shows the same rate-limit message as the other limits (FR-047).

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### LOGIN-04

> **LOGIN-04.** Enforce server-side rate limiting and progressive slowdown against brute force, without permanent account lockout. The example 30-second UI wait is illustrative, not a fixed policy.

#### LOGIN-AC-05, LOGIN-AC-06

> - **LOGIN-AC-05:** Backend rate limiting and progressive slowdown are enforced.
> - **LOGIN-AC-06:** No permanent account lockout is applied.

#### REG-AC-07

> - **REG-AC-07:** User, Workspace, OWNER Membership, and outbox event are atomic.

#### EV-04

> **EV-04.** Resend is available after a **60-second server-enforced cooldown** and additional rate limiting. A new link invalidates the prior unused link.

#### RESET-02

> **RESET-02.** Reset link is valid **30 minutes** (strictly before expiry), one-time, random, and hashed in storage. A new reset request invalidates prior unused reset tokens. Resend cooldown: **60 seconds**, server-enforced, with rate limiting.

#### GOOG-06

> Rate limiting also applies to the Google callback.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — now

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/stories/epic-01/decisions.md

#### D-01-16

> - **Decision:** NestJS sees only the BFF, so on every rate-limited endpoint the BFF forwards the client IP (taken from Caddy's `X-Forwarded-For`) in one request header; NestJS keys its per-client limit on it and trusts it only because the API is private (AGENTS.md §3.5). A missing or malformed value falls into one shared "unknown" bucket. Header name and format are fixed in the US-01-12-api spec.

#### D-01-32

> - **Decision:** The 60-second resend cooldown counts from the last accepted request for a verification email — registration or an accepted resend — not from token creation (tokens are issued at dispatch, D-01-12). The time is stored on the user in the same transaction as the outbox event and read under the `users` row lock, so two quick requests never produce two emails and a resend within 60 s of registration is refused.

#### D-01-33

> - **Decision:** The 60-second cooldown and the `password_reset` throttle refuse visibly with `429 rate_limited` and `Retry-After`. Both are keyed on the normalized email (HMAC), never on the user row, so a known and an unknown email are refused alike; the cooldown counts from the last accepted request for that email. Every existing account, Verified or Unverified, is eligible for the reset email; every other answer is the same `204`.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 3

> 3. `risk: high` for every api story that spans more than one backend module or writes under the week
>    lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>    outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>    `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

#### D-08-07

> - **Decision:** US-00-40-web found that a registration within the free attempts can get
>   `429 rate_limited` when another one from the same client runs at the same moment: the throttle reads
>   the time before it locks the counter. A new api story, US-00-42-api, `risk: high` (it touches
>   authentication), repairs it. It is the first story of the backlog and US-00-40-web depends on it;
>   the limits themselves do not change. This adds to D-08-01 item 3.

### docs/stories/epic-01/US-01-03-api/clarification.md

#### C6 — the registration throttle

> - **Decision:** C6 — a new `registration` `ThrottlePolicy` (api-patterns §9) keyed only on the
>   client IP the BFF forwards (D-01-16, no account scope). It is reserved before the uniqueness
>   check; a `409 email_already_registered` counts as a failure; a `400 validation_failed` is
>   rejected before reserving and does not count. Refusal is `429 rate_limited` with `Retry-After`.
>   Policy values (`REGISTRATION_*` config) and whether a success clears the counter are set in the
>   spec.

### docs/stories/epic-01/US-01-03-api/spec.md

#### AC-4 (detail of story AC-3)

> - **AC-4** Given one client (`X-Client-Ip`) has used up the `registration` policy's free
>   failures with `409` answers, when it registers again (any email), then the response is
>   `429 rate_limited` with an integer `Retry-After` ≥ 1, no hash is computed, nothing is written
>   (the refusal rolls back inside `reserve`, §9; counters stay unchanged), and one `warn` line carries `scope`, `failureCount` and
>   `retryAfterSeconds`. A `400` never counts. A `201` never counts and leaves earlier failures in
>   place. Another client key is not affected.
>   _(NFR-003, BR-005, C6, D-01-16, api-patterns §9)_

#### Throttle — counted failure

> - Counted failure: `409` only. `400` never reserves. A `201` releases its own reservation in the
>   success transaction and keeps earlier failures, like sign-in's client scope today. This way a
>   prober cannot reset the counter by registering a throwaway address.

### docs/stories/epic-01/US-01-12-api/clarification.md

#### C2

> - **Decision:** C2 — account: 5 free failures, then retry-after 30 s doubling per further failure,
>   cap 900 s; client: same curve after 20 failures; a counter expires 900 s after its last
>   failure; all values configurable (seconds, ADR-006).

#### C3

> - **Decision:** C3 — during a wait the attempt is refused with `429` before account lookup or
>   hashing and does not extend the wait; a successful sign-in clears the account counter only; the
>   client counter expires on its own.

#### A5

> - A5 (Q4): counter updates are atomic under concurrent failures (single upsert or conditional
>   update in one statement, api-patterns §1), so parallel guesses cannot skip the threshold.

### docs/stories/epic-01/US-01-12-api/spec.md

#### AC-1

> - **AC-1** Given an email with 5 recorded failures within the counting window, when a 6th attempt
>   fails (`401 invalid_credentials`, password checked), then every attempt in the next 30 s is
>   answered `429 { "code": "rate_limited" }` with `Retry-After` = the remaining whole seconds
>   (`30` at the instant of the 6th failure). Each later failure, made once the wait has passed,
>   starts a wait of 60, 120, 240, 480, then 900 s, never more than 900 s (Curve table). A refused
>   attempt does not change any counter or extend the wait. _(LOGIN-AC-05, LOGIN-04, NFR-008, C2,
>   C3, C5)_

#### AC-6

> - **AC-6** Concurrency (A5): (a) given an email and IP with no recorded failures, when 10
>   wrong-password attempts for them run concurrently, then exactly 6 (`freeFailures + 1`) are
>   verified and answered `401`, the other 4 get `429` without a lookup or verify, and both counters
>   are 6. (b) When N ≤ 5 such attempts run concurrently, all are verified and each counter rose by
>   exactly N. (c) Concurrent failures on different keys, while expired rows of the policy exist,
>   are all counted and none ends in a `5xx`. _(A5, LOGIN-AC-05, api-patterns §1)_

## Existing code

Paths under `apps/api/src/modules/identity/` unless they start with `apps/`.

| What | Where | Use |
| --- | --- | --- |
| `AccountRegistration.begin` | `application/account-registration.ts` | passes `clock.now()` to `AttemptThrottle.reserve`, so the time is read before the transaction and the row lock |
| `AttemptThrottle` | `application/attempt-throttle.ts` | the one shared mechanism. `reserve` / `reserveInTransaction` / `lockCounter` take `now` as a parameter; the class has no `Clock`. One `now` serves the fresh row, the decision, the reservation and the cleanup |
| `waitSeconds`, `reserve`, `release`, `decide` | `domain/attempt-counter.ts` | a free failure stores `waitUntil = now`; `decide` refuses when `waitUntil - now > 0` and does not look at the count |
| `lockOrCreate` | `infrastructure/prisma-attempt-counter-repository.ts` | takes the lock with the insert, so it needs the fresh state (and a time) before the lock is held |
| Policies, scopes | `domain/throttle-policy.ts`, `infrastructure/identity-config.ts` | `registration` and `google_sign_in`: client scope; `sign_in`, `verification_resend`, `password_reset`: account and client |
| `RegisterAccount` | `apps/api/src/workflows/registration/register-account.ts` | caller of `begin`, `create`, `abandon`; reads its own `now` after `begin` |
| Other callers | `application/{sign-in,google-sign-in,request-verification-email,request-password-reset}.ts` | see R3 |
| Fakes | `apps/api/test/support/{identity-fakes,fake-clock,throttle-policy,throttle-fixtures,registration-test-module}.ts` | reuse; `FakeClock` gives one constant time until it is moved |
| `holdTransaction` | local to `infrastructure/prisma-attempt-counter-repository.int-spec.ts` | model for holding a counter lock while another attempt waits |
| Throttle tests | `domain/attempt-counter.spec.ts`, `application/attempt-throttle.spec.ts` and the caller specs, `sign-in-throttle.int-spec.ts`, `apps/api/test/auth-{register,sign-in,google-sign-in}-throttle.e2e-spec.ts`, the resend and reset int and e2e specs | the regression proof of AC-2 and AC-3; the specs also construct `AttemptThrottle` with three arguments and pass `now` |

## Answered by the repository

The cause and R1–R6 are read from the code; nothing was run or reproduced at this stage.

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What exactly refuses the attempt? | A reads t1, B reads t2 > t1, B locks first and stores `waitUntil = t2`; A then locks, sees `t2 - t1 > 0` and is refused with `Retry-After: 1`, whatever the count | `attempt-counter.ts`, `attempt-throttle.ts` |
| R2 | Does it need B to be still running? | No. When B created the row and then succeeded, `release` puts back the fresh state, whose `waitUntil` is also t2 | `freshCounter`, `release` |
| R3 | Which other actions have the same order? | All four. Sign-in and Google sign-in read the time before `reserve`. Resend reads it after the `users` lock but before the counter locks (different users of one client meet on the client row). Password reset reads it before `lockCounter`. For resend and reset only different accounts behind one client matter: for one account the 60 s cooldown refuses the second anyway | the four callers |
| R4 | Why do the existing concurrency tests pass? | `FakeClock` gives every attempt the same time, so `waitUntil - now` is 0. The red test needs two readings whose order differs from the lock order | `fake-clock.ts`, `sign-in-throttle.int-spec.ts` AC-6 |
| R5 | Where can the red test stand? | Two `AttemptThrottle.reserve` calls, the later time first, should show it without a database, but depend on today's `now` parameter. A test through `AccountRegistration.begin` or `RegisterAccount` with a controlled clock holds for either fix; a real lock needs an int test | patterns/03, `attempt-throttle.spec.ts` |
| R6 | Are the two fixes named in the story equal? | No. **Time after the lock:** the throttle has to get the time itself, after its last lock (two scopes are locked in turn), while `lockOrCreate` needs one before; the signatures named in patterns/09 may change. **A free counter never waits:** `release` after a later write lowers the count but keeps `waitUntil`, so a count can be back within the free failures while a real 30 s wait runs. Today that refuses; this fix would admit (Q2). No existing test was found with a running wait and a count within the free failures, so the change would pass unnoticed: it needs a new test. The row does tell the cases apart: a free failure has `waitUntil = lastFailureAt`, a real wait a later one | `attempt-counter.ts`, patterns/09 |
| R7 | What does "one admitted per wait" (AC-2) mean at the limit? | With all free failures used and no wait running, the next attempt is admitted at once and starts the wait. A `409` keeps it; a `201` gives its reservation back, and the wait with it if nothing wrote since. Tests of AC-2 use failing attempts | US-01-03-api spec, `release` |
| R8 | Is a refused attempt a "failed attempt" that counts? | No. A `409` counts; a `400`, a `429` and a `201` do not | US-01-03-api C6, spec AC-4 |
| R9 | Do the limits, the endpoint or the schema change? | No. 10 free failures, 30 s base, 900 s cap and expiry | story Notes, `identity-config.ts` |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** AC-1 names registration only. Must simultaneous attempts within the free attempts also
  be let through by the throttle for sign-in, Google sign-in, and for the resend and the password reset
  of **different** accounts behind one address? A second request for the same account or email within
  60 s stays refused by the cooldown (D-01-32, D-01-33).
- **Why it matters:** all five share one throttle and have the same defect (R3; the story names only
  sign-in and Google sign-in). A fix in the shared code also removes their false refusals, which reads
  against "answers are as before" in AC-3; a fix for registration alone would leave the defect in them.
- **Recommended:** yes, fix the shared throttle for all five. AC-3 then means: the free attempts, waits,
  cooldowns and real refusals stay, also "exactly one" of two simultaneous resends or resets for one
  account; only the false refusal goes. Test the rule once at the shared throttle, for the account and
  the client scope, and the registration path of AC-1 on its own; the existing tests of the other
  actions prove AC-3.

### Q2 [concurrency] — non-blocking

- **Question:** Nine failures are counted. A valid registration (the tenth) is still running when an
  eleventh attempt starts a 30 s wait; then the valid one succeeds and the count falls to ten, which is
  within the free failures. Does the wait still hold?
- **Why it matters:** today it holds. One of the two fixes would drop it (R6), so the answer limits
  PLANNING.
- **Recommended:** yes, it holds, because AC-2 says "the limit holds as before".

## Needs an ADR

None. ADR-006 already says where the time comes from.

## Drift

- `NFR-008` lists login, resend, reset and the start of Google sign-in, not registration. The
  registration limit comes from US-01-03-api C6, as the story says; no conflict.
- The story cites US-01-03-api AC-3 by its `story.md`; the throttle detail is AC-4 of that story's
  `spec.md`.
