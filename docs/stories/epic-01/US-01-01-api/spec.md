---
artifact_type: specification
story: US-01-01-api
layer: api
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-13T16:22:28Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 9 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 0fd0c70ac820 }
feedback:
  - {
      at: 2026-11-13T16:16:05Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'Analyze the architecture and user story (US) requirements, and propose a solution',
    }
---

# US-01-01-api — Sign in with email and password

## Summary

A registered user signs in with email and password. NestJS issues an access JWT and an opaque
refresh credential for one new session and revokes every earlier session of that user (SES-01).
The story adds the `identity` account and session tables, Argon2id hashing (ADR-009), the API
error format (ADR-008) and the session guard that every protected operation will use (ADR-010).
ADR-008, ADR-009 and ADR-010 are `Accepted` (2026-11-13), so C0 is resolved.

## Proposed solution

The human asked at HUMAN_SPEC_APPROVAL for an analysis of the architecture and the story
requirements, and a proposed solution. This section is that proposal; the design sections below
give the detail.

### What the requirements demand

| Requirement                                                       | Consequence for the design                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| FR-002, SES-05: NestJS issues the credentials; the BFF holds them | Sign-in returns access + refresh tokens in the body; no cookie is set by NestJS            |
| BR-005, LOGIN-01, C1: never reveal whether an account exists      | One `401 invalid_credentials` body and exactly one hash verification on every failing path |
| SES-01, epic §6.3: a new sign-in kills every earlier credential   | Per-user generation + session rows, checked on every protected request (ADR-010)           |
| Concurrent sign-ins leave one session (clarification checklist)   | Generation bump under a row lock inside one transaction                                    |
| PWD-02, LOGIN-03: no strength rule, Unverified may sign in        | Sign-in validates only presence, type and a transport bound                                |
| NFR-004, ADR-007: no secrets in logs                              | No new log lines on the path; the error filter never logs bodies or tokens                 |

### Component map (module `identity` + technical HTTP layer)

| Layer / place              | Contents                                                                                                                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `identity/domain/`         | `normalizeEmail`; `InvalidCredentialsError`, `SessionInvalidError` (plain classes with a `code`); session-expiry rule                                                                          |
| `identity/application/`    | `SignIn` use case; ports `PasswordHasher`, `AccountRepository`, `SessionRepository`, `AccessTokenIssuer`, `RefreshTokenGenerator`; `AuthenticateAccessToken`                                   |
| `identity/infrastructure/` | Prisma adapters (`users`, `auth_sessions`); Argon2id adapter; HS256 JWT adapter; `crypto` refresh generator; config parsing                                                                    |
| `identity/presentation/`   | `AuthController` (`POST /auth/sign-in`), request/response DTOs, `SessionGuard`; maps domain errors to `ApiErrorException`                                                                      |
| `identity/contracts/`      | `SessionGuard` (re-export) and `AuthenticatedPrincipal { userId, sessionId }` — the only things other modules import                                                                           |
| `src/common/`              | `ApiError` type, `ApiErrorException` (status, code, fieldErrors?), the global exception filter and the `ValidationPipe` factory (ADR-008 places the filter here) — technical, no business rule |
| `src/configure-app.ts`     | `configureApp(app)`: `/api/v1` prefix, global pipe and filter; OpenAPI document setup; used by `main.ts` and e2e tests                                                                         |

Dependency direction: `presentation → application → domain`; `infrastructure → application`
(implements ports); `identity/presentation → common` (`ApiErrorException`);
`configure-app → common`. The filter never imports `identity`. No cycles, no
`forwardRef()` (AGENTS.md §3.6–3.8).

### Sign-in flow

1. `ValidationPipe` checks the DTO (`400 validation_failed` on failure; no verifier call).
2. `SignIn` normalizes the email and loads the account by `emailNormalized` (no transaction).
3. One `PasswordHasher.verify` — against the real hash, or the dummy hash for an unknown email or a
   `null` hash; failure → `InvalidCredentialsError` → `401 invalid_credentials`.
4. If `needsRehash`, the new hash is computed now (outside the transaction).
5. One `UnitOfWork.run`: bump `session_generation` (row lock), revoke open sessions, insert the new
   session, store the rehash if any.
6. After commit: sign the JWT, return tokens and expiries.

### Guard flow (every protected route)

