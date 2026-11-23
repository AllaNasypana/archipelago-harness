---
artifact_type: test_report
story: US-01-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-23T08:15:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
feedback:
  - at: 2026-11-23T07:51:00Z
    from: IMPLEMENTATION
    key: test_gap
    artifacts:
      - { path: docs/stories/epic-01/US-01-14-api/implementation.md, version: 1 }
    blocking_issues:
      - "request-verification-email.spec.ts: helper `execute = (locale: unknown = 'uk')` turns an explicit undefined into 'uk', so the it.each row [undefined, undefined] (AC-1, F3) cannot pass; fix the helper default."
      - "test/support/identity-test-module.ts hash changed by the plan-mandated row 17b OutboxPoller override (IMPLEMENTATION); re-hash it."
---

# US-01-14-api — Test report

`M` = `apps/api/src/modules/identity`, `T` = `apps/api/test`. ADR-004 does not apply (no shared
vectors, spec "Shared vectors"). The migration was not applied; the test database has no
`verification_email_requested_at` column.

## Feedback addressed

Re-entry 2026-11-23T07:51:00Z from IMPLEMENTATION (`test_gap`, `implementation.md` v1):

| Blocking issue | Change |
| -------------- | ------ |
| `execute` helper default turns an explicit `undefined` locale into `'uk'` | Helper now takes rest args `(...args: [locale?, userId?])` and defaults to `'uk'` only when no argument is given (`args.length === 0`), so `execute(undefined)` passes `undefined` on. No assertion, row or expected value changed; all other call sites behave as before |
| `identity-test-module.ts` hash changed by plan row 17b (`OutboxPoller` override, IMPLEMENTATION) | Re-hashed below; the change is plan-mandated and not a test edit |

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1, AC-2 | `M/domain/verification-resend.spec.ts` | fixed at 60 s; admits on `null`, exactly 60 000 ms, 60 001 ms, one day; refuses 59 999 / 59 001 / 59 000 / 58 999 / 30 500 / 1 / 0 ms with 1 / 1 / 1 / 2 / 30 / 60 / 60 s (ceil, min 1) | unit |
| AC-1 | `M/application/request-verification-email.spec.ts` | accepted: exact call order inside one `run` (lock, account counter, client counter, record, enqueue, commit, cleanup in its own transaction); event `{ type, ids: { userId }, locale }`; locale `uk`/`en`/`fr` passed on, `42`/`null`/absent become `undefined` (F3); `null` time and exactly 60 000 ms accepted; `now` read after the lock (`onLock` hook); unknown user row is `SessionInvalidError` with nothing reserved | unit |
| AC-2 | `M/application/request-verification-email.spec.ts` | cooldown: 59 999 ms ago gives 1 s, just now gives 60 s; nothing recorded or enqueued; throws inside the transaction (no commit, no cleanup) | unit |
| AC-3 | `M/application/request-verification-email.spec.ts` | keys `{ account: userId, client: clientKey }`, one count per scope, no `deleteByKey`/`lockById` (never cleared, never released); C4 larger wait: throttle 900 vs cooldown 30 gives 900 with scope and failure count kept, client 10 vs cooldown 45 gives 45, throttle with finished cooldown gives its own value; throttled request writes, commits and cleans up nothing | unit |
| AC-3 | `M/application/attempt-throttle.spec.ts` (new `describe`) | `reserveInTransaction`: uses the given `tx`, opens no transaction, no cleanup; same decision curve; refusal throws `ThrottledError` and saves nothing. Existing cases untouched (F4) | unit |
| AC-3 | `M/infrastructure/identity-config.spec.ts` | "applies the defaults" gains `verificationResendThrottle` 5/20/900/3600/3600; explicit `RESEND_*` values; sign-in and registration defaults unchanged; non-positive-integer for each of the five variables names only the variable; base > max and max > expiry refused, equal accepted; no value in the message | unit |
| AC-5 | `M/application/request-verification-email.spec.ts` | Verified: `EmailAlreadyVerifiedError`, call log is only `lockVerificationRequest`, even with a running cooldown and throttle wait; counter row unchanged | unit |
| AC-2 | `M/application/account-registration.spec.ts` | `insertUser` receives `verificationEmailRequestedAt` equal to `termsAcceptedAt` (existing `toEqual` extended by the field, plus a case with a different instant) | unit |
| AC-4 | `M/presentation/request-verification-email.request.dto.spec.ts` | through `createValidationPipe()`: `{}`, `{ locale: 'uk' }`, `'fr'`, `42`, `null` pass; `token`, `email`, `userId` and a mixed `{ locale, token }` give `400 validation_failed` with `whitelist_validation` | unit |
| AC-1 to AC-5 | `M/presentation/account.controller.spec.ts` | `requestVerificationEmail`: passes `principal.userId`, `clientKeyFrom(header)` (IPv4, none, IPv6 /64) and `body.locale`, logs `{ userId }`; `SessionInvalidError` 401; `EmailAlreadyVerifiedError` 409 with no log; `VerificationEmailCooldownError(7)` 429 with `Retry-After: '7'` and no warn; `ThrottledError` 429 with one warn carrying exactly the four fields; unknown error rethrown | unit |
| AC-6 | `M/application/verification-email-requested.handler.spec.ts` | `type`, forwards `{ userId, locale }`, logs `verification email sent`/`skipped` with `{ userId }`, missing `ids.userId` gives `''`, error propagates | unit |
| AC-1 | `M/application/request-verification-email.int-spec.ts` | accepted: one `PENDING` outbox row (type, `ids.userId`, locale `uk`) and `verification_email_requested_at = now` committed together; locale `en` for `42`, `fr`, `null`, absent; both counters count 1 and are not cleared | integration |
| AC-2 | `M/application/request-verification-email.int-spec.ts` | cooldown refusal (50 s): no counter row in either scope, no event, time unchanged (rollback proof for P2); pre-seeded counters of both scopes unchanged | integration |
| AC-3 | `M/application/request-verification-email.int-spec.ts` | account: resends 1-5 have no wait, 6th sets `wait_until = now + 900 s`, 7th at +60 s gives `ThrottledError` 840 s scope `account`, accepted at wait end with `wait_until = now + 1800 s`; cap 3600 s; client: 21 resends of 5 users give the 900 s client wait and the 6th user gets scope `client` 840 s; counter expiry restarts from 1 | integration |
| AC-7 | `M/application/request-verification-email.int-spec.ts` | `Promise.allSettled` of two resends: one fulfills, one `VerificationEmailCooldownError` with 1-60 s, one outbox row, `failure_count` 1 | integration |
| AC-1, AC-2, AC-4, AC-7 | `M/infrastructure/prisma-account-repository.int-spec.ts` | `lockVerificationRequest` returns both columns, `null` for an unknown id, blocks on a held row lock (polled via `pg_stat_activity`); `recordVerificationEmailRequest` keeps ms precision; `information_schema`: `timestamptz`, precision 3, nullable, no default | integration |
| AC-2 | `src/workflows/registration/register-account.int-spec.ts` | the "one commit" case also asserts `verification_email_requested_at = terms_accepted_at` | integration |
| AC-6 | `M/application/verification-email-requested.handler.int-spec.ts` | through the real outbox: one mail with a `<WEB_BASE_URL>/uk/verify-email?token=` link, earlier unused token `invalidated_at`, `VerifyEmail` with the earlier token gives `VerificationLinkInvalidError`; user verified before dispatch: nothing mailed, `skipped` logged | integration |
| AC-1 | `T/account-verification-email.e2e-spec.ts` | 204 with empty body, clock time stored, one `uk` event, log line exactly `{ userId }`, no email or token in logs; `{}`, no body (P7), `fr`, `42`, `null` give 204 and locale `en`; exactly 60 000 ms after a seeded time gives 204 | e2e |
| AC-2 | `T/account-verification-email.e2e-spec.ts` | 1 ms ago gives 429 `Retry-After: 60`, 59 999 ms gives `1`, 30 500 ms gives `30`; outbox, time and counters unchanged, no warn line; resend 30 s after `POST /auth/register` gives 429 `Retry-After: 30` | e2e |
| AC-3 | `T/account-verification-email.e2e-spec.ts` | seeded account counter in a 600 s wait with finished cooldown gives 429 `Retry-After: 600`, nothing changes, one `verification resend throttled` warn with `{ userId, scope, failureCount, retryAfterSeconds }`, no email or IP; larger of throttle (20 s) and cooldown (50 s) wins | e2e |
| AC-4 | `T/account-verification-email.e2e-spec.ts` | no auth (with and without a `{ token, email }` body) gives 401 `session_invalid`, not 400; session past its absolute limit gives 401 `session_expired`; with a session, `{ token }`, `{ email }`, `{ locale, foo }` give 400 `validation_failed`, `[]` gives 400 without `fieldErrors`; user row gone gives 401 `session_invalid`; nothing written in any of these | e2e |
| AC-5 | `T/account-verification-email.e2e-spec.ts` | Verified user with a running cooldown and throttle wait gives 409 `email_already_verified`; counters, client counter row, time and outbox unchanged; no log line | e2e |
| AC-1 to AC-5 | `T/openapi.e2e-spec.ts` | `POST /api/v1/account/verification-email` is `requestVerificationEmail`, tag `account`, bearer security, `RequestVerificationEmailDto` body, empty 204, `ApiError` 400/401/409/429, integer `Retry-After` min 1, optional `X-Client-Ip`; the DTO has only an optional `locale` enum `en`/`uk` | e2e |

