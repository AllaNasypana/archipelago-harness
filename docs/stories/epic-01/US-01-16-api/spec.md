---
artifact_type: specification
story: US-01-16-api
layer: api
version: 4
status: APPROVED
risk: high
updated_at: 2026-11-23T20:00:11Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/clarification.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f595312fc8e5 }
feedback:
  - {
      at: 2026-11-23T19:18:56Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-16-api/spec-review.md,
      version: 1,
    }
  - {
      at: 2026-11-23T19:54:43Z,
      from: TEST_FIRST,
      key: specification_gap,
      path: docs/stories/epic-01/US-01-16-api/tests.md,
      version: 1,
    }
---

# US-01-16-api — Sign in or register with Google

## Summary

A new public endpoint lets the BFF finish "Continue with Google". It takes the authorization code,
PKCE verifier and nonce, and NestJS exchanges the code with Google and verifies the ID token. It
then signs in the account already linked to that Google `sub`, or creates a Verified,
password-less account with its Workspace, OWNER Membership and Google identity in one Unit of Work.
It returns the same credentials as email sign-in plus `isNewAccount`. Every other outcome is one
generic `401`, and the endpoint is throttled per client.

## Acceptance criteria

Story ACs map to spec ACs as follows:

- story AC-1 → AC-1, AC-2 → AC-2, AC-3 → AC-3, AC-4 → AC-5, AC-5 → AC-6;
- AC-4 comes from clarification A2;
- AC-7 comes from C5, C6 and the Spec checklist.

- **AC-1** Given a valid authorization result whose `sub` is already linked to an account, when
  the endpoint is called, then it answers `200` with credentials for that account and
  `isNewAccount: false`. The account's `session_generation` is bumped, every open session is
  revoked in the same transaction, and the stored email and name stay unchanged. This holds
  whatever `email_verified` says. _(GOOG-AC-04, GOOG-AC-09, GOOG-05, GOOG-06, SES-01, BR-003,
  BR-033, ADR-010, C3)_
- **AC-2** Given a valid authorization result for an unknown `sub` with `email_verified === true`,
  a D-01-11-valid email, and no account with that normalized email, then one transaction commits
  all of the following. It answers `200` with credentials and `isNewAccount: true`.
  - A User:
    - `email` set to the Google email, trimmed, and `emailNormalized`;
    - `emailVerifiedAt = now`, `passwordHash = null`, `termsAcceptedAt = now`;
    - `verificationEmailRequestedAt = null`;
    - `timeZone` resolved by REG-05 (UTC fallback);
    - `fullName` built by the Full Name rule.
  - A personal Workspace and an OWNER Membership.
  - An `external_identities` row (`GOOGLE`, `sub`, `email_at_link` = the same trimmed email as
    `users.email`, `linked_at = now`).
  - The `identity.user_registered` outbox event.
  - The first session (generation 0).

  When the event is dispatched, no verification email is sent. _(GOOG-AC-02, GOOG-AC-03, GOOG-03,
  REG-03, REG-05, BR-001, BR-006, D-01-17, D-01-27, A10, Q7)_
- **AC-3** Each of these cases answers `401 google_sign_in_failed` with no `fieldErrors`, and
  creates, links and revokes nothing:
  - the code exchange fails (non-2xx, network error, timeout, or no `id_token`);
  - the ID token fails the signature, `alg`, `iss`, `aud` (including `azp`, when present) or
    `exp` check;
  - `nonce` differs from the request's;
  - `sub` is missing;
  - for an unknown `sub`:
    - `email_verified` is not `true`;
    - the email is missing or fails D-01-11;
    - an account with that normalized email exists.

  The status and code are identical for every case. _(GOOG-AC-08, GOOG-07, epic §7.13, BR-005,
  BR-033, ADR-002 §3, ADR-008, A1, A3, story Notes)_
- **AC-4** Given two concurrent first calls for one new `sub`, then afterwards exactly one User,
  Workspace, OWNER Membership, identity row and `identity.user_registered` event exist for it, and
  neither call answers `500`. Exactly one call answers `200` with `isNewAccount: true`. The other
  answers either `401 google_sign_in_failed` (its `sub` lookup ran before the first call
  committed) or `200` with `isNewAccount: false` as in AC-1 (its lookup ran after). A later call
  with that `sub` signs in (AC-1). _(NFR-003, BR-001, BR-033, A2)_
