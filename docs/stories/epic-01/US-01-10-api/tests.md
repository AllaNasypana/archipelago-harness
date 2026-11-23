---
artifact_type: test_report
story: US-01-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-23T15:56:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f1671dd2dd8e }
feedback:
  - { at: 2026-11-23T15:50:22Z, from: IMPLEMENTATION, key: test_gap, path: docs/stories/epic-01/US-01-10-api/implementation.md, version: 1 }
---

# US-01-10-api — Test report

Paths are relative to `apps/api/`. `id/` = `src/modules/identity/`.

## Feedback addressed

Re-entry 2026-11-23T15:50:22Z from IMPLEMENTATION (`test_gap`, implementation.md v1):

| Blocking issue | Change |
| -------------- | ------ |
| 1. `findForUpdate blocks a second transaction until the first commits (AC-6)` deadlocked: `locked()` ran only in `finally` after `await hold`, while `hold` is released only after `await holding` | `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts`: `locked()` is now called right after `await tokens.findForUpdate(tokenHash, tx)` and before `await hold`. The `finally { locked() }` stays so a rejected `findForUpdate` still releases the test instead of hanging (resolving twice is a no-op). No other test file and no production code changed. |

## Tests

| AC | Test file | Test name (abridged) | Level |
| -- | --------- | -------------------- | ----- |
| AC-1 | `id/application/confirm-password-reset.spec.ts` | U1 call order (pre-check, hash outside UoW, lock, consume, reset, revoke, clear); U2 token hashed as sent, same hash to both reads; U3 no verify / no old-hash comparison; U4 `clock.now()` once (F2) | unit |
| AC-1 | `id/application/confirm-password-reset.int-spec.ts` | I1 consumes at now + stores hash; I2 reuse of current password; I3 rollback when `revokeOpen` fails, token unconsumed, retry succeeds | integration |
| AC-1 | `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts` | `find` / `findForUpdate` map row or null; `findForUpdate` blocks a second transaction; `consume` true once, false for consumed / invalidated | integration |
| AC-1 | `id/infrastructure/prisma-account-repository.int-spec.ts` | `resetPassword` replaces hash, +1 generation, returns `email_normalized`; sets null `email_verified_at`, keeps existing; NULL old hash; unknown id throws (D3) | integration |
| AC-1 | `test/auth-password-reset-confirm.e2e-spec.ts` | E1 204 empty body, no Set-Cookie, real `$argon2id$` hash, new password signs in, old gets 401; E2 current password reused | e2e |
| AC-2 | `id/application/confirm-password-reset.spec.ts` | U5 `revokeOpen(userId, now)` after `resetPassword`, no session created | unit |
| AC-2 | `id/application/confirm-password-reset.int-spec.ts` | I4 generation +1, open sessions revoked at now, already revoked row kept, no new rows, old access token rejected `SessionInvalidError` | integration |
| AC-2 | `test/auth-password-reset-confirm.e2e-spec.ts` | E3 old access token on protected route and old refresh token both `401 session_invalid` | e2e |
| AC-3 | `id/application/confirm-password-reset.spec.ts` | U6 only `sign_in/account/h:<emailNormalized>` deleted; client, other policies, other keys stay | unit |
| AC-3 | `id/application/attempt-throttle.spec.ts` | `clearCounter` deletes only policy/scope/hashed key; missing row is a no-op | unit |
| AC-3 | `id/application/confirm-password-reset.int-spec.ts` | I5 Unverified verified at now; I6 Verified unchanged; counter deleted, other policy and client counters unchanged | integration |
| AC-3 | `test/auth-password-reset-confirm.e2e-spec.ts` | E4 counter seeded by a real failed padded mixed-case sign-in is cleared; client row and other-policy rows unchanged; Unverified / Verified email | e2e |
| AC-4 | `id/domain/password-reset.spec.ts` | `passwordResetOutcome` table: null, expiry -1 ms / 0 / +1 ms, consumed, superseded with past and future expiry, consumed+superseded | unit |
| AC-4 | `id/application/confirm-password-reset.spec.ts` | U7 unknown, consumed, superseded (past, future), expired at now: matching error, no hash, no write after the pre-check | unit |
| AC-4 | `id/application/confirm-password-reset.int-spec.ts` | I7 expiry at now (expired), +1 ms (succeeds), unknown, consumed, superseded past: refused with no hash and nothing changed; second use refused | integration |
| AC-4 | `test/auth-password-reset-confirm.e2e-spec.ts` | E5 422 expired at exactly `expiresAt`, `{ code }` only; 422 invalid byte-identical for unknown 1024 chars, consumed, superseded, Verified and Unverified owner; +1 ms accepted; GET is 404 and consumes nothing | e2e |
| AC-5 | `id/presentation/confirm-password-reset.request.dto.spec.ts` | `passwordVectors` and `passwordConfirmationVectors` accept/reject (shared, ADR-004); token 1, 1024, 512 emoji, untrimmed, empty, 1025, non-string; missing fields; extra property | unit |
| AC-5 | `test/auth-password-reset-confirm.e2e-spec.ts` | E6 rejected password / confirmation: 400 with field code, nothing changed, same token then 204; extra property and `[]` body 400; empty and 1025-char token 400 | e2e |
| AC-6 | `id/application/confirm-password-reset.spec.ts` | U6a locked read sees consumed row, U6b `consume` returns false: invalid, hash once, no write; re-decision at the lock can answer expired | unit |
| AC-6 | `id/application/confirm-password-reset.int-spec.ts` | I8 five parallel calls, distinct passwords: 1 fulfilled, 4 `PasswordResetLinkInvalidError`, stored hash is the winner's, generation +1, one consumed row | integration |
| AC-6 | `test/auth-password-reset-confirm.e2e-spec.ts` | E7 two simultaneous requests: `[204, 422 password_reset_link_invalid]`, generation +1 | e2e |
| AC-7 | `id/presentation/auth.controller.spec.ts` | `confirmPasswordReset` passes `{ token, password }` only, logs `('password reset completed', { userId })`; both errors map to `ApiErrorException(422, code)` with no log; other errors rethrown | unit |
| AC-7 | `test/auth-password-reset-confirm.e2e-spec.ts` | E8 one line with exactly `{ userId }`, none of token, hash, password, display or normalized email in the output; E9 no line for expired, invalid, 400 | e2e |
| all | `test/openapi.e2e-spec.ts` | `confirmPasswordReset` operation (204, 400, 422 `ApiError`, no 401 / 429 / `X-Client-Ip`); `ConfirmPasswordResetRequestDto` required fields and length limits. The existing drift test must pass after `openapi:generate` | e2e |

