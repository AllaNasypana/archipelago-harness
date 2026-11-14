---
artifact_type: specification
story: US-01-13-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-14T19:06:51Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 11 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 3c82d73c5bdb }
---

# US-01-13-api — Get the signed-in account

## Summary

Adds the first protected production endpoint. `GET /api/v1/account` returns the caller's Full
Name, email and email status, so the app shell (US-00-04-web), the Unverified banner
(US-01-07-web) and the Account page (US-01-08-web) can show who is signed in. The story also adds
the `app.users.full_name` column (D-01-17). Existing rows are backfilled with the email local
part.

## Acceptance criteria

- **AC-1** Given a valid session, when `GET /api/v1/account` is called with its access token,
  then the response is `200` with body `{ fullName, email, emailVerified }` of the caller and the
  header `Cache-Control: no-store`. `email` is the stored display form (trimmed, as entered), not
  `email_normalized`. _(FR-045, EV-05, EV-AC-09, C2, C3, D-01-15)_
- **AC-2** Given a request with no `Authorization` header, a malformed or invalid token, an
  expired token, a token of a revoked session, or a token of an older session generation, when
  `GET /api/v1/account` is called, then the response is `401` with body
  `{ code: 'session_invalid' }`. No account data is returned. _(SES-AC-08, ADR-010, ADR-008, C4)_
- **AC-3** Given an Unverified user (`email_verified_at` is null) with a valid session, when
  `GET /api/v1/account` is called, then the response is `200` with `emailVerified: false`. A
  Verified user gets `emailVerified: true`. No verification check refuses the request.
  _(EV-AC-02, LOGIN-03, C4)_