- **AC-5** Given the client's `google_sign_in` counter is exhausted, then the call answers
  `429 rate_limited` with `Retry-After`, and Google is not called. Each AC-3/AC-4 failure counts
  for that client. A success is not counted: it gives back only its own reservation
  (`clearAfterSuccess`), so the client counter keeps every earlier failure and does not grow; it
  is not deleted or reset. Any other error before the commit releases the reservation; an error
  after the commit releases nothing. _(GOOG-AC-09, GOOG-06, api-patterns §9, C4)_
- **AC-6** Given any call:
  - The code, code verifier and nonce, and Google's ID, access and refresh tokens, are never
    persisted, logged or returned.
  - The Google email and name, the request body, and `jose`/`fetch` error messages are never
    logged. The email and name are stored only as AC-2 states.

  Log lines carry only the fields in the Logging table. _(GOOG-AC-10, NFR-001, NFR-004,
  AGENTS.md §7, ADR-007)_
- **AC-7** Configuration and input are checked before any Google call:
  - **Startup config:** startup is aborted when `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` or
    `GOOGLE_REDIRECT_URI` is missing or invalid, or when a `GOOGLE_SIGN_IN_*` value breaks the
    throttle rules. The message names the variable only. _(ADR-002 §7, api-patterns §2, C5, C6)_
  - **Request body:** a body that is not an object, or has a missing, wrong-type, out-of-bounds,
    pattern-breaking or extra field (including `redirectUri`), answers `400 validation_failed`
    with `fieldErrors`, and Google is not called. _(ADR-002 §2, ADR-008, api-patterns §7, C6,
    clarification Spec checklist)_

## Out of scope

- Linking a Google identity to an existing account with the same email (GOOG-04, GOOG-AC-05…07),
  and password-less email sign-in and reset (GOOG-AC-11, 12). These belong to US-01-17-api; here
  an existing email is the generic failure (AC-3).
- The BFF start/callback routes, `state`, flow cookie, redirects and the GOOG-07 message
  (US-01-11-web).
- Deletion re-authentication (`intent=reauth`, ADR-002 §6, GOOG-08), which belongs to EPIC-09.
- Updating the stored email or name from later Google sign-ins (GOOG-05: never).

## Design — api

### Endpoints

| Method | Path                                | Auth                                  | Success                              | operationId        |
| ------ | ----------------------------------- | ------------------------------------- | ------------------------------------ | ------------------ |
| `POST` | `/api/v1/auth/google/sign-in` | public (private API behind the BFF, AGENTS.md §3.5) | `200` `GoogleSignInResponseDto` | `signInWithGoogle` |

- One endpoint for both sign-in and creation (GOOG-01, UF-08). US-01-17-api adds its link branch
  inside the resolution step without changing the contract (`isNewAccount: false` there).
- `X-Client-Ip` header (optional, BFF-set), documented with `@ApiHeader` exactly as on
  `register` / `sign-in` (D-01-16, api-patterns §9).
- Owner: `workflows/registration` (story Notes). The create branch is cross-module, so its
  controller, DTOs and use case live there (api-patterns §1). Files:
  - `google-sign-in.controller.ts`
  - `google-sign-in.request.dto.ts`
  - `google-sign-in.response.dto.ts`
  - `continue-with-google.ts`

  They are registered in `RegistrationModule`.

### Request DTO — `GoogleSignInRequestDto`

Strings are never trimmed or normalized, because they are machine values produced by the BFF.
Lengths are UTF-16 units (`MinUtf16Length` / `MaxUtf16Length`, api-patterns §7).

| Field          | Type      | Rules (`class-validator`)                                                                                        | Why                                                                                                     |
| -------------- | --------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `code`         | string    | `@IsString()`, `@MinUtf16Length(1)`, `@MaxUtf16Length(2048)`, `@Matches(/^[\x21-\x7E]+$/)` (visible ASCII only) | Opaque Google code. The upper bound is a transport limit, and Google validates the code itself.         |
| `codeVerifier` | string    | `@IsString()`, `@Matches(/^[A-Za-z0-9\-._~]{43,128}$/)`                                                          | RFC 7636 §4.1 `code_verifier` grammar.                                                                  |
| `nonce`        | string    | `@IsString()`, `@Matches(/^[A-Za-z0-9\-._~]{22,128}$/)`                                                          | BFF-generated random value; at least 22 base64url characters (≥ 128 bits); transport upper bound 128. |
| `timeZone`     | `unknown` | `@Allow()`, optional                                                                                             | As in `RegisterRequestDto`: `resolveTimeZone` (REG-05) never rejects and falls back to UTC.             |
| `locale`       | `unknown` | `@Allow()`, optional                                                                                             | As in `RegisterRequestDto`: only the outbox event locale, normalized there (`en` \| `uk`, else `en`).   |

