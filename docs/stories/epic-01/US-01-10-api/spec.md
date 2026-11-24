---
artifact_type: specification
story: US-01-10-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-23T15:12:30Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f1671dd2dd8e }
---

# US-01-10-api — Reset the password

## Summary

A public endpoint takes a reset token from the emailed link, a new password and its confirmation.
On success it consumes the token, stores the new Argon2id hash, revokes every session and refresh
credential of the account, verifies an Unverified email and clears the Login throttle for that
email, all in one transaction, and issues no session. An expired, unknown, used or superseded token
changes nothing.

## Acceptance criteria

Story → spec: story AC-1 → AC-1; story AC-2 → AC-2 (revocation) + AC-3 (D-01-34 effects); story
AC-3 → AC-4; story AC-4 → AC-5; story AC-5 → AC-6; AC-7 from the clarification checklist (logs).

- **AC-1** Given a valid token (unused, not superseded, `now < expiresAt`) and a BR-002-compliant
  `password` with an identical `passwordConfirmation`, when `POST /api/v1/auth/password-reset/confirm`
  is called, then the answer is `204` with an empty body, the token row has `consumedAt = now`, and
  `users.password_hash` holds a new Argon2id hash that verifies the new password; when the new
  password equals the current one it is still accepted. If any later step of the transaction
  fails, the token stays unconsumed and the old hash stays. _(RESET-AC-05, RESET-AC-06,
  RESET-AC-07, RESET-03, RESET-04)_
- **AC-2** Given AC-1 succeeded, then in that same transaction `users.session_generation` is
  incremented and every open `auth_sessions` row of the user gets `revokedAt = now`, so an access
  token and a refresh token issued before are refused (`401 session_invalid`); no `auth_sessions`
  row is created and the response carries no credential. _(RESET-AC-08, RESET-AC-09, SES-AC-12,
  BR-003, ADR-010)_
- **AC-3** Given AC-1 succeeded for an Unverified account, then `email_verified_at = now`; for a
  Verified account the existing value is unchanged. The `sign_in` throttle `account` counter of the
  account's normalized email is deleted; the `sign_in` `client` counters and every other policy's
  counters are unchanged. _(D-01-34, RESET-03, NFR-008)_
- **AC-4** Given an unused, not superseded token with `now >= expiresAt` (30 min after issue), then
  `422 password_reset_link_expired`; given an unknown, consumed or superseded (`invalidatedAt` set)
  token, whatever its expiry, then `422 password_reset_link_invalid`. In every case no row changes
  (token, user, sessions, counters) and no password hash is computed. _(RESET-AC-02, RESET-AC-10,
  BR-004, D-01-30 by analogy, A1)_
- **AC-5** Given a `password` that breaks BR-002 / D-01-11 (each `passwordVectors.reject` value)
  or a `passwordConfirmation` that is not exactly equal (each `passwordConfirmationVectors.reject`
  value), then `400 validation_failed` with the field's code, and nothing changes; the same token
  then still succeeds with a compliant password. Each `accept` value passes validation. _(RESET-AC-05,
  BR-002, D-01-11, ADR-004)_
- **AC-6** Given two concurrent confirmations with the same valid token, then exactly one answers
  `204` and the other `422 password_reset_link_invalid`; the stored hash is the winner's and
  `session_generation` rose by exactly 1. _(RESET-AC-07, NFR-003)_
- **AC-7** Given any request to this endpoint, then neither the token, its hash, the password, nor
  the email appears in the logs; a success writes one `log` line with `{ userId }` only.
  _(NFR-004, ADR-007, epic §7.3, §7.8)_

## Out of scope

- The Reset Password page, its states and redirect to Login (US-01-10-web).
- A "your password was changed" email (no requirement names one; clarification Out of scope).
- A throttle or `429` on this endpoint (C1).
- Unused email-verification tokens: left as they are (clarification Q1).
- Other reset tokens of the user: not invalidated here; superseded ones are already invalidated at
  issue (US-01-09-api), and a token older than the consumed one is necessarily invalidated.
- Google-only specifics (US-01-17-api, GOOG-AC-12). An account with `password_hash IS NULL` simply
  gets its first hash here (RESET-05); its test belongs to US-01-17-api.
- Schema changes: none needed.

## Design — api

### Endpoints

| Method | Path                                   | Auth   | Success | operationId            |
| ------ | -------------------------------------- | ------ | ------- | ---------------------- |
| POST   | `/api/v1/auth/password-reset/confirm`  | public | `204`   | `confirmPasswordReset` |

- Added to the existing `AuthController` (`modules/identity/presentation/auth.controller.ts`),
  next to `requestPasswordReset` (`POST /auth/password-reset`).
- No `X-Client-Ip` header (no throttle, C1). Swagger: `@ApiNoContentResponse`,
  `@ApiBadRequestResponse({ type: ApiErrorBody })`,
  `@ApiUnprocessableEntityResponse({ type: ApiErrorBody, description })` naming both codes.
- Contract first (AGENTS.md §3.11): `openapi:generate` updates `packages/api-client/openapi.json`
  and `src/generated`; `test/openapi.e2e-spec.ts` guards drift.

