---
artifact_type: test_report
story: US-01-16-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-23T20:20:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/stories/epic-01/US-01-16-api/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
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
---

# US-01-16-api — Test report (TEST_FIRST)

Shared validation vectors: none (spec "Shared vectors", ADR-004 n/a), so no vector-set file.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1 | `src/workflows/registration/continue-with-google.int-spec.ts` | linked sub: generation bump, all open sessions revoked, one new session, email/name unchanged, no other row; signs in whatever `email_verified`/email/name say (4 cases); other linked account untouched | int |
| AC-1 | `src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` (modified) | `advanceSessionGenerationOf`: +1 each call, password-less user, two concurrent bumps differ, unknown user rejects | int |
| AC-1 | `test/auth-google-sign-in.e2e-spec.ts` | `200` body has exactly the five fields, ISO dates and exact expiries; token of the new generation passes the protected route, the previous token gets `401 session_invalid`; claims-independent sign-in | e2e |
| AC-1, AC-6 | `src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts` | `findUserIdBySubject` round trip, unknown and case-sensitive sub | int |
| AC-2 | `src/modules/identity/domain/google-full-name.spec.ts` | candidate order, trim, 2 / 100 / 101 units, surrogate pair cut to 99, trailing space, control characters, local part (last `@`), whole email, Cyrillic/emoji | unit |
| AC-2 | `src/modules/identity/application/google-sign-in.spec.ts` | `create`: exact `NewUser`, time-zone fallback table, identity insert + session generation 0 + clear order, error mappings | unit |
| AC-2 | `src/workflows/registration/continue-with-google.int-spec.ts` | one commit: user (all columns), PERSONAL workspace, OWNER membership, identity row, event (locale table, no personal data), session generation 0; `verification_email_requested_at` null; time zone and full name; rollback of user / identity / session / workspace / membership / outbox failures (rows unchanged, same error, counter restored) | int |
| AC-2 | `src/modules/identity/application/user-registered.handler.int-spec.ts` (modified) | handler skips a Google-created (Verified, password-less, linked) account: `DELIVERED`, no token, no Mailpit message | int |
| AC-2 | `src/modules/identity/application/account-registration.spec.ts` (modified) | registration passes `emailVerifiedAt: null` in the whole `NewUser` | unit |
| AC-2 | `test/auth-google-sign-in.e2e-spec.ts` | creation answers `200`, `isNewAccount: true`, token passes the protected route | e2e |
| AC-3 | `src/modules/identity/infrastructure/google-oidc-identity-provider.spec.ts` | accepted: both issuers, `aud` array, `azp` equal, `exp` = clock + 1 s; rejected `id_token_invalid`: wrong key, wrong/containing issuer, wrong `aud`, `exp` = clock and < clock, `azp` mismatch, HS256, `alg: none`, malformed, JWKS failure; `exchange_failed`: non-2xx, 500, no/non-string/null `id_token`, non-JSON, fetch reject, timeout, abort; token request: URL, POST, form content type, exactly six fields, raw `redirect_uri`, abort signal | unit |
| AC-3 | `src/modules/identity/domain/google-claims.spec.ts` | `verifiedSubject` (missing/non-string/empty/255/256, nonce differing/case/padded/missing), `creatableEmail` (`email_verified` false/"true"/missing, email missing/non-string/non-ASCII/invalid/blank, 254 OK, 255, trimmed) | unit |
| AC-3 | `src/modules/identity/application/google-sign-in.spec.ts` | `begin`: nonce mismatch, missing `sub`; `create`: unverified/unusable email refused before any write | unit |
| AC-3 | `src/workflows/registration/continue-with-google.int-spec.ts` | existing email (other case) → `account_exists`, existing user and sessions untouched; unverified / unusable / nonce / missing sub / Google refusal → only the counted failure | int |
| AC-3 | `test/auth-google-sign-in.e2e-spec.ts` | seven causes → byte-identical `401 {"code":"google_sign_in_failed"}`, no `fieldErrors`, rows unchanged | e2e |
| AC-4 | `src/workflows/registration/continue-with-google.int-spec.ts` | two concurrent calls, one new sub: only `account_exists` rejections, exactly one `isNewAccount: true`, one of each row and event, then a third call signs in | int |
| AC-4 | `src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts` | taken `(GOOGLE, sub)` → `account_exists`; second sub for the same user rethrown unchanged (`P2002`); both unique indexes and `RESTRICT` FK exist | int |
| AC-5 | `src/modules/identity/application/google-sign-in.spec.ts` | `begin`: reserve before Google, only code + verifier sent, throttled → Google not called, refusals keep the reservation, unexpected error releases; `signInKnown` call order; `abandon` and its best effort | unit |
| AC-5 | `src/workflows/registration/continue-with-google.spec.ts` | UoW error → `abandon` once + same error; `GoogleSignInFailedError` → no abandon; `issueCredentials` error → no abandon; `begin` error → no UoW; one `now` after `begin`; event payload and locale | unit |
| AC-5 | `src/workflows/registration/continue-with-google.int-spec.ts` | failures counted per client; a success does not raise the counter; failed write steps leave the counter as before | int |
| AC-5 | `test/auth-google-sign-in-throttle.e2e-spec.ts` | 11 counted failures then `429` + integer `Retry-After`, Google not called; admitted after `Retry-After`; other client unaffected; a success is not counted (10 failures, success, one `401`, next `429`; 5 failures, success, 6 `401`, next `429` with integer `Retry-After`, no Google call); a `400` is not counted; sign-in counter apart | e2e |
| AC-6 | `src/modules/identity/infrastructure/google-oidc-identity-provider.spec.ts` | only the seven named claims returned, no Google access/refresh/ID token in the result; errors carry no code, verifier, client secret, fetch or jose text | unit |
| AC-6 | `src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts` | `external_identities` columns are exactly the six, no token column | int |
| AC-6 | `test/auth-google-sign-in.e2e-spec.ts` | `captureLogs()` over create, sign-in, refusal, throttle: only the four constant messages, allowed fields only, none of the code, verifier, nonce, email, name or returned tokens | e2e |
| AC-7 | `src/modules/identity/infrastructure/identity-config.spec.ts` (modified) | `valid` env + whole-config `toEqual` gain Google; each variable missing/empty names only itself; redirect URI accept/refuse tables, raw string kept; `GOOGLE_SIGN_IN_*` defaults, explicit values, non-integers, base > max, max > expiry, other policies untouched | unit |
| AC-7 | `src/workflows/registration/google-sign-in.request.dto.spec.ts` | `code`, `codeVerifier`, `nonce` bounds and patterns, missing and wrong types, `timeZone`/`locale` of any type accepted, extra `redirectUri`/`state`/`clientId` → `whitelist_validation` only | unit |
| AC-7 | `test/auth-google-sign-in-validation.e2e-spec.ts` | non-object bodies (route proven mounted first), 18 field cases with `fieldErrors`, extra fields, Google never called, nothing written | e2e |