- Other rules:
  - no `redirectUri` field (C6, ADR-002 §2, §7);
  - extra properties get `400 validation_failed` through the global pipe (`forbidNonWhitelisted`);
  - a constraint code from `@Matches` is `matches`.
- OpenAPI:
  - `code` and `codeVerifier` carry `@ApiProperty` `minLength`, `maxLength` and `pattern`;
  - `nonce` carries `@ApiProperty` `pattern` (not secret);
  - `timeZone` and `locale` are documented as in `RegisterRequestDto`.

### Response DTO — `GoogleSignInResponseDto`

| Field                  | Type                 | Note                                                  |
| ---------------------- | -------------------- | ----------------------------------------------------- |
| `accessToken`          | string               | HS256 JWT (ADR-010)                                   |
| `accessTokenExpiresAt` | string (`date-time`) |                                                       |
| `refreshToken`         | string               | Opaque; only its SHA-256 is stored                    |
| `sessionExpiresAt`     | string (`date-time`) | Absolute session deadline                             |
| `isNewAccount`         | boolean              | `true` only when this call created the account (AC-2) |

These are the same four fields as `SignInResponseDto` / `RegisterResponseDto`, so the BFF builds
its session the same way (GOOG-06). The class is its own, not an extension, matching the
registration workflow's existing pattern.

### Errors (ADR-008 `ApiError`)

| Status | Code                    | When                                                                                       |
| ------ | ----------------------- | ------------------------------------------------------------------------------------------ |
| `400`  | `validation_failed`     | Body not an object, missing, wrong type, bounds, pattern or extra field (`fieldErrors`) |
| `401`  | `google_sign_in_failed` | Every AC-3 cause and a refused AC-4 second call; no `fieldErrors`, the same for all (BR-005, A1) |
| `429`  | `rate_limited`          | `google_sign_in` client throttle; `Retry-After` header (api-patterns §7, §9)              |
| `500`  | `internal_error`        | Database or other unexpected error (logged once by the filter)                            |

- The BFF maps `401 google_sign_in_failed` to the GOOG-07 message. It must not treat this code as
  "session ended": only `session_invalid` and `session_expired` mean that (ADR-008 401 split).
- Domain error: `GoogleSignInFailedError` (`code = 'google_sign_in_failed'`) in
  `identity/domain/errors.ts`, exported through `identity/contracts`. It has a `reason` from a
  closed set, used only for logging:
  - `exchange_failed`, `id_token_invalid`, `nonce_mismatch`;
  - `email_unverified`, `email_unusable`, `account_exists`.

  The A2 race, when the second call's lookup ran before the first call committed, maps to
  `account_exists`.

### Authorization

- The endpoint is public. NestJS is private, and only the BFF calls it (AGENTS.md §3.5). It has no
  session guard and touches no resource of a caller.
- The authenticated subject is decided only by the verified ID token's `sub` (GOOG-05). Nothing in
  the request body identifies an account.

### Domain rules and ownership

**Resolution (BR-033, UF-08 step 4, C3)** runs in the `continue-with-google` workflow, in one Unit
of Work after the claims are verified:

1. If `(GOOGLE, sub)` is known, sign in (AC-1). Email and `email_verified` are ignored
   (ADR-002 §3: `email_verified` is required only to create or link).
2. Otherwise, if `email_verified !== true`, fail with `email_unverified`.
3. Otherwise, if the email is not a string, or after `trim()` fails `isEmailAddress` or exceeds 254
   units, fail with `email_unusable`. Source: GOOG-AC-12 requires Forgot Password to work for a
   Google-only account, and `RequestPasswordResetRequestDto` accepts only a D-01-11 §3 email
   (`@IsEmailAddress()`, `@MaxUtf16Length(254)`). An account with any other email could never
   reset its password.
