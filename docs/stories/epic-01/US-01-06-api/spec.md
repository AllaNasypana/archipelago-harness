---
artifact_type: specification
story: US-01-06-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-19T14:33:48Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 24 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: e0465dff97ba }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
---

# US-01-06-api — Verify email

## Summary

After a registration commits, the `identity` module's handler for `identity.user_registered`
issues a one-time 24-hour verification token. Only the token's hash is stored. The handler then
mails a localized link to `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`. A new public
`POST /api/v1/auth/verify-email` consumes a token exactly once and marks the email Verified. It
answers success, `verification_link_expired` or `verification_link_invalid`, and none of these
says anything about the account.

## Acceptance criteria

- **AC-1** Given a committed `identity.user_registered` event for an existing user whose
  `email_verified_at` is null, when the outbox delivers it, then the handler does two things in one
  transaction: it invalidates the user's earlier unused tokens and stores a new token that expires
  at `now + 24 h`. After commit it sends exactly one email to the user's stored address, in the
  event's locale (`en` | `uk`; the outbox already maps anything else to `en`). The email has the
  subject, text and HTML from **Email content**, and its link is
  `<WEB_BASE_URL>/<event locale>/verify-email?token=<token>`. If sending throws, the handler throws,
  and the outbox retry issues a fresh token and link that supersede the unsent one.
  _(EV-AC-01, EV-01, UI-14, BR-004, D-01-04, D-01-12, D-01-29)_
- **AC-2** Given the event's user is already Verified or does not exist when the event is
  delivered, then the handler resolves without storing a token or sending an email. It writes one
  `log` line with `userId` only. _(C2, D-01-12)_
- **AC-3** The token is 32 bytes from `crypto.randomBytes`, encoded as base64url (43 characters).
  Only its SHA-256 hex digest is stored, under a unique index. The token, the link and the
  recipient address never appear in the outbox row, a log line or an error message.
  _(EV-AC-03, EV-02, epic §7.3, §7.8, NFR-004, D-01-12, ADR-007)_
- **AC-4** Given a stored token that is neither consumed nor invalidated, and `now < expires_at`,
  when `POST /api/v1/auth/verify-email` is called with it, then the response is `204`. In one
  transaction the token's `consumed_at` and the user's `email_verified_at` are set to `now`; a
  `email_verified_at` that is already set keeps its value. Posting the same token again returns
  `422 verification_link_invalid` and changes nothing.
  _(EV-AC-04, EV-AC-05, EV-03, BR-004)_
- **AC-5** Each failing case changes nothing:
  - An unused, not-invalidated token with `now >= expires_at` returns
    `422 verification_link_expired`.
  - A token that is unknown, consumed or invalidated returns `422 verification_link_invalid`.
  - Neither body has `fieldErrors`, and neither depends on the account's verification state or
    existence.
  - A body without a non-empty string `token` of at most 1024 UTF-16 units, or with any other
    property, returns `400 validation_failed`.

  _(EV-AC-11, EV-06, epic §7.4, D-01-30)_

- **AC-6** Given N ≥ 2 concurrent verify requests with the same valid token, then exactly one
  returns `204` and the others return `422 verification_link_invalid`. Only one token row is
  consumed, and `email_verified_at` is written once. _(EV-AC-05, NFR-003)_
- **AC-7** Bootstrap fails fast if `WEB_BASE_URL` breaks a rule in **Configuration**, and the
  error message names the failed check without echoing the value. A valid value is used as the
  origin of every verification link. _(D-01-29, api-patterns §2, AGENTS.md §7)_

## Out of scope

- Resend, its 60 s cooldown and rate limit (US-01-14-api). This story's handler already
  invalidates older unused tokens, and resend reuses that.
- The verify pages, the GET page and the referrer policy (US-01-06-web). The api has **no** GET
  verify route (EV-03, EV-AC-04).