## Stubs

Created or changed so the tests compile; each throws `not implemented` or only declares. IMPLEMENTATION
fills or replaces them (plan rows in brackets).

| File | Stub |
| ---- | ---- |
| `M/domain/errors.ts` | adds `EmailAlreadyVerifiedError`, `VerificationEmailCooldownError` (declarations, final) [2] |
| `M/domain/verification-resend.ts` | `RESEND_COOLDOWN_SECONDS = 60`; `resendCooldown` throws [1] |
| `M/application/account-repository.ts` | `VerificationRequestState`, abstract `lockVerificationRequest` and `recordVerificationEmailRequest` (final) [6]. `NewUser.verificationEmailRequestedAt` is **optional** only so existing code compiles. IMPLEMENTATION must make it required |
| `M/infrastructure/prisma-account-repository.ts` | the two new methods reject `not implemented` [7] |
| `M/application/attempt-throttle.ts` | `reserveInTransaction` rejects `not implemented` [9]. `deleteExpired` stays private; IMPLEMENTATION makes it public (the use case spec asserts its call through the log) |
| `M/application/request-verification-email.ts` | `VERIFICATION_EMAIL_REQUESTED_EVENT` and a class whose `execute` rejects [12] |
| `M/application/verification-email-requested.handler.ts` | handler with the right `type`; `handle` rejects [13] |
| `M/presentation/request-verification-email.request.dto.ts` | class with `locale?: unknown` and no decorators [14] |
| `M/presentation/account.controller.ts` | second constructor parameter, `@Optional()` and optional, only so the provider-less module keeps booting; an undecorated `requestVerificationEmail` method that rejects. IMPLEMENTATION makes the parameter required and adds the route decorators [15] |

