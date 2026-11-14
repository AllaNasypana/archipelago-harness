---
artifact_type: implementation_plan
story: US-01-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-14T19:14:47Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 11 }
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

# US-01-13-api — Implementation plan

## Approach

One additive migration adds `app.users.full_name` (D-01-17) and backfills it from the email local
part. One new port method `AccountRepository.findAccount`, one use case `GetAccount` and one
`AccountController` serve `GET /api/v1/account` behind the existing `SessionGuard`, reading only
`principal.userId` (NFR-002). Everything stays inside module `identity` and reuses settled
patterns: short `UnitOfWork.run` read (api-patterns §1), `useFactory` wiring like
`AuthenticateAccessToken`, `ApiErrorException` mapping in `presentation/` (§7), guard and
principal decorator (§8). No new library, layer or shared abstraction.

## Changes

Paths relative to `apps/api/` unless they start with `packages/`. `M` = `src/modules/identity`.

| #   | File (create / modify)                                                         | What and why                                                                                                                                                                                                                                                                                                                                                                                               | AC               |
| --- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `prisma/schema.prisma` (modify)                                                | `User`: add `fullName String @map("full_name")` (text, required, no `@default`). Doc comment names the owner: "`fullName`: added by US-01-13-api (D-01-17); written by US-01-03-api (BR-006) and US-01-16-api".                                                                                                                                                                                              | AC-5             |
| 2   | `prisma/migrations/<ts>_add_identity_users_full_name/migration.sql` (create)   | `prisma migrate dev --create-only --name add_identity_users_full_name`, then replace the body with exactly the spec's three statements (`ADD COLUMN "full_name" TEXT` → `UPDATE … split_part("email", '@', 1)` → `SET NOT NULL`). Unqualified `"users"`, like the earlier migrations (the AC-5 test relies on it). Then `pnpm --filter @archipelago/api prisma:generate`.                                    | AC-5             |
| 3   | `test/support/identity-fixtures.ts` (modify)                                   | `createUser` gets `fullName?: string` (default `'Test User'`) and always inserts `full_name`; `UserRow` gains `full_name: string`. **Stage split (Trap: TEST_FIRST before the migration):** TEST_FIRST adds only the optional `fullName` parameter and the `UserRow` field (the parameter is unused until the column exists), so every existing int/e2e test stays green. IMPLEMENTATION, together with row 2, makes the insert write `full_name`. No guard is added. | AC-1, AC-3, AC-5 |
| 4   | `M/application/account-repository.ts` (modify)                                 | Add `AccountProfile = { fullName: string; email: string; emailVerifiedAt: Date \| null }` (plain read model) and `abstract findAccount(userId: string, tx: TransactionContext): Promise<AccountProfile \| null>`. TEST_FIRST may add this declaration so the unit test and the fake compile (precedent: US-01-01-api).                                                                                     | AC-1, AC-6       |
| 5   | `test/support/identity-fakes.ts` (modify) — F2                                 | `FakeAccountRepository`: public `profiles: Record<string, AccountProfile> = {}` and `findAccount(userId)` that logs `'findAccount'`, records the id in `profileLookups`, and returns `profiles[userId] ?? null`. Keeps `sign-in.spec.ts` and typecheck green.                                                                                                                                             | AC-3, AC-6       |
| 6   | `M/application/get-account.ts` (create)                                        | `AccountView = { fullName; email; emailVerified }`; `class GetAccount(unitOfWork, accounts)` with `execute(userId)`: one `unitOfWork.run((tx) => accounts.findAccount(userId, tx))`; `null` → throw `SessionInvalidError` (A1); else map `emailVerified = emailVerifiedAt !== null` (EV-05). No logging, no clock.                                                                                          | AC-1, AC-3, AC-6 |
| 7   | `M/infrastructure/prisma-account-repository.ts` (modify)                       | `findAccount`: `prismaClientOf(tx).user.findUnique({ where: { id: userId }, select: { fullName: true, email: true, emailVerifiedAt: true } })`; returns the object or `null`. No lock, no write.                                                                                                                                                                                                             | AC-1             |
| 8   | `M/presentation/account.response.dto.ts` (create)                              | `AccountResponseDto` with `@ApiProperty()` `fullName: string`, `email: string`, `emailVerified: boolean`; nothing else (C2).                                                                                                                                                                                                                                                                                | AC-1             |
| 9   | `M/presentation/account.controller.ts` (create)                                | `@ApiTags('account') @Controller('account')`; `@Get() @UseGuards(SessionGuard) @Header('Cache-Control', 'no-store') @ApiBearerAuth()` (default name `bearer` matches `addBearerAuth()` in `src/openapi.ts`), `@ApiOperation({ operationId: 'getAccount' })`, `@ApiOkResponse({ type: AccountResponseDto, headers: { 'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } } } })`, `@ApiUnauthorizedResponse({ type: ApiErrorBody })`. Handler takes only `@CurrentPrincipal()`; catches `SessionInvalidError` → `ApiErrorException(401, 'session_invalid')`, rethrows anything else. Returns `getAccount.execute(principal.userId)` as the DTO. Imports guard and decorator from `./session.guard.js` / `./current-principal.decorator.js` (Decision D1). No logger. | AC-1, AC-2, AC-4, AC-6, AC-7 |
| 10  | `M/identity.module.ts` (modify)                                                | `controllers: [AuthController, AccountController]`; provider `{ provide: GetAccount, inject: [UnitOfWork, AccountRepository], useFactory: (...deps: ConstructorParameters<typeof GetAccount>) => new GetAccount(...deps) }`. `exports` unchanged.                                                                                                                                                        | AC-1             |
| 11  | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`; never edited by hand. Adds `GET /api/v1/account`, `AccountResponseDto`.                                                                                                                                                                                                                                                                                | AC-1             |

Tests (written by TEST_FIRST, listed in the matrix): `M/application/get-account.spec.ts`,
`M/presentation/account.controller.spec.ts`, `M/infrastructure/prisma-account-repository.int-spec.ts`
(extend), `M/infrastructure/users-full-name-migration.int-spec.ts`, `test/account.e2e-spec.ts`,
`test/openapi.e2e-spec.ts` (extend).

## Impact

- `AccountRepository` gains an abstract method: `PrismaAccountRepository` and
  `FakeAccountRepository` must implement it in the same change (F2); `sign-in.spec.ts` and
  `sign-in*.int-spec.ts` behavior unchanged.
- `IdentityModule` registers a second controller; `AuthController`, `SessionGuard`,
  `AuthenticateAccessToken` and `contracts/index.ts` stay unchanged (spec: guard reused as is,
  session lifetime belongs to US-01-04-api).
- `User` gains a required column: every insert into `app.users` must set `full_name`. Repository
  grep finds one writer only — `test/support/identity-fixtures.ts` (row 3). No production code
  inserts users yet; US-01-03-api and US-01-16-api must write it (D-01-17).
- Generated Prisma client and `packages/api-client` change; `apps/web` compiles against the new
  client but calls nothing new in this story (consumers: US-00-04-web, US-01-07-web,
  US-01-08-web).
- **F1 carry-over:** at HUMAN_ACCEPTANCE, promote one line to api-patterns §8: "Inside
  `identity`, controllers import `SessionGuard` / `CurrentPrincipal` from `presentation/`;
  `contracts/` is for other modules." This plan does not edit api-patterns.
- Must not change: `401 session_invalid` body for every guard failure; no log on 4xx; the
  sign-in contract and its OpenAPI entries.

## Migration (`app`)

| Item              | Value                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prisma change     | `User.fullName String @map("full_name")`, no default                                                                                                                                          |
| Migration name    | `<timestamp>_add_identity_users_full_name` (timestamp set by `prisma migrate dev --create-only`)                                                                                              |
| SQL               | `ADD COLUMN "full_name" TEXT;` → `UPDATE "users" SET "full_name" = split_part("email", '@', 1);` → `ALTER COLUMN "full_name" SET NOT NULL;` — the generated single `ADD COLUMN … NOT NULL` is replaced (it fails on a non-empty table) |
| Data effect       | Additive. Every existing row gets the local part of `email` (display form, case kept, before the first `@`). Nothing dropped; no default kept.                                                |
| Applied locally   | `pnpm db:up`; `pnpm --filter @archipelago/api exec prisma migrate dev` (dev DB `archipelago`); tests apply it to `archipelago_test` via `globalSetup` (`prisma migrate deploy`)               |
| Production        | Not applied by this story. Backfill limited to local/test data (A2); a production run needs the separate migration review (AGENTS.md §7). Backfilled names may fall outside BR-006 2–100 (spec Open points) — accepted under A2, no fallback invented. |

## Decisions

| #  | Topic                                   | Choice                                                                                                                                                                                                                                                                                                                                                                         | Why                                                                                                                                                                         |
| -- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 | Guard import inside `identity` (F1)     | `AccountController` imports from `presentation/` directly, as the approved spec says                                                                                                                                                                                                                                                                                         | §8's "only from `contracts/`" protects module boundaries; a same-module import through `contracts/` adds an indirection with no boundary to protect. Promoted at HUMAN_ACCEPTANCE (Impact). |
| D2 | AC-5 proof (F3)                         | One int test runs the **committed `migration.sql` file** against a temp `users` table in a rolled-back transaction, plus a schema check on the real `app.users` (see matrix, AC-5)                                                                                                                                                                                             | Migration SQL stays the single source; uses only `TEMPORARY` (granted to `app_user` in `infra/docker/initdb`), no `CREATE SCHEMA`; leaves no trace (DDL is transactional).   |
| D3 | AC-6 HTTP mapping                       | `account.controller.spec.ts` unit test with a stub `GetAccount` that throws `SessionInvalidError`                                                                                                                                                                                                                                                                             | E2e cannot reach AC-6 (`ON DELETE RESTRICT` → guard answers first, spec Open points); the use-case unit test proves the throw, this proves the `401` mapping.                |
| D4 | Fixture change timing                   | TEST_FIRST: signature only; IMPLEMENTATION: insert `full_name` with the migration (row 3)                                                                                                                                                                                                                                                                                    | Avoids breaking every existing DB test before the column exists, without adding a runtime guard.                                                                           |

No new library or project-wide convention; no ADR needed. ADR-008 (error body), ADR-007 (no PII in
logs), ADR-010 (guard) and ADR-005 (UUID ids) apply unchanged. No shared vectors (ADR-004: no
request input; BR-006 vectors belong to US-01-03-api).

## AC → test matrix

`M` = `apps/api/src/modules/identity`. E2e uses `createE2eApp({ clock, hasher: new
FakePasswordHasher(), extraImports: [] })` (production module set) and obtains tokens by signing in,
like `test/session-guard.e2e-spec.ts`.

| AC   | Test level  | Test file                                                       | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                      |
| ---- | ----------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | e2e         | `apps/api/test/account.e2e-spec.ts`                             | Verified user created with `email: 'Mixed.Case@Test.Archipelago.Local'`, `fullName: 'Ада Lovelace'` → `200`, body `toEqual({ fullName: 'Ада Lovelace', email: 'Mixed.Case@Test.Archipelago.Local', emailVerified: true })` (exactly three keys, display email not normalized, Unicode kept), header `cache-control` equals `no-store`. |
| AC-1 | integration | `M/infrastructure/prisma-account-repository.int-spec.ts` (extend) | `findAccount(id)` returns stored `{ fullName, email, emailVerifiedAt }` (Date for verified, `null` for unverified); unknown UUID → `null`.                                                                                                                                                                                    |
| AC-1 | e2e         | `apps/api/test/openapi.e2e-spec.ts` (extend)                    | `GET /api/v1/account` exists with `operationId: 'getAccount'`; `200` → `#/components/schemas/AccountResponseDto` with `Cache-Control` header schema `enum: ['no-store']`; `401` → `ApiError`; `security` contains `bearer`; `AccountResponseDto` requires `fullName`, `email`, `emailVerified` and has no other property. Existing drift check covers the committed file. |
| AC-2 | e2e         | `apps/api/test/account.e2e-spec.ts`                             | Each → `401`, body `toEqual({ code: 'session_invalid' })`: no `Authorization`; `Basic abc`; `Bearer garbage`; token signed with another secret (`craftJwt`); expired (clock past `iat + 900` s); session revoked (`revokeSession`); older generation (`setSessionGeneration(user, gen + 1)`). Control: same token before revocation → `200`. |
| AC-3 | unit        | `M/application/get-account.spec.ts`                             | `emailVerifiedAt: null` → `emailVerified: false`; a Date → `true`; fields copied unchanged; one transaction (`['uow.begin','findAccount','uow.commit']`); lookup by the given userId.                                                                                                                                       |
| AC-3 | e2e         | `apps/api/test/account.e2e-spec.ts`                             | Unverified user (`verified: false`) with a valid session → `200`, `emailVerified: false`.                                                                                                                                                                                                                                    |
| AC-4 | e2e         | `apps/api/test/account.e2e-spec.ts`                             | Users A and B; B's token with `?userId=<A.id>&email=<A.email>` → `200` with B's account; B's token with JSON body `{ userId: A.id, email: A.email }` on GET → `200` with B's account (never `400`); `GET /api/v1/account/<A.id>` with B's token → `404`, `{ code: 'route_not_found' }`.                                       |
| AC-5 | integration | `M/infrastructure/users-full-name-migration.int-spec.ts`        | (a) Locate `prisma/migrations/*_add_identity_users_full_name/migration.sql` (fail with a clear message if absent). In one `pg` client transaction: `SET LOCAL search_path TO pg_temp`; `CREATE TEMP TABLE users (id uuid, email text NOT NULL)`; insert `alice@example.com`, `Mixed.Case@Example.com`, `a@b@c.example`, `x@y`; run the file's SQL; expect `full_name` `alice`, `Mixed.Case`, `a`, `x`; temp column `NOT NULL` with no default (`pg_attribute.attnotnull`, no `pg_attrdef`); `ROLLBACK`. (b) Real `app.users`: `information_schema.columns` → `is_nullable = 'NO'`, `column_default IS NULL`, `data_type = 'text'`; `INSERT` without `full_name` rejects with SQLSTATE `23502`. |
| AC-6 | unit        | `M/application/get-account.spec.ts`                             | Fake repository returns `null` → rejects with `SessionInvalidError`.                                                                                                                                                                                                                                                         |
| AC-6 | unit        | `M/presentation/account.controller.spec.ts`                     | Stub `GetAccount` throws `SessionInvalidError` → `ApiErrorException` with status `401`, code `session_invalid`; another `Error` is rethrown unchanged; success passes `principal.userId` and returns the view.                                                                                                               |
| AC-7 | e2e         | `apps/api/test/account.e2e-spec.ts`                             | `captureLogs()` installed after app compile and sign-in, `clear()` before the GET: on `200` `entries()` is empty and `raw()` contains neither the email nor the Full Name; on a `401` (revoked session) `raw()` contains neither.                                                                                             |

Every AC has at least one test. AC-6 has no e2e test by design (D3).

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`):

1. `pnpm db:up`; `pnpm --filter @archipelago/api prisma:generate`.
2. `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e` (serially, api-patterns §3).
3. `pnpm --filter @archipelago/api openapi:generate`, then re-running it changes nothing in `packages/api-client` (regenerated output is in the story diff; `openapi.e2e-spec.ts` drift check passes).
4. Root `pnpm typecheck` with `pnpm --filter @archipelago/web prisma:generate` first: `apps/web` compiles against the regenerated client.
5. `git diff` of the migration file: exactly the three statements, no `DROP`, no `DEFAULT`.