- A rate limit on the verify POST (C1), and therefore no `X-Client-Ip`.
- Cleaning up expired, consumed or invalidated token rows.
- Google-created accounts, which are Verified and get no email (US-01-16-api).
- Replaying `identity.user_registered` events that already `FAILED` before this handler existed
  (see Open points).

## Design — api

### Endpoints

| Method | Path                        | Auth                           | Success                   |
| ------ | --------------------------- | ------------------------------ | ------------------------- |
| POST   | `/api/v1/auth/verify-email` | public: no `SessionGuard` (A1) | `204 No Content`, no body |

- The route lives in `identity/presentation/auth.controller.ts`, operationId `verifyEmail`, tag
  `auth`.
- The token travels only in the JSON body, never in the path or query, so access logs and proxies
  never see it.
- No session is created, read or changed (A1). Verification does not sign anyone in.

### Request DTO — `VerifyEmailRequestDto`

| Field   | Type   | Rules                                                                                                         |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------- |
| `token` | string | `@IsString()`, `@IsNotEmpty()`, `@MaxUtf16Length(1024)` (transport bound, same as `RefreshSessionRequestDto`) |

- The token is not trimmed and not case-folded. It is hashed exactly as sent.
- There is no format check (length 43, base64url alphabet). A truncated or altered link gets the
  neutral `verification_link_invalid`, not `400`, so the web page can show the recovery state
  (EV-07).
- The global `ValidationPipe` rejects unknown properties (api-patterns §7).

### Response DTO

None (`204`). `@ApiNoContentResponse()`.

### Errors (ADR-008 body `{ code }`, no `fieldErrors` except on `400`)

| Status | Code                        | When                                                                                                |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`         | `token` missing, not a string, empty or longer than 1024, or an extra property; `fieldErrors.token` |
| 422    | `verification_link_expired` | The token row exists, is neither consumed nor invalidated, and `now >= expires_at`                  |
| 422    | `verification_link_invalid` | No row has the hash, or the row is consumed or invalidated (whatever its expiry)                    |
| 500    | `internal_error`            | Unexpected failure (filter, logged once per api-patterns §7)                                        |

- Both refusals use `422` because the request is well-formed and a business rule refuses it
  (ADR-008). `401` is avoided because the BFF reads it as "session ended" (ADR-008, D-01-24).
- The domain errors `VerificationLinkExpiredError` and `VerificationLinkInvalidError` (in
  `identity/domain/errors.ts`, each with a `code`) are mapped in `presentation/`. OpenAPI documents
  `@ApiUnprocessableEntityResponse({ type: ApiErrorBody })` with a description that lists both codes,
  plus `@ApiBadRequestResponse`.
- 4xx responses are not logged (api-patterns §7), so a refused token never reaches a log.

### Authorization

- The POST is public. Holding the token is the only proof (A1, EV-06), so there is no ownership
  check.
- Enumeration (epic §7.4, D-01-30): a token carries no identity, and the response depends only on
  the token row. The outcome is never "already verified". A Verified user's unused valid token
  still answers `204`.
- There is no rate limit (C1). The token has 256 bits of entropy, and a miss sends nothing and
  reveals nothing.

### Domain rules (module `identity`)

| Rule                                                                                                                                                                       | Source                 | Where                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------- |
| `VERIFICATION_TOKEN_TTL_SECONDS = 86_400` (fixed, not configurable)                                                                                                        | BR-004, EV-02          | `domain/email-verification.ts`                        |
| `verificationExpiresAt(now) = now + TTL`                                                                                                                                   | BR-004                 | same                                                  |
| `verificationOutcome(row \| null, now)` → `'valid' \| 'expired' \| 'invalid'`: null, consumed or invalidated → `invalid`; else `now < expiresAt` → `valid`; else `expired` | BR-004, EV-02, D-01-30 | same (pure; time rules never in SQL, api-patterns §8) |
| A new token invalidates every unused, not-invalidated token of the user                                                                                                    | BR-004, D-01-12        | repository `issue`, inside the issue transaction      |
| Skip a Verified or missing user                                                                                                                                            | C2                     | `IssueVerificationEmail` use case                     |
| `email_verified_at` is set once and never overwritten                                                                                                                      | EV-AC-05               | repository `markEmailVerified`                        |

"now" always comes from `Clock` (ADR-006). The validity boundary is exclusive: at
`now == expires_at` the token is `expired`.

### Application

- **Port `EmailVerificationTokenGenerator`** (`application/`): `generate(): { token, hash }` and
  `hash(token): string`.
  - Its implementation `CryptoEmailVerificationTokenGenerator` (`infrastructure/`) uses
    `randomBytes(32).toString('base64url')` and SHA-256 hex, the same algorithm as
    `CryptoRefreshTokenGenerator`.
  - It is a separate port so that refresh tokens and verification tokens stay independent. The plan
    may let both classes share one private helper.
- **Port `EmailVerificationRepository`** (`application/`), implemented in
  `infrastructure/prisma-email-verification-repository.ts`:
  - `issue({ userId, tokenHash, expiresAt, now }, tx)`: sets `invalidated_at = now` on the user's
    rows where `consumed_at IS NULL AND invalidated_at IS NULL`, then inserts the new row.
  - `findForUpdate(tokenHash, tx)` returns `{ id, userId, expiresAt, consumedAt, invalidatedAt } | null`.
    It runs `SELECT … WHERE token_hash = $1 FOR UPDATE`.
  - `consume(id, now, tx)` runs `UPDATE … SET consumed_at = $now WHERE id = $1 AND consumed_at IS
