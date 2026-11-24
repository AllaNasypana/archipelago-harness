---
artifact_type: implementation_plan
story: US-01-09-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-23T12:32:50Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Implementation plan

## Approach

The plan copies the two paths US-01-14-api and US-01-06-api already established, inside module
`identity`.

- **Request path.** `RequestPasswordReset` runs one Unit of Work:
  1. `AttemptThrottle.lockCounter` locks the `password_reset` account counter (HMAC of
     `normalizeEmail`), and the pure `passwordResetCooldown` reads it.
  2. `reserveInTransaction` takes both scopes, with `Retry-After = max(throttle wait, cooldown wait)`.
  3. A cooldown refusal throws after the reservation, so the rollback discards it.
  4. If `findCredentials` finds a user, it enqueues `identity.password_reset_requested`.
- **Dispatch path.** `PasswordResetRequestedHandler` → `IssuePasswordResetEmail` mirrors
  `IssueVerificationEmail`. It writes a new `password_reset_tokens` row (invalidating unused ones)
  in one transaction, then mails the link after commit.
- **Why this is simplest.** There is no new throttle mechanism and no cooldown table (spec
  "Cooldown storage", D-01-33). It adds one table, one policy, one public read-under-lock method
  and one endpoint. Everything else reuses existing ports: the token generator, `findCredentials`,
  `findAccount`, `Outbox`, `EmailSender` and `Clock`.

## Changes

Production files are listed in the order the implementor should work, by layer. Rows marked
**TEST_FIRST** are test-support changes the test writer makes. The test files themselves are in
the AC → test matrix. All paths under `src/` are relative to `apps/api/src/modules/identity/`
unless a row gives a full path.