### Request DTO — `ConfirmPasswordResetRequestDto`

File `modules/identity/presentation/confirm-password-reset.request.dto.ts`. Validators come from
`presentation/account-field.validators.ts` (inside `identity`, not via `contracts/`) and
`common/utf16-length.ts`.

| Field                  | Type   | Rules (in order)                                                                                         | `fieldErrors` codes                                         | Notes                                          |
| ---------------------- | ------ | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| `token`                | string | `@IsString`, `@IsNotEmpty`, `@MaxUtf16Length(1024)`                                                      | `is_string`, `is_not_empty`, `max_length`                   | Never trimmed; same as `VerifyEmailRequestDto` |
| `password`             | string | `@IsString`, `@MinUtf16Length(8)`, `@MaxUtf16Length(128)`, `@MeetsPasswordPolicy`                        | `is_string`, `min_length`, `max_length`, `password_policy`  | Never trimmed or normalized (ADR-009, D-01-11) |
| `passwordConfirmation` | string | `@IsString`, `@MatchesPassword` (exact `===` with raw `password`)                                        | `is_string`, `matches_password`                             | Same as `RegisterRequestDto`                   |

- Swagger: `token` `maxLength: 1024`; `password` `minLength: 8, maxLength: 128`;
  `passwordConfirmation` description "Must equal `password` exactly."
- Unknown properties → `400 validation_failed` (`forbidNonWhitelisted`, api-patterns §7); a body
  that is not a JSON object → `400 validation_failed` without `fieldErrors`.
- Validation runs before the use case, so a `400` never reads the token (AC-5).

### Response DTO

None: `204 No Content`, empty body. No token, session or account data (RESET-AC-09).

### Errors (ADR-008 `ApiError`)

| Status | `code`                        | When                                                                     |
| ------ | ----------------------------- | ------------------------------------------------------------------------ |
| 400    | `validation_failed`           | DTO validation fails (with `fieldErrors`) or the body is not an object   |
| 422    | `password_reset_link_expired` | Token row exists, `consumedAt` and `invalidatedAt` null, `now >= expiresAt` |
| 422    | `password_reset_link_invalid` | No row for the hash; or `consumedAt` set; or `invalidatedAt` set (any expiry); or the conditional consume lost a race |
| 500    | `internal_error`              | Anything else (filter, logged once with `describeError`)                 |

