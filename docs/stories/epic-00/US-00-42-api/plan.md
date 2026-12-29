---
artifact_type: implementation_plan
story: US-00-42-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T16:18:01Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/spec-review.md, version: 2 }
---

# US-00-42-api — Implementation plan

## Approach

The fix is "a counter without a started wait never refuses", in one production file,
`domain/attempt-counter.ts`. The row already tells the cases apart: `freshCounter` and `reserve` derive
both times from one `now`, so `waitUntil` is later than `lastFailureAt` only when a wait was started
(T2). `decide` refuses only on such a row (T1, T2), and `release` also compares `waitUntil` before it
puts the earlier state back (T3). All five actions go through these two functions, resend and reset
included, so no caller, signature, lock, query or schema changes. This is the smallest change that meets
T1 to T5; the other fix needs more code and still needs the T3 change (Decisions).

## Changes

Production code (IMPLEMENTATION). Paths under `apps/api/`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `src/modules/identity/domain/attempt-counter.ts` | (a) New module-private `hasStartedWait(state: CounterState): boolean`: `waitUntil` later than `lastFailureAt`. Not exported: nothing else uses it. (b) `decide`: a scope can refuse only when `hasStartedWait` holds, next to today's "not expired" and "remaining time" conditions; the choice of the longer wait, the tie and the rounding stay. (c) `release`: "untouched" also requires equal `waitUntil`. (d) The doc comments of `decide` and `release` say the new rule. Signatures stay | AC-1 to AC-4 |

Test support (TEST_FIRST).

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 2 | modify `test/support/identity-fakes.ts` | `FakeAttemptCounterRepository.beforeLock: ((key: CounterKey) => Promise<void> \| void) \| null = null`, awaited at the start of `lockOrCreate`, before the row is looked up (the `onLock` precedent of `FakeAccountRepository`). `null` by default and no log entry: existing specs assert exact call logs. One home, because three spec files hold an attempt at the lock | AC-1 to AC-5 |
| 3 | modify `test/support/registration-test-module.ts` | `RegistrationOverrides.counters?: AttemptCounterRepository`, overridden like the other ports | AC-1 |

Not changed: `AttemptThrottle` (constructor, `reserve`, `reserveInTransaction`, `lockCounter`), its callers,
`PrismaAttemptCounterRepository`, OpenAPI, the generated client.

## Impact

- **Existing tests: no expectation and no setup changes.** This answers the clarification checklist item
  the spec left to PLANNING. Checked on a scratch copy with change #1: the unit suites of
  `src/modules/identity` and `src/workflows/registration` pass (51 files, 1076 tests). Every int and e2e
  seed with a running wait has `waitUntil` later than `lastFailureAt`; that was only read, int and e2e were
  **not run**.
- **Red cases reproduced** on the same copy with the in-memory repository: every unit row marked red below
  fails on today's code and passes with #1; every new unit guard passes on both. The integration cases
  were not run.
- **Must not change:** limits, curve, cooldowns, answers, lock order `users` → account → client, rollback
  of a refusal, best-effort cleanup, T4 (`clearAfterSuccess`, `clearCounter`).
- **Error class, one account, two resets in inverted order:** the loser now gets
  `PasswordResetCooldownError`, not `ThrottledError`. The answer is the same `429 rate_limited` with
  `Retry-After`; the controller writes its throttle `warn` line only for `ThrottledError`, so the line of
  this false throttle refusal goes away, as for every cooldown refusal. Expected, not a regression.
- **Times can step back a few milliseconds:** an admitted attempt with the earlier reading writes its own
  `now`. Harmless: it is admitted only when no started wait is running for it, so it never overwrites a
  running wait. A wait it starts is measured from its own reading, as today.
- **`Retry-After` in inverted order** stays 31 for a started 30 s wait and 61 for the cooldown (spec, Open
  points).
- **Rows stored before the deploy** follow the same invariant: no data step, and a code rollback is safe.
- **Concurrency:** a second request still waits on the row lock and decides on the committed row; a retry
  is a new attempt, as today. Counting stays atomic under the lock (US-01-12-api A5).
