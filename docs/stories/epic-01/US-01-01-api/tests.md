---
artifact_type: test_report
story: US-01-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-13T16:57:19Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/plan.md, version: 1 }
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
---

# US-01-01-api — Tests (TEST_FIRST)

All paths are relative to `apps/api/` unless they start with `packages/`. Every case below is
tagged in its test name with the AC it covers; `[F11]`, `[F13]`, `[F14]`, `[F15]` are the cases
the gate comment asked for.

## Tests

| AC                 | Test file                                                                      | Test name (summary)                                                                                                                                                                                                                                                  | Level       |
| ------------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| AC-1               | `src/modules/identity/domain/email.spec.ts`                                    | trim + lower-case (incl. Cyrillic, NBSP, EM SPACE, BOM), internal spaces kept, no NFC                                                                                                                                                                                | unit        |
| AC-1               | `src/modules/identity/domain/session-lifetime.spec.ts`                         | `absoluteExpiresAt = now + 30 d`, `lastActivityAt = createdAt = now`                                                                                                                                                                                                  | unit        |
| AC-1, 2, 5, F11    | `src/modules/identity/application/sign-in.spec.ts`                             | normalized lookup key; one `verify` outside any transaction; advance with `verifiedHash`; advance → revoke → create in one transaction; issue after commit; expiries; rehash passed / not; password `'  x '` unchanged; 3 failure paths verify once and write nothing; F11 `null` generation → `InvalidCredentialsError`, no revoke/create/issue | unit        |
| AC-1               | `src/modules/identity/infrastructure/identity-config.spec.ts`                  | defaults 900 / 19456 / 2 / 1; explicit values; secret missing, 31 bytes, multibyte 31 bytes refused, multibyte 32 bytes accepted; `0`, `-1`, `1.5`, `abc` refused per variable; message never contains the secret                                                      | unit        |
| AC-1, 8            | `src/modules/identity/infrastructure/jose-access-token-issuer.spec.ts`         | claims and header; round trip; `exp − 1 s` valid, `exp` refused; other secret, `alg: none`, HS512, tampered payload, malformed strings, non-UUID `sid`/`sub`, `gen` 0 / fractional / string / missing → `null`                                                          | unit        |
| AC-1               | `src/modules/identity/infrastructure/crypto-refresh-token-generator.spec.ts`   | 43 base64url chars (32 bytes); hash = SHA-256 hex; two calls differ                                                                                                                                                                                                  | unit        |
| AC-3, 8            | `src/modules/identity/application/authenticate-access-token.spec.ts`           | current session → principal; issuer `null` → `SessionInvalidError`, no repository call; `isCurrent` false → `SessionInvalidError`                                                                                                                                     | unit        |
| AC-1, 8            | `src/modules/identity/presentation/session.guard.spec.ts`                      | absent / `Basic` / `Bearer` / `Bearer ` / `Bearer a b` / use case failure → `ApiErrorException(401, session_invalid)`, no principal; `Bearer`, `bearer`, `BEARER` accepted and principal set                                                                          | unit        |
| AC-5, 6, F13       | `src/common/validation-pipe.spec.ts`                                           | snake_case codes; nested dot path; `whitelist_validation`; no implicit coercion; all constraints per property; missing body → both fields; empty-property error dropped, `fieldErrors` omitted; `[]`, `null`, `'x'`, `1` → 400 without `fieldErrors`; value never echoed | unit        |
| AC-5, 6            | `src/modules/identity/presentation/sign-in.request.dto.spec.ts`                | iterates `signInEmailVectors` and `signInPasswordVectors` through `createValidationPipe()` (accept: arrives trimmed / unchanged; reject: only that property); non-string email / password; unknown property; missing fields                                           | unit        |
| AC-6, F14          | `packages/shared/src/validation-vectors/sign-in.ts` (fixture)                  | spec table plus F14: email accept `' a '`, `'﻿User@Example.COM '`, reject `'  ﻿'`; boundaries 1024/1025 × `a`, padded, 512/513 × `🔑`                                                                                                                       | fixture     |
| AC-5, 6            | `src/common/api-exception.filter.spec.ts`                                      | `ApiErrorException` rendered as is; 404 / 400 / 413 / 415 / other 4xx (incl. 499, `status` and `statusCode`) with the table codes and no log; 5xx or other error → `500 internal_error`; one log with `errorClass`/`errorCode` and no secret; no `message` in any body | unit        |
| AC-2, 5            | `src/modules/identity/infrastructure/argon2-password-hasher.int-spec.ts`       | PHC `$argon2id$v=19$m=19456,t=2,p=1$`; verify right / wrong; Unicode and space passwords round-trip; dummy hash is argon2id and matches nothing; `needsRehash` false (current) / true (`t=1`); malformed stored hash → `false`, no throw                              | integration |
| AC-1, 3, 8         | `src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts`    | `create` returns UUIDv7 and stores the row; `revokeOpen` touches only open rows of that user; `isCurrent` true, and false for each broken condition (revoked, row generation, user generation advanced, wrong user, unknown id)                                       | integration |
| AC-1, F11          | `src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts`    | `findCredentials` (found, `null` hash, unknown); advance +1, with and without rehash; **[F11]** non-matching hash → `null`, nothing changed; **[F11]** lock re-check: waits until a backend shows `wait_event_type = 'Lock'`, then commits the change → `null`       | integration |
| AC-3, 7, F11       | `src/modules/identity/sign-in.int-spec.ts`                                     | two sequential sign-ins (S1 revoked, lower generation, token refused); **AC-7** concurrent pair × 20 (generation +2, one open row, one token accepted); **[F11]** and **[F11b]** password changes after verify → `InvalidCredentialsError`, nothing written, hash kept | integration |
| AC-1, 4            | `test/auth-sign-in.e2e-spec.ts`                                                | padded upper-case email + password → 200, exact body keys, ISO `Z` expiries at +900 s / +30 d, session row, token accepted on `/api/v1/test/protected`; Unverified account gives the same outcome                                                                      | e2e         |
| AC-2               | `test/auth-sign-in.e2e-spec.ts`                                                | unknown email / wrong password / `null` hash → identical `401 { code: 'invalid_credentials' }`, same content-type and text, `verify` once each, no session row, no generation change                                                                                 | e2e         |
| AC-3               | `test/auth-sign-in.e2e-spec.ts`                                                | S1 token `401 session_invalid`, S2 token `200`, S1 revoked with a lower generation                                                                                                                                                                                    | e2e         |
| AC-5               | `test/auth-sign-in.e2e-spec.ts`                                                | passwords `x` and `'   '` sign in; `' x'` does not; log capture over AC-1, 2, 6, 8 requests plus `/test/boom` (500, one `error` entry) contains no password, email, hash, token or session id                                                                          | e2e         |
| AC-6               | `test/auth-sign-in-validation.e2e-spec.ts`                                     | 11 invalid bodies → `400 validation_failed` with the expected `fieldErrors` keys; invalid JSON and **[F13]** `[]`, `null`, `"x"`, `1` → `400` without `fieldErrors`; 404 `route_not_found`; 413 for 200 KB; 415 for `charset=latin1`; `verify` never called       | e2e         |
| AC-8               | `test/session-guard.e2e-spec.ts`                                               | no header, `Basic`, garbage, other secret, `alg: none`, HS512, `+899 s` ok then `+900 s` refused, revoked session, bumped generation → `401 session_invalid` and the handler never runs; the same claims with the real secret are accepted                           | e2e         |
| F15                | `test/openapi.e2e-spec.ts`                                                     | sign-in `200` → `SignInResponseDto`, `400`/`401` → `ApiError`; `ApiError` shape; no `/api/v1/test/*` path; document equals committed `packages/api-client/openapi.json`                                                                                                | e2e         |
| F15                | command check (no test file)                                                   | `pnpm --filter @archipelago/api-client typecheck`; regeneration diff (plan Checks 4–5). For IMPLEMENTATION and REVIEW to run                                                                                                                                          | build       |