1. Bearer token present.
2. HS256 signature and `exp` valid.
3. One query: session `sid` not revoked, `generation = gen`, user's `sessionGeneration = gen`.
4. Principal `{ userId, sessionId }` on the request. Any failure → `401 session_invalid`.

### Mandated vs chosen here

| Mandated by an Accepted ADR or decision (not re-decided)                                                            | Chosen by this spec (open to the human)                                                                          |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `ApiError` body, global filter, `ValidationPipe` + `exceptionFactory`, `ApiError` in OpenAPI (ADR-008)              | Transport bound 1024 on email and password (decision D1)                                                         |
| Argon2id, parameters, `PasswordHasher` port, dummy hash, rehash on sign-in (ADR-009)                                | Env var name `JWT_ACCESS_TTL_SECONDS` (decision D2)                                                              |
| `sessionGeneration`, `auth_session` rows, sign-in transaction, guard, HS256, test-only route (ADR-010)              | Codes for framework errors: `route_not_found`, `payload_too_large`, `unsupported_media_type`, `request_rejected` |
| `email` + unique `emailNormalized` (D-01-15); dummy-hash path (C1); fixtures, no registration (C2); 15-min TTL (C3) | Path `POST /api/v1/auth/sign-in`; response field names; `ApiErrorException` in `common/`                         |
|                                                                                                                     | Story stays one story; OpenAPI/client work kept minimal (decision D3)                                            |

## Acceptance criteria

Eight ACs: the five story ACs plus three clarified edge cases (validation AC-6, concurrency AC-7,
guard failures AC-8, split out per spec-review F7). That is one over the skill's ~7; the bulk is
placed here by the Consequences of ADR-008/009/010, and decision D3 gives the human the split
option.

- **AC-1** Given an account with a password, when `POST /api/v1/auth/sign-in` receives its email
  with any letter case and surrounding whitespace and the correct password, then the response is
  `200` with an access token, a refresh token and their expiry instants; a new `auth_sessions` row
  exists with the user's new generation, and the access token is accepted on a protected
  operation. _(FR-002, SES-05, D-01-15, C4)_
- **AC-2** Given an unknown email, a wrong password, or an account whose password is `null`, when
  sign-in is submitted, then each answers `401` with the identical body
  `{ "code": "invalid_credentials" }`, the password verifier runs exactly once (against the dummy
  hash for an unknown email or a `null` password), and no session row or generation changes.
  _(LOGIN-AC-02, LOGIN-01, BR-005, C1, A1)_
- **AC-3** Given a user signed in as session S1, when they sign in again (any device), then S1's
  access token is refused on a protected operation with `401 { "code": "session_invalid" }`, and
  S1's row has `revokedAt` set and a generation below the user's `sessionGeneration`, so its
  refresh credential cannot pass the same check. _(LOGIN-AC-07, SES-AC-08, SES-AC-11, SES-01,
  epic §6.3, ADR-010)_
- **AC-4** Given an Unverified account (`emailVerifiedAt = null`) with a password, when it signs in
  with correct credentials, then it succeeds exactly as in AC-1. _(LOGIN-AC-08, LOGIN-03)_
- **AC-5** Given an account whose password breaks BR-002 (e.g. `x`, or a string of spaces), when it
  signs in with that exact password, then it succeeds (no strength rule, no trimming of the
  password); and across AC-1, AC-2, AC-6 and AC-8 requests the captured logs contain neither the
  submitted password, the email, the password hash, the access token, the refresh token nor the
  session id. _(PWD-02, NFR-004, AGENTS.md §7, ADR-007, ADR-009, A4)_
- **AC-6** Given a body with a missing, empty (email: blank after trim), non-string or over-length
  field, or an unknown property, when sign-in is submitted, then the response is
  `400 { "code": "validation_failed", "fieldErrors": { <property>: [<constraint codes>] } }`; a
  body that is not valid JSON answers `400 { "code": "validation_failed" }` without
  `fieldErrors`. Neither path runs the password verifier. _(ADR-008, AGENTS.md §5)_
- **AC-7** Given two sign-ins of the same user that run concurrently, when both succeed, then
  exactly one of the two sessions is accepted by the guard afterwards, and the user's
  `sessionGeneration` rose by exactly 2. _(SES-01, ADR-010, clarification Spec checklist)_
- **AC-8** Given a protected operation, when it is called without an `Authorization` header, with
  a non-bearer scheme, a malformed token, a token signed with another secret, a token whose header
  names an algorithm other than HS256 (incl. `none`), or an expired token (per `Clock`), then each
  answers `401 { "code": "session_invalid" }` and no principal is attached. _(SES-AC-08, ADR-010,
  ADR-008, spec-review F7)_

