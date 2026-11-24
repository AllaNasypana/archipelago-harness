---
artifact_type: test_report
story: US-01-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-14T19:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/plan.md, version: 1 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 3c82d73c5bdb }
---

# US-01-13-api — Test report

## Tests

`M` = `apps/api/src/modules/identity`.

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | `apps/api/test/account.e2e-spec.ts` | returns the caller account with no-store, the display email and Unicode kept | e2e |
| AC-1 | `M/infrastructure/prisma-account-repository.int-spec.ts` | findAccount: returns the stored fullName, display email and verification date | integration |
| AC-1 | `apps/api/test/openapi.e2e-spec.ts` | describes GET /api/v1/account as getAccount ...; defines AccountResponseDto with exactly fullName, email and emailVerified | e2e |
| AC-2 | `apps/api/test/account.e2e-spec.ts` | refusals (AC-2): no header, non-bearer, garbage, other secret (+ real-secret control), expired, revoked (+ pre-revocation control), older generation | e2e |
| AC-3 | `M/application/get-account.spec.ts` | reports emailVerified from emailVerifiedAt (it.each null/date); looks the account up by the given user id in one transaction | unit |
| AC-3 | `apps/api/test/account.e2e-spec.ts` | reports emailVerified false for an Unverified user | e2e |
| AC-3 | `M/infrastructure/prisma-account-repository.int-spec.ts` | findAccount: null emailVerifiedAt for an Unverified user (extra) | integration |
| AC-4 | `apps/api/test/account.e2e-spec.ts` | query string ignored; JSON body on GET ignored (never 400); /account/<id> is 404 route_not_found (with a 200 control) | e2e |
| AC-5 | `M/infrastructure/users-full-name-migration.int-spec.ts` | backfill + NOT NULL/no default on temp table from the committed migration.sql; app.users.full_name required/text/no default and insert without it fails 23502 | integration |
| AC-6 | `M/application/get-account.spec.ts` | rejects with SessionInvalidError when the user row does not exist | unit |
| AC-6 | `M/presentation/account.controller.spec.ts` | maps SessionInvalidError to 401 session_invalid; rethrows other errors; passes principal.userId (D3, no e2e by design) | unit |
| AC-6 | `M/infrastructure/prisma-account-repository.int-spec.ts` | findAccount: answers null for an unknown user id (extra) | integration |
| AC-7 | `apps/api/test/account.e2e-spec.ts` | writes no log line on 200 and none with the email or Full Name, also on a 401 | e2e |

## Stubs

Created only so tests compile; IMPLEMENTATION fills or replaces them.

- `apps/api/src/modules/identity/application/account-repository.ts`: added `AccountProfile` and abstract `findAccount` (plan row 4, allowed declaration).
- `apps/api/src/modules/identity/application/get-account.ts`: `AccountView`, `GetAccount` whose `execute` rejects `not implemented`.
- `apps/api/src/modules/identity/presentation/account.controller.ts`: `AccountController` with handler `getAccount(principal)` rejecting `not implemented`. The plan names no handler method; the controller spec calls `getAccount`. IMPLEMENTATION keeps that name or the test cannot run unchanged. The class is not registered in `IdentityModule`, so HTTP requests still answer 404.
- `apps/api/src/modules/identity/infrastructure/prisma-account-repository.ts`: `findAccount` rejecting `not implemented` (needed for typecheck of the new abstract method).
- Test support (hashed below, owned by this stage): `test/support/identity-fakes.ts` (`FakeAccountRepository.profiles`, `profileLookups`, `findAccount`, plan row 5) and `test/support/identity-fixtures.ts` (`UserRow.full_name`, optional `fullName` parameter, not yet written to the DB, plan row 3 / D4). IMPLEMENTATION, with the migration, makes `createUser` insert `full_name` (this file's hash will then change by design; REVIEW expects that single edit).

Not created by this stage (IMPLEMENTATION): `DTO`, migration, schema change, module wiring, OpenAPI regeneration.

## Red run

Environment: local PostgreSQL up (`archipelago-postgres-1`).

| Command (in `apps/api`) | Exit | Result |
| ----------------------- | ---- | ------ |
| `pnpm test` | 1 | 7 failed, 344 passed. All 7 failures are new: `get-account.spec.ts` (4) and `account.controller.spec.ts` (3), each `Error: not implemented` (or the expected 401 mapping/rethrow missing). |
| `pnpm test:int` | 1 | 5 failed, 84 passed. `prisma-account-repository.int-spec.ts` findAccount (3): `not implemented`. `users-full-name-migration.int-spec.ts` (2): migration `*_add_identity_users_full_name` missing; `app.users.full_name` column does not exist. |
| `pnpm test:e2e` | 1 | 14 failed, 71 passed. `account.e2e-spec.ts` (12): route answers 404 instead of 200/401 (not registered). `openapi.e2e-spec.ts` (2): no `/api/v1/account` operation or `AccountResponseDto`. |
| `pnpm lint`, `pnpm typecheck` | 0 | clean. |

Every pre-existing test still passes (no failure outside the new tests).

Notes:

- The AC-7 test fails now only through its first status assertion (404 vs 200); once the route exists it asserts the log content.
- The `/account/<id>` 404 case begins with a 200 control, so it fails before IMPLEMENTATION and cannot pass vacuously.
- The openapi drift test stays green until IMPLEMENTATION regenerates both sides together.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/identity/application/get-account.spec.ts` | 63b0c81b6e11c686dc1a8d36016062beef0a60090e9ff825671dbbeabc905cfd |
| `apps/api/src/modules/identity/presentation/account.controller.spec.ts` | dc0130664c9ab969c3b0694bc6acd3afbfdd4311e2d177945345b27ca51fdb7b |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts` | 2056db37968f4f3ed90ef33bc5ed1d6ef073f6b200e21c995944325dde8c1b67 |
| `apps/api/src/modules/identity/infrastructure/users-full-name-migration.int-spec.ts` | 9d07f5416c668fa06c3d17c437187f29d3811a8307be95a6638bfdda3ae84e21 |
| `apps/api/test/account.e2e-spec.ts` | 38f53f0675fc620d472e89efc77a9814a511d982d3e49197d63b91b1899ce746 |
| `apps/api/test/openapi.e2e-spec.ts` | a9f3e287e667cca2c737b84a5b65f23f067d899ba2e24130ab3bf2e1b57a106d |
| `apps/api/test/support/identity-fakes.ts` | 68756d2f47f80d841564fabe9713053cd199c276bfe3d5aa0dd5ab40e9722ab8 |
| `apps/api/test/support/identity-fixtures.ts` | c61a7a513ea59da45b647040eb9fb0786485fc8102858523949d2ec9f680ff72 |
