---
artifact_type: test_report
story: US-01-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-23T12:50:04Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Test report

Paths are relative to `apps/api/`. `id/` = `src/modules/identity/`.

## Tests

| AC | Test file | Test name (abridged) | Level |
| -- | --------- | -------------------- | ----- |
| AC-1 | `test/auth-password-reset.e2e-spec.ts` | 204, empty body and equal headers for Verified, Unverified and unknown; no account data; one event for the known account and no log line | e2e |
| AC-1 | `id/presentation/auth.controller.spec.ts` | `requestPasswordReset` resolves with nothing, passes `{ email, clientKey, locale }`, missing header gives `unknown`, no log line; rethrows other errors | unit |
| AC-1, AC-7 | `test/openapi.e2e-spec.ts` | describes `requestPasswordReset` (body DTO, 204, 400, 429 + integer `Retry-After`, optional `X-Client-Ip`, no security); the existing drift test guards the committed `openapi.json` | e2e |
| AC-2 | `id/application/request-password-reset.int-spec.ts` | one event `{ userId, locale }` `PENDING`; unverified and password-less get one; unknown none; locale 42/`fr`/null/undefined become `en`; upper-cased padded email matches; no email/token/link in the row | int |
| AC-2 | `id/application/request-password-reset.spec.ts` | call order (lock, lock, lock, save, save, `findCredentials`, `enqueue`, commit, cleanup); normalized lookup; no enqueue for unknown; locale pass-through; `deleteExpired('password_reset', now)` after commit | unit |
| AC-3 | `id/domain/password-reset.spec.ts` | `RESET_TOKEN_TTL_SECONDS` is 1800; `resetTokenExpiresAt` adds 1 800 000 ms | unit |
| AC-3 | `id/application/password-reset-email.spec.ts` | link shape and `+/=` encoding; en and uk copy verbatim in text and HTML; no foreign URL, image or script; link escaped in HTML and raw in text | unit |
| AC-3 | `id/application/issue-password-reset-email.spec.ts` | token stored in one UoW then sent after commit; mail to stored email; locale; unverified user still sent; send error propagates as the same instance; unknown or empty `userId` skipped | unit |
| AC-3 | `id/application/password-reset-requested.handler.spec.ts` | type, forwarded `{ userId, locale }`, missing `userId` becomes `''`, the two constant log messages with exactly `{ userId }`, error propagates and nothing is logged | unit |
| AC-3 | `id/application/password-reset-requested.handler.int-spec.ts` | through outbox + Mailpit: uk and en links to the stored address, hash and 1800 s expiry, unverified and password-less sent, deleted user skipped, NFR-004 log check | int |
| AC-4 | `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts` | only unused, not-invalidated tokens of that user are invalidated at `now`; consumed, invalidated and other-user rows unchanged; new row stored; duplicate hash rolls the invalidation back | int |
| AC-4 | `id/application/password-reset-requested.handler.int-spec.ts` | end to end: earlier unused token has `invalidated_at = START`, the new row is the only unused one | int |
| AC-5 | `id/domain/password-reset.spec.ts` | `passwordResetCooldown`: fresh counter admitted; 1 ms, 10 s, 59 999 ms refuse with 60, 50, 1; exactly 60 000 ms admitted; expired counter admitted | unit |
| AC-5 | `id/application/request-password-reset.spec.ts` | `PasswordResetCooldownError(50)` after the reservation with no lookup, no enqueue, no commit; known and unknown alike; exactly 60 000 ms accepted | unit |
| AC-5 | `id/application/request-password-reset.int-spec.ts` | 50 s from another client for an upper-cased padded email; refusal changes no counter, row count or event; unknown same; 59 999 ms gives 1, 60 000 ms accepted with `failure_count` 2; concurrency for a known and an unknown email | int |
| AC-5 | `test/auth-password-reset.e2e-spec.ts` | 429 `rate_limited` with `Retry-After: 50`, identical for an unknown email, no log line; 204 again at +60 s | e2e |
| AC-5 | `id/presentation/auth.controller.spec.ts` | `PasswordResetCooldownError(7)` becomes `ApiErrorException(429, rate_limited)` with `Retry-After: '7'`, nothing logged | unit |
| AC-5, AC-6 | `id/application/attempt-throttle.spec.ts` | `lockCounter`: creates a missing row from a fresh counter; returns an existing counter as state fields only; key is `{ policy, scope, hashed key }` and nothing else is written; throws for an undeclared scope | unit |
| AC-6 | `id/application/request-password-reset.spec.ts` | `Retry-After` is the max of throttle wait and cooldown (900 vs 50, 30 vs 50); throttle wait passes through without a cooldown; no enqueue, commit or cleanup on refusal | unit |
| AC-6 | `id/application/request-password-reset.int-spec.ts` | 6th accepted request starts the 900 s wait, 7th refused with 840 s, then 1800 s and the 3600 s cap; the same for an unknown email; client scope 21 then 22nd refused with `scope: 'client'`; max with the cooldown, nothing changed | int |
| AC-6 | `test/auth-password-reset.e2e-spec.ts` | 429 with the remaining wait, identical for known and unknown; one `password reset throttled` warn line with only `scope`, `failureCount`, `retryAfterSeconds`; no event or counter change | e2e |
| AC-6 | `id/presentation/auth.controller.spec.ts` | `ThrottledError` gives 429 + `Retry-After` and exactly one `password reset throttled` warn with the three fields | unit |
| AC-6 | `id/infrastructure/identity-config.spec.ts` | `passwordResetThrottle` defaults (updated "applies the defaults"), explicit `RESET_*` values, other policies unchanged, positive-integer checks, base ≤ max ≤ expiry, expiry ≥ 60 guard naming the variable and no value | unit |
| AC-7 | `id/presentation/request-password-reset.request.dto.spec.ts` | every `emailVectors.accept` and `.reject` value (ADR-004); missing, numeric and null email; extra property; any-type `locale`; non-object bodies | unit (DTO) |
| AC-7 | `test/auth-password-reset.e2e-spec.ts` | malformed email, extra property and missing email give 400 `validation_failed` with `fieldErrors`; no counter or event touched | e2e |

