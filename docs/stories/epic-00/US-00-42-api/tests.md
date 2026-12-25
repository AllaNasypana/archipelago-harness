---
artifact_type: test_report
story: US-00-42-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T16:29:15Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/plan.md, version: 1 }
---

# US-00-42-api — Tests

## Tests

Paths under `apps/api/`; `app/` = `src/modules/identity/application/`. "Inverted" = the first attempt is held at the counter lock, the clock reading of the second is 5 ms later.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1, AC-4 | app/attempt-throttle.spec.ts | "admits and counts an attempt held at the … lock …" (account / client lock × B's reservation held / given back) | unit, red, update |
| AC-2 | same | "admits the eleventh from an earlier reading after a free tenth, and it starts the 30 s wait" | unit, red, update |
| AC-2 | same | "refuses an attempt that read the time before a wait started and takes the lock after it" | unit, guard, update |
| AC-3 | same | "keeps a started wait when a success brings the count back within the free attempts" | unit, guard, update |
| AC-3 | same | "keeps the wait another attempt started when every reading is the same millisecond" | unit, red, update |
| AC-4 | app/request-verification-email.spec.ts | "accepts both when the one that read the time first takes the client lock last" | unit, red, update |
| AC-4 | app/request-password-reset.spec.ts | "accepts two accounts behind one client when the earlier reading takes the client lock last" | unit, red, update |
| AC-5 | same | "accepts exactly one of two resets for one account and refuses the earlier reading" | unit, guard, update |
| AC-1 | src/workflows/registration/register-account.int-spec.ts | "admits all ten free registrations when the first one reaches the counter last" (own app, real Prisma adapter) | integration, red, update |
| AC-2 | same | "admits one of five simultaneous failing registrations when the free attempts are used up" | integration, guard, update |
| AC-1 to AC-5 | test/support/identity-fakes.ts | `FakeAttemptCounterRepository.beforeLock` (`lockOrCreate` is now `async`) and helper `holdFirstAtLock` | support, update |
| AC-1 | test/support/registration-test-module.ts | `RegistrationOverrides.counters` | support, update |

In `request-password-reset.spec.ts`, `setup()` now knows a second account and returns `clock`; no existing expectation changed.

Existing guards the matrix names, unchanged and run green: `auth-register-throttle`, `auth-sign-in-throttle`, `auth-google-sign-in-throttle`, `account-verification-email`, `auth-password-reset` (e2e); `sign-in-throttle`, `confirm-password-reset`, `request-verification-email`, `request-password-reset` (int); `domain/attempt-counter.spec.ts` (unit).

## Stubs

None.

## Red run

Run from `apps/api/`, after `pnpm db:up` and `pnpm --filter @archipelago/shared build`, one after the other.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm test` | 1 | 8 failed, 3784 passed |
| `pnpm test:int` | 1 | 1 failed, 1073 passed |
| `pnpm test:e2e` | 0 | 1404 passed |

| Failing test | Fails at |
| --- | --- |
| T1, account lock, B held | `resolves` → rejected `ThrottledError` (`retryAfterSeconds: 1`) |
| T1, account lock, B given back | same |
| T1, client lock, B held | same |
| T1, client lock, B given back | same |
| eleventh after a free tenth | `resolves` → rejected `ThrottledError` (client, count 10) |
| same millisecond | `rejects` → resolved: the next attempt is admitted, the wait is gone (the count 9 assertion passes) |
| resend, two accounts | `resolves` → rejected `ThrottledError` (client) |
| reset, two accounts | `resolves` → rejected `ThrottledError` (client) |
| registration, ten free (int) | rejections expected `[]` → one `ThrottledError` (client, `failureCount: 1`, `retryAfterSeconds: 1`) |

This reproduces the cause US-00-40-web read in the code, also on PostgreSQL.

## Green on entry

Guards by the spec (Tests) and the plan matrix: they hold today and must keep holding.

- "refuses an attempt that read the time before a wait started…": today refuses on the same wait.
- "keeps a started wait when a success brings the count back…": `release` already keeps the times when it only lowers the count.
- "accepts exactly one of two resets for one account…": today the earlier reading is refused too.
- "admits one of five simultaneous failing registrations…": the limit already holds.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/test/support/identity-fakes.ts | cedbd3bd94765b6286de7e17a75efbe52710a0417a4aca89b0e874bd8803244f |
| apps/api/test/support/registration-test-module.ts | 73aed1a8acd22a07a46922bec3244e2479314adb275695775217e0ae64d1bfe1 |
| apps/api/src/modules/identity/application/attempt-throttle.spec.ts | cdf79ea123c2b12aa8fea45191f122f18ef7e84be7fff0a2dc3e1e02d27f7a26 |
| apps/api/src/modules/identity/application/request-verification-email.spec.ts | 5563dd203f834a56e7d3e65e637dda83a32dbab5d46926a517722a305f57871d |
| apps/api/src/modules/identity/application/request-password-reset.spec.ts | 9d1381aa653a2aaaab05a0fde745ed302c0a89319a7006a646672da78054ea1c |
| apps/api/src/workflows/registration/register-account.int-spec.ts | b7d0001215e917f2f8cce2b09cf3c0ed5648716a1e564989f7f733454b9e034f |

Checks: `pnpm typecheck`, `pnpm lint` and `node scripts/pattern-check.mjs --gate` pass with no finding.