4. Otherwise, insert the User. A unique violation on `email_normalized` fails with
   `account_exists`. This is the US-01-17-api link point; until then it is a failure (story
   Notes). Steps 2 and 3 give the same outward answer as step 4, so their order is unobservable.
5. Insert the identity row with `email_at_link` = the trimmed email stored in `users.email`. A
   unique violation on `(provider, subject)` fails with `account_exists` (A2).
6. Create the session (generation 0). Call `clearAfterSuccess` (the success is not counted,
   AC-5). The workflow creates the personal
   Workspace and OWNER Membership (`PersonalWorkspaces.createPersonal`) and enqueues
   `identity.user_registered` with `ids: { userId }` and the request's `locale`.

**Claim checks (epic §7.13, ADR-002 §3, C2)** are split so that every check is testable at its own
level:

| Check                                                                                            | Where                                                                                                  |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Code exchange: POST `https://oauth2.googleapis.com/token`, form body with `grant_type=authorization_code`, `code`, `code_verifier`, `client_id`, `client_secret`, `redirect_uri` (the configured string as given, never re-serialized through `URL`) | `identity/infrastructure/google-oidc-identity-provider.ts` (`fetch`) |
| Signature against Google JWKS `https://www.googleapis.com/oauth2/v3/certs`, `algorithms: ['RS256']`, `issuer: ['https://accounts.google.com', 'accounts.google.com']`, `audience: GOOGLE_CLIENT_ID`, `exp` with `currentDate: clock.now()` and no clock tolerance | same adapter, `jose` `createRemoteJWKSet` + `jwtVerify` |
| `azp`, when present, equals `GOOGLE_CLIENT_ID` (OIDC Core §3.1.3.7; `jose` accepts an `aud` array that merely contains the client ID) | same adapter, after `jwtVerify`; a mismatch is `id_token_invalid` |
| `sub` is a non-empty string ≤ 255 units (OIDC Core §2), `nonce` equals the request's (exact string match) | `identity/domain/google-claims.ts` (pure), called by the identity application service |
| `email_verified === true` (boolean only), email usable (step 3)                                  | same domain function, applied only to the create branch                                               |

- **Port `GoogleIdentityProvider`** (`identity/application/google-identity-provider.ts`):
  `authenticate({ code, codeVerifier }): Promise<GoogleIdTokenClaims>`.
  - It resolves to the raw verified claims: `sub`, `nonce`, `email`, `email_verified`, `name`,
    `given_name`, `family_name`, typed `unknown` where Google may omit them.
  - It throws `GoogleSignInFailedError` with reason `exchange_failed` (no `id_token`, non-2xx,
    network error or timeout) or `id_token_invalid` (any `jose` verification error).
  - Google's access and refresh tokens in the token response are never read further or returned
    (GOOG-AC-10).
- **Adapter testability:** the constructor takes `{ clientId, clientSecret, redirectUri }`, the
  `Clock`, a `fetch` function and a JWKS key resolver (`JWTVerifyGetKey`). Production passes
  global `fetch` and `createRemoteJWKSet(...)`. A unit test passes a stub `fetch` and a local key
  set (`createLocalJWKSet`) with tokens signed by a generated RSA key, which proves each AC-3
  signature, `iss`, `aud`, `azp` and `exp` rejection against the real adapter. Integration and e2e tests
  replace the port with a fake provider (ADR-002 Consequences).
- **Timeouts (A3, D-01-25):**
  - token request: `AbortSignal.timeout(2000)`;
  - `createRemoteJWKSet(..., { timeoutDuration: 2000 })`.

  The worst case for Google I/O is therefore about 4 s, under the BFF's 5 s call timeout. A
  timeout is `exchange_failed` (token request) or `id_token_invalid` (JWKS fetch).

**Full Name (GOOG-03, A10, BR-006, D-01-11 §4, D-01-17):** pure
`identity/domain/google-full-name.ts`, unit-tested.

- Candidates, in order:
  1. `name`;
  2. the non-empty trimmed `given_name` and `family_name` joined by one space (either alone
     counts);
  3. the email local part (before the last `@`);
  4. the whole email.

  A claim that is not a string is absent.
- Each candidate is processed as follows:
  1. `trim()`.
  2. Cut to 100 UTF-16 units. If unit 100 would split a surrogate pair, cut to 99.
  3. `trimEnd()`.

  A candidate counts as absent if the result has fewer than 2 units or contains a `\p{Cc}`
  character (`hasControlCharacter`).