Deviations from the plan matrix, with reasons:

- U7 asserts the log starts `uow.begin, find` and contains none of the later calls, not the exact
  `uow.begin, find, uow.commit`: `PassThroughUnitOfWork` records no commit when the callback throws,
  and the plan does not fix whether the refusal is thrown inside or after the pre-check transaction.
- The "DTO non-object body" case (plan AC-5 unit row) is not repeated in the DTO spec: the validation
  pipe refuses a non-object before any DTO is consulted (`validation-pipe.spec.ts` already pins it),
  so it would pass before IMPLEMENTATION. It stays in e2e E6 (`[]` body), where the route is missing.
- E6 uses the first `reject` vector of each set; the unit spec iterates all of them (no copied cases).
- The e2e GET test also asserts the token still works afterwards, so it fails until the route exists.
- Extra e2e/integration cases beyond the matrix: Verified/Unverified in e2e, +1 ms acceptance, second use, empty and 1025-char token.

## Stubs

Declarations only, so the tests compile and fail on missing behavior (IMPLEMENTATION fills or replaces them):

- `id/domain/errors.ts`: `PasswordResetLinkExpiredError`, `PasswordResetLinkInvalidError` (complete, plan #2).
- `id/domain/password-reset.ts`: `PasswordResetTokenState` alias and `passwordResetOutcome` (throws `not implemented`, plan #1).
- `id/application/password-reset-token-repository.ts`: `StoredPasswordResetToken`, abstract `find`, `findForUpdate`, `consume` (complete, plan #3).
- `id/application/account-repository.ts`: `ResetPassword`, abstract `resetPassword` (complete, plan #4).
- `id/application/attempt-throttle.ts`: `clearCounter` (rejects `not implemented`, plan #5).
- `id/application/confirm-password-reset.ts`: `ConfirmPasswordReset` with the planned constructor; `execute` rejects `not implemented` (plan #6).
- `id/infrastructure/prisma-password-reset-token-repository.ts`: `find`, `findForUpdate`, `consume` reject `not implemented` (plan #7).
- `id/infrastructure/prisma-account-repository.ts`: `resetPassword` rejects `not implemented` (plan #8).
- `id/presentation/confirm-password-reset.request.dto.ts`: `ConfirmPasswordResetRequestDto` with the three fields and no validators (plan #9). Until validators exist the pipe answers `validation_failed` without `fieldErrors`.

Not stubbed on purpose: the controller route and its 6th constructor parameter, and the `ConfirmPasswordReset` provider in `identity.module.ts` (a 6th parameter without a provider would stop the app from booting and break every existing e2e). The controller spec casts the call (`confirmPasswordReset`) and passes a 6th stub argument that the current constructor ignores.

Test support changed (plan #13, #14): `test/support/identity-fakes.ts` (`FakePasswordResetTokenRepository` gains `find`, `findForUpdate`, `consume` with separate `found` / `stored` answers; `FakeAccountRepository.resetPassword` with `resetEmail`), `test/support/identity-test-module.ts` (lazy `confirmPasswordReset` getter).

Shared vectors: no new set. The DTO spec imports `passwordVectors`, `passwordConfirmationVectors`, `passwordConfirmationPassword` from `@archipelago/shared/validation-vectors`; the e2e imports the same (built with `pnpm --filter @archipelago/shared build`).

## Red run

Environment: `pnpm db:up` running (PostgreSQL), `@archipelago/shared` built. Baseline before this stage: all existing tests pass.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 1 | 65 failed, 898 passed (5 files failed) |
| `pnpm --filter @archipelago/api test:int` | 1 | 23 failed, 193 passed (3 files failed) |
| `pnpm --filter @archipelago/api test:e2e` (after `test:int`) | 1 | 19 failed, 240 passed (2 files failed) |

Every failure is a new test; all pre-existing tests still pass. Reasons:

- `domain/password-reset.spec.ts`: `passwordResetOutcome` throws `not implemented`.
- `application/confirm-password-reset.spec.ts`: `ConfirmPasswordReset.execute` rejects `not implemented`.
- `application/attempt-throttle.spec.ts`: `clearCounter` rejects `not implemented`.
- `presentation/confirm-password-reset.request.dto.spec.ts`: no validators, so no `fieldErrors` / accepted DTO (`validation_failed` without `fieldErrors`).
- `presentation/auth.controller.spec.ts`: `controller.confirmPasswordReset is not a function`.
- `application/confirm-password-reset.int-spec.ts`: `Nest could not find ConfirmPasswordReset element` (provider missing).
- `infrastructure/prisma-password-reset-token-repository.int-spec.ts` (6) and `prisma-account-repository.int-spec.ts`: adapters reject `not implemented`. The `findForUpdate` blocking test fails with "must block on the row lock" because the stub rejects before taking any lock.
- `test/auth-password-reset-confirm.e2e-spec.ts`: route missing, `404` where `204` / `422` / `400` is expected.
- `test/openapi.e2e-spec.ts`: no `confirmPasswordReset` operation or `ConfirmPasswordResetRequestDto` schema; the drift test still passes.

### Re-entry run (v2)

Environment: `pnpm db:up` running, implementation from implementation.md v1 in place.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test:int` (run 1) | 1 | 215 passed, 1 failed: `src/infrastructure/outbox/outbox-delivery.int-spec.ts` › `enqueued with locale %j is stored and sent as %s (AC-6)` (not part of this story; the fixed test passed) |
| `pnpm exec vitest run --config ./vitest.config.integration.ts` in `apps/api` (runs 2, 3, 4) | 0 | 216 passed (216), three consecutive runs |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |

The outbox locale failure did not reproduce in three reruns; it looks like an intermittent failure in an existing test outside this story's scope, recorded here for REVIEW.

Mutation check (throwaway, reverted): `FOR UPDATE` removed from `PrismaPasswordResetTokenRepository.findForUpdate`, then the repository int-spec run alone: `1 failed | 7 passed (8)`, the fixed test fails in 73 ms with `AssertionError: findForUpdate must block on the row lock: expected false to be true`, not a timeout. The adapter was restored from a backup and `cmp` confirms it is byte-identical to the implementation.

## Green on entry

| Test | Reason |
| ---- | ------ |
| `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts` › `findForUpdate blocks a second transaction until the first commits (AC-6)` | The behavior already exists (`SELECT … FOR UPDATE` in the adapter, implementation.md v1). The v1 test could not pass due to its own deadlock; the fixed test passes and is proven to fail without the row lock (mutation check above). |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/identity/domain/password-reset.spec.ts` | `daf8c7f60fe9d05c23480333608f53203e2aee58555814231c383d61e369b024` |
| `apps/api/src/modules/identity/application/confirm-password-reset.spec.ts` | `1bc40ea8efd6a42fed1b1867b90d47471b18ba3c244deeaa9e3dd427f7304c9d` |
| `apps/api/src/modules/identity/application/confirm-password-reset.int-spec.ts` | `b362971f2ab7fbc120a476f423c0678e5bdd12312c132d2cc47e96a34cd72c14` |
| `apps/api/src/modules/identity/application/attempt-throttle.spec.ts` | `f5ad5ba9a6c4ecfbd9e2cabb96c6ac26bb296c07c6e90921fc455b667b6c174c` |
| `apps/api/src/modules/identity/presentation/confirm-password-reset.request.dto.spec.ts` | `d03d52b0595c422d5eeccfee758083d19740c6ce46bed1be0023353917050c92` |
| `apps/api/src/modules/identity/presentation/auth.controller.spec.ts` | `28c88502ec361cecc7959a4c8f8db2745e0b14c234211815fd78a622d8f3f96e` |
| `apps/api/src/modules/identity/infrastructure/prisma-password-reset-token-repository.int-spec.ts` | `4bbe6d6f1c09f5491574541cf42bba01bbf90ccb3a7a0d122c3d336eed706de2` |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` | `21cdbfebaad01feab2743e54add7d3b5b75664c94d21509c0942f9f711af2d9f` |
| `apps/api/test/auth-password-reset-confirm.e2e-spec.ts` | `81d7296be3610a6ccf6ecf02b5fe57a3195630fd452d3a3190c7a59224945cd4` |
| `apps/api/test/openapi.e2e-spec.ts` | `7b362e5b0e4acfd3e6099f9bf5f462db1cbf7a7852b45b02bdb9d0529f4c0c6f` |
| `apps/api/test/support/identity-fakes.ts` | `192b5f36fdf53ae81b4d211b416a07d8fb41f6d9d9710ef8c7e079420dd0351b` |
| `apps/api/test/support/identity-test-module.ts` | `3d6f3acc31615f517ddb60e16f5c76f53dc15b83da0ac266089c35748b75eb8a` |