`422` follows the verify-email precedent (`verification_link_*`, ADR-008 "business rule refusing
a valid request"). Neither code reveals the account or its email (BR-005 spirit, D-01-30).

New domain errors in `domain/errors.ts`: `PasswordResetLinkExpiredError`
(`code = 'password_reset_link_expired'`), `PasswordResetLinkInvalidError`
(`code = 'password_reset_link_invalid'`); the controller maps both to `ApiErrorException(422, error.code)`.

### Authorization

Public: possession of the token is the authorization. The account is the token row's `userId`;
the request names no user. An outsider with a wrong token gets `422 password_reset_link_invalid`,
identical for every non-matching token.

### Domain rules (module `identity`)

| Rule                                                                                       | Source                    | Where                                                                |
| ------------------------------------------------------------------------------------------ | ------------------------- | -------------------------------------------------------------------- |
| Outcome `valid \| expired \| invalid`: invalid if no row, consumed or invalidated; else valid iff `now < expiresAt` (exclusive) | BR-004, RESET-02, D-01-30 | `domain/password-reset.ts` `passwordResetOutcome(row, now)`; same semantics as `verificationOutcome` (see Open points) |
| Password policy and exact confirmation                                                     | BR-002, D-01-11           | DTO (existing validators / `domain/password-policy.ts`)              |
| Reusing the current password is allowed: no comparison with the old hash                   | RESET-04, RESET-AC-06     | use case                                                             |
| Success revokes all sessions: bump `session_generation`, revoke open sessions, same tx     | BR-003, RESET-03, ADR-010 | use case + repositories                                              |
| Success verifies an Unverified email; clears the `sign_in` account counter                 | D-01-34                   | use case + repositories                                              |
| No session issued                                                                          | RESET-03, RESET-AC-09     | use case returns `{ userId }` only                                   |
| Time from `Clock`, never `new Date()`                                                      | ADR-006                   | use case                                                             |

**Use case `ConfirmPasswordReset`** (`application/confirm-password-reset.ts`), input
`{ token, password }`, output `{ userId }`:

1. `now = clock.now()` (once, used for every decision and write); `hash = tokens.hash(token)`
   (existing `EmailVerificationTokenGenerator.hash`, SHA-256 hex, as `IssuePasswordResetEmail` uses).
2. **Pre-check** in a short `UnitOfWork.run`: `resets.find(hash)` (no lock) →
   `passwordResetOutcome`. `expired` → throw `PasswordResetLinkExpiredError`; `invalid` → throw
   `PasswordResetLinkInvalidError`. Purpose: the endpoint has no throttle (C1), so a bad token must
   not cost an Argon2 hash (19 MiB, ADR-009) (AC-4).
3. `passwordHash = await hasher.hash(password)` outside any transaction (ADR-009, api-patterns §1).
4. One `UnitOfWork.run(tx)`, lock order **reset-token row → `users` row → `sign_in` account
   counter**:
   1. `row = resets.findForUpdate(hash, tx)`; decide again with the same `now`; not `valid` →
      throw the matching error (rollback).
   2. `resets.consume(row.id, now, tx)` — conditional `UPDATE … WHERE id = $1 AND consumed_at IS NULL AND invalidated_at IS NULL`; `false` → throw `PasswordResetLinkInvalidError`.
   3. `emailNormalized = accounts.resetPassword({ userId: row.userId, passwordHash, now }, tx)` —
      one statement (below); locks `users`.
   4. `sessions.revokeOpen(row.userId, now, tx)` (existing).
   5. `throttle.clearCounter(signInPolicy, 'account', emailNormalized, tx)` — deletes that
      counter row if present.
   6. Return `{ userId: row.userId }`.
5. Controller logs `password reset completed` with `{ userId }` (AC-7).

Concurrency (AC-6): the second request blocks on the token row lock, then sees `consumedAt` set →
`invalid`. A sign-in racing the reset is already safe: its `advanceSessionGeneration` is
conditional on the old `password_hash` (no match after the reset), and a sign-in that commits
first has its session revoked by the reset. Deadlock check: `IssuePasswordResetEmail` touches only
reset-token rows (its `findAccount` takes no lock) and sign-in locks `users` → counters, so no
flow takes these locks in the opposite order.

### Ports and adapters (new or changed)

| Port (application/)            | Addition                                                                                                                       | Adapter (infrastructure/)                                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PasswordResetTokenRepository` | `find(tokenHash, tx)`, `findForUpdate(tokenHash, tx)` → `StoredPasswordResetToken \| null` (`id`, `userId`, `expiresAt`, `consumedAt`, `invalidatedAt`); `consume(id, now, tx): Promise<boolean>` | `PrismaPasswordResetTokenRepository`: `findForUpdate` is `SELECT … WHERE token_hash = $1 FOR UPDATE`; `consume` is `updateMany` with the conditions above, `count === 1` (mirrors `PrismaEmailVerificationRepository`) |
| `AccountRepository`            | `resetPassword({ userId, passwordHash, now }, tx): Promise<string>` returning `emailNormalized`                               | `PrismaAccountRepository`: `UPDATE app.users SET password_hash = $hash, session_generation = session_generation + 1, email_verified_at = COALESCE(email_verified_at, $now), updated_at = now() WHERE id = $userId RETURNING email_normalized`; unconditional on the old hash (RESET-05) |
| `AttemptThrottle`              | `clearCounter(policy, scope, key, tx)`: `counters.deleteByKey({ policy: policy.name, scope, keyHash: keyHasher.hash(key) }, tx)` | none (existing `deleteByKey`)                                                                                                                                                                       |

Wiring in `identity.module.ts`: provider `ConfirmPasswordReset` injected with `UnitOfWork`,
`Clock`, `PasswordResetTokenRepository`, `AccountRepository`, `SessionRepository`,
`PasswordHasher`, `EmailVerificationTokenGenerator`, `AttemptThrottle` and
`IDENTITY_CONFIG.signInThrottle` (as `SignIn` gets it). No `contracts/` change, no workflow (single
module).

### Persistence

No Prisma model change and no migration. Uses `app.password_reset_tokens` (unique `token_hash`,
`consumed_at`, `invalidated_at`, `expires_at`), `app.users` (`password_hash`,
`session_generation`, `email_verified_at`, `email_normalized`), `app.auth_sessions` (`revoked_at`),
`app.throttle_counters` (unique `(policy, scope, key_hash)`).

### Side effects

None after commit: no outbox event, no email (Out of scope). Log line only (AC-7).

### Shared vectors

No new set. `password` and `passwordConfirmation` mirror the US-01-03-api rules and reuse
`passwordVectors`, `passwordConfirmationVectors` and `passwordConfirmationPassword` from
`@archipelago/shared/validation-vectors` (ADR-004); US-01-10-web imports the same sets. `token` is
not a form field the user types and has no vector set.

## Open points

- `passwordResetOutcome` has the same semantics as `verificationOutcome`. Planning decides whether
  both call one pure function in `identity/domain` (two concrete uses exist, AGENTS.md) or
  `passwordResetOutcome` delegates to `verificationOutcome`; no new module or `common/` code.
- The success log message is a constant; planning confirms the wording.
- Test hints for planning: rollback of AC-1 via a throwing `SessionRepository` override in an int
  test (token unconsumed, old hash kept); AC-2 end to end by calling a protected route with the old
  access token and `POST /auth/refresh` with the old refresh token; unit test that a pre-check
  failure never calls `hasher.hash`.
- e2e for the sign-in counter can seed the `sign_in` account counter by failed sign-ins (with
  `uniqueClientIp()`) and assert the row is gone after the reset, while the client row remains.