- The whole email is always ≥ 3 ASCII units after step 3 of the resolution, so a valid name
  always exists, and the result always passes `RegisterRequestDto`'s `fullName` rules.

**Session (GOOG-06, SES-01, ADR-010, api-patterns §8)** is set in the same transaction for each
branch:

- Sign-in:
  - `advanceSessionGenerationOf(userId)` (new, unconditional `UPDATE … SET session_generation =
    session_generation + 1 … RETURNING`, which locks `users`);
  - then `SessionRepository.revokeOpen`, then `create` with the new generation, then
    `clearAfterSuccess`.
  - Lock order: `users` → client counter.
- Creation: generation 0, as in registration.
- Access tokens are issued after commit.

**Throttle `google_sign_in` (C4, api-patterns §9):** the policy is client-scope only and is
reserved with `AttemptThrottle.reserve` (its own Unit of Work) before the exchange.

| Outcome                                                                 | Reservation                                          |
| ----------------------------------------------------------------------- | ---------------------------------------------------- |
| Refused by the throttle                                                 | none taken; `429`, no Google call                    |
| Any `GoogleSignInFailedError` (exchange, token, nonce, create-branch refusals, refused A2 second call) | kept (counted failure)                               |
| Success (AC-1 or AC-2)                                                  | `clearAfterSuccess` inside the success transaction: gives back this call's reservation; earlier failures stay |
| Any other error before the commit (in `begin` or the Unit of Work: database, unexpected) | `release` (best effort), then `500`                  |
| Any error after the commit (`issueCredentials`)                         | nothing (already given back in the transaction), `500` |

**Identity application contract.** New `GoogleSignIn` class in `identity/application/`, exported
from `identity/contracts` and from `IdentityModule.exports`. It is the workflow's only entry into
`identity` for this flow:

| Method                                                          | Runs                     | Does                                                                                                                     |
| --------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `begin({ code, codeVerifier, nonce, clientKey })` → `PendingGoogleSignIn` | outside any transaction | reserve, `provider.authenticate`, `sub` and `nonce` check; on `GoogleSignInFailedError` keeps the reservation; on any other error releases it |
| `signInKnown(pending, now, tx)` → `SignedInAccount \| null`     | workflow's Unit of Work  | find by `(GOOGLE, sub)`; if found: bump generation, revoke open, create session, `clearAfterSuccess`                         |
| `create(pending, { timeZone, now }, tx)` → `SignedInAccount`    | workflow's Unit of Work  | steps 2–5 of the resolution, then the first session and `clearAfterSuccess`                                                  |
| `issueCredentials(account, now)` → `RegistrationCredentials`    | after commit             | access JWT for the account's session and generation                                                                      |
| `abandon(pending)`                                              | after a non-domain error in the Unit of Work | `release`, best effort                                                                                   |

- `PendingGoogleSignIn` is opaque to the workflow: the reservation plus the verified claims.
- `SignedInAccount` is `{ userId, session: { sessionId, generation, refreshToken, times } }`.
- `AccountRegistration` is not changed; its `begin` hashes a password, which this flow has
  none of.

**Workflow `ContinueWithGoogle`** (`workflows/registration/continue-with-google.ts`):

1. `pending = google.begin(...)`.
2. `unitOfWork.run(tx => { known = signInKnown(...); if (known) return { known, isNewAccount:
   false }; created = create(...); workspaces.createPersonal(created.userId, tx);
   outbox.enqueue(...); return { created, isNewAccount: true } })`.
3. On an error thrown by step 2 that is not a `GoogleSignInFailedError`, call `abandon`, then
   rethrow. `begin` releases its own reservation on such an error (step 1), so the workflow does
   not wrap it.
4. `issueCredentials`, and return it with `isNewAccount`. An error here (after the commit) is not
   caught: the reservation was already given back in the transaction, so nothing is released (as `RegisterAccount`).

`now` comes from `Clock` and is taken once, after `begin`.

**No verification email (GOOG-03, ADR-002 §5, D-01-12, Q7):** the event keeps D-01-12's payload
(type, IDs, locale), unchanged as ADR-002 §5 states. `IssueVerificationEmail` already returns
`'skipped'` for an account with `emailVerifiedAt` set.

### Persistence (`app` schema, `identity` module)