NULL AND invalidated_at IS NULL` and returns whether exactly one row changed.
- **`AccountRepository`** (existing):
  - `findAccount(userId, tx)` is reused for the recipient and the Verified check.
  - New `markEmailVerified(userId, now, tx)` runs `UPDATE users SET email_verified_at = $now WHERE
id = $1 AND email_verified_at IS NULL`.
- **Use case `IssueVerificationEmail`** (`application/issue-verification-email.ts`):
  `execute({ userId, locale })`.
  1. In one `UnitOfWork.run`, `findAccount` loads the user without `FOR UPDATE`. A missing or
     Verified user (`emailVerifiedAt != null`) means: log `verification email skipped`
     `{ userId }` and return. Otherwise the use case generates a token and calls `issue` with
     `expiresAt = verificationExpiresAt(now)`.
  2. After commit, it builds the link and the message (`verificationEmail(locale, link)`) and calls
     `EmailSender.send({ to: account.email, subject, text, html })`. Sending stays outside the
     transaction (api-patterns §1, AGENTS.md §3.10).
  3. A send error propagates, so the outbox counts a failed attempt and retries (maxAttempts 5).
     The use case never wraps it in an error whose message contains the link or the address.
     On success it logs `verification email sent` `{ userId }`.
- **Outbox handler `UserRegisteredHandler`** (`application/user-registered.handler.ts`):
  - It extends `OutboxHandler` with `type = USER_REGISTERED_EVENT` and calls
    `IssueVerificationEmail.execute({ userId: event.ids.userId, locale: event.locale })`.
  - A missing `ids.userId` is treated as a missing user (AC-2).
  - It is registered in `IdentityModule.providers` with `useFactory`, like the other identity
    providers. Discovery matches it with `instanceof OutboxHandler`.
  - `IdentityModule` imports `EmailModule` for the `EmailSender` port. It does not import
    `OutboxModule`: the registry discovers handlers across the whole app.
- **Use case `VerifyEmail`** (`application/verify-email.ts`): `execute({ token })`. Everything
  below runs in one `UnitOfWork.run`.
  1. `hash = generator.hash(token)`, then `row = findForUpdate(hash)`.
  2. `outcome = verificationOutcome(row, clock.now())`. `expired` throws
     `VerificationLinkExpiredError`; `invalid` throws `VerificationLinkInvalidError`.
  3. If `consume(row.id, now)` returns false, the use case throws `VerificationLinkInvalidError`.
     The row lock makes this branch unreachable, but it is kept as a guard.
  4. Then `markEmailVerified(row.userId, now)`, and the use case returns `{ userId }`.
  5. The controller logs `email verified` `{ userId }`.
- **Link builder** (`domain/` or `application/`, pure):
  `verificationLink(webBaseUrl, locale, token)` runs
  `new URL(`/${locale}/verify-email`, webBaseUrl)` and then `searchParams.set('token', token)`.

### Concurrency (AC-6, NFR-003)

- `VerifyEmail` locks the token row (`FOR UPDATE`) and then updates `users`. Under READ COMMITTED,
  a concurrent request blocks on the row lock. After the winner commits, it re-reads the row as
  consumed, and `verificationOutcome` returns `invalid`. The conditional `consume` stays as a
  second guard.
- Lock order is tokens → users. `IssueVerificationEmail` takes no lock on `users`, and its
  invalidating `UPDATE` touches only token rows, so there is no lock cycle.
- **Accepted race:** a user who verifies with an older link while the handler is issuing a new
  one can get an extra email. The new link then answers `204` again and changes nothing visible,
  because `email_verified_at` is kept.

### Persistence (`app` schema)

New model in `schema.prisma`, migration `add_identity_email_verification_tokens` (a new table, no
backfill):

```prisma
/// One-time email-verification token (BR-004, EV-02). Only the SHA-256 hex digest of the token is stored.
model EmailVerificationToken {
  id            String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  userId        String    @map("user_id") @db.Uuid
  tokenHash     String    @unique @map("token_hash") @db.Char(64)
  expiresAt     DateTime  @map("expires_at") @db.Timestamptz(3)
  consumedAt    DateTime? @map("consumed_at") @db.Timestamptz(3)
  invalidatedAt DateTime? @map("invalidated_at") @db.Timestamptz(3)
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  user          User      @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([userId])
  @@map("email_verification_tokens")
}
```

- `User` gets the back-relation `emailVerificationTokens EmailVerificationToken[]` (schema only).
- `users.email_verified_at` already exists, so there is no change to `users`.
- `ON DELETE RESTRICT` (api-patterns §6): test cleanup (`cleanIdentity()` and tracked-user cleanup
  in `test/support/identity-fixtures.ts`) must delete `app.email_verification_tokens` rows before
  `users`.
- The migration is additive and non-destructive. It still needs the usual migration review
  (AGENTS.md §7).

### Configuration — `WEB_BASE_URL` (D-01-29)

- It is parsed in `identity/infrastructure/identity-config.ts` as `webBaseUrl` (the
  `IDENTITY_ENV` list gains `WEB_BASE_URL`) and follows the `parseEmailConfig` style. Identity is
  the only module that builds emailed links (US-01-06, US-01-09, US-01-14), so the email module
  stays transport-only.
- It is required. Rules, each with its own error message that never contains the value:

| Check                                                                            | Message (`IdentityConfigError`)                                               |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| missing or empty                                                                 | `WEB_BASE_URL is missing`                                                     |
| `new URL()` throws (its error is not attached as `cause`)                        | `WEB_BASE_URL is not a valid URL`                                             |
| protocol is not `https:`, unless it is `http:` with hostname exactly `localhost` | `WEB_BASE_URL must use https (http only for localhost)`                       |
| has username/password, a path other than `/`, a query or a fragment              | `WEB_BASE_URL must be an origin without path, query, fragment or credentials` |

- The stored value is `url.origin`, so a trailing `/` is accepted and dropped.
- `.env.example`: `WEB_BASE_URL="http://localhost:3000"`, the web dev origin (`apps/web/.env.example`
  `APP_ORIGIN`), with a comment.
- Examples. Accepted: `https://app.example.com`, `https://app.example.com/`,
  `http://localhost:3000`. Rejected: `http://app.example.com`, `http://127.0.0.1:3000`,
  `https://app.example.com/web`, `https://app.example.com?x=1`, `https://u:p@app.example.com`,
  `ftp://x`, `not a url`.

