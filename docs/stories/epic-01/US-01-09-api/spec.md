---
artifact_type: specification
story: US-01-09-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-23T12:17:52Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Request a password reset

## Summary

An unauthenticated `POST /api/v1/auth/password-reset` takes an email. It always answers `204`,
whether or not an account exists. For an existing account it enqueues one outbox event, and the
handler then issues a one-time 30-minute reset token and emails the link. A 60 s cooldown and the
`password_reset` throttle refuse visibly with `429` + `Retry-After`. Both are keyed on the HMAC of
the normalized email, so known and unknown emails are refused alike (D-01-33).

## Acceptance criteria

- **AC-1** Given a well-formed email that belongs to a Verified account, an Unverified account or
  no account, when it is submitted outside any cooldown or throttle wait, then the answer is
  `204` with an empty body and the same headers in all three cases. Nothing in the response
  reveals whether the account exists. _(RESET-AC-01, RESET-01, FR-006, BR-005, D-01-33, A1)_
- **AC-2** Given an accepted request, then the request's transaction enqueues exactly one
  `identity.password_reset_requested` event `{ ids: { userId }, locale }` if
  `normalizeEmail(email)` matches an account, and no event otherwise. The event never holds a
  token, link, address or body. `locale` is the request's `locale` (`en` | `uk`), and anything
  else, including no value, becomes `en`. _(RESET-AC-02, D-01-04, D-01-12, D-01-15)_
- **AC-3** Given a `password_reset_requested` event for an existing user, when it is dispatched,
  then one transaction stores a new token: 32 random bytes in base64url, stored only as its
  SHA-256 hex digest, with `expires_at = Clock.now() + 1800 s`, so the token is valid strictly
  before that instant. After commit, an email in the event's locale goes to the account's stored
  `email` with the link `<WEB_BASE_URL>/<locale>/reset-password?token=<token>`, and the handler
  logs `password reset email sent` with `{ userId }`. For an unknown or missing `userId`, nothing
  is stored or sent, and it logs `password reset email skipped`. A send error propagates, so the
  outbox retries with a new token. No log line from the request or the dispatch contains the
  email address, token or link. _(RESET-AC-02, RESET-02, BR-004, D-01-12, D-01-29, NFR-004,
  C3, ADR-007)_
- **AC-4** Given a user with earlier reset tokens that are still unused and not invalidated, when
  a new token is issued at dispatch, then the same transaction sets `invalidated_at = now` on
  every one of those tokens. Consumed or already-invalidated tokens are left unchanged. _(RESET-AC-03,
  BR-004, D-01-12, C3)_
- **AC-5** Given an accepted request for a normalized email, when another request for the same
  normalized email arrives less than 60 000 ms later, from any client and in any letter case or
  with surrounding spaces, then the answer is `429 rate_limited` with
  `Retry-After = ceil(remaining seconds)`, at least 1. The same holds for an unknown email.
  Nothing is enqueued and no counter changes. A request exactly 60 000 ms later is accepted.
  _(RESET-AC-04, RESET-02, BR-004, BR-005, D-01-33)_
- **AC-6** Given the `password_reset` policy with its defaults (`account` = normalized email,
  5 free; `client` = `clientKeyFrom(X-Client-Ip)`, 20 free; wait 900 s doubling to 3600 s;
  counter expiry 3600 s; every accepted request counts once per scope and is never cleared), when
  a request arrives while either scope waits, then the answer is `429 rate_limited` with
  `Retry-After` equal to the larger of the throttle wait and the remaining cooldown. Nothing is
  enqueued and no counter changes. The behavior is identical for known and unknown emails. The
  `waitSeconds` / `decide` sequence per scope works as follows:
  - Requests 1–6 within the counter life are accepted.
  - The 6th accepted request starts a 900 s wait, so a 7th during it is refused.
  - The next accepted requests start waits of 1800 s, then 3600 s (the cap).
  - When two requests for one email arrive at the same time, exactly one gets `204` and one
    event, and the other gets `429`. _(RESET-AC-04, NFR-008, BR-005, D-01-16, D-01-33, C1)_