## Stubs

Files created only so tests compile (removed or filled by IMPLEMENTATION). Signatures that the
hashed tests rely on are frozen; IMPLEMENTATION fills the body and adds decorators and DI wiring.

| File                                                                      | Stub                                                                                                                                                                                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/common/api-error.ts`                                                 | `ApiError`, `ApiErrorException(status, code, fieldErrors?)`; constructor throws. Contract: `getStatus()` = status, `getResponse()` = the `ApiError` body (`{ code }` or `{ code, fieldErrors }`)          |
| `src/common/api-exception.filter.ts`                                      | `ApiExceptionFilter.catch(exception, host)` throws. Contract: reply through `host.switchToHttp().getResponse().status(n).json(body)`; no constructor arguments; logs through `Logger`                       |
| `src/common/validation-pipe.ts`                                           | `createValidationPipe(): ValidationPipe` throws                                                                                                                                                            |
| `src/configure-app.ts`, `src/openapi.ts`                                  | `configureApp(app)`, `buildOpenApiDocument(app): OpenAPIObject` throw                                                                                                                                       |
| `src/modules/identity/domain/email.ts`, `session-lifetime.ts`             | `normalizeEmail`, `newSessionTimes(now) → { createdAt, absoluteExpiresAt, lastActivityAt }` throw                                                                                                           |
| `src/modules/identity/domain/errors.ts`                                   | **Real, not a stub:** `InvalidCredentialsError`, `SessionInvalidError` (declarations with a `code`). IMPLEMENTATION may keep them                                                                          |
| `src/modules/identity/application/{password-hasher,account-repository,session-repository,access-token-issuer,refresh-token-generator}.ts` | **Real abstract classes (ports)**, no behavior. Method names and shapes are frozen by the fakes in `test/support/identity-fakes.ts`: `verify`/`issue` are async, `generate` and `needsRehash` are sync |
| `src/modules/identity/application/sign-in.ts`                             | `SignIn(unitOfWork, clock, accounts, sessions, hasher, tokens, refreshTokens).execute({ email, password }) → { accessToken, accessTokenExpiresAt: Date, refreshToken, sessionExpiresAt: Date }` throws       |
| `src/modules/identity/application/authenticate-access-token.ts`           | `AuthenticateAccessToken(unitOfWork, clock, tokens, sessions).execute(token) → { userId, sessionId }` throws                                                                                                |
| `src/modules/identity/infrastructure/identity-config.ts`                  | `IDENTITY_CONFIG`, `IdentityConfig { jwtAccessSecret, jwtAccessTtlSeconds, passwordHash: { memoryKib, timeCost, parallelism } }`, `IdentityConfigError`, `parseIdentityConfig(env)` throws                 |
| `src/modules/identity/infrastructure/argon2-password-hasher.ts`           | `Argon2PasswordHasher.create({ memoryKib, timeCost, parallelism })` and methods throw; no `argon2` import (not installed; IMPLEMENTATION row 1–2)                                                          |
| `src/modules/identity/infrastructure/jose-access-token-issuer.ts`         | `new JoseAccessTokenIssuer({ secret, ttlSeconds })`, `issue`, `verify` throw; no `jose` import (not installed)                                                                                              |
| `src/modules/identity/infrastructure/crypto-refresh-token-generator.ts`   | `generate()` throws                                                                                                                                                                                         |
| `src/modules/identity/presentation/sign-in.request.dto.ts`                | `SignInRequestDto { email, password }` without validators                                                                                                                                                  |
| `src/modules/identity/presentation/session.guard.ts`                      | `SessionGuard(authenticate: AuthenticateAccessToken).canActivate(context)` throws (no `@Injectable()` on the stub; IMPLEMENTATION adds it)                                                                 |
| `src/modules/identity/presentation/current-principal.decorator.ts`        | `CurrentPrincipal` param decorator whose factory throws                                                                                                                                                     |
| `src/modules/identity/contracts/index.ts`                                 | `AuthenticatedPrincipal` type, re-exports `SessionGuard`, `CurrentPrincipal`                                                                                                                                |
| `src/modules/identity/identity.module.ts`                                 | `@Module({ imports: [ConfigModule, DatabaseModule] })` with no providers                                                                                                                                    |

Compile plumbing created for the tests (not stubs; kept):

- `packages/shared/src/validation-vectors/index.ts` and the `./validation-vectors` entry in
  `packages/shared/package.json` (plan rows 4 and 5); `pnpm --filter @archipelago/shared build` was run so
  `@archipelago/shared/validation-vectors` resolves from `dist/`.
- `apps/api/vitest.config.e2e.ts` and `vitest.config.integration.ts`: `env.JWT_ACCESS_SECRET` falls back to a
  fixed test-only value (plan row 43).
- Not touched on purpose: `src/app.module.ts`, `src/infrastructure/outbox/error-description.ts`,
  `src/app.controller*.ts`, `test/app.e2e-spec.ts` (plan rows 6, 40, 41 belong to IMPLEMENTATION),
  `package.json`, `pnpm-workspace.yaml`, `prisma/schema.prisma`, migrations, `.env.example`.

## Red run

Run from `apps/api` after `pnpm --filter @archipelago/shared build`, sequentially
(`test`, then `test:int`, then `test:e2e`; `pnpm db:up` was running). Pre-existing suites are
unchanged and stay green.

| Command            | Exit | Files             | Tests                                  |
| ------------------ | ---- | ----------------- | -------------------------------------- |
| `pnpm test`        | 1    | 11 failed, 13 passed | 126 failed (all new), 93 passed (all pre-existing) |
| `pnpm test:int`    | 1    | 4 failed, 6 passed   | 19 failed + 13 not run (suite error), 24 passed (pre-existing) |
| `pnpm test:e2e`    | 1    | 4 failed, 1 passed   | 43 not run (suite `beforeAll` error), 1 passed (pre-existing `app.e2e-spec.ts`) |

Reasons, by file (every failure is missing behavior; `grep` of the three outputs for
`Cannot find module`, `Failed to resolve` and `SyntaxError` found nothing, and no failure is a
`TypeError`):

- **unit, `Error: not implemented`** from a stub: `sign-in.spec.ts` (14), `authenticate-access-token.spec.ts` (3),
  `email.spec.ts` (6), `session-lifetime.spec.ts` (1), `crypto-refresh-token-generator.spec.ts` (3),
  `jose-access-token-issuer.spec.ts` (19), `session.guard.spec.ts` (10, the guard stub),
  `validation-pipe.spec.ts` (13), `api-exception.filter.spec.ts` (14), `sign-in.request.dto.spec.ts` (32, the pipe stub).
- **unit, assertion** `expected Error: not implemented to be an instance of IdentityConfigError`:
  `identity-config.spec.ts` (11). The stub throws a plain `Error`, so the config tests fail on the class
  they assert.
- **integration**: `prisma-session-repository.int-spec.ts` (8), `prisma-account-repository.int-spec.ts` (7) and
  `sign-in.int-spec.ts` (4) fail with `Nest could not find AccountRepository element`: `IdentityModule`
  provides none of the ports yet. `app.users` and `app.auth_sessions` do not exist yet either (migration is
  IMPLEMENTATION), so any test that got past the module would fail with `relation does not exist`.
  `argon2-password-hasher.int-spec.ts` (13) stops in `beforeAll` with `Argon2PasswordHasher.create` →
  `not implemented`.
- **e2e**: `auth-sign-in`, `auth-sign-in-validation`, `session-guard` and `openapi` stop in `beforeAll`
  (`createE2eApp` → `configureApp` → `not implemented`; `auth-sign-in` and `session-guard` also need
  `Argon2PasswordHasher.create` / the real routes). `openapi.e2e-spec.ts` additionally compares with
  `packages/api-client/openapi.json`, which IMPLEMENTATION generates.

Checks on the tests themselves: `pnpm --filter @archipelago/api typecheck` exit 0, `pnpm --filter @archipelago/api lint`
exit 0, `prettier --check` clean, `pnpm --filter @archipelago/shared typecheck` exit 0.

### Verification beyond the red run (limits stated)

- The pure unit tests were run **green against a throw-away implementation** of email, session lifetime,
  refresh generator, config, a hand-rolled HS256 issuer, `SignIn`, `AuthenticateAccessToken`, the guard, the
  pipe, the filter, `ApiErrorException` and the DTO, then the stubs were restored. Result: 218 of 219 passed.
  The one failure is a real finding, see **Notes for IMPLEMENTATION** (class-validator `@MaxLength` counts code points).
- `identity-fixtures.ts` was run against throw-away copies of the two tables built from the spec's Persistence
  section (created, exercised, dropped; `archipelago_test` has only `outbox_events` again). The `pg_stat_activity`
  query of the lock test was run for syntax.
- **Not run green anywhere:** the integration and e2e assertions that need the real adapters, the migration,
  `AppModule` wiring and `jose`/`argon2` (they stop at setup in the red run). They are written to the plan; a
  bug found there goes back as `test_gap`.

## Notes for IMPLEMENTATION

1. **`@MaxLength` counts code points, not UTF-16 units.** `class-validator`'s `MaxLength` delegates to
   `validator.isLength`, which counts a surrogate pair as one character. The spec's vector `513 × '🔑'`
   (1026 UTF-16 units) must be rejected (spec "Request DTO": length counts `string.length`), and it is accepted
   by `@MaxLength(1024)`. The DTO needs a small custom constraint on `value.length`, reporting the code
   `max_length`, for the email (after the trim) and the password. The test iterates the vector set unchanged.
2. `ApiErrorException.getResponse()` must be the `ApiError` body itself (`{ code }`), and the filter must reply
   through `response.status(n).json(body)`; the tests rely on both (stubs table).
3. The filter logs through `Logger` (the unit test replaces it with `Logger.overrideLogger(...)`), once, with an
   object holding `errorClass` and `errorCode`.
4. The e2e tests supply `PasswordHasher` and `Clock` through `overrideProvider`; `IdentityModule` must provide both
   as overridable providers and export `SessionGuard` and `AuthenticateAccessToken` (plan row 35). The `int` tests
   read `UnitOfWork`, `AccountRepository`, `SessionRepository`, `SignIn` and `AuthenticateAccessToken` from the
   compiled `IdentityModule` with `{ strict: false }`.
5. Plan row 41 deletes `test/app.e2e-spec.ts`; until then it still passes.

## Green on entry

None (first run of this stage).

## Test file hashes

SHA-256 of every file this stage owns, after the red run.

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/common/api-exception.filter.spec.ts` | b78f957ddc1a54d1376b8cf19f38e7f015cba50d1a00c56a830e4843a1bb0bc6 |
| `apps/api/src/common/validation-pipe.spec.ts` | 4b74c898329872739376b8bfe86af1d3d675d025d501fec3589e323513bf5d73 |
| `apps/api/src/modules/identity/application/authenticate-access-token.spec.ts` | 7da47f2863dd3529e5ce9449feba830999c130a63a8941322d83ba68cb3ea171 |
| `apps/api/src/modules/identity/application/sign-in.spec.ts` | 90e31a3c055b27ac662f9769f03449c61e4fe4d2621a96b028211b08082dd22c |
| `apps/api/src/modules/identity/domain/email.spec.ts` | 83f792cc8a1b37e70044be682e289b03a551f42bbff0a637eecaad08b71193bd |
| `apps/api/src/modules/identity/domain/session-lifetime.spec.ts` | 60bcedeebb91c65f0c6ea553afaf8c41fe84277b0246b52b2cab1a398896cd3a |
| `apps/api/src/modules/identity/infrastructure/argon2-password-hasher.int-spec.ts` | 0381df7c7d74c99f60381f53bf5898428565d9f9e60e668496c3d15915b5e640 |
| `apps/api/src/modules/identity/infrastructure/crypto-refresh-token-generator.spec.ts` | 155c4b27519971783e20d81a62af80318fdc65b88d7fdcc29ea3e36438fe1641 |
| `apps/api/src/modules/identity/infrastructure/identity-config.spec.ts` | 5d74b7c0d455ec6edc3d4a57c6285357fc43dd32b1efe8ddd58ecbb63e836377 |
| `apps/api/src/modules/identity/infrastructure/jose-access-token-issuer.spec.ts` | 4ddadae604a60fee4d6116e5121281118111103707989d3b41dfefb95651054c |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` | 6423ec1f18a6d1f3815113ba4a901d1d615d4cfb2a6dd917e567983de6a6a839 |
| `apps/api/src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts` | 78ee55d47a55e6c7e286a3ea3e557d8c38cdced3b7b1e9e4d2a35841f06d53c4 |
| `apps/api/src/modules/identity/presentation/session.guard.spec.ts` | 47f5554dc2fa24c8b31c49a1e4d326157be453bd916e16575f129632f7f96029 |
| `apps/api/src/modules/identity/presentation/sign-in.request.dto.spec.ts` | 48f37104d3e4d4837afc01b863361fd770d5e99c80e9506a3355784f58f3ad95 |
| `apps/api/src/modules/identity/sign-in.int-spec.ts` | 4ab585fedbc1e9e0f87ba566a2073b92bab179719400a1a877c8bc46dc721f48 |
| `apps/api/test/auth-sign-in-validation.e2e-spec.ts` | 421b14f89083442b8dfea30301d2ada626cbcdb84b0dcd7c7d2904796ba02f06 |
| `apps/api/test/auth-sign-in.e2e-spec.ts` | 60be740833c80fcd215cf53bf5cc11e89fb871f0bd82be758da8054608aaf5f5 |
| `apps/api/test/openapi.e2e-spec.ts` | e8f6596a994d652f693a398a77df73eb99eb8fbf3e3b727fa49ec8890215ad55 |
| `apps/api/test/session-guard.e2e-spec.ts` | 941cab57af93260cbbfac0e167a4d978dce2d8763058d63a4978ad2e7429fd40 |
| `apps/api/test/support/e2e-app.ts` | cbacdead00f2d52883962865d32b0cd52572893ea8b29925e105d2bd67cc5aa5 |
| `apps/api/test/support/fake-password-hasher.ts` | b329e4e753f8508e215da36d3313bda91f8639bfef4fb4d1de2ac992deb0fcb7 |
| `apps/api/test/support/identity-fakes.ts` | 4ad8a14e996f1485a90b02989f535ba8fa763494fc71694a5d346c52899b4389 |
| `apps/api/test/support/identity-fixtures.ts` | cb9401e1b65e1831e894821276a6f2e97ac66e50c2a6c864e57f2fbf692ca78f |
| `apps/api/test/support/identity-test-module.ts` | 30486894252b9b4f8c369b3d11b7adc6f960081245b34eed26fc9ba1f7b75275 |
| `apps/api/test/support/jwt-fixtures.ts` | 124024cf7937be8b07bf29de4c5fab0c3f79947cb45944e0e682a350e5294241 |
| `apps/api/test/support/protected-test.module.ts` | e60baff4545bbe8e9b0787edc213df8dc6f94257ffc041e8c5e869fcd9eabdde |
| `packages/shared/src/validation-vectors/sign-in.ts` | 8b0dd73137ff3aeda63724f54d78d2d2560b933db5b8b101d7bb87f8a6c7d1ff |
| `packages/shared/src/validation-vectors/index.ts` | 288928f2e0e79c12203d6271859edb23ec1effd4986d3b05aa239afda8411df1 |
| `apps/api/vitest.config.e2e.ts` | 430d6081ee791f29cdb3c27b3666d56e6b13b915c6a7e77c201c586b2271f9e4 |
| `apps/api/vitest.config.integration.ts` | a4e434d141b98822dc6d11afbdc99c2068727dc343ae5fe5efa2446b5b5fb51c |