| #   | File (create / modify)                                                                                         | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | AC              |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 1   | `domain/password-reset.ts` (create)                                                                            | `RESET_TOKEN_TTL_SECONDS = 1800`. `resetTokenExpiresAt(now)` returns `now + 1800 s`. `passwordResetCooldown(counter: CounterState, now)` returns `resendCooldown(counter.failureCount > 0 ? counter.lastFailureAt : null, now)`. Pure; imports only `domain/`.                                                                                                                                                                                                                     | AC-3, AC-5      |
| 2   | `domain/errors.ts` (modify)                                                                                    | Add `PasswordResetCooldownError(retryAfterSeconds)` with `code = 'rate_limited'`, shaped like `VerificationEmailCooldownError`.                                                                                                                                                                                                                                                                                                                                            | AC-5            |
| 3   | `domain/throttle-policy.ts` (modify)                                                                           | Add `PASSWORD_RESET_POLICY_NAME = 'password_reset'`.                                                                                                                                                                                                                                                                                                                                                                                                                         | AC-6            |
| 4   | `application/attempt-throttle.ts` (modify)                                                                     | Add `lockCounter(policy, scope, key, now, tx): Promise<CounterState>`. It is `counters.lockOrCreate({ policy: policy.name, scope, keyHash: hash(key) }, freshCounter(scopePolicy(policy, scope), now), tx)` mapped through `stateOf`. It throws for an undeclared scope (existing `scopePolicy`). No other method changes.                                                                                                                                                   | AC-5, AC-6      |
| 5   | `application/password-reset-token-repository.ts` (create)                                                      | Port: `NewPasswordResetToken { userId, tokenHash, expiresAt, now }` and abstract class `PasswordResetTokenRepository.issue(token, tx)`. Its doc comment says it invalidates unused tokens at `now`, then stores the new one. Consumption is US-01-10-api, so this story adds no `findForUpdate` or `consume`.                                                                                                                                                                | AC-3, AC-4      |
| 6   | `application/request-password-reset.ts` (create)                                                               | `PASSWORD_RESET_REQUESTED_EVENT = 'identity.password_reset_requested'`. Use case `RequestPasswordReset(unitOfWork, clock, accounts, throttle, outbox, policy)`, steps 1–5 of spec "Use case": lock the account counter, compute the cooldown, `reserveInTransaction` (on `ThrottledError`, rethrow with `max(wait, cooldownWait)`), throw the cooldown error, then `findCredentials` and enqueue `{ type, ids: { userId }, locale: typeof locale === 'string' ? locale : undefined }`. After commit, `deleteExpired(policy.name, now)`. Returns `void` and logs nothing. | AC-2, AC-5, AC-6 |
| 7   | `application/escape-html.ts` (create)                                                                          | `escapeHtml(value)` moved unchanged from `verification-email.ts`. There are now two real uses (apps/api/AGENTS.md: two concrete uses).                                                                                                                                                                                                                                                                                                                                         | AC-3            |
| 8   | `application/verification-email.ts` (modify)                                                                   | Import `escapeHtml` from #7 and delete the local copy. No output change, and `verification-email.spec.ts` passes unchanged.                                                                                                                                                                                                                                                                                                                                                  | —               |
| 9   | `application/password-reset-email.ts` (create)                                                                 | `passwordResetLink(webBaseUrl, locale, token)` builds `new URL('/<locale>/reset-password', webBaseUrl)` + `searchParams.set('token', token)`. `passwordResetEmail(locale, link) → { subject, text, html }` uses the en/uk copy table of the spec verbatim and has the same text/HTML structure as `verificationEmail`. Only the link is escaped in HTML.                                                                                                                             | AC-3            |
| 10  | `application/issue-password-reset-email.ts` (create)                                                           | `IssuePasswordResetEmail(unitOfWork, clock, accounts, resets, tokens: EmailVerificationTokenGenerator, sender, webBaseUrl).execute({ userId, locale }) → 'sent' \| 'skipped'`. An empty `userId`, or `findAccount` returning `null`, gives `skipped`. Otherwise it calls `generate()`, then `resets.issue({ userId, tokenHash, expiresAt: resetTokenExpiresAt(now), now }, tx)` in one UoW. After commit it calls `sender.send({ to: account.email, ...passwordResetEmail(locale, link) })`, and a send error propagates. Unlike verification, it has no `emailVerifiedAt` filter (D-01-33). | AC-3, AC-4      |
| 11  | `application/password-reset-requested.handler.ts` (create)                                                     | `PasswordResetRequestedHandler extends OutboxHandler`, `type = PASSWORD_RESET_REQUESTED_EVENT`. A missing `ids.userId` becomes `''`. It logs `password reset email ${outcome}` with `{ userId }`, which is one of two constant messages (F5).                                                                                                                                                                                                                             | AC-3            |
| 12  | `apps/api/prisma/schema.prisma` (modify)                                                                       | Add the `PasswordResetToken` model exactly as in spec "Persistence", plus `User.passwordResetTokens PasswordResetToken[]` (schema-only back-relation, api-patterns §6).                                                                                                                                                                                                                                                                                                   | AC-3, AC-4      |
| 13  | `apps/api/prisma/migrations/<timestamp>_add_identity_password_reset_tokens/migration.sql` (create, generated) | CREATE TABLE plus the unique index on `token_hash`, the index on `user_id`, and the FK `ON DELETE RESTRICT`. See Migration.                                                                                                                                                                                                                                                                                                                                                                  | AC-3, AC-4      |
| 14  | Prisma client (regenerate)                                                                                     | `pnpm --filter @archipelago/api prisma:generate`. Never edited.                                                                                                                                                                                                                                                                                                                                                                                                              | —               |
| 15  | `infrastructure/prisma-password-reset-token-repository.ts` (create)                                            | `PrismaPasswordResetTokenRepository.issue`: `passwordResetToken.updateMany({ where: { userId, consumedAt: null, invalidatedAt: null }, data: { invalidatedAt: now } })`, then `create({ data: { userId, tokenHash, expiresAt } })`. Same shape as `PrismaEmailVerificationRepository.issue`.                                                                                                                                                                                       | AC-4            |
| 16  | `infrastructure/identity-config.ts` (modify)                                                                   | `IdentityConfig.passwordResetThrottle: ThrottlePolicy & Required<Pick<ThrottlePolicy,'account'>>`, parsed by `passwordResetThrottle(env)` with `throttleWaits(env, 'RESET', { base: 900, max: 3600, expiry: 3600 })`. Account free is `RESET_ACCOUNT_FREE_FAILURES` (5) and client free is `RESET_CLIENT_FREE_FAILURES` (20). After `throttleWaits`, the guard `counterExpirySeconds < RESEND_COOLDOWN_SECONDS` throws `IdentityConfigError('RESET_COUNTER_EXPIRY_SECONDS must be at least 60 (password reset cooldown)')`. The message names the variable and no value. | AC-5, AC-6      |
| 17  | `presentation/request-password-reset.request.dto.ts` (create)                                                  | `RequestPasswordResetDto`. `email` uses the same decorators and order as `RegisterRequestDto.email`: `@ApiProperty({ maxLength: 254, pattern })` with the identical pattern string, `@Transform(trim)`, `@IsString()`, `@IsEmailAddress()` (from `./account-field.validators.js`) and `@MaxUtf16Length(254)`. `locale` is `@Allow()` + `@ApiPropertyOptional({ type: String, enum: ['en','uk'] })`.                                                                                       | AC-7, AC-2      |
| 18  | `presentation/auth.controller.ts` (modify)                                                                     | Inject `RequestPasswordReset` as the 5th constructor argument. Add `@Post('password-reset') @HttpCode(204) @ApiOperation({ operationId: 'requestPasswordReset' }) @ApiNoContentResponse() @ApiBadRequestResponse`. Copy `@ApiHeader('X-Client-Ip')` and `@ApiTooManyRequestsResponse` (Retry-After schema) from `signInWithPassword`. The handler calls `execute({ email, clientKey: clientKeyFrom(clientIp), locale })`. `PasswordResetCooldownError` becomes `429` + `Retry-After` and is not logged. `ThrottledError` writes `warn('password reset throttled', { scope, failureCount, retryAfterSeconds })` with no `userId` or email, then returns `429` + `Retry-After`. Success logs nothing. | AC-1, AC-5, AC-6 |
| 19  | `identity.module.ts` (modify)                                                                                  | Add the five `RESET_*` keys to `IDENTITY_ENV`. Add providers: `{ provide: PasswordResetTokenRepository, useClass: PrismaPasswordResetTokenRepository }`; `RequestPasswordReset`, injecting UoW, Clock, AccountRepository, AttemptThrottle, Outbox and `config.passwordResetThrottle`; `IssuePasswordResetEmail`, injecting UoW, Clock, AccountRepository, PasswordResetTokenRepository, EmailVerificationTokenGenerator, EmailSender and `config.webBaseUrl`; and `PasswordResetRequestedHandler`. Exports are unchanged. | all             |
| 20  | `apps/api/.env.example` (modify)                                                                               | Add `RESET_ACCOUNT_FREE_FAILURES=5`, `RESET_CLIENT_FREE_FAILURES=20`, `RESET_BASE_WAIT_SECONDS=900`, `RESET_MAX_WAIT_SECONDS=3600` and `RESET_COUNTER_EXPIRY_SECONDS=3600` after the `RESEND_*` block.                                                                                                                                                                                                                                                                            | AC-6            |
| 21  | `packages/api-client/openapi.json` + `packages/api-client/src/generated/**` (regenerate)                       | `pnpm --filter @archipelago/api openapi:generate`. Commit both. `test/openapi.e2e-spec.ts` guards drift.                                                                                                                                                                                                                                                                                                                                                                | AC-1, AC-7      |
| 22  | `apps/api/test/support/identity-fixtures.ts` (modify, **TEST_FIRST**)                                          | `cleanIdentity()` adds `'identity.password_reset_requested'` to the outbox `type IN (…)` delete. It deletes `app.password_reset_tokens` of tracked users before the users delete, guarded by `tableExists('password_reset_tokens')` (TEST_FIRST runs before the migration). New helpers: `insertPasswordResetToken({ userId, tokenHash, expiresAt, consumedAt?, invalidatedAt? })`, `passwordResetTokenRows(userId)` and `passwordResetEventRows(userId)`.                                     | AC-2–AC-4       |
| 23  | `apps/api/test/support/throttle-fixtures.ts` (modify, **TEST_FIRST**)                                          | `export const PASSWORD_RESET_POLICY = 'password_reset'`.                                                                                                                                                                                                                                                                                                                                                                                                                      | AC-5, AC-6      |
| 24  | `apps/api/test/support/throttle-policy.ts` (modify, **TEST_FIRST**)                                            | `PASSWORD_RESET_TEST_POLICY`: 5 / 20 free, 900 / 3600 / 3600 (spec Configuration defaults).                                                                                                                                                                                                                                                                                                                                                                                  | AC-5, AC-6      |
| 25  | `apps/api/test/support/identity-fakes.ts` (modify, **TEST_FIRST**)                                             | `FakePasswordResetTokenRepository extends PasswordResetTokenRepository`. It records `issue` calls into the shared `CallLog`, like `FakeEmailVerificationRepository`.                                                                                                                                                                                                                                                                                                        | AC-3, AC-4      |
| 26  | `apps/api/test/support/identity-test-module.ts` (modify, **TEST_FIRST**)                                       | Lazy getter `requestPasswordReset`, looked up on access because the provider exists only after IMPLEMENTATION, like the US-01-14 getters.                                                                                                                                                                                                                                                                                                                                  | AC-2, AC-5, AC-6 |