- **AC-4** Given users A and B, when B's token calls `GET /api/v1/account` with A's id or email
  in the query string or in a JSON body, then the response is `200` with B's account. It is never
  A's account and never `400`. `GET /api/v1/account/<A's id>` is `404 route_not_found`. The
  account is read only by the authenticated `principal.userId`. _(NFR-002, C4, Q5)_
- **AC-5** Given `app.users` rows that exist before the migration, when the migration runs, then
  each row gets `full_name` equal to the part of its `email` before the first `@`. After the
  migration, `full_name` is `NOT NULL` with no default, and inserting a user without it fails.
  _(D-01-17, C1)_
- **AC-6** Given a valid token whose user row no longer exists, when `GET /api/v1/account` is
  called, then the response is `401 session_invalid`, not `404`. _(A1)_
- **AC-7** Given a successful request, then no log line is written. Given any request, then no
  log line contains the caller's email or Full Name. _(AGENTS.md §7, api-patterns §6–7, C4)_

## Out of scope

- Writing or validating Full Name (BR-006 belongs to US-01-03-api; US-01-16-api writes it per
  GOOG-03). Editing it belongs to EPIC-09.
- Timezone, language, password presence (GOOG-08) and resend eligibility (US-01-14-api) (Q9).
- Session lifetime limits in the guard (US-01-04-api). This story reuses the guard unchanged.
- `Cache-Control` on error responses. C3 applies only to the `200`.

## Design — api

### Endpoints

| Method | Path              | Auth                                       | Success                                    |
| ------ | ----------------- | ------------------------------------------ | ------------------------------------------ |
| GET    | `/api/v1/account` | `SessionGuard` (`Authorization: Bearer`)   | `200` + `Cache-Control: no-store`          |

- New `AccountController` (`@Controller('account')`, `@ApiTags('account')`) in
  `modules/identity/presentation/`, registered in `IdentityModule.controllers`. The handler is
  `@Get()` with `@UseGuards(SessionGuard)` and `@Header('Cache-Control', 'no-store')`. It reads
  the caller only through `@CurrentPrincipal()`. Inside `identity`, the controller imports the
  guard and the decorator from `presentation/` directly; `contracts/` serves other modules
  (api-patterns §8).
- The handler binds no `@Query()`, `@Body()` or `@Param()`, so the global `ValidationPipe` never
  runs on it. Unknown query or body input is ignored, not rejected (AC-4).
- OpenAPI: `@ApiOperation({ operationId: 'getAccount' })`, `@ApiBearerAuth()` (the scheme already
  registered in `src/openapi.ts`), `@ApiOkResponse({ type: AccountResponseDto, headers:
  { 'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } } } })` and
  `@ApiUnauthorizedResponse({ type: ApiErrorBody })`. Regenerate with
  `pnpm --filter @archipelago/api openapi:generate`, then commit `packages/api-client/openapi.json`
  and `src/generated`. `test/openapi.e2e-spec.ts` guards drift (api-patterns §7).

### Request DTO

None. The endpoint has no parameters.

### Response DTO — `AccountResponseDto` (`presentation/account.response.dto.ts`)

| Field           | Type      | Source                              | Swagger                                   |
| --------------- | --------- | ----------------------------------- | ----------------------------------------- |
| `fullName`      | `string`  | `users.full_name`                   | `@ApiProperty()`                          |
| `email`         | `string`  | `users.email` (not normalized)      | `@ApiProperty()`                          |
| `emailVerified` | `boolean` | `users.email_verified_at` is set    | `@ApiProperty()`                          |

All fields are required. The response has no user id, no `emailVerifiedAt` and no other profile
field (C2).

### Errors

| Status | `code`            | When                                                                                                                                        |
| ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 401    | `session_invalid` | The guard refuses: missing, malformed, bad-signature, expired, revoked or older-generation credential (AC-2). Already produced by `SessionGuard`. |
| 401    | `session_invalid` | The guard passes but no user row exists for `principal.userId` (AC-6). `GetAccount` throws `SessionInvalidError`; `AccountController` maps it to `ApiErrorException(401, 'session_invalid')`. |
| 404    | `route_not_found` | Any extra path segment (`/account/<id>`). Comes from the pipeline (§7).                                                                     |
| 500    | `internal_error`  | Unexpected failure. The filter logs it once with `describeError` (§7).                                                                      |

The body is `ApiError` (ADR-008). 4xx are not logged.

### Authorization

- Any authenticated user may call the endpoint. It returns only their own account.
- The account id comes only from the verified token (`principal.userId`). No request input is
  read, so there is no case where an outsider gets 403 or 404.
- There is no verification gate (EV-AC-02).

### Domain rules (module `identity`)

| Rule                                                                | Where                                        |
| ------------------------------------------------------------------- | -------------------------------------------- |
| `emailVerified = emailVerifiedAt !== null` (EV-05, Q6)              | `application/get-account.ts`, unit-tested     |
| Missing account row → `SessionInvalidError` (A1)                    | `application/get-account.ts`, unit-tested     |
| Read by `userId` in one short `UnitOfWork.run` (api-patterns §1)    | `GetAccount.execute(userId)`                 |

- **Use case `GetAccount`** (`application/get-account.ts`):
  `execute(userId): Promise<AccountView>`, where `AccountView = { fullName, email,
  emailVerified }`. Its dependencies are `UnitOfWork` and `AccountRepository`. It is wired in
  `IdentityModule` with a `useFactory`, like `AuthenticateAccessToken`.
- **Port** `AccountRepository.findAccount(userId: string, tx): Promise<AccountProfile | null>`.
  `AccountProfile = { fullName: string; email: string; emailVerifiedAt: Date | null }` is a plain
  read model, not a Prisma type.
- **Adapter** `PrismaAccountRepository.findAccount`: `user.findUnique({ where: { id }, select:
  { fullName, email, emailVerifiedAt } })`.
- The read does not take a lock and does not write.

### Persistence (`app` schema)

- `schema.prisma`, `User`: add `fullName String @map("full_name")` (PostgreSQL `text`, required,
  no `@default`). Update the model's doc comment to name the column's owner (D-01-17).
- Migration `<timestamp>_add_identity_users_full_name`. Create it with
  `prisma migrate dev --create-only`, then hand-edit the SQL. The generated
  `ADD COLUMN … NOT NULL` alone fails on a table that already has rows.

  ```sql
  ALTER TABLE "users" ADD COLUMN "full_name" TEXT;
  UPDATE "users" SET "full_name" = split_part("email", '@', 1);
  ALTER TABLE "users" ALTER COLUMN "full_name" SET NOT NULL;
  ```

  The migration is additive: no data is dropped and no default is kept. A2 applies: the backfill
  touches only local and test data. A production run needs the migration review required by
  AGENTS.md §7.
- After the change, run `pnpm --filter @archipelago/api prisma:generate`.
- Test fixture: `test/support/identity-fixtures.ts`. `createUser` gets an optional `fullName`
  with a default (for example `'Test User'`) and inserts `full_name`. `UserRow` gains
  `full_name`. A repository-wide grep finds no other insert into `app.users` (no seed, runbook or
  web fixture); every int and e2e test creates users through this helper, so callers stay
  unchanged.

### Side effects

None. No outbox event and no email. Nothing is logged on success (AC-7).

### Shared vectors

None. The endpoint has no request input, and BR-006 validation of Full Name belongs to
US-01-03-api, which writes its vector set (ADR-004).

### Tests (levels per api-patterns §3)

| Level       | File (suggested)                                                       | Covers               |
| ----------- | ---------------------------------------------------------------------- | -------------------- |
| unit        | `application/get-account.spec.ts` (fakes for `UnitOfWork`, repository) | AC-3 mapping, AC-6 (only level that reaches it) |
| integration | `infrastructure/prisma-account-repository.int-spec.ts` (extend)        | `findAccount` returns stored `email` / `fullName` / `emailVerifiedAt`; `null` for an unknown id |
| integration | migration test (mechanism under Open points)                           | AC-5                 |
| e2e         | `test/account.e2e-spec.ts` (`createE2eApp({ extraImports: [] })`, the production module set) | AC-1, AC-2 (each credential case), AC-3, AC-4, AC-7 |
| e2e         | `test/openapi.e2e-spec.ts` (existing)                                  | contract drift       |

## Open points

- **How AC-5 is proven.** `globalSetup` runs `prisma migrate deploy` on `archipelago_test`, so
  the backfill cannot be observed on the shared tables after the fact. The planner chooses a
  mechanism, for example applying the migration's SQL file to a scratch copy of `users` (a temp
  table or a throwaway schema) in a rolled-back transaction, plus an `information_schema` check
  that `full_name` is `NOT NULL` with no default. The `app_user` DDL rights limit which options
  work.
- **Backfill vs BR-006.** A local part of 1 character, or more than 100, gives a name outside
  BR-006's 2–100. A2 limits the backfill to local and test data, so no fallback is invented here.
  US-01-03-api validates every name it writes.
- **AC-6 is unit-only.** Sessions reference `users` with `ON DELETE RESTRICT`: deleting the user
  means deleting its sessions first, and then the guard answers `401` before `GetAccount` runs. An
  e2e test would pass without exercising AC-6, so the unit test (fake repository returns `null`)
  is its proof; the controller's `SessionInvalidError` → `401` mapping is a one-line branch.
- **Q5 note corrected.** Q5's note that the global `ValidationPipe` rejects unknown query input
  does not apply here: the handler binds no DTO, so the pipe never runs and extra input is
  ignored (AC-4). The Q5 decision itself — read only by `principal.userId` — is unchanged.
- **AC-7 logging.** Check with the existing log capture (`test/support/log-capture.ts`) on a
  success and a `401`.
- **Consumers.** US-00-04-web, US-01-07-web and US-01-08-web read `getAccount` from the generated
  client. Treat `401 session_invalid` as "session ended" (ADR-008, web-patterns §7).