- **AC-7** Given a body whose `email` is rejected by the `emailVectors` set
  (`@archipelago/shared/validation-vectors`, US-01-03-api), or is missing or not a string, or a
  body with any extra property, then the answer is `400 validation_failed` with `fieldErrors`.
  No throttle or cooldown is touched and nothing is enqueued. Every `emailVectors.accept` value
  passes DTO validation. This is tested at DTO-spec level, like `register.request.dto.spec.ts`,
  not as consecutive HTTP calls, because several accept vectors normalize to the same cooldown key.
  _(ADR-004, D-01-11, ADR-008)_

## Out of scope

- Consuming the token, updating the password, revoking sessions, and verifying the email on reset
  (US-01-10-api).
- The Forgot Password and Check Your Inbox pages, the BFF route and forwarding `X-Client-Ip`
  (US-01-09-web).
- A Google-only account's first password (US-01-17-api, GOOG-AC-12). Here every existing account
  is treated alike.
- Timing equalization between known and unknown emails (C2).
- New shared vector sets. This story owns none and iterates `emailVectors`.

## Design — api

### Endpoints

| Method | Path                          | Auth           | Success      | operationId            |
| ------ | ----------------------------- | -------------- | ------------ | ---------------------- |
| `POST` | `/api/v1/auth/password-reset` | none (public)  | `204`, empty | `requestPasswordReset` |

- On `AuthController` (`identity/presentation/auth.controller.ts`), `@HttpCode(204)`.
- `X-Client-Ip` is an optional header, read with `@Headers('x-client-ip')` and passed through
  `clientKeyFrom` (D-01-16, api-patterns §9). `@ApiHeader` and `@ApiTooManyRequestsResponse`
  (with the `Retry-After` header schema) are copied from `signInWithPassword`.
- The completion endpoint of US-01-10-api can sit under the same prefix
  (`/auth/password-reset/…`). This story does not fix that path.
- Contract first (AGENTS.md §3.11): run `pnpm --filter @archipelago/api openapi:generate` and
  commit `packages/api-client/openapi.json` with the regenerated `src/generated`. The drift test is
  `test/openapi.e2e-spec.ts` (api-patterns §7).

### Request DTO — `RequestPasswordResetDto` (`identity/presentation/request-password-reset.request.dto.ts`)

| Field    | Type                | Rules                                                                                                                                                                                                                                                                    |
| -------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `email`  | string, required    | Same decorators and order as `RegisterRequestDto.email`: `@Transform(trim)`, `@IsString()`, `@IsEmailAddress()` (WHATWG pattern, ASCII only), `@MaxUtf16Length(254)` (UTF-16 units, after trim). `@ApiProperty({ maxLength: 254, pattern })` with the same pattern string. |
| `locale` | unknown, optional   | `@Allow()`. `@ApiPropertyOptional({ type: String, enum: ['en','uk'] })`. Anything else becomes `en` through the outbox's locale rule (api-patterns §5), as `RequestVerificationEmailDto` does.                                                                         |

- Inside `identity`, `IsEmailAddress` is imported from `presentation/account-field.validators.ts`.
- Unicode follows D-01-11. Non-ASCII addresses are rejected, the length is counted in
  `string.length`, and the address is not Unicode-normalized. The lookup and throttle key both
  use `normalizeEmail` (trim + `toLowerCase()`, D-01-15).
- The global `ValidationPipe` rejects extra properties (`forbidNonWhitelisted`) and non-object
  bodies (api-patterns §7).

### Response

`204` with an empty body. There is no response DTO.

### Errors (ADR-008, `ApiError = { code, fieldErrors? }`)

| Status | `code`              | When                                                                                       | Headers                |
| ------ | ------------------- | ------------------------------------------------------------------------------------------ | ---------------------- |
| `400`  | `validation_failed` | DTO rejected (AC-7); `fieldErrors.email` e.g. `is_email`, `max_length`, `is_string`         | —                      |
| `429`  | `rate_limited`      | Cooldown (AC-5) or throttle wait (AC-6); identical for known and unknown emails             | `Retry-After: <int ≥ 1>` |
| `500`  | `internal_error`    | Unexpected error (filter default)                                                          | —                      |