### Side effects

- Email only, after commit, through the existing outbox (AGENTS.md §3.10, US-00-02-api).
  Registration already enqueues the event (US-01-03-api) and is unchanged.
- At-least-once delivery means a repeated run issues a new token, invalidates the previous one and
  sends another email. A run after verification sends nothing (C2, D-01-12).

### Email content (UI-14, C3, A2) — for approval at the spec gate

- Built by the pure `verificationEmail(locale, link)` in `identity/application/verification-email.ts`.
- The email has no images, no tracking pixel, no click redirect, no external CSS or fonts, and no
  user-authored content (no full name). The only dynamic value is the link, which is HTML-escaped
  where it is inserted into HTML.
- `{link}` below is the full verification URL.

**en**

- Subject: `Confirm your email address`
- Text:

```text
Confirm your email address

Open the link below to confirm the email address of your Archipelago account.

{link}

This link expires in 24 hours and can be used only once. If it has expired, you can request a new one from your Account page.

If you did not create an Archipelago account, ignore this email and nothing will change. Do not forward this link: anyone who has it can confirm this address.
```

- HTML (`<html lang="en">`, inline styles only):

```html
<h1>Confirm your email address</h1>
<p>Select the button below to confirm the email address of your Archipelago account.</p>
<p><a href="{link}">Verify email</a></p>
<p>
  This link expires in 24 hours and can be used only once. If it has expired, you can request a new
  one from your Account page.
</p>
<p>If the button does not work, copy this link into your browser:<br />{link}</p>
<p>
  If you did not create an Archipelago account, ignore this email and nothing will change. Do not
  forward this link: anyone who has it can confirm this address.
</p>
```