## Out of scope

- Throttling and progressive slowdown, `429 rate_limited` (US-01-12-api).
- Refresh, rotation, the 30-day absolute and 7-day idle checks in the guard (US-01-04-api); this
  story only writes `absoluteExpiresAt` and `lastActivityAt` on the new row.
- Logout (US-01-05-api), password reset revocation (US-01-10-api), Google-only sign-in path
  (US-01-16/17-api), registration and email syntax rules (US-01-03-api, D-01-11), the account read
  (US-01-13-api), the BFF side (US-01-01-web).
- Clean-up of revoked `auth_sessions` rows (ADR-010: later operational task).

## Design — api

### Endpoints

| Method | Path                       | Auth | Success | Notes                                                 |
| ------ | -------------------------- | ---- | ------- | ----------------------------------------------------- |
| `POST` | `/api/v1/auth/sign-in`     | none | `200`   | `identity/presentation`; `@ApiTags('auth')`           |
| `GET`  | `/api/v1/test/protected`\* | JWT  | `200`   | **test-only**, registered in the e2e test module only |

\* Returns `{ "userId": "<uuid>" }` from the authenticated principal. Never registered in
`AppModule` (A3); US-01-13-api is the first production consumer of the guard.

`configureApp(app)` applies the `/api/v1` global prefix, the global `ValidationPipe` and the global
exception filter; `main.ts` and every e2e test call it, so tests exercise the production pipeline.

### Request DTO — `SignInRequestDto`

| Field      | Type     | `class-validator` / `class-transformer`                                              | Codes on failure                          |
| ---------- | -------- | ------------------------------------------------------------------------------------ | ----------------------------------------- |
| `email`    | `string` | `@Transform` trim (strings only), `@IsString()`, `@IsNotEmpty()`, `@MaxLength(1024)` | `is_string`, `is_not_empty`, `max_length` |
| `password` | `string` | `@IsString()`, `@IsNotEmpty()`, `@MaxLength(1024)`; **not trimmed**                  | `is_string`, `is_not_empty`, `max_length` |

- No email syntax rule (D-01-11 is OPEN and owned by US-01-03-api): a syntactically odd but
  non-blank email takes the unknown-email path (AC-2).
- No password strength or BR-002 length rule (PWD-02). The `1024` bound is a transport bound, not
  a product rule (decision D1).
- Length counts UTF-16 code units (`string.length`); email is trimmed **before** the length check;
  trimming uses `String.prototype.trim()` (Unicode whitespace). The password reaches the hasher
  exactly as received, no Unicode normalization (ADR-009).

**Global `ValidationPipe` options**, all set explicitly (ADR-008, AGENTS.md §5):

| Option                                      | Value                             | Why                                                                                                                        |
| ------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `whitelist`                                 | `true`                            | strip undeclared properties                                                                                                |
| `forbidNonWhitelisted`                      | `true`                            | unknown property → `400`, code `whitelist_validation`                                                                      |
| `forbidUnknownValues`                       | `true`                            | a body that is not an object of the DTO class is rejected                                                                  |
| `transform`                                 | `true`                            | runs `@Transform` (email trim) and yields DTO instances                                                                    |
| `transformOptions.enableImplicitConversion` | `false`                           | a number or boolean is never coerced to a string, so "non-string → 400" holds                                              |
| `stopAtFirstError`                          | `false`                           | all constraint codes per property                                                                                          |
| `validationError`                           | `{ target: false, value: false }` | the submitted password never travels in the error object (AC-5)                                                            |
| `exceptionFactory`                          | —                                 | `ApiErrorException(400, 'validation_failed', fieldErrors)`; property → snake_case constraint codes; nested paths with dots |

### Response DTO — `SignInResponseDto` (`200`)

| Field                  | Type              | Meaning                                                                                                         |
| ---------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `accessToken`          | `string`          | HS256 JWT (claims below)                                                                                        |
| `accessTokenExpiresAt` | `string` ISO 8601 | `exp` as an instant (ADR-006 wire format)                                                                       |
| `refreshToken`         | `string`          | Opaque: 32 random bytes (`crypto.randomBytes`), base64url without padding; only its SHA-256 is stored           |
| `sessionExpiresAt`     | `string` ISO 8601 | The session's absolute deadline, `createdAt + 30 days` (BR-003); the session may end earlier (idle, revocation) |