- **Performance:** nothing to note; no query, lock or transaction is added.
- **What could regress:** a real wait that no longer refuses. Guarded by the AC-2 and AC-3 rows and the
  existing `decide` cases.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | No transaction or lock is added or moved; READ COMMITTED and the row locks stay (#1 is pure domain) |
| 3 | Test levels and files | Rule in unit tests with fakes; the real lock and the registration path in `*.int-spec.ts`. The int hold wraps the **real** Prisma adapter (`Object.assign(new PrismaAttemptCounterRepository(), { lockOrCreate })`) through #3; users are tracked for `cleanIdentity()` |
| 4 | Conventions | ADR-006: time still comes from `Clock`, passed as `now`; ADR-008: answer unchanged |
| 9 | Attempt throttling | One `AttemptThrottle`, the rule only in `domain/` (#1), never in SQL; signatures named in the topic stay true, so its text needs no correction |

## Migration

None.

## Decisions

| Decision | Chosen | Why |
| --- | --- | --- |
| Which fix (left to PLANNING by the story) | A counter without a started wait never waits | One domain file; reaches `reserve`, `reserveInTransaction` and both scopes at once |
| Rejected: time after the lock | — | The throttle would need a `Clock`, `lockOrCreate` still needs a time before the lock, the signatures of §9 and their callers and tests would change, and T3 would still need change #1 (c): two lock turns can fall in one millisecond |
| How "free" is decided | By the started wait (`waitUntil` > `lastFailureAt`), never by `failureCount` | C2, T2: a count back within the free attempts must not cancel a running wait |
| New column or flag for the wait | No | The two stored times already say it (`timestamptz(3)`, so equality survives the database) |

No library, no ADR and no project-wide convention is needed.

## AC → test matrix

"Red" fails before change #1; "guard" passes before and after. Paths under `apps/api/`;
`identity/` = `src/modules/identity/`. T1 and T3 are not repeated in `domain/attempt-counter.spec.ts`:
the shared throttle observes them together with what is stored.

**Inverted order in a unit test:** start A at t1, wait until `beforeLock` (#2) reports it at the named scope,
move the time to t2 (some milliseconds), run B, then let A go. Hold only A's first arrival at that scope.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1, AC-4 (T1) | unit, red | `identity/application/attempt-throttle.spec.ts` | A admitted and counted in inverted order, four cases: held at the account lock (one account, two clients) / at the client lock (two accounts, one client) × B's reservation still held / given back |
| AC-2 (T2) | unit, red | same | 9 counted, tenth reserved at t2, A from t1 admitted as the eleventh and starts a 30 s wait; the next attempt at t2 refused |
| AC-2 (T2, limit) | unit, guard | same | 10 counted, no wait; B at t2 is the eleventh; A refused with `ThrottledError`, `retryAfterSeconds` 30 or 31, count 11, wait still ends at t2 + 30 s |
| AC-3 (count back) | unit, guard | same | 9 counted, tenth pending, eleventh starts the wait later, tenth given back → count 10; refused 1 ms before the end, admitted at the end |
| AC-3 (T3) | unit, red | same | Same millisecond example of the spec: count 9 after Y and A gave back, next attempt refused with 30 s |
| AC-4 (resend) | unit, red | `identity/application/request-verification-email.spec.ts` | two accounts, one client, A held at the client lock: both accepted, two events |
| AC-4 (reset) | unit, red | `identity/application/request-password-reset.spec.ts` | the same for two existing accounts: both accepted, two events |
| AC-5 (reset, one account) | unit, guard | same | A held at its first account lock: B accepted; A refused with code `rate_limited` and `retryAfterSeconds` 60 or 61; one event. Do not assert the error class (it changes) or the counter (`PassThroughUnitOfWork` does not roll back) |
| AC-1 (registration, real locks) | integration, red | `src/workflows/registration/register-account.int-spec.ts` | 10 valid registrations, different emails, one client without failures, one held before its counter lock until the other 9 have reserved at a later time: all 10 resolve, 10 users exist, failure count 0 |
| AC-2 (same moment) | integration, guard | same | 10 counted, no wait, 5 simultaneous registrations of a taken email: one `EmailAlreadyRegisteredError`, four `ThrottledError`, count 11 |
| AC-2 (sequence, `Retry-After`, not counted) | e2e, existing guard | `test/auth-register-throttle.e2e-spec.ts` | the four cases the spec names |
| AC-3 (exception T4) | integration, existing guard | `identity/sign-in-throttle.int-spec.ts`, `identity/application/confirm-password-reset.int-spec.ts` | the two cases the spec names |
| AC-4 (sign-in, Google sign-in) | existing guard | `identity/sign-in-throttle.int-spec.ts`, `test/auth-google-sign-in-throttle.e2e-spec.ts` | no new case: both call `AttemptThrottle.reserve`, proven by the T1 rows (spec, Tests; A1) |
| AC-5 (resend and reset, one account) | integration, existing guard | `identity/application/request-verification-email.int-spec.ts`, `identity/application/request-password-reset.int-spec.ts` | "accepts exactly one and refuses the other…" in each |
| AC-5 (limits, waits, answers) | existing guard | `identity/domain/attempt-counter.spec.ts`, `identity/sign-in-throttle.int-spec.ts`, `test/auth-sign-in-throttle.e2e-spec.ts`, `test/auth-google-sign-in-throttle.e2e-spec.ts`, `test/account-verification-email.e2e-spec.ts`, `test/auth-password-reset.e2e-spec.ts` | pass with unchanged assertions |

Notes for the AC-1 integration case:

- It needs its **own** compiled app: the suite shares one app and one `FakeClock`, and other cases assert
  `START`, while this one replaces the counter repository and advances the clock.
- Order: start A; wait until it reaches the wrapped `lockOrCreate`; advance the clock; start the other 9;
  let A go once `lockOrCreate` has returned for the ninth of them (A then waits on the real lock).
- A is held inside an open transaction: it occupies one pool connection and runs against Prisma's default
  transaction timeout. No sleeps; let A go in `finally`, so that a failure does not hang the suite.
- Look up or track all 10 users so that `cleanIdentity()` removes them.
- If this case or the T1 cases cannot be made red, the story is `BLOCKED` (story Notes).

No existing test needs an `update` row, and no check is manual.

## Checks

Beyond the baseline (lint, typecheck, unit tests, build), with `pnpm db:up`, one after the other:

1. `pnpm --filter @archipelago/shared build`
2. `pnpm --filter @archipelago/api test:int`
3. `pnpm --filter @archipelago/api test:e2e`

REVIEW also confirms that `git diff` shows one changed production file (#1) and nothing under
`apps/api/prisma/` or `packages/api-client/`.