```prisma
enum IdentityProvider {
  GOOGLE

  @@map("identity_provider")
}

/// A linked external sign-in (BR-033, ADR-002 §4). No provider token is ever stored (GOOG-AC-10).
model ExternalIdentity {
  id          String           @id @default(dbgenerated("uuidv7()")) @db.Uuid
  userId      String           @map("user_id") @db.Uuid
  provider    IdentityProvider
  subject     String           @db.VarChar(255)
  emailAtLink String           @map("email_at_link")
  linkedAt    DateTime         @map("linked_at") @db.Timestamptz(3)
  user        User             @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@unique([provider, subject])
  @@unique([userId, provider])
  @@map("external_identities")
}
```

- `User` gets the back-relation `externalIdentities ExternalIdentity[]`.
- `users.password_hash` is already nullable, so there is no change to `users`.
- `@@unique([provider, subject])` enforces "one Google identity → one account" (GOOG-05, A2).
  `@@unique([userId, provider])` enforces "one account → at most one Google identity" (GOOG-05),
  for US-01-17-api's link.
- Migration `prisma/migrations/<timestamp>_add_identity_external_identities`: `CREATE TYPE`,
  `CREATE TABLE`, the two unique indexes and the FK. It is additive only, and existing rows are
  not touched.
- **Port changes:**
  - `NewUser.passwordHash: string | null`.
  - `NewUser.emailVerifiedAt: Date | null` (new; registration passes `null`).
  - `NewUser.verificationEmailRequestedAt: Date | null` (Google passes `null`, D-01-32: no
    verification email was requested).
  - `AccountRepository.advanceSessionGenerationOf(userId, tx): Promise<number>` (new).
  - New port `ExternalIdentityRepository` (`identity/application/`) with:
    - `findUserIdBySubject(provider, subject, tx)`;
    - `insert({ userId, provider, subject, emailAtLink, linkedAt }, tx)` (`emailAtLink` = the
      trimmed email written to `users.email`), which throws
      `GoogleSignInFailedError('account_exists')` on a `(provider, subject)` unique violation.

    Its Prisma adapter is `identity/infrastructure/prisma-external-identity-repository.ts`.
- The `insertUser` unique violation keeps throwing `EmailAlreadyRegisteredError`. `GoogleSignIn`
  maps it to `account_exists`.

### Configuration

The following go in `identity-config.ts` (`IdentityConfig.google`, `IdentityConfig.googleSignInThrottle`)
and in `IDENTITY_ENV`. They are validated at startup, and an `IdentityConfigError` message names
the variable only (C5, C6, api-patterns §2).

| Variable                                                                                                   | Rule                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID`                                                                                         | required, non-empty                                                                                                                   |
| `GOOGLE_CLIENT_SECRET`                                                                                     | required, non-empty (no 32-byte minimum: Google issues it)                                                                            |
| `GOOGLE_REDIRECT_URI`                                                                                      | required. It must be an absolute URL that is `https`, or `http` with hostname `localhost`, and has no credentials or fragment. The raw string is kept and sent as given. |
| `GOOGLE_SIGN_IN_CLIENT_FREE_FAILURES`, `GOOGLE_SIGN_IN_BASE_WAIT_SECONDS`, `GOOGLE_SIGN_IN_MAX_WAIT_SECONDS`, `GOOGLE_SIGN_IN_COUNTER_EXPIRY_SECONDS` | optional positive integers, defaulting to registration's: 10, 30, 900, 900. Startup enforces `base ≤ max ≤ expiry` (`throttleWaits`). |

- The policy name constant is `GOOGLE_SIGN_IN_POLICY_NAME = 'google_sign_in'` in
  `domain/throttle-policy.ts`.
- These files must carry the values, or int and e2e boot fails:
  - `apps/api/.env.example`: placeholders `GOOGLE_CLIENT_ID="change-me.apps.googleusercontent.com"`,
    `GOOGLE_CLIENT_SECRET="change-me"`,
    `GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback"` (the BFF callback of
    ADR-002 §2), and the four `GOOGLE_SIGN_IN_*` defaults.
  - `apps/api/vitest.config.integration.ts` and `apps/api/vitest.config.e2e.ts`: test-only
    defaults in `env`, as for `THROTTLE_KEY_SECRET`. Every int spec that imports
    `IdentityModule` depends on these.
  - `apps/api/src/modules/identity/infrastructure/identity-config.spec.ts`: its base env gains
    the three required values. This adapts an existing test to a new required variable; it does
    not weaken the test.
  - `apps/api/README.md`: next to the `THROTTLE_KEY_SECRET` note in the setup block, add
    "Existing .env: add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI`
    (placeholders from `.env.example`) or the API refuses to start." The root `README.md` is not
    touched.
  - CI: `.github/workflows/` holds no workflow yet, so there is nothing to change. A future CI
    workflow needs the same placeholders.