No user fields, no Prisma types. Swagger: `@ApiOkResponse({ type: SignInResponseDto })`.

### Errors (ADR-008 `ApiError = { code, fieldErrors? }`)

| Status | `code`                   | When                                                                                                                                |
| ------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | `validation_failed`      | DTO validation fails (with `fieldErrors`); body is not valid JSON (no `fieldErrors`)                                                |
| `401`  | `invalid_credentials`    | unknown email, wrong password, `passwordHash = null` — identical body, no `fieldErrors` (BR-005)                                    |
| `401`  | `session_invalid`        | guard: missing/malformed `Authorization: Bearer`, bad signature or algorithm, expired, session missing/revoked, generation mismatch |
| `404`  | `route_not_found`        | unknown route or method                                                                                                             |
| `413`  | `payload_too_large`      | body over the HTTP stack's size limit                                                                                               |
| `415`  | `unsupported_media_type` | body with a content type the HTTP stack refuses                                                                                     |
| `4xx`  | `request_rejected`       | any other framework or HTTP-stack 4xx without a domain code; status kept                                                            |
| `500`  | `internal_error`         | any other error                                                                                                                     |

**How errors reach the body (spec-review F3, F4):**

- `ApiErrorException` (`src/common/`) is a technical `HttpException` carrying `status`, `code` and
  optional `fieldErrors`; it holds no business rule. Its two users: the `ValidationPipe`
  `exceptionFactory` and `identity/presentation`.
- `identity/presentation` maps domain errors: the controller turns `InvalidCredentialsError` into
  `ApiErrorException(401, 'invalid_credentials')`; the guard turns any failure of
  `AuthenticateAccessToken` into `ApiErrorException(401, 'session_invalid')`. The filter therefore
  needs no knowledge of `identity`.
- The global filter (`src/common/`, ADR-008) renders, in order: `ApiErrorException` as is; any
  other `HttpException` **or** HTTP-stack error with a numeric 4xx status (body-parser errors may
  arrive as plain errors with `status`/`statusCode`, not as `HttpException`) → status kept, code
  from the table above (`400` → `validation_failed`); everything else → `500 internal_error`.
- Logging: only `500` is logged, once, with `describeError` (ADR-007), never the request body,
  headers or tokens. `4xx` are not logged (client errors, abuse telemetry is US-01-12-api).
- No `message`, stack or English text in any body.
- OpenAPI: one `ApiError` schema component; sign-in references it for `400` and `401`
  (`invalid_credentials`); protected routes for `401` (`session_invalid`, `@ApiBearerAuth()`).

### Authorization

- Sign-in is public.
- **Session guard** (`identity/presentation`, ADR-010), used by protected controllers via
  `@UseGuards`:
  1. Read `Authorization: Bearer <jwt>`; absent or not a bearer → `session_invalid`.
  2. Verify the signature with the algorithm pinned to `HS256` and `exp` against `Clock.now()`;
     any failure → `session_invalid`.
  3. One query: `auth_sessions` row `id = sid`, `revokedAt IS NULL`, `generation = gen`, joined
     user `sessionGeneration = gen`; no match → `session_invalid`.
  4. Attach the principal `{ userId, sessionId }` to the request.
- Published through `identity/contracts/`: the guard (re-exported) and the `AuthenticatedPrincipal`
  read model `{ userId: string; sessionId: string }`. Other modules import only the contract
  (AGENTS.md §3.6). US-01-04-api adds the absolute and idle checks to step 3.

### Domain rules (module `identity`)

| Rule                                                                                                                       | Source              |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `normalizeEmail(raw) = raw.trim().toLowerCase()` (locale-independent `toLowerCase`, no NFC); lookups use `emailNormalized` | D-01-15, C4         |
| Every failing credential path runs exactly one `PasswordHasher.verify` (dummy hash for unknown email / `null` hash)        | C1, BR-005, ADR-009 |
| No strength or length policy at sign-in; password neither trimmed nor normalized                                           | PWD-02, ADR-009     |
| Unverified accounts sign in normally                                                                                       | LOGIN-03            |
| A successful sign-in raises `sessionGeneration` by 1 and revokes all open sessions of the user                             | SES-01, ADR-010     |
| New session: `absoluteExpiresAt = now + 30 days`, `lastActivityAt = now`, `now` from `Clock`                               | BR-003, ADR-006     |
| After a successful verify, if `needsRehash(hash)`, the new hash is stored in the sign-in transaction                       | ADR-009             |