**uk**

- Subject: `Підтвердьте свою електронну адресу`
- Text:

```text
Підтвердьте свою електронну адресу

Перейдіть за посиланням нижче, щоб підтвердити електронну адресу свого облікового запису Archipelago.

{link}

Посилання дійсне 24 години, і ним можна скористатися лише один раз. Якщо термін дії минув, запросіть нове посилання на сторінці «Обліковий запис».

Якщо ви не створювали обліковий запис Archipelago, просто проігноруйте цей лист — нічого не зміниться. Не пересилайте це посилання: будь-хто, у кого воно є, зможе підтвердити цю адресу.
```

- HTML (`<html lang="uk">`):

```html
<h1>Підтвердьте свою електронну адресу</h1>
<p>
  Натисніть кнопку нижче, щоб підтвердити електронну адресу свого облікового запису Archipelago.
</p>
<p><a href="{link}">Підтвердити адресу</a></p>
<p>
  Посилання дійсне 24 години, і ним можна скористатися лише один раз. Якщо термін дії минув,
  запросіть нове посилання на сторінці «Обліковий запис».
</p>
<p>Якщо кнопка не працює, скопіюйте це посилання в адресний рядок браузера:<br />{link}</p>
<p>
  Якщо ви не створювали обліковий запис Archipelago, просто проігноруйте цей лист — нічого не
  зміниться. Не пересилайте це посилання: будь-хто, у кого воно є, зможе підтвердити цю адресу.
</p>
```

The "request a new one from your Account page" line points to EV-07 and EV-AC-09. Resend itself
is US-01-14-api and US-01-08-web. If you want the email to work before those stories ship, drop
this sentence at the gate.

### Logging (ADR-007, NFR-004)

| Message                      | Level | Fields   | Where                        |
| ---------------------------- | ----- | -------- | ---------------------------- |
| `verification email skipped` | log   | `userId` | `IssueVerificationEmail`     |
| `verification email sent`    | log   | `userId` | `IssueVerificationEmail`     |
| `email verified`             | log   | `userId` | `AuthController.verifyEmail` |

- There are no new allowlisted fields. Send failures are logged by the existing outbox processor
  with `describeError` (class and code only).