Test support (changed, hashed below): `test/support/identity-fakes.ts` (`FakeAccountRepository`
verification state, `onLock`, `FakeOutbox`; plan 18), `identity-fixtures.ts`
(`setVerificationEmailRequestedAt`, `verificationEmailRequestedAt`, `verificationEventRows`, wider
`cleanIdentity`; plan 19), `identity-test-module.ts` (lazy getters `requestVerificationEmail`,
`outbox`; plan 17a), `throttle-fixtures.ts` (`VERIFICATION_RESEND_POLICY`; plan 20),
`throttle-policy.ts` (`VERIFICATION_RESEND_TEST_POLICY`, an addition to the plan). Row 17b (the
`OutboxPoller` override in `identity-test-module.ts`) stays with IMPLEMENTATION.

## Red run

From v1 (before IMPLEMENTATION); unchanged. The v2 re-entry run is under Green on entry.

Environment: local PostgreSQL and Mailpit up (`pnpm db:up`), no migration applied. `pnpm --filter
@archipelago/api exec tsc --noEmit` and `pnpm --filter @archipelago/api lint` are clean.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test` | 1 | 70 failed, 725 passed (8 files failed). Every failure is in a new or extended test |
| `pnpm --filter @archipelago/api test:int` | 1 | 21 failed, 143 passed (4 files failed) |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 23 failed, 204 passed (2 files failed) |

Failure reasons, trimmed:

- unit `verification-resend.spec.ts` (12), `request-verification-email.spec.ts` (21), `verification-email-requested.handler.spec.ts` (5), `attempt-throttle.spec.ts` (3), `account.controller.spec.ts` (8): `Error: not implemented` from the stub, or the awaited error is that stub error instead of the expected domain error.
- unit `account-registration.spec.ts` (2): `insertUser` gets no `verificationEmailRequestedAt`.
- unit `identity-config.spec.ts` (10): `verificationResendThrottle` is missing and `RESEND_*` variables are ignored (no throw).
- unit `request-verification-email.request.dto.spec.ts` (9): the undecorated DTO rejects valid bodies and accepts `token`/`email`.
- int `request-verification-email.int-spec.ts` (13) and `verification-email-requested.handler.int-spec.ts` (2): `Nest could not find RequestVerificationEmail element`, or `column "verification_email_requested_at" does not exist`.
- int `prisma-account-repository.int-spec.ts` (5), `register-account.int-spec.ts` (1): the column is missing, or the stub rejects.
- e2e `account-verification-email.e2e-spec.ts` (21): `404` on the missing route (expected 204/401/429), or the missing column in the seeding fixture.
- e2e `openapi.e2e-spec.ts` (2): operation `requestVerificationEmail` and `RequestVerificationEmailDto` are absent.

Existing tests still pass unchanged: `attempt-throttle.spec.ts` earlier cases, `sign-in-throttle.int-spec.ts`, `auth-sign-in-throttle.e2e-spec.ts`, `auth-register-throttle.e2e-spec.ts`, `user-registered.handler.*`, `verify-email.*`. Only `account-registration.spec.ts` "inserts the user ..." and the "applies the defaults" case in `identity-config.spec.ts` were extended additively (a new expected key), as the plan's Impact section allows.

## Green on entry

Re-entry v2: production code is in place, so every test passes; none is new. The fixed `[undefined, undefined]` row passes because the use case already maps a non-string locale to `undefined` (`implementation.md` Notes).

Re-entry run (local PostgreSQL and Mailpit up, migration applied by IMPLEMENTATION):

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api exec vitest run src/modules/identity/application/request-verification-email.spec.ts` | 0 | 21 passed |
| `pnpm --filter @archipelago/api test` | 0 | 795 passed (52 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 164 passed (21 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 227 passed (13 files) |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/identity/domain/verification-resend.spec.ts` | `b7f3d0481e79bfc3d851eaa68f358bdb9024e896e55bdcc6ef1cca680e1d3bc4` |
| `apps/api/src/modules/identity/application/request-verification-email.spec.ts` | `5391a27e5ec1ee3f07720f5ef76354bef0199ebd1d525c636d80ac50cfa5b04c` |
| `apps/api/src/modules/identity/application/request-verification-email.int-spec.ts` | `3c622d2077d90ea63d756feb6494348a5f5712fe402839c2d07611098673de87` |
| `apps/api/src/modules/identity/application/verification-email-requested.handler.spec.ts` | `8454dc31e8050a0980be992b2edd140230fd1dfee23b9c704190ca054fe0765e` |
| `apps/api/src/modules/identity/application/verification-email-requested.handler.int-spec.ts` | `45498d62de473db180bf93684f0efd580ec2a5fe9c1d3863474fb577eb8e2e54` |
| `apps/api/src/modules/identity/presentation/request-verification-email.request.dto.spec.ts` | `e72f77f7ae4fdd348fa607eb35d1d1a11efd968e37b8452a7fbefa9210060c3e` |
| `apps/api/test/account-verification-email.e2e-spec.ts` | `d1483942ff1b685727983608e01c1c60bd2bd82035bcbea693cb4234e735d370` |
| `apps/api/src/modules/identity/application/attempt-throttle.spec.ts` | `9cf3603e3a4cf601e5ea3c06b457269f0e39133e8309c88c81c92c4add8c1542` |
| `apps/api/src/modules/identity/infrastructure/identity-config.spec.ts` | `c7d5b10c42db68c8f5dcb8d8045cc16305e9d78dd0c014f0e9507cc46a2b8216` |
| `apps/api/src/modules/identity/application/account-registration.spec.ts` | `c458fe405c1952a1a50a0065159732bbd84cacb4a621b6e779e3db092e0e779f` |
| `apps/api/src/modules/identity/presentation/account.controller.spec.ts` | `8b9e4671bb2ac830ec48acf5819bc026164400ee1ff3da2a7b30bd4ec9deabcc` |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` | `76b077cd4a21495a0cb3e5e6f7ecb227505062ec9f427526b0ed1a9e8e198992` |
| `apps/api/src/workflows/registration/register-account.int-spec.ts` | `f169c1c73c724c4617083aa693634cd46ffd2a62d8b08ea68a4dfee8874da11a` |
| `apps/api/test/openapi.e2e-spec.ts` | `9250860fc3b645efb2c7e25ec94389410a4ccb5d2ecfad19b33cc887a9f34127` |
| `apps/api/test/support/identity-fakes.ts` | `a6546ffbae0c293a90a7e33ad3c835f5ce0ed25b5cb546bf8448eba02f2af1d2` |
| `apps/api/test/support/identity-fixtures.ts` | `e45f9964877aaaeaba05a2b7d44475c6ec2663cc65d4018af0f99cbc8cde4cf4` |
| `apps/api/test/support/identity-test-module.ts` | `d5dc437b6d3141e3ec3338b47b6e3e88f29c6ec574a9acea8373f8bf7f5b7892` |
| `apps/api/test/support/throttle-fixtures.ts` | `3bc9a41a948a2c0d49bedd7bf09b12a725c9d0323e82011d6162cf2f70f0677f` |
| `apps/api/test/support/throttle-policy.ts` | `1e7fab4ef3891241dbce3d9ab6ff06e3c6d7f7a599aea82f07d8310d892b6494` |