**Sign-in transaction** (step 5 of the flow above): `UPDATE users SET session_generation =
session_generation + 1 … RETURNING session_generation` (the row lock serializes concurrent
sign-ins, AC-7); set `revokedAt = now` on the user's rows with `revokedAt IS NULL`; insert the
`auth_sessions` row (new generation, `refreshTokenHash`, `createdAt = now`, `absoluteExpiresAt`,
`lastActivityAt`) returning its `id`; write the rehashed password if one was computed. The JWT
`{ sub: userId, sid: sessionId, gen, iat, exp = iat + TTL }` is signed after commit.

**Ports** (in `identity/application/`): see the component map. Domain imports none of `argon2`, the
JWT library, NestJS or Prisma. Unit tests use a fast fake hasher; one integration test runs the
real Argon2id adapter (ADR-009).

### Persistence (`app` schema, one additive migration)

`users` (Prisma model name chosen in the plan, api-patterns §6):

| Column                     | Type                         | Notes                                      |
| -------------------------- | ---------------------------- | ------------------------------------------ |
| `id`                       | `uuid` PK, `uuidv7()`        | ADR-005                                    |
| `email`                    | `text` not null              | trimmed, as entered (D-01-15)              |
| `email_normalized`         | `text` not null, **unique**  | D-01-15                                    |
| `password_hash`            | `text` null                  | PHC string; `null` = no password (ADR-009) |
| `email_verified_at`        | `timestamptz(3)` null        | `null` = Unverified (LOGIN-03, A2)         |
| `session_generation`       | `integer` not null default 0 | ADR-010                                    |
| `created_at`, `updated_at` | `timestamptz(3)`             | audit, DB `now()` / `@updatedAt` (ADR-006) |

`auth_sessions`:

| Column                | Type                          | Notes                                    |
| --------------------- | ----------------------------- | ---------------------------------------- |
| `id`                  | `uuid` PK, `uuidv7()`         | the JWT `sid`                            |
| `user_id`             | `uuid` FK → `users.id`, index | default `RESTRICT`; deletion is EPIC-09  |
| `generation`          | `integer` not null            | ADR-010                                  |
| `refresh_token_hash`  | `char(64)` not null, unique   | SHA-256 hex; lookup key for US-01-04-api |
| `created_at`          | `timestamptz(3)` not null     | from `Clock` (rule input)                |
| `absolute_expires_at` | `timestamptz(3)` not null     | BR-003                                   |
| `last_activity_at`    | `timestamptz(3)` not null     | idle clock, enforced by US-01-04-api     |
| `revoked_at`          | `timestamptz(3)` null         |                                          |

- Email length: `text`, no length constraint until D-01-11 / US-01-03-api decides email validity.
- Migration is additive (two new tables, no data change); US-01-03-api adds its own columns
  (e.g. Full Name) with its migration (A2).

### Configuration (validated at startup, fail fast, errors name the check only — api-patterns §2)

| Variable                    | Default | Rule                                                 |
| --------------------------- | ------- | ---------------------------------------------------- |
| `JWT_ACCESS_SECRET`         | none    | required, ≥ 32 bytes UTF-8 (ADR-010)                 |
| `JWT_ACCESS_TTL_SECONDS`    | `900`   | positive integer; name per decision D2 (C3, ADR-006) |
| `PASSWORD_HASH_MEMORY_KIB`  | `19456` | positive integer (ADR-009)                           |
| `PASSWORD_HASH_TIME_COST`   | `2`     | positive integer (ADR-009)                           |
| `PASSWORD_HASH_PARALLELISM` | `1`     | positive integer (ADR-009)                           |

`.env.example` gets placeholders only. The dummy hash is built once at startup with the configured
parameters (ADR-009).

### Side effects and logging

- No outbox event, no email.
- No new log lines on the sign-in or guard path (abuse telemetry is US-01-12-api). The filter logs
  only `500`, with `describeError` and allowlisted fields; never the request body, email,
  password, hash, tokens or session id (ADR-007, NFR-004, AGENTS.md §7). AC-5 tests this with
  `captureLogs()`.

### OpenAPI and client (spec-review F10)

- `@nestjs/swagger` 12.1.1 is already a dependency: the OpenAPI document is built from the DTO and
  controller decorators; no new dependency for the document.