## Stubs

Files created or changed only so the tests compile. IMPLEMENTATION fills or replaces them (plan #1–#11, #17, #18, #4).

| File | Stub |
| ---- | ---- |
| `id/domain/password-reset.ts` | `RESET_TOKEN_TTL_SECONDS = 0`; `resetTokenExpiresAt` and `passwordResetCooldown` throw `not implemented` |
| `id/domain/errors.ts` | `PasswordResetCooldownError` (real declaration, as the other errors) |
| `id/application/attempt-throttle.ts` | `lockCounter` rejects `not implemented` |
| `id/application/password-reset-token-repository.ts` | The real port (abstract class and `NewPasswordResetToken`); nothing to fill |
| `id/application/request-password-reset.ts` | `PASSWORD_RESET_REQUESTED_EVENT`, constructor with the planned signature, `execute` rejects |
| `id/application/password-reset-email.ts` | `passwordResetLink` and `passwordResetEmail` throw |
| `id/application/issue-password-reset-email.ts` | Constructor with the planned signature, `execute` rejects |
| `id/application/password-reset-requested.handler.ts` | `type` set, `handle` rejects |
| `id/presentation/request-password-reset.request.dto.ts` | `RequestPasswordResetDto` with undecorated `email` and `locale` |
| `id/presentation/auth.controller.ts` | Undecorated `requestPasswordReset` method that rejects. The 5th constructor parameter is not added, so Nest DI is unchanged; `auth.controller.spec.ts` builds the controller through a cast helper (`controllerOf`) that already passes the 5th stub |

Test support changed (plan #22–#26): `identity-fixtures.ts` (cleanup of the new event type and, behind `tableExists`, the new table; `insertPasswordResetToken`, `passwordResetTokenRows`, `passwordResetEventRows`, plus `passwordResetEventCount` for unknown-email counts), `throttle-fixtures.ts`, `throttle-policy.ts`, `identity-fakes.ts` (`FakePasswordResetTokenRepository`), `identity-test-module.ts` (lazy `requestPasswordReset`).

Deviations from the plan matrix:

- `test/openapi.e2e-spec.ts` gets a new explicit `requestPasswordReset` case. The plan relied on the drift test alone, which passes today and would not prove the operation exists.
- The AC-5 concurrency case is asserted for a known and an unknown email through `describe.each`, as F3 requires.
- Two e2e cases check the status first, so they cannot pass vacuously on a 404.

## Red run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/shared build` | 0 | built (needed by the DTO spec) |
| `pnpm --filter @archipelago/api test` | 1 | 102 failed, 796 passed. No existing test fails. |
| `pnpm --filter @archipelago/api test:int` | 1 | 28 failed, 164 passed. All failures are in the two new int files and the handler int file. |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 13 failed, 227 passed (the new e2e file and the new openapi case). |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `npx prettier --check src test` (apps/api) | 0 | clean |

Why each group fails (behavior missing, not setup):

- **unit, stubs:** `Error: not implemented` from `password-reset.ts`, `password-reset-email.ts`, `lockCounter`, `RequestPasswordReset`, `IssuePasswordResetEmail`, the handler and the controller method. The `RESET_TOKEN_TTL_SECONDS` case reads `0` instead of `1800`.
- **`request-password-reset.request.dto.spec.ts` (30 fail):** the stub DTO has no decorators, so every accept vector gets `whitelist_validation` and every reject vector reports no rule code.
- **`identity-config.spec.ts` (11 fail):** no `passwordResetThrottle`, no `RESET_*` parsing, no expiry guard (`expected a throw`, `expected undefined to deeply equal`).
- **int (28):** `Nest could not find RequestPasswordReset element` (provider not registered) and `relation "app.password_reset_tokens" does not exist` (migration not written). The int cases cannot run to their assertions before IMPLEMENTATION. They compile and lint clean, but their assertions are checked for the first time at IMPLEMENTATION.
- **e2e (13):** `404` for `POST /api/v1/auth/password-reset`, no `password reset throttled` line, and `operationId` undefined in the OpenAPI document.

## Green on entry

These two new cases pass before IMPLEMENTATION. Both keep an AC-7 boundary from plan row (f).

| Test | Reason |
| ---- | ------ |
| `request-password-reset.request.dto.spec.ts` "refuses a string as a body with 400 validation_failed (AC-7)" | The global validation pipe rejects non-object bodies before it looks at the DTO (api-patterns §7). |
| `request-password-reset.request.dto.spec.ts` "refuses an array as a body with 400 validation_failed (AC-7)" | Same reason. |

All other pre-existing tests in the three suites still pass unchanged.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/identity/domain/password-reset.spec.ts` | `836e60d8ffdd178d0994f5d9297a411eea6aac34ff568f8ef41f1519bf8695e0` |
| `apps/api/src/modules/identity/application/password-reset-email.spec.ts` | `11a545f6afff352bddc80061a8b338fe42ba997031714593ba0e6d0aa85121dd` |
| `apps/api/src/modules/identity/application/issue-password-reset-email.spec.ts` | `366c67b1ace9d1e821a11219840f39474f34af9b51c6e45455f3b8d151c28c04` |
| `apps/api/src/modules/identity/application/password-reset-requested.handler.spec.ts` | `fd72713f1d5fc407bfbaafe7de670288c17e5eab2d46b482bb540b5bafd66f0d` |
| `apps/api/src/modules/identity/application/password-reset-requested.handler.int-spec.ts` | `4d988039234008948b5dda64270df37b145ee6403e18e1e30faaa7f83a4bf3cf` |
| `apps/api/src/modules/identity/application/request-password-reset.spec.ts` | `b984b411eedbf96b7ae5bfd5018008ac9bc5d077290f90166b6ee29f44469d93` |
| `apps/api/src/modules/identity/application/request-password-reset.int-spec.ts` | `5f72dcf4c7b89d50d5a4d6930261287d8852c1b3f50c528df0a9f6451c651a07` |
| `apps/api/src/modules/identity/application/attempt-throttle.spec.ts` | `8bd61f379f1c4f7a2973ac7393b201697b19a06b55ad705a5068bd56dc234c14` |
| `apps/api/src/modules/identity/infrastructure/prisma-password-reset-token-repository.int-spec.ts` | `e92cd0bf9bebb1b45f95325d759d824111efa9c096ea8af75036bbb85535f321` |
| `apps/api/src/modules/identity/infrastructure/identity-config.spec.ts` | `b2f3683ff9d00bb9356e15ff5ce7bf2339fbc10293f4be94c174a115f5c0a7e7` |
| `apps/api/src/modules/identity/presentation/auth.controller.spec.ts` | `f73a8804edfcaf698f6ad24379bc4bdb5b976e20858b08c5c6002039443b4732` |
| `apps/api/src/modules/identity/presentation/request-password-reset.request.dto.spec.ts` | `2d9d2b73b7c44661f57f55bd3c96c5d1c59d3c646d5711cfe8707600aaed2707` |
| `apps/api/test/auth-password-reset.e2e-spec.ts` | `3bfde51c9e4b9638f6d63fd575477ab9fcb780eacededf1842013c113e9cd0cf` |
| `apps/api/test/openapi.e2e-spec.ts` | `3982da34bbb80b758d02f7e560f688dac2e050e3124aa0e84debad63b9d3a29c` |
| `apps/api/test/support/identity-fixtures.ts` | `48a54cf190d214244d27809aac6b72dde1247f23f875566a8ddcf08562f99fe0` |
| `apps/api/test/support/throttle-fixtures.ts` | `7eebe9b07aad2d6e407a9e6cb99b66a7dd8922b2aee50dbd486331fe6a813baf` |
| `apps/api/test/support/throttle-policy.ts` | `759dbfe382fdc4b0718cde998f671be8347e2565cc4a7f5d0a23496639c3c9af` |
| `apps/api/test/support/identity-fakes.ts` | `8dd92271da0bdcfbb8dcdc5f5750dbf374ab89d2764b456c1d30149c9fc0bb10` |
| `apps/api/test/support/identity-test-module.ts` | `661619d4cd25fb934721a02b96d64b6e3805821752b4e5b0d4687e26d8681b1b` |