- `generate-openapi.ts` runs in preview mode with no providers instantiated, so it needs no
  Google values.

### Side effects

- `identity.user_registered` is enqueued in the creation transaction (AGENTS.md §3.10). Its handler
  skips the email for this Verified account (see above). No other email, and no outbox event, on
  sign-in.
- The only outbound calls are to Google (token endpoint, JWKS), both before the Unit of Work.
  JWKS keys are cached by `jose` in memory.

### Logging (ADR-007, NFR-004)

| Event                     | Level  | Message (constant)              | Fields                                                                                |
| ------------------------- | ------ | ------------------------------- | ------------------------------------------------------------------------------------- |
| account created           | `log`  | `user registered with google`   | `userId`                                                                              |
| signed in                 | `log`  | `user signed in with google`    | `userId`                                                                              |
| generic failure           | `warn` | `google sign-in refused`        | `reason` (closed set above)                                                           |
| throttled                 | `warn` | `google sign-in throttled`      | `scope`, `failureCount`, `retryAfterSeconds`                                          |

- The following are never logged:
  - the request body;
  - the code, verifier or nonce;
  - any token;
  - the Google email or name;
  - a `jose` or `fetch` error message.
- `reason` is a new allowlisted field. It is promoted to api-patterns §6 at acceptance (ADR-007
  "added by the story that needs it").

### Shared vectors

None. No web form mirrors these fields: the BFF generates `code`, `codeVerifier` and `nonce`
itself, and `timeZone` and `locale` have no rejection rule (ADR-004 applies only to mirrored form
rules).

### OpenAPI

- The decorators come from the classes above:
  - `@ApiOperation({ operationId: 'signInWithGoogle' })`;
  - `@ApiOkResponse(GoogleSignInResponseDto)`;
  - `@ApiBadRequestResponse`;
  - `@ApiUnauthorizedResponse` with description `` `google_sign_in_failed`. ``;
  - `@ApiTooManyRequestsResponse` with `Retry-After`;
  - `@ApiHeader('X-Client-Ip')`.
- Run `pnpm --filter @archipelago/api openapi:generate`, and commit `packages/api-client/openapi.json`
  together with the regenerated `src/generated`. `test/openapi.e2e-spec.ts` guards drift
  (api-patterns §7).

### Test levels (for planning)

| AC   | Level                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | int: fake provider. Covers revoke and the generation bump, `email_verified: false` still signs in, and email/name unchanged. e2e: `200` shape                                   |
| AC-2 | int: all rows in one transaction, plus a rollback when the Workspace or outbox write fails (test-only fixtures, api-patterns §3), and a handler `skipped`. unit: Full Name rule  |
| AC-3 | unit: adapter (stub `fetch`, local JWKS; incl. an `azp` mismatch) and `google-claims` domain. int: existing email creates nothing. e2e: `401` body                              |
| AC-4 | int: two concurrent calls with one new `sub` (`Promise.all`, real database, fake provider). Assert the row and event counts, no `500`, exactly one `isNewAccount: true`, and that the other result is one of the two allowed outcomes; then a later call signs in. No interleaving is forced, so the test is deterministic whichever branch the second call takes. int: `ExternalIdentityRepository.insert` with a taken `(provider, subject)` throws `account_exists` |
| AC-5 | unit: the outcome table on `GoogleSignIn` and `ContinueWithGoogle` (UoW error → `abandon`; `issueCredentials` error → no `release`). int or e2e: failures, then a success, then failures from one client are refused (`429`) at the same failure as without the success in between (the success neither resets nor adds to the count). e2e: `429` + `Retry-After` with `uniqueClientIp()` |
| AC-6 | int with `JsonLogger` capture (no code, verifier, nonce or email in log lines). unit: adapter never surfaces Google tokens. Schema check: `external_identities` has no token column |
| AC-7 (config) | unit: `identity-config.spec.ts`                                                                                                                                        |
| AC-7 (body)   | e2e/unit: DTO validation incl. extra field (`redirectUri`), verifier and nonce bounds; Google not called                                                                        |