- Minimal scope: a script writes the document to a file; `packages/api-client` is generated from it
  for the sign-in operation and `ApiError`. The generator is a plan choice (AGENTS.md §2,
  apps/api/AGENTS.md). No Swagger UI is served.
- The template `AppController` (`GET /` "Hello World!") and its e2e test are removed or moved
  behind the prefix — the plan decides.

### Shared vectors (ADR-004)

The sign-in form (US-01-01-web) mirrors presence, the email trim and the transport bound; email
syntax and BR-002 sets belong to US-01-03-api.

`packages/shared/src/validation-vectors/sign-in.ts` (comment: FR-002, PWD-02), exported only from
the new subpath `@archipelago/shared/validation-vectors` (the subpath is added to
`packages/shared/package.json`; both apps already depend on `@archipelago/shared`). Each vector is
`{ value, note }` per ADR-004.

| Set                     | Accept                                                                                                                  | Reject                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `signInEmailVectors`    | `a`; `  User@Example.COM  `; `not-an-email`; `ім'я@приклад.укр`; 1024 × `a`; `' ' + 1024 × 'a' + ' '` (trim before max) | `''`; `'   '`; `'\t \n'`; 1025 × `a`; `' ' + 1025 × 'a' + ' '` |
| `signInPasswordVectors` | `x`; `' '` (single space); `'  Abcdef1!  '`; `пароль`; `🔑🔑`; 1024 × `a`; 512 × `🔑` (1024 UTF-16 units)               | `''`; 1025 × `a`; 513 × `🔑` (1026 UTF-16 units)               |

Written at TEST_FIRST as a fixture; the DTO test iterates it.

## Decisions at HUMAN_SPEC_APPROVAL

The spec proceeds with each recommendation; approving the spec confirms them.

| #   | Question (finding)                              | Options                                                                                                                                                                                                                                                                                                                                                                | Recommendation                                                                                                                                                                                    |
| --- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Bound on sign-in email/password length (F1)     | **A** 1024 UTF-16 units on both → `400 validation_failed` · **B** password max 128 → `400` (applies BR-002's limit at login, against PWD-02's "no strength validation during Login") · **C** no `MaxLength`; only the HTTP body limit applies (hasher may receive ~100 KB). "Over 128 → `401` without verifying" is dropped: it skips the verify and breaks C1 / AC-2. | **A.** ADR-009 leaves sign-in's handling of unusual input to this spec; 1024 keeps the hasher's input small, reveals nothing (a `400` regardless of account) and is far above any valid password. |
| D2  | Name of the access-token lifetime variable (F9) | **A** `JWT_ACCESS_TTL_SECONDS` (ADR-006: unit in the name; ADR-010 / C3 text says `JWT_ACCESS_TTL`) · **B** `JWT_ACCESS_TTL`, seconds documented                                                                                                                                                                                                                       | **A.** Same 15-min default; ADR-010's wording is aligned as a Promote item at HUMAN_ACCEPTANCE (this spec does not edit the ADR).                                                                 |
| D3  | Story size (F10)                                | **A** keep one story; OpenAPI/client limited to sign-in + `ApiError` · **B** backlog amend (`/so:epic EPIC-01 <feedback>`): a new HTTP/OpenAPI foundation api story (`configureApp`, filter, `ValidationPipe`, OpenAPI + client) that this story depends on                                                                                                            | **A.** ADR-008/009/010 Consequences assign the filter, pipe, hasher, tables, transaction and guard to this story; B moves only the OpenAPI/client plumbing and removes no AC.                     |

## Open points

Non-blocking, for planning:

1. **Framework error codes** `route_not_found`, `payload_too_large`, `unsupported_media_type`,
   `request_rejected` are new; ADR-008 lists `<resource>_not_found` only. They are recorded with
   ADR-008's api-patterns Promote item at acceptance.
2. **Filter coverage of body-parser errors:** the plan confirms how body-parser errors reach the
   filter (plain error with `status` vs `HttpException`), so invalid JSON is `400` and never `500`
   (AC-6).
3. **Libraries** (`argon2` exact version, JWT library, OpenAPI client generator) are pinned in the
   plan (ADR-009, ADR-010).