No other business error exists. No answer depends on whether the account exists (BR-005).

### Authorization

The route is public, with no `SessionGuard`. The only gate is the cooldown and the throttle. The
endpoint never returns account data.

### Domain rules (module `identity`)

| Rule                                                                                                   | Where                                                                                     | Source                    |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------- |
| Cooldown: refuse if the last accepted request for the same normalized email was less than 60 000 ms ago  | pure `passwordResetCooldown(counter, now)` in `domain/password-reset.ts`, reusing `resendCooldown` (`domain/verification-resend.ts`, the BR-004 60 s rule) | BR-004, D-01-33           |
| Reset token TTL 1800 s; valid strictly before `expires_at`                                             | `RESET_TOKEN_TTL_SECONDS`, `resetTokenExpiresAt(now)` in `domain/password-reset.ts`         | BR-004, RESET-02          |
| A new reset token invalidates the user's unused ones                                                   | `PasswordResetTokenRepository.issue` (one transaction)                                    | BR-004, RESET-AC-03       |
| Every existing account is eligible (Verified, Unverified, no password)                                 | handler has no eligibility filter except "user exists"                                     | D-01-33                   |

#### Cooldown storage: the `password_reset` account counter, with no new table

The cooldown is read from the `password_reset` throttle's `account` counter row
(`app.throttle_counters`, key = HMAC of `normalizeEmail(email)`, api-patterns §9). This row
satisfies the clarification's "cooldown storage" item (Spec checklist) without a migration, for
these reasons:

- It exists for unknown emails too, and it is keyed on the HMAC, never on the user row (D-01-33).
- The policy counts every accepted request and is never cleared (C1). So on a row with
  `failureCount > 0`, `lastFailureAt` is exactly the time of the last accepted request for that
  email.
- `lockOrCreate` already creates and locks the row safely under a race
  (`INSERT … ON CONFLICT DO UPDATE … RETURNING`). The existing `deleteExpired` cleans it up, and
  `cleanIdentity()` already clears it in tests.

`passwordResetCooldown(counter, now)` returns
`resendCooldown(counter.failureCount > 0 ? counter.lastFailureAt : null, now)`. A freshly created
row (`failureCount 0`, `lastFailureAt = now`) therefore admits the request.

This relies on two guards:

- `RESET_COUNTER_EXPIRY_SECONDS` must be at least 60, or startup fails. Otherwise cleanup could
  delete the row before the cooldown ends.