## Stubs

Production files created or touched only so the tests compile and import (IMPLEMENTATION fills or replaces them; tests never edit them):

| File | What |
| ---- | ---- |
| `apps/api/src/modules/identity/domain/errors.ts` | `GoogleSignInFailedError` + `GoogleSignInFailureReason` (declaration, plan #1) |
| `apps/api/src/modules/identity/domain/google-claims.ts` | `GoogleIdTokenClaims` type; `verifiedSubject`, `creatableEmail` throw `not implemented` |
| `apps/api/src/modules/identity/domain/google-full-name.ts` | `googleFullName` throws `not implemented` |
| `apps/api/src/modules/identity/application/google-identity-provider.ts` | port, abstract class (declaration, plan #8) |
| `apps/api/src/modules/identity/application/external-identity-repository.ts` | port, abstract class (declaration, plan #7) |
| `apps/api/src/modules/identity/application/google-sign-in.ts` | `GoogleSignIn` with the planned constructor; every method throws; `PendingGoogleSignIn` / `SignedInAccount` types |
| `apps/api/src/modules/identity/application/account-repository.ts` | `NewUser.passwordHash: string \| null`, `emailVerifiedAt?`, `verificationEmailRequestedAt: Date \| null`; abstract `advanceSessionGenerationOf`. `emailVerifiedAt` is **optional only** so `pnpm typecheck` stays green until IMPLEMENTATION adds `emailVerifiedAt: null` to `AccountRegistration.create` (plan #6); then make it required (plan #5) |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.ts` | `advanceSessionGenerationOf` throws `not implemented` |
| `apps/api/src/modules/identity/infrastructure/prisma-external-identity-repository.ts` | class with both methods throwing |
| `apps/api/src/modules/identity/infrastructure/google-oidc-identity-provider.ts` | class with the planned constructor `(config, clock, fetchFn, getKey)`; `authenticate` throws |
| `apps/api/src/modules/identity/contracts/index.ts` | exports `GoogleSignIn`, `PendingGoogleSignIn`, `SignedInAccount`, `GoogleSignInFailedError` |
| `apps/api/src/workflows/registration/continue-with-google.ts` | `ContinueWithGoogle` with the planned constructor; `execute` throws |
| `apps/api/src/workflows/registration/google-sign-in.request.dto.ts` | empty class (no rules yet) |

Not created (404 in e2e, "Nest could not find …" in int is the honest red): controller, response DTO, module wiring, `IdentityConfig.google`, Prisma schema, migration.

Test support changed (hashed below): `fake-google-identity-provider.ts` (new), `identity-fakes.ts`, `identity-fixtures.ts` (`cleanIdentity` guarded by `tableExists('external_identities')`, `insertExternalIdentity`, `externalIdentitiesOf`), `identity-test-module.ts` (lazy `externalIdentities`), `registration-fixtures.ts` (`rowCounts().external_identities`, 0 while the table is missing), `registration-test-module.ts` (always overrides `GoogleIdentityProvider` with a fake; lazy `continueWithGoogle`), `e2e-app.ts` (`google` option), `throttle-policy.ts`, and the Google test defaults in `vitest.config.integration.ts` / `vitest.config.e2e.ts` (plan #29).

## Red run

Environment: local Postgres from `pnpm db:up` (already running), `archipelago_test` migrated by `globalSetup`; the migration of this story was **not** applied. Run order: unit, then `test:int`, then `test:e2e`, serially.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test` | 1 | 223 failed, 961 passed (8 files failed, 58 passed) |
| `pnpm --filter @archipelago/api test:int` | 1 | 49 failed, 216 passed (4 files failed, 23 passed) |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 44 failed, 259 passed (3 files failed, 15 passed) |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api lint` | 0 | clean (oxlint, no warnings) |
| `npx prettier --check apps/api/src apps/api/test apps/api/vitest.config*.ts` | 0 | clean |

Only new or modified tests fail; every pre-existing test stays green (216 int, 259 e2e, 961 unit).

| Failing file | Tests | Why they fail (the right reason) |
| ------------ | ----- | -------------------------------- |
| `domain/google-full-name.spec.ts` | 21 of 21 | `googleFullName` throws `not implemented` |
| `domain/google-claims.spec.ts` | 28 of 28 | `verifiedSubject` / `creatableEmail` throw `not implemented` |
| `infrastructure/google-oidc-identity-provider.spec.ts` | 33 of 33 | `authenticate` throws `not implemented` (expected `GoogleSignInFailedError`) |
| `application/google-sign-in.spec.ts` | 28 of 28 | `GoogleSignIn` methods throw `not implemented` |
| `workflows/registration/continue-with-google.spec.ts` | 18 of 18 | `execute` throws `not implemented` |
| `workflows/registration/google-sign-in.request.dto.spec.ts` | 61 of 61 | undecorated DTO: every field is `whitelist_validation` / unknown value |
| `infrastructure/identity-config.spec.ts` | 33 (1 modified + 32 new) | config has no `google` / `googleSignInThrottle` and does not refuse missing or invalid Google variables |
| `application/account-registration.spec.ts` | 1 (modified) | `create` does not yet pass `emailVerifiedAt: null` |
| `workflows/registration/continue-with-google.int-spec.ts` | 36 of 36 | `ContinueWithGoogle` is not registered in `RegistrationModule` ("Nest could not find ContinueWithGoogle element"); the rollback group fails the same way. Inherent: the workflow is wired by IMPLEMENTATION |
| `infrastructure/prisma-external-identity-repository.int-spec.ts` | 8 of 8 | `ExternalIdentityRepository` not provided; no `app.external_identities` table (schema and migration are IMPLEMENTATION's) |
| `infrastructure/prisma-account-repository.int-spec.ts` | 4 new | `advanceSessionGenerationOf` throws `not implemented` |
| `application/user-registered.handler.int-spec.ts` | 1 new | arrange step `insertExternalIdentity`: `relation "app.external_identities" does not exist`. The handler behavior asserted already exists; the test turns green once the table exists (it guards a regression, not new handler logic) |
| `test/auth-google-sign-in.e2e-spec.ts` | 11 of 11 | route missing: `404` instead of `200` / `401` |
| `test/auth-google-sign-in-throttle.e2e-spec.ts` | 7 of 7 | route missing: `404` instead of `401` / `200` / `429` |
| `test/auth-google-sign-in-validation.e2e-spec.ts` | 26 of 26 | route missing: `404` instead of `400` (the non-object cases first probe `{}` so the body parser cannot answer for a missing route) |

Reference check: the unit specs were also run once against throwaway reference implementations written over the stub files in place and then restored (`grep -L "not implemented"` over the stubs prints nothing). Passed: domain claims + full name 49 of 49, OIDC adapter 33 of 33, `GoogleSignIn` 28 of 28, request DTO 61 of 61. `ContinueWithGoogle` ran 17 of 18; the one failure was a bug in the spec (`log` expectation after a rejected `begin`), fixed afterwards and **not re-run** against the reference. int and e2e specs were not run against a reference (they need the migration and wiring).

## Green on entry

None. This is the first TEST_FIRST run for the story.

## Test file hashes

SHA-256, taken after the red run:

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/identity/domain/google-full-name.spec.ts` | b25eca900e1281346ae15cf217c6c7e1858b43ef42624989ac8474225a33f7ad |
| `apps/api/src/modules/identity/domain/google-claims.spec.ts` | 68ceeb565ea1716eaa0cbdc7b584867b0eacf7bd3406719a4868ded24bce4342 |
| `apps/api/src/modules/identity/infrastructure/google-oidc-identity-provider.spec.ts` | 5a3eebb971006d7605ebd318135c781d4c9f8769f65a9345414d7dcdabae616d |
| `apps/api/src/modules/identity/application/google-sign-in.spec.ts` | ef8d2efa3dea686365b37cc59e68a626b5f203c4706e374ae93f589c4568de68 |
| `apps/api/src/workflows/registration/continue-with-google.spec.ts` | 9ee210ca494e493174e06e8d70ac39dd8067ffad8d20447908a95398d6684d48 |
| `apps/api/src/workflows/registration/google-sign-in.request.dto.spec.ts` | 0464be43105025568b27c71d2a48fdbfd4e8609d63b150e35cfaad3bd3bca39e |
| `apps/api/src/modules/identity/infrastructure/identity-config.spec.ts` | 2611ed50dc76a86ef014b9c92979253173491d08baa9a5240d80bb3a7dcc9bb6 |
| `apps/api/src/modules/identity/application/account-registration.spec.ts` | ac99c72013a572b2b95888fb1ad7975165569bcb4520b33dbd0f977e71f744ab |
| `apps/api/src/workflows/registration/continue-with-google.int-spec.ts` | f0993b27faa621f93c49c15160daa88e1ea96e02d4de446cb1ace864549a59bb |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` | 1cc548d8ec878f574f927bd2da56ba5fee44657c56303307b0fa1fd8b3d569bf |
| `apps/api/src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts` | b6558310257cab565d6383e1db89514aaf37b6da05fec4aefd3810505a12b228 |
| `apps/api/src/modules/identity/application/user-registered.handler.int-spec.ts` | 19a0f92d307ea63dbfad86a3072bb1f0c41d609bac3d04559447ac292238d4dc |
| `apps/api/test/auth-google-sign-in.e2e-spec.ts` | 25d3e42371c7cd515ab292048a3b92e1a9f6990384302fd8dc2063a1cd58ee52 |
| `apps/api/test/auth-google-sign-in-throttle.e2e-spec.ts` | 21a7ea565b08c73a32ae1ea90cf8f02f2eb659c1324f89a8410f897d2243ff3c |
| `apps/api/test/auth-google-sign-in-validation.e2e-spec.ts` | 516ac20a6cc7109f2dcae9ab4f472c23b63c9322808b65237907c54d22e75814 |
| `apps/api/test/support/fake-google-identity-provider.ts` | d7219284256263899e936182de18e19567f825fdb13a80f21a985f8ff1b568a5 |
| `apps/api/test/support/identity-fakes.ts` | ef0de439aed62c46b718f62dce37e0458dfe2f94b4d3e8c58bd4fc269834a77a |
| `apps/api/test/support/identity-fixtures.ts` | c127cb7f86213bce9925817f07a4851541c7387f71a2247bc57116e8e3414674 |
| `apps/api/test/support/identity-test-module.ts` | a182071f9b7a08af1441d7e7723fa2efcbc7aef1e3f3be0699d17ad10f485905 |
| `apps/api/test/support/registration-fixtures.ts` | 3c22fc9c776a782bd8d0c0ca576e341b8fbd3eb0d0c6d5807bf7b144194fce76 |
| `apps/api/test/support/registration-test-module.ts` | fec6e5bc97d4963b7e2cbf4264d50cebee885a7f4aa2c57540f9866dac8598e9 |
| `apps/api/test/support/e2e-app.ts` | 7341dcd6333d1b6f884f17890144be0e80656a21ffbcebb7531a81925617b6f6 |
| `apps/api/test/support/throttle-policy.ts` | 43e28927e1bb3165d6a6ba19117817b54de56d0dedbcbdfee58cf8fd56c2d90d |
| `apps/api/vitest.config.integration.ts` | 513afa0e56561a2b6018fa28b293654335666d8f38630f03c3881b7f1b754c7f |
| `apps/api/vitest.config.e2e.ts` | 1c8c4c1583fb5651b4f967c152552a8e2985e0538ee77b035131abfa96636ce2 |

## Blocking finding

None. F1 of version 1 (a success deletes the counter or does not count) is resolved by spec v4 AC-5: a success is not counted (`clearAfterSuccess` gives back the call's own reservation and keeps earlier failures; never a delete or reset).

## Revision 2 (spec v4 / plan v2)

Only AC-5 success tests changed; every other test and hash is unchanged.

- `continue-with-google.int-spec.ts` "does not count a success and does not raise the counter made by earlier failures (AC-5)": the seeded client row must still exist with `failure_count` exactly 3.
- `auth-google-sign-in-throttle.e2e-spec.ts` "does not count a success against the client (AC-5)": 10 failures, a success, one failure (`401`), next call `429`, Google not called for it.
- `auth-google-sign-in-throttle.e2e-spec.ts` new "counts the same number of failures before 429 with a success in between (AC-5)": 5 failures, a success, 6 failures each `401`, next call `429` with integer `Retry-After` and no Google call.
- Red run after the change: `test:int` 49 failed / 216 passed (unchanged; the int file fails on missing wiring); `test:e2e` 44 failed / 259 passed (throttle file 7 of 7, route `404`); unit 223 failed / 961 passed; typecheck, lint, prettier clean. Int and e2e run one after the other.

## Non-blocking findings

- **N1:** `user-registered.handler.int-spec.ts` ("Google-created account") asserts a handler behavior that already exists (the plan says the handler must not change). It is red only because its arrange step needs `external_identities`. PLANNING/REVIEW should treat the row as a regression guard, not new behavior.
- **N2:** `NewUser.emailVerifiedAt` is optional (`?`) in the stub, a deliberate loosening of plan #5 to keep `typecheck` green. IMPLEMENTATION must make it required together with `AccountRegistration.create` passing `null`; REVIEW should check it.
- **N3:** the int specs for `ContinueWithGoogle` and the external-identity repository fail with "Nest could not find … element" until IMPLEMENTATION wires the providers (#14, #20). This is inherent to wiring being IMPLEMENTATION's work, not a setup defect.

## Notes for IMPLEMENTATION and REVIEW

- **Existing tests adapted** (plan "Impact"): `account-registration.spec.ts` gains `emailVerifiedAt: null`; `identity-config.spec.ts` gains the three Google values and the two config objects. Neither is weakened.
- **Migration:** nothing applied. After IMPLEMENTATION adds it, `external_identities`-dependent tests (`prisma-external-identity-repository.int-spec.ts`, the handler test, the `rowCounts` key) become live; `cleanIdentity()` already deletes its rows before `users`.
- **Test-only env:** the `GOOGLE_*` defaults in both vitest configs are inert until `IdentityConfig` requires them.