4. **Promote at HUMAN_ACCEPTANCE:** api-patterns §4 (ADR-008 decided: filter, `ApiErrorException`,
   `ValidationPipe` options, error codes), the session guard usage pattern, `configureApp`, the
   OpenAPI/client generation command; ADR-008 narrows web-patterns §7 for US-01-01-web; ADR-010
   text aligned with D2; `src/common/` now also holds NestJS HTTP plumbing (filter,
   `ApiErrorException`) per ADR-008, so api-patterns §5's "ports, no NestJS import" wording is
   updated.
5. `sessionExpiresAt` reports the absolute deadline only; the checklist's "their expiries" is met
   by `accessTokenExpiresAt` + `sessionExpiresAt`, since the refresh credential's idle expiry moves
   with activity (US-01-04-api).

## Feedback addressed

| Feedback                                                    | Change                                                                                                                                                                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comment: analyze architecture and story, propose a solution | New **Proposed solution** section: requirement → design consequence, component map with dependency direction, sign-in and guard flows, mandated vs chosen split; new **Decisions at HUMAN_SPEC_APPROVAL** with options and recommendations. |
| F1 1024 bound stated by no rule                             | Decision D1 with options A/B/C; the "401 without verify" alternative removed as incompatible with C1 / AC-2.                                                                                                                                |
| F2 `ValidationPipe` options missing                         | Options table: `enableImplicitConversion: false`, `forbidUnknownValues: true`, plus `validationError: { target: false, value: false }`.                                                                                                     |
| F3 guard error without importing `identity`                 | `ApiErrorException` in `src/common/`; `identity/presentation` maps domain errors to it; the filter renders it generically.                                                                                                                  |
| F4 framework 4xx fall into `500`                            | Errors table gains `413`, `415`, `request_rejected`; filter rule covers `HttpException` and HTTP-stack errors with a 4xx status; only `500` is logged; Open points 1–2.                                                                     |
| F5 shared subpath / dependency missing                      | Partly not applicable: `apps/api` and `apps/web` already depend on `@archipelago/shared`. The `./validation-vectors` subpath export and `{ value, note }` per vector are now stated.                                                        |
| F6 boundary and Unicode vectors                             | Added trim-before-max email vectors and 512 / 513 × `🔑` password vectors (UTF-16 units).                                                                                                                                                   |
| F7 guard edge cases bundled in AC-3                         | Moved into a new **AC-8**; AC-3 keeps session replacement only; AC count explained above the list.                                                                                                                                          |
| F8 session id missing from AC-5                             | AC-5 forbids the session id in logs too, and covers AC-8 requests.                                                                                                                                                                          |
| F9 `JWT_ACCESS_TTL_SECONDS` vs ADR-010 / C3                 | Decision D2; ADR-010 alignment added to Promote (Open point 4).                                                                                                                                                                             |
| F10 story size                                              | Decision D3; new **OpenAPI and client** section limits the work (existing `@nestjs/swagger`, sign-in + `ApiError` only, no Swagger UI).                                                                                                     |

## Spec checklist trace

| Clarification checklist item                                        | Covered in                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint, request DTO with explicit options, response with expiries | Endpoints, Request DTO (options table), Response DTO; AC-1, AC-6                                                                                                                                                                                                 |
| One invalid-credentials response; validation errors                 | Errors; AC-2, AC-6                                                                                                                                                                                                                                               |
| Email normalization, no strength rule, Unverified, dummy hash       | Domain rules; AC-1, AC-2, AC-4, AC-5                                                                                                                                                                                                                             |
| New generation per sign-in, guard refuses earlier, concurrency      | Authorization, sign-in transaction; AC-3, AC-7, AC-8                                                                                                                                                                                                             |
| Prisma account table + refresh storage (hash only), migration       | Persistence                                                                                                                                                                                                                                                      |
| Hashing per ADR-009; random opaque refresh, stored as hash          | Component map, Response DTO, Configuration                                                                                                                                                                                                                       |
| Config `JWT_ACCESS_TTL`, signing secret validated at startup        | Configuration; decision D2                                                                                                                                                                                                                                       |
| Logging: no password, hash or credential                            | Side effects and logging; AC-5                                                                                                                                                                                                                                   |
| Tests: unit, integration, e2e                                       | Unit: normalization, dummy path, rehash, DTO vectors (AC-2, AC-5, AC-6); integration: sign-in transaction, revocation, concurrency, real Argon2 adapter (AC-3, AC-7); e2e: status/body, identical failures, guard on the test-only route, logs (AC-1…AC-6, AC-8) |