- `AttemptThrottle` gets one method so the use case can read the account counter under its lock
  before reserving: `lockCounter(policy, scope, key, now, tx): Promise<CounterState>`. It is
  `lockOrCreate` with a fresh counter. Locking the same row again inside `reserveInTransaction`
  is a no-op in the same transaction. The lock order stays `account` → `client`.
  `lockCounter` is only a read-under-lock accessor on the existing counters. It adds no new
  storage, curve or policy mechanism, so it stays within api-patterns §9 ("a new use case adds a
  policy, not a new mechanism"). It requires the policy to declare the requested scope, which
  `scopePolicy` already enforces.

#### Use case `RequestPasswordReset` (`identity/application/request-password-reset.ts`)

Command: `{ email: string, clientKey: string, locale: unknown }`. It runs in one Unit of Work:

1. Compute `key = normalizeEmail(email)` and `now = clock.now()`.
2. `throttle.lockCounter(policy, 'account', key, now, tx)` locks the account row, then compute
   `cooldown = passwordResetCooldown(counter, now)`.
3. `throttle.reserveInTransaction(policy, { account: key, client: clientKey }, now, tx)`. On a
   `ThrottledError`, rethrow it with
   `retryAfterSeconds = max(throttle wait, cooldown wait)`, as `RequestVerificationEmail` does.
4. If the cooldown refuses, throw `PasswordResetCooldownError(retryAfterSeconds)`. This is a new
   class in `domain/errors.ts` with `code = 'rate_limited'`. The rollback discards the
   reservation.
5. `accounts.findCredentials(key, tx)` reuses the existing lookup and needs only `userId`. The
   adapter does not filter on `password_hash`, so password-less accounts are found too (D-01-33).
   No new port method is added. If an account is found, `outbox.enqueue({ type: PASSWORD_RESET_REQUESTED_EVENT, ids: { userId },
   locale }, tx)`.

After commit, run `throttle.deleteExpired(policy.name, now)` as best-effort cleanup (api-patterns
§9). The use case returns nothing, and the controller sees the same result for known and unknown
emails.

Concurrency (AC-6): two requests for one email serialize on the account counter row lock. The
second one sees `failureCount ≥ 1` with `lastFailureAt` set by the first, so the cooldown refuses
it.

#### Outbox handler `PasswordResetRequestedHandler` + use case `IssuePasswordResetEmail`

- `PASSWORD_RESET_REQUESTED_EVENT = 'identity.password_reset_requested'`.
- The handler follows `VerificationEmailRequestedHandler`. A missing `ids.userId` counts as an
  unknown user. It logs `password reset email ${outcome}` with `{ userId }` (api-patterns §5).
- `IssuePasswordResetEmail.execute({ userId, locale }) → 'sent' | 'skipped'`:
  1. Inside the Unit of Work: `accounts.findAccount(userId, tx)` (`null` → `skipped`); then
     `tokens.generate()` with the existing `EmailVerificationTokenGenerator` (32 bytes base64url +
     SHA-256 hex, api-patterns §1; not renamed in this story); then
     `resets.issue({ userId, tokenHash, expiresAt: resetTokenExpiresAt(now), now }, tx)`.
  2. After commit, `sender.send({ to: account.email, ...passwordResetEmail(locale, link) })` with
     `link = passwordResetLink(webBaseUrl, locale, token)`, built as
     `new URL('/<locale>/reset-password', webBaseUrl)` + `searchParams.set('token', …)`
     (api-patterns §2, D-01-29, D-01-13). A send error propagates unchanged.
- The email module stays transport-only. Copy and link live in
  `identity/application/password-reset-email.ts`, and only the link is HTML-escaped where it enters
  the markup (same structure as `verification-email.ts`).

Email copy:

| Key         | `en`                                                                                                                                       | `uk`                                                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `subject`   | Reset your password                                                                                                                        | Скидання пароля                                                                                                                                       |
| `intro`     | Open the link below to set a new password for your Archipelago account.                                                                    | Перейдіть за посиланням нижче, щоб установити новий пароль для свого облікового запису Archipelago.                                                    |
| `htmlIntro` | Select the button below to set a new password for your Archipelago account.                                                                | Натисніть кнопку нижче, щоб установити новий пароль для свого облікового запису Archipelago.                                                           |
| `button`    | Reset password                                                                                                                             | Скинути пароль                                                                                                                                        |
| `expiry`    | This link expires in 30 minutes and can be used only once. If it has expired, request a new one from the sign-in page.                     | Посилання дійсне 30 хвилин, і ним можна скористатися лише один раз. Якщо термін дії минув, запросіть нове посилання на сторінці входу.                 |
| `fallback`  | If the button does not work, copy this link into your browser:                                                                             | Якщо кнопка не працює, скопіюйте це посилання в адресний рядок браузера:                                                                              |
| `security`  | If you did not ask to reset your password, ignore this email and your password will not change. Do not forward this link: anyone who has it can set a new password for your account. | Якщо ви не просили скинути пароль, просто проігноруйте цей лист — ваш пароль не зміниться. Не пересилайте це посилання: будь-хто, у кого воно є, зможе встановити новий пароль для вашого облікового запису. |

### Configuration

New `password_reset` policy (C1). `PASSWORD_RESET_POLICY_NAME = 'password_reset'` goes in
`domain/throttle-policy.ts`. The `passwordResetThrottle` field of `IdentityConfig`
(`account` required) is parsed with `throttleWaits(env, 'RESET', { base: 900, max: 3600,
expiry: 3600 })`.

| Variable                       | Default | Check                                                |
| ------------------------------ | ------- | ---------------------------------------------------- |
| `RESET_ACCOUNT_FREE_FAILURES`  | 5       | positive integer                                     |
| `RESET_CLIENT_FREE_FAILURES`   | 20      | positive integer                                     |
| `RESET_BASE_WAIT_SECONDS`      | 900     | positive, ≤ max                                      |
| `RESET_MAX_WAIT_SECONDS`       | 3600    | positive, ≤ expiry                                   |
| `RESET_COUNTER_EXPIRY_SECONDS` | 3600    | positive, **≥ 60** (cooldown storage), else startup fails with a message that names the variable and no value |

All five go into `IDENTITY_ENV` (`identity.module.ts`) and `apps/api/.env.example`.

### Persistence (`app` schema, owner `identity`)

New model `PasswordResetToken` mirrors `EmailVerificationToken` (ADR-005, ADR-006, api-patterns
§6):

```prisma
/// One-time password-reset token (BR-004, RESET-02). Only the SHA-256 hex digest is stored.
model PasswordResetToken {
  id            String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  userId        String    @map("user_id") @db.Uuid
  tokenHash     String    @unique @map("token_hash") @db.Char(64)
  expiresAt     DateTime  @map("expires_at") @db.Timestamptz(3)
  consumedAt    DateTime? @map("consumed_at") @db.Timestamptz(3)
  invalidatedAt DateTime? @map("invalidated_at") @db.Timestamptz(3)
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  user          User      @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([userId])
  @@map("password_reset_tokens")
}
```

- `User` gains the back-relation `passwordResetTokens PasswordResetToken[]`.
- The migration `<timestamp>_add_identity_password_reset_tokens` only creates the table. It has no
  backfill and is not destructive.
- `consumed_at` stays unused here. US-01-10-api consumes it with the §1 pattern.
- `expires_at` always comes from `Clock`, never from a database default (ADR-006).
- Port `PasswordResetTokenRepository` (`application/`): `issue(token, tx)` runs `updateMany`
  (unused, not invalidated → `invalidated_at = now`), then `create`. The adapter is
  `PrismaPasswordResetTokenRepository` (`infrastructure/`).
- Cooldown storage needs no migration (see Domain rules).

### Side effects

- Exactly one outbox event per accepted request for an existing account, written in the
  request's transaction (AGENTS.md §3.10, api-patterns §5).
- The token is issued and the email sent only at dispatch (D-01-12, C3). Delivery is
  at-least-once, so a retry sends a new link, and the new token invalidates the previous one.
- Logs (ADR-007, NFR-004):
  - A throttle refusal writes one `warn` line, `password reset throttled`, with only `scope`,
    `failureCount` and `retryAfterSeconds`. It carries no `userId` and no email.
  - A cooldown refusal and an accepted request write nothing.
  - The handler writes `password reset email sent|skipped` with `{ userId }`.
  - No line anywhere contains the email address, token, token hash or link.

### Tests and fixtures (for planning)

- `test/support/identity-fixtures.ts` `cleanIdentity()` also deletes `app.password_reset_tokens`
  of tracked users, plus outbox events of type `identity.password_reset_requested`
  (api-patterns §3). The token delete runs before the users delete because of the `RESTRICT` FK.
- AC-7 iterates `emailVectors`. Build `@archipelago/shared` first (api-patterns §3).
- AC-6 concurrency is proven in an int test: two parallel `execute` calls for one email produce
  exactly one event and one `PasswordResetCooldownError`.
- The AC-3 log check captures logs with `JsonLogger` (api-patterns §3) and asserts that the email,
  token and link are absent.

### Shared vectors

None owned here. The `email` rule is US-01-03-api's `emailVectors` (ADR-004). US-01-09-web imports
the same set.

## Open points

1. **Pattern to promote at HUMAN_ACCEPTANCE (api-patterns §9):** a success-counting policy's
   `account` counter doubles as the 60 s cooldown when no user row may carry it
   (`AttemptThrottle.lockCounter`, expiry ≥ 60 s). Also add the new log message to the
   allowlist notes if a reviewer asks for it.
2. **Email copy** (en/uk above) is new user-facing text. Confirm it at HUMAN_SPEC_APPROVAL. Wording
   changes do not affect any AC.
3. **Reset page path** `/<locale>/reset-password` follows D-01-13. US-01-10-web confirms it, and if
   it changes, only `passwordResetLink` changes.