- A log-capture test (`.setLogger(new JsonLogger())`, api-patterns §3) covers the handler and the
  endpoint. It asserts that the token, its hash, the link and the recipient address never appear,
  in both the success and failure paths.

### OpenAPI

- The decorators are `@ApiOperation({ operationId: 'verifyEmail' })`, `@ApiNoContentResponse()`,
  `@ApiBadRequestResponse({ type: ApiErrorBody })`, and `@ApiUnprocessableEntityResponse({ type:
ApiErrorBody, description })` listing both codes.
- `pnpm --filter @archipelago/api openapi:generate` regenerates `packages/api-client/openapi.json`
  and `src/generated`. Both are committed, and `test/openapi.e2e-spec.ts` guards against drift.

### Shared vectors

None. ADR-004 applies only to a rule a web form mirrors. The token is never typed by a user: the web
page passes the query parameter through unchanged, and US-01-06-web has no Zod rule for it.

### Test levels (api-patterns §3)

| AC         | Level       | What                                                                                                                                                              |
| ---------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1, AC-2 | unit        | `IssueVerificationEmail` with fakes: issue and send, locale, link, skip Verified or missing, send error propagates                                                |
| AC-1       | unit        | `verificationEmail` en and uk: subject, CTA, 24 h note, fallback URL, security note; HTML has no `<img>` and no external URL other than the link                  |
| AC-1, AC-3 | integration | Handler through the outbox with Mailpit: one email, correct link, stored hash = SHA-256 of the token from the link, earlier unused token invalidated; log capture |
| AC-3       | unit        | Generator: 43-char base64url, hex digest, two calls differ                                                                                                        |
| AC-4–AC-5  | unit        | `verificationOutcome` incl. the exact boundary `now == expiresAt` (FakeClock)                                                                                     |
| AC-4–AC-6  | integration | Repository and `VerifyEmail`: consume once, invalidated → invalid, verified_at kept, N parallel → one winner                                                      |
| AC-4, AC-5 | e2e         | `POST /api/v1/auth/verify-email`: 204, 422 for both codes, 400 `validation_failed`, no GET route, no session needed; log capture                                  |
| AC-7       | unit        | `parseIdentityConfig` accept/reject list above; messages never contain the value                                                                                  |

## Open points

Non-blocking, for planning and the gate:

1. **Superseded tokens → `verification_link_invalid`.** D-01-30 names "unknown or already used".
   This spec also treats an invalidated (superseded) token as invalid, whatever its expiry. That
   follows BR-004 ("a new token invalidates prior unused ones"). Confirm at the gate.
2. **`WEB_BASE_URL` must be set wherever `IdentityModule` boots:**
   - the git-ignored `apps/api/.env`, which int and e2e tests read through `dotenv`;
   - any unit test that compiles `IdentityModule` with `ignoreEnvFile`;
   - production compose.

   Because `IdentityModule` now imports `EmailModule`, a test that compiles it alone also needs
   `SMTP_URL` and `EMAIL_FROM`. `OutboxPoller` is already overridden as inert in `e2e-app.ts` and
   the registration and outbox test modules, so registration tests do not start sending. There is
   no `.github/workflows` today. A change to the production env needs its own review
   (AGENTS.md §7).

3. **Old events.** `identity.user_registered` events written before this handler existed failed with
   `OUTBOX_NO_HANDLER` and are `FAILED` after 5 attempts. They are not replayed. Those users can use
   resend (US-01-14-api).
4. **Extra email on retry** (D-01-12). If SMTP accepts the message but `recordDelivered` fails, the
   retry sends a second link and the first one stops working. This was accepted at D-01-12.
5. **Token rows are never deleted** (out of scope). The table grows by about one row per
   registration or resend.
6. **Email copy** above is a draft for the human's approval (C3), including the Account-page line.
7. Constant-time comparison (epic §7.3) is not applicable here: lookup is by the hash under a unique
   index, and no secret is compared in application code.