## Impact

- **`AuthController` constructor** gains a 5th parameter. Every `new AuthController(...)` in
  `presentation/auth.controller.spec.ts` must pass a 5th stub, or `pnpm typecheck` fails with
  TS2554. This is a mechanical test edit, not a behavior change.
- **`identity-config.spec.ts` "applies the defaults"** uses `toEqual` on the whole config. It must
  add the `passwordResetThrottle` default (900/3600/3600, 5/20). Every other existing case is
  unchanged.
- **`verification-email.ts`**: escaping moves to `escape-html.ts` (#7/#8). Its output is
  byte-identical, and `verification-email.spec.ts` stays as is.
- **`AttemptThrottle`** gains `lockCounter` only. `reserve`, `reserveInTransaction`,
  `clearAfterSuccess`, `release` and `deleteExpired` are unchanged, and so are the existing
  `sign_in`, `registration` and `verification_resend` behaviors and their tests.
- **Lock order** for this use case is account → account (no-op re-lock in the same transaction) →
  client, which matches api-patterns §9. No `users` row is locked (D-01-33).
- **`findCredentials` / `findAccount`** are reused as is. `findCredentials` does not filter on
  `password_hash`, so password-less accounts are found.
- **Coupling (F1).** The cooldown depends on `password_reset` staying success-counting and never
  cleared, with expiry ≥ 60 s (guard #16). Neither `clearAfterSuccess` nor `release` may ever be
  called for this policy.
- **Cleanup.** `cleanIdentity()` must clear the new event type and table. Otherwise the RESTRICT FK
  blocks the users delete in every later suite.
- **OpenAPI** gains one operation (`requestPasswordReset`). Existing operations and
  `apps/web` callers are unchanged. US-01-09-web consumes the new one.
- **Not changed:** the `email_verification_tokens` table, `IssueVerificationEmail`, the
  verification handlers and the sign-in flow.

### Spec-review findings

| #  | Handling |
| -- | -------- |
| F1 | Carried to Impact (coupling). The promotion note goes to api-patterns §9 at HUMAN_ACCEPTANCE (spec Open point 1). |
| F2 | `lockCounter` is kept (#4). It is recorded with Open point 1 when the pattern is promoted. |
| F3 | **Applied** (gate comment). The concurrency case moves to **AC-5** (cooldown) and runs for both a known and an unknown email. Each run asserts one acceptance and one `PasswordResetCooldownError`, and `failure_count = 1` on the account counter. The known email also has exactly one event, and the unknown email has none. AC-6 only references it. |
| F4 | **Applied** (gate comment). The AC-6 sequence assumes requests are spaced ≥ 60 000 ms apart. "5 free" means the 6th accepted request starts the 900 s wait. |
| F5 | The two constant handler messages are `password reset email sent` and `password reset email skipped`. The controller's one is `password reset throttled`. |

## Migration (`app`)

- **Schema:** the new model `PasswordResetToken` (`app.password_reset_tokens`) and the `User`
  back-relation (#12).
- **Name:** `<timestamp>_add_identity_password_reset_tokens`. Create it with
  `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_identity_password_reset_tokens`
  against the local dev DB (`pnpm db:up` first). `prisma.config.ts` sets no shadow database, so if
  `migrate dev` cannot create one with `app_user`'s grants, write the SQL by hand. Model it on
  `20261122135814_add_identity_email_verification_tokens` with the names swapped. The repository
  int test (AC-4) against the migrated `archipelago_test` proves the SQL matches the model. Review the SQL: it must be CREATE TABLE plus two indexes and the FK, with no other
  statement. Apply it locally with `pnpm --filter @archipelago/api exec prisma migrate deploy`.
- **Data effect:** a new empty table. There is no backfill and no change to existing tables or
  rows, and it is not destructive. `archipelago_test` is migrated by the test `globalSetup`
  (`prisma migrate deploy`).
- **Cooldown storage:** no migration (`app.throttle_counters` is reused, spec "Cooldown storage").

## Decisions

| Decision | Option chosen | Why |
| -------- | ------------- | --- |
| Libraries | **None added.** Use the existing `AttemptThrottle`, `Outbox`, `EmailSender`, Prisma, `class-validator` and `node:crypto` (via `CryptoEmailVerificationTokenGenerator`). | No new need. `@nestjs/throttler` stays a non-adopted candidate (apps/api/AGENTS.md). |
| Cooldown storage | The `password_reset` account counter, read with the new `AttemptThrottle.lockCounter` (spec, D-01-33). | It has no user row, works for unknown emails, and needs no table. Approved at HUMAN_SPEC_APPROVAL. |
| Token generator | Reuse `EmailVerificationTokenGenerator` without renaming it. | Same 32-byte base64url + SHA-256 contract (api-patterns §1). Renaming it is out of scope (spec). |
| Endpoint home | `AuthController`, `POST /auth/password-reset`. | The endpoint is public, unauthenticated and auth-flow, like `verify-email` (spec Endpoints). |
| Cooldown error | A new `PasswordResetCooldownError`, not a reuse of `VerificationEmailCooldownError`. | The spec names it, and the controller mapping stays unambiguous per flow. |
| HTML escaping | Extract it to `application/escape-html.ts` inside `identity`. | There are now two concrete uses. It is module-local and not in `common/`. |
| Expiry guard constant | The guard reuses `RESEND_COOLDOWN_SECONDS` (60, BR-004) from `domain/verification-resend.ts`. | It is one source for the 60 s rule that `passwordResetCooldown` already uses. No new constant. |

No architectural or project-wide decision is introduced. Every pattern used is already in
api-patterns §1, §2, §5, §7 and §9, and in ADR-004–ADR-008.

## AC → test matrix

Paths are relative to `apps/api/`. Shorthands: `id/` = `src/modules/identity/`. `START` is a
`FakeClock` instant. "Known" means an account created via `createUser`. "Unknown" means
`uniqueTestEmail()` with no row. Every int/e2e request uses its own `uniqueClientIp()` unless a
case shares one on purpose.

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-1 | e2e | `test/auth-password-reset.e2e-spec.ts` | (a) `POST /api/v1/auth/password-reset` with the email of a **Verified**, an **Unverified** and an **unknown** account, each with a different client IP: each answers `204` with an empty body (`res.text === ''`). (b) The three header sets are equal after removing `date`, comparing names and values. (c) The body and headers carry no account data. |
| AC-1 | unit | `id/presentation/auth.controller.spec.ts` (modify) | `requestPasswordReset` resolves `undefined` when the use case resolves. It passes `{ email, clientKey: clientKeyFrom(ip), locale }`, and a missing header gives `'unknown'`. Success writes no log line (Logger spy). The existing helpers pass the new 5th constructor argument. |
| AC-2 | int | `id/application/request-password-reset.int-spec.ts` | (a) For a known email, exactly one `identity.password_reset_requested` row `{ ids: { userId }, locale: 'uk', status: 'PENDING' }`, committed in the request. (b) Unverified and **password-less** accounts also get one event each (D-01-33). `createUser` defaults to `passwordHash: null`, so the baseline known user in (a) gets `passwordHash: 'x'`, and only the password-less case uses `null`. (c) An unknown email gives no event, and the call resolves the same way. (d) Locale `42`, `'fr'`, `null` and `undefined` are each stored as `en`. (e) The input `'  Ada@Example.COM '` finds the account stored as `ada@example.com`. (f) The event's `ids` has only `userId`, and the row has no email, token or link (`JSON.stringify(row)` does not contain the email). |
| AC-2 | unit | `id/application/request-password-reset.spec.ts` | Fakes (`PassThroughUnitOfWork`, `FakeAccountRepository`, `FakeAttemptCounterRepository`, `FakeOutbox`, the real `AttemptThrottle`). (a) Call order: `lockOrCreate(account)` → `lockOrCreate(account)` → `lockOrCreate(client)` → saves → `findCredentials` → `enqueue`. (b) No enqueue for an unknown email. (c) Locale pass-through and non-string → `undefined`. (d) `deleteExpired('password_reset', now)` runs after commit, never on refusal. |
| AC-3 | unit | `id/domain/password-reset.spec.ts` | `resetTokenExpiresAt(START)` equals `START + 1 800 000 ms`, and `RESET_TOKEN_TTL_SECONDS === 1800`. |
| AC-3 | unit | `id/application/password-reset-email.spec.ts` | (a) `passwordResetLink('https://app.example', 'uk', 't')` equals `https://app.example/uk/reset-password?token=t`, and a token with `+/=` is URL-encoded. (b) For en and uk: subject, intro, button, expiry, fallback and security text match the spec copy table verbatim, the HTML has `lang`, the CTA and the fallback link, and the text holds the raw link. (c) A link with `&"<>'` is HTML-escaped in `html` and raw in `text`. |
| AC-3 | unit | `id/application/issue-password-reset-email.spec.ts` | (a) For an existing user: `generate` → `resets.issue({ userId, tokenHash: hash, expiresAt: START+1800 s, now: START })` in the UoW, then `send({ to: account.email, … })` with the link containing the token. It returns `'sent'`. (b) An **unverified** user is still sent (no `emailVerifiedAt` filter). (c) An unknown or `''` `userId` gives `'skipped'`, with no issue and no send. (d) A `send` rejection propagates the same error instance, and the issue was already committed. |
| AC-3 | unit | `id/application/password-reset-requested.handler.spec.ts` | `type === 'identity.password_reset_requested'`. It passes `{ userId, locale }`. A missing `ids.userId` gives `''`. It logs `password reset email sent` or `password reset email skipped` with exactly `{ userId }`. A use-case error propagates and nothing is logged. |
| AC-3 | int | `id/application/password-reset-requested.handler.int-spec.ts` | Through `compileOutboxTestModule({ imports: [IdentityModule] })` + `processor.processDueEvents()` + Mailpit. (a) Known user with locale `uk`: the event is `DELIVERED` and one mail goes to the **stored** `email` (create the user with mixed case, request the lowercase form). The link matches `${WEB_ORIGIN}/uk/reset-password\?token=([A-Za-z0-9_-]{43})`. One `password_reset_tokens` row has `token_hash = sha256(token)`, `expires_at = START + 1 800 000 ms`, and `consumed_at` and `invalidated_at` null. (b) Default locale `en` gives `/en/reset-password` and the en subject. (c) **Skipped:** create a user, make the request, then delete the user row before dispatch (no token row exists yet). The event stays tracked through its `userId`, so `cleanIdentity()` removes it. The event is `DELIVERED`, no token row and no mail are written, and `password reset email skipped` is logged with `{ userId }`. A missing `ids.userId` is tested at unit level only (handler spec), because an untracked event would stay in `archipelago_test` (api-patterns §3). (d) **NFR-004:** across request + dispatch, `logs.raw()` contains none of the email (as entered and normalized), the token, its sha256 hash or the link, and `password reset email sent` appears once with `{ userId }`. |
| AC-4 | int | `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts` | Seed one user with an **unused** token, a **consumed** token and an **already-invalidated** token (`insertPasswordResetToken`), plus an unused token of **another user**. Then `issue({ …, now: START })` in a UoW. (a) The unused token gets `invalidated_at = START`. (b) The consumed and invalidated rows are unchanged (field-by-field `toEqual` with their seeded values). (c) The other user's token is unchanged. (d) There is one new row with the given hash and `expires_at`. (e) A duplicate `tokenHash` rejects, and the rollback leaves the earlier invalidation unapplied. |
| AC-4 | int | `id/application/password-reset-requested.handler.int-spec.ts` | (e) End to end: an earlier unused reset token of the user (seeded) has `invalidated_at = START` after dispatch, and the new row is the only one with `invalidated_at IS NULL`. |
| AC-5 | unit | `id/domain/password-reset.spec.ts` | `passwordResetCooldown`. (a) `failureCount 0` (fresh counter, `lastFailureAt = now`) is admitted. (b) `failureCount 1`, `lastFailureAt = now − 1 ms` → `retryAfterSeconds 60`. (c) `now − 59 999 ms` → `1`. (d) `now − 60 000 ms` is **admitted**. (e) `now − 10 000 ms` → `50`. (f) An expired counter (`failureCount 3`, `lastFailureAt = now − 3600 s`) is admitted. |
| AC-5 | unit | `id/application/request-password-reset.spec.ts` | (a) A cooldown refusal throws `PasswordResetCooldownError(50)` after the reservation, with no `findCredentials` and no `enqueue`. (b) A known and an unknown email produce the same error and the same retry value. |
| AC-5 | int | `id/application/request-password-reset.int-spec.ts` | (a) After an accepted request at `START`, a second one at `START + 10 s` (`'  ADA@…  '`, a **different** client key) rejects with `PasswordResetCooldownError`, `retryAfterSeconds 50`. (b) **No change:** the account `failure_count` stays 1, the second client's counter row is absent, `counterRowCount()` is unchanged (the `lockOrCreate` insert rolled back), and the event count stays 1. (c) The same with an **unknown** email: same error and retry value, no event. (d) At `START + 59 999 ms` → retry 1. At `START + 60 000 ms` the request is accepted and `failure_count` is 2. (e) **Concurrency (F3)**, run twice, once with a **known** and once with an **unknown** email: two `execute` calls in `Promise.allSettled`, each with its own `uniqueClientIp()` and the same `now`. Exactly one is fulfilled and exactly one is rejected with `PasswordResetCooldownError`. The `password_reset` account counter has `failure_count = 1`. Known: `passwordResetEventRows(user.id)` has length 1. Unknown: no `identity.password_reset_requested` event was created (count before and after). |
| AC-5 | e2e | `test/auth-password-reset.e2e-spec.ts` | (a) `204`, then at `+10 s` the same email upper-cased and space-padded, from a different `X-Client-Ip`, gives `429` `{ code: 'rate_limited' }` with `Retry-After: 50`. (b) The same pair with an unknown email gives an identical status, body and `Retry-After`. (c) A cooldown `429` writes no log line (log capture). (d) At `+60 s` the request is `204`. |
| AC-5 | unit | `id/presentation/auth.controller.spec.ts` | `PasswordResetCooldownError(7)` gives `ApiErrorException(429, 'rate_limited')` with `Retry-After: '7'`, and nothing is logged. |
| AC-6 | unit | `id/application/attempt-throttle.spec.ts` (modify) | `lockCounter`. (a) A missing row is created from `freshCounter(policy.account, now)` and its state returned. (b) An existing stored counter is returned as is (only the state fields, no `id`). (c) The key passed to `lockOrCreate` is `{ policy: 'password_reset', scope: 'account', keyHash: hash(key) }`. (d) It throws for `'account'` on a client-only policy. |
| AC-6 | unit | `id/application/request-password-reset.spec.ts` | (a) **Retry-After = max:** client throttle wait 900 s and account cooldown 50 s → `ThrottledError` with `retryAfterSeconds 900`. Client wait 30 s and cooldown 50 s → `50`. (b) An account wait with no cooldown passes the throttle's own value through. (c) No enqueue on any refusal. |
| AC-6 | int | `id/application/request-password-reset.int-spec.ts` | **Sequence (F4)** for one email and one client, with requests **spaced 60 000 ms apart** so the cooldown never refuses. (a) Requests at t = 0, 60, 120, 180, 240 s are accepted with `failure_count` 1…5 and `wait_until = now`. (b) The **6th accepted** (t = 300 s) sets `wait_until = t + 900 s`, so "5 free" means the 6th starts the wait. (c) A 7th at t = 360 s rejects with `ThrottledError { scope: 'account', retryAfterSeconds: 840 }`, and `failure_count` stays 6. (d) At `sixth + 900 s` it is accepted, with `failure_count 7` and a 1800 s wait. (e) After that wait it is accepted, with `failure_count 8` and a 3600 s wait (the cap). (Precedent: `request-verification-email.int-spec.ts:142`.) (f) **Client scope:** 21 distinct unknown emails from one client are accepted, the 21st starting a 900 s wait, and a 22nd distinct email is refused with `scope: 'client'`. (g) **Known = unknown:** sequence (a)–(c) run with an unknown email gives the same counters and the same `retryAfterSeconds`. (h) **Retry-After = max with the cooldown:** seed a client counter waiting 30 s (`insertCounter`) and request an email whose account counter has `lastFailureAt = now − 10 s`, `failureCount 1` → `retryAfterSeconds 50`. (i) Refusals leave both counter rows and the event count unchanged. (j) Concurrency is covered by the AC-5 (e) row. |
| AC-6 | e2e | `test/auth-password-reset.e2e-spec.ts` | (a) A seeded account counter in its wait (`insertCounter`, policy `password_reset`) gives `429 rate_limited` with `Retry-After` equal to the remaining seconds, identical for a known and an unknown email. (b) Exactly one `warn` line `password reset throttled` with only the keys `scope`, `failureCount` and `retryAfterSeconds` (plus the logger's standard fields), with no `userId` and no email anywhere in `logs.raw()`. (c) No event and no counter change. |
| AC-6 | unit | `id/infrastructure/identity-config.spec.ts` (modify) | (a) The defaults `passwordResetThrottle` are `{ name: 'password_reset', account: { 5, 900, 3600, 3600 }, client: { 20, 900, 3600, 3600 } }`, and the existing "applies the defaults" `toEqual` is updated. (b) Explicit `RESET_*` values are read. (c) **Expiry guard:** `RESET_BASE_WAIT_SECONDS=1, RESET_MAX_WAIT_SECONDS=1, RESET_COUNTER_EXPIRY_SECONDS=59` throws an `IdentityConfigError` whose message contains `RESET_COUNTER_EXPIRY_SECONDS` and not `59`. With `60` it passes. (d) base > max and max > expiry are refused with `RESET_*` names, and equal values are accepted. (e) Setting the `RESET_*` keys leaves the sign-in, registration and resend policies unchanged. |
| AC-7 | unit (DTO) | `id/presentation/request-password-reset.request.dto.spec.ts` | Through `createValidationPipe().transform(body, { type: 'body', metatype: RequestPasswordResetDto })`, as in `register.request.dto.spec.ts`. (a) `it.each(emailVectors.accept)` is accepted with `dto.email === value.trim()`. (b) `it.each(emailVectors.reject)` gives `400 validation_failed` with `Object.keys(fieldErrors) = ['email']` and rule codes other than `whitelist_validation`. (c) A missing `email`, `email: 42` and `email: null` give `fieldErrors.email`. (d) An extra property `{ email, foo: 1 }` gives `fieldErrors.foo`. (e) `locale` of any type (`'uk'`, `42`, `{}`) is allowed. (f) A non-object body (`'x'`, `[]`) gives `400 validation_failed`. Build `@archipelago/shared` first. |
| AC-7 | e2e | `test/auth-password-reset.e2e-spec.ts` | `{ email: 'not-an-email' }` and `{ email: 'a@b.co', extra: 1 }` → `400 { code: 'validation_failed', fieldErrors }`. `counterRowCount()` is unchanged (no throttle or cooldown touched), and there is no new `identity.password_reset_requested` event. |
| AC-1, AC-7 | e2e | `test/openapi.e2e-spec.ts` (existing) | It passes after `openapi:generate`, so `requestPasswordReset` with `204`, `400`, `429` + `Retry-After` and the `X-Client-Ip` header is in the committed `openapi.json`. |

Shared vectors: none are owned. AC-7 iterates `emailVectors` from
`@archipelago/shared/validation-vectors` (ADR-004, Accepted). No new vector file.

## Checks

These are the commands REVIEW runs beyond the baseline (`pnpm lint`, `pnpm typecheck`,
`pnpm test`), from the repository root:

1. `pnpm db:up`
2. `pnpm --filter @archipelago/shared build`. This is needed because the DTO spec imports
   validation vectors (api-patterns §3).
3. `pnpm --filter @archipelago/api prisma:generate`. Run it after the schema change.
4. Run these one after the other, never in parallel:
   - `pnpm --filter @archipelago/api test:int`
   - `pnpm --filter @archipelago/api test:e2e`
5. Contract drift: `test/openapi.e2e-spec.ts` passes (in step 4). Re-running
   `pnpm --filter @archipelago/api openapi:generate` leaves `git status --porcelain packages/api-client`
   the same as before the re-run. Nothing is committed before HUMAN_ACCEPTANCE, so `git diff`
   against HEAD is not a valid check.
6. `pnpm --filter @archipelago/web prisma:generate && pnpm typecheck` (repository-wide). This
   checks that the regenerated `@archipelago/api-client` still typechecks for `apps/web`.
7. Inspect the migration: the `migration.sql` of #13 holds only CREATE TABLE, two indexes and one
   FK.
8. `pnpm build` before the PR (AGENTS.md §8.5).