## Feedback addressed

Spec-review v1 (2026-11-23T19:18:56Z, `changes_required`):

| #   | Finding                                                 | Change                                                                                                                                                                                                    |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking: AC-4 promised a `401` the design cannot force | AC-4 restated as the guaranteed invariant: one of each row and event, no `500`, exactly one `isNewAccount: true`, the other call `401` or an AC-1 sign-in. Errors table, reason note and AC-4 test level aligned. |
| F2  | `email_unusable` cited D-01-15                          | Applied: Resolution step 3 now cites GOOG-AC-12 + D-01-11 §3 + `RequestPasswordResetRequestDto`.                                                                                                          |
| F3  | ADR-002 text differed from the spec                     | Resolved upstream: ADR-002 amended (`e7e72ecfe7d7`: §2 no `redirectUri`, §3 `email_verified` only to create or link, §5 event unchanged, §7, options settled). Pin refreshed, citations added, the "ADR text differs" open point removed. |
| F4  | AC-7 mixed config and DTO validation                    | Partly applied: AC-7 now has two labelled parts (startup config, request body) with separate test-level rows; kept as one AC to stay within the spec-writer AC limit (~7).                                 |
| F5  | `abandon` scope not limited to before commit            | Applied: AC-5, the throttle outcome table, the `GoogleSignIn` table and workflow steps 3–4 say a release happens only for a non-domain error before the commit; an error after it releases nothing.        |
| F6  | `apps/api/README.md` note for the new variables         | Applied: added to the Configuration file list; root `README.md` untouched.                                                                                                                                |
| F7  | `email_at_link` had no value rule                       | Applied: the trimmed Google email, the same value as `users.email` (AC-2, Resolution step 5, port).                                                                                                       |
| F8  | optional `azp` check                                    | Applied: `azp`, when present, must equal `GOOGLE_CLIENT_ID` (adapter, `id_token_invalid`, one unit case); listed under derived choices for the owner.                                                     |

TEST_FIRST tests.md v1 (2026-11-23T19:54:43Z, `specification_gap`):

| #   | Finding                                                                 | Change                                                                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | AC-5 said a success "clears" the client counter; the design used `clearAfterSuccess` | Owner decided (2026-11-23): a success is not counted. AC-5, Resolution step 6, the throttle outcome table, the `GoogleSignIn` table and workflow step 4 now say `clearAfterSuccess` gives back the call's own reservation and keeps earlier failures (api-patterns §9, as sign_in's client scope and registration; clarification Q4). The AC-5 test-level row names the observable check. |

## Open points

- **ADR-002** is `Accepted` and amended (`e7e72ecfe7d7`). This spec now matches its text: no
  `redirectUri` from the BFF (§2, §7), `email_verified` only to create or link (§3), the
  `UserRegistered` event unchanged (§5), `jose` + `fetch` (options settled). The D-01-08
  precondition for approving this spec is met.
- **Contract for US-01-11-web:**
  - its `GOOGLE_REDIRECT_URI` must equal NestJS's per environment;
  - `nonce` and `codeVerifier` must match the patterns above, so generate 32 random bytes,
    base64url;
  - it routes on `isNewAccount`;
  - it maps `401 google_sign_in_failed` to GOOG-07, not to "session ended".
- **Choices that are derived rather than stated in the documents.** The reviewer and owner should
  check them:
  - a Google email failing D-01-11 is a generic failure (`email_unusable`, from GOOG-AC-12);
  - given or family name alone counts as "given + family name";
  - a candidate with a control character is skipped;
  - the 2 s Google timeouts;
  - the `azp` check (OIDC Core hardening, not listed in ADR-002 §3);
  - A2 says the second concurrent call "gets the generic failure"; AC-4 also allows it to sign in
    by `sub` when its lookup runs after the first call commits (READ COMMITTED). Both outcomes
    keep one account; the sign-in revokes the first call's session (SES-01).
- **A Google sign-in always revokes earlier sessions (SES-01)**, including the Session Recovery
  case. This is as in email sign-in.
- **Migration review.** The migration is additive, but AGENTS.md §7 asks for a task-appropriate
  review of database migrations. It is covered by this high-risk story's REVIEW.
