---
artifact_type: implementation_plan
story: US-01-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-15T08:49:15Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 17 }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 1963cf3db0b5 }
---

# US-01-04-api — Implementation plan

## Approach

All work stays in module `identity` (spec "Design — api"). A pure `sessionState(snapshot, now)` in
`domain/session-lifetime.ts` decides `active | expired | invalid`. Invalid wins over expired
(C1, D-01-24, spec F1 as approved). The `SessionRepository` port drops `isCurrent`. It gains two
lock-free reads that return a plain `SessionSnapshot` (row + `users.session_generation`) and one
conditional `rotate`. `AuthenticateAccessToken` (the guard) and the new `RefreshSession` use case
both run the read and then `sessionState`. `SessionGuard` and `AuthController.refresh` map
`SessionExpiredError` → `401 session_expired` and `SessionInvalidError` → `401 session_invalid`.
This is the simplest shape: one new use case and one new DTO. The response DTO is reused. There is
no migration and no new library. It is one statement per protected request, as ADR-010 says.

## Changes

| # | File (create / modify) | What and why | AC |
| - | ---------------------- | ------------ | -- |
| 1 | `apps/api/src/modules/identity/domain/session-lifetime.ts` (modify) | Export `IDLE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000` beside `ABSOLUTE_LIFETIME_MS` (SES-02). Add `SessionStateInput = { revoked; generation; userGeneration; absoluteExpiresAt; lastActivityAt }` and `sessionState(input, now): 'active' \| 'expired' \| 'invalid'`. Order: (1) `revoked \|\| generation !== userGeneration` → `invalid`; (2) `now >= absoluteExpiresAt \|\| now >= lastActivityAt + IDLE_LIFETIME_MS` → `expired` (`>=` on ms, C4); (3) `active`. `newSessionTimes` is unchanged. | AC-3, AC-4, AC-5 |
| 2 | `apps/api/src/modules/identity/domain/errors.ts` (modify) | Add `SessionExpiredError` (`code = 'session_expired'`, `name = 'SessionExpiredError'`), shaped like `SessionInvalidError`. | AC-3, AC-4 |
| 3 | `apps/api/src/modules/identity/application/session-repository.ts` (modify) | Remove `isCurrent` and `SessionReference`. Add `SessionSnapshot = { sessionId; userId; generation; userGeneration; revoked; absoluteExpiresAt; lastActivityAt }`. It is structurally a `SessionStateInput`, so it is passed straight to `sessionState`. Also add `RotateRefreshToken = { sessionId; currentHash; nextHash; now }`, plus `findById(sessionId, tx)`, `findByRefreshTokenHash(hash, tx)` → `SessionSnapshot \| null` and `rotate(command, tx)` → `boolean`. The doc comment on `rotate` states the F4 reliance (see Impact). | AC-1, AC-2, AC-5 |
| 4 | `apps/api/src/modules/identity/application/refresh-token-generator.ts` (modify) | Add `abstract hash(token: string): string`. Refresh looks the token up with the same function that `generate()` uses to store it. | AC-1 |
| 5 | `apps/api/src/modules/identity/application/refresh-session.ts` (create) | `RefreshSession(unitOfWork, clock, sessions, tokens, refreshTokens)`. `execute({ refreshToken }): Promise<SignInResult>` follows spec "Use case `RefreshSession`" steps 1–3: hash and generate first; then one `UnitOfWork.run` (find by hash → `null` invalid → `sessionState` → `rotate` → `false` invalid); after commit `tokens.issue(...)`. It returns `sessionExpiresAt: snapshot.absoluteExpiresAt`. Any other error is rethrown unchanged. Reuses `SignInResult` from `sign-in.ts`; no new result type. | AC-1…AC-5 |
| 6 | `apps/api/src/modules/identity/application/authenticate-access-token.ts` (modify) | Replace `isCurrent` with `findById(claims.sessionId)`. Then `null`, `userId` mismatch or `generation` mismatch with the claims → `SessionInvalidError`. Then `sessionState`: `invalid` → `SessionInvalidError`, `expired` → `SessionExpiredError`. It writes nothing (C2). | AC-3, AC-4, AC-5 |
| 7 | `apps/api/src/modules/identity/infrastructure/crypto-refresh-token-generator.ts` (modify) | `hash(token)` = SHA-256 hex. `generate()` calls it. | AC-1 |
| 8 | `apps/api/src/modules/identity/infrastructure/prisma-session-repository.ts` (modify) | Drop `isCurrent`. Both find methods use one private helper. It runs **one** typed `$queryRaw` (as in `infrastructure/outbox/outbox-records.ts`): `SELECT s.id::text AS "sessionId", s.user_id::text AS "userId", s.generation, u.session_generation AS "userGeneration", (s.revoked_at IS NOT NULL) AS revoked, s.absolute_expires_at AS "absoluteExpiresAt", s.last_activity_at AS "lastActivityAt" FROM app.auth_sessions s JOIN app.users u ON u.id = s.user_id WHERE <s.id = ${id}::uuid \| s.refresh_token_hash = ${hash}>`. It returns `rows[0] ?? null`. Only the `WHERE` fragment differs (`Prisma.sql`). No lifetime condition goes in SQL (F1). `rotate` = `authSession.updateMany({ where: { id, refreshTokenHash: currentHash, revokedAt: null }, data: { refreshTokenHash: nextHash, lastActivityAt: now } })`, returning `count === 1`. It never writes `absoluteExpiresAt` or `generation`. | AC-1, AC-2, AC-5 |
| 9 | `apps/api/src/modules/identity/presentation/refresh-session.request.dto.ts` (create) | `refreshToken`: `@ApiProperty({ maxLength: 1024 })`, `@IsString()`, `@IsNotEmpty()`, `@MaxUtf16Length(1024)`. No `@Transform`: the value is not trimmed (spec "Request DTO"). | AC-6 |
| 10 | `apps/api/src/modules/identity/presentation/session.guard.ts` (modify) | In `catch (error)`: `SessionExpiredError` → `ApiErrorException(401, 'session_expired')`; anything else → `401 session_invalid`, as today (spec "Guard catch-all"). Update the doc comment. | AC-3, AC-4, AC-5 |
| 11 | `apps/api/src/modules/identity/presentation/auth.controller.ts` (modify) | Inject `RefreshSession`. `@Post('refresh') @HttpCode(200) @Header('Cache-Control', 'no-store')` `refresh(@Body() body: RefreshSessionRequestDto): Promise<SignInResponseDto>`. Map the result to ISO strings like sign-in. Error mapping: expired → `401 session_expired`, invalid → `401 session_invalid`, other errors rethrown (→ `500`). Nothing is logged. OpenAPI decorators exactly as spec "Endpoints" (`operationId: 'refreshSession'`, `no-store` header, `400`/`401` `ApiErrorBody` with the description). No bearer and no `X-Client-Ip`. | AC-1, AC-3…AC-7 |
| 12 | `apps/api/src/modules/identity/presentation/account.controller.ts` (modify) | Add the `session_expired` / `session_invalid` description to `getAccount`'s `@ApiUnauthorizedResponse` (spec "Endpoints"). The status set does not change. | AC-3, AC-4 |
| 13 | `apps/api/src/modules/identity/identity.module.ts` (modify) | Provider `RefreshSession` via `useFactory`, `inject: [UnitOfWork, Clock, SessionRepository, AccessTokenIssuer, RefreshTokenGenerator]`, as `AuthenticateAccessToken` does. Exports are unchanged. | AC-1 |
| 14 | `apps/api/test/support/identity-fakes.ts` (modify) | `FakeSessionRepository`: drop `checked`/`current`. Add `snapshotsById` / `snapshotsByHash` maps (or one `snapshot` field), `rotateResult = true`, record `found` lookups and `rotations`, and log `findById`, `findByRefreshTokenHash`, `rotate`. `FakeRefreshTokenGenerator.hash(token)` → `` `hash:${token}` `` and records inputs. `generate()` is unchanged, so `sign-in.spec.ts` needs no edit. | test support |
| 15 | `apps/api/test/support/identity-fixtures.ts` (modify) | `insertSession` gains optional `createdAt`, `absoluteExpiresAt`, `lastActivityAt`. The defaults stay as today: base `2026-01-01`, +30 d, `lastActivityAt = createdAt`. | test support |
| 16 | `packages/api-client/openapi.json`, `packages/api-client/src/generated` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`. Never edit by hand. | AC-1, AC-6 |

Tests that TEST_FIRST writes or rewrites are listed in the matrix below.

## Impact

- **`isCurrent` is removed.** Its 6 int cases and 3 unit cases are **rewritten, not dropped**
  (AGENTS.md §6). Each condition maps to a case:

  | Old `isCurrent` case (int) | New case |
  | --- | --- |
  | open + current generation → true | `findById` returns the full snapshot (`revoked: false`, `generation 3`, `userGeneration 3`, times as Dates); use case → principal |
  | revoked → false | snapshot `revoked: true`; use case → `SessionInvalidError` |
  | claimed generation ≠ row → false | snapshot reports the row's `generation`; int: `app.authenticate.execute` with a real JWT whose `gen` is off by one → `SessionInvalidError` (+ use case unit) |
  | user generation advanced → false | snapshot `userGeneration: 4` vs `generation: 3`; `sessionState` → invalid |
  | another user → false | snapshot reports the owner `userId`; int: `app.authenticate.execute` with a real JWT whose `sub` is another user → `SessionInvalidError` (+ use case unit) |
  | unknown id → false | `findById(randomUUID())` → `null` |

  The two claim-mismatch refusals keep real-database coverage in a new
  `authenticate-access-token.int-spec.ts` (authorization needs int tests, AGENTS.md §6). The unit
  cases in `authenticate-access-token.spec.ts` ("current", "issuer rejects without DB",
  "revoked or superseded") keep their intent against the new fake.
- **Kept unchanged:** sign-in (`newSessionTimes` already sets `lastActivityAt = now`, C2); the
  sign-in contract; `SignInResponseDto` (its `sessionExpiresAt` description already says
  "Absolute session deadline"); `contracts/index.ts`; every existing `session_invalid` expectation
  in `session-guard.e2e-spec.ts`, `account.e2e-spec.ts` and `sign-in.int-spec.ts`. They stay green
  because they sign in at the test clock, so the session is far from both limits. The only
  current `insertSession` callers are in `prisma-session-repository.int-spec.ts` (the `revokeOpen`
  and rewritten find cases). They apply no lifetime rule, so the default `lastActivityAt =
  2026-01-01` stays harmless there.
- **Rule for TEST_FIRST:** any new seeded session that reaches the guard or refresh sets
  `createdAt`, `absoluteExpiresAt` and `lastActivityAt` explicitly, relative to the test's
  `FakeClock`. It never relies on the defaults: under a clock after 2026-01-08 a default row is
  idle-expired. A seeded refresh uses a known token whose SHA-256 hex is passed as
  `refreshTokenHash`, and `setSessionGeneration` aligns the user with the row's `generation`.
- **F3 — how the read gets `session_generation`.** The schema has no `relationJoins`. A Prisma
  relation `select` could therefore run as two statements. The adapter uses one typed `$queryRaw`
  join instead (Changes #8). It is a single statement: a PK / unique-index lookup on
  `auth_sessions` plus the `users` PK. This matches ADR-010's "one query … one indexed read per
  protected request" literally, so ADR-010 needs no amendment for it. The precedent is
  `outbox-records.ts`. It stays inside `infrastructure/`, and SQL holds no rule (api-patterns §9).
  A non-UUID `sid` makes the `::uuid` cast throw, as Prisma does today. The guard catch-all keeps
  that at `401 session_invalid`. Refresh does one read plus one `UPDATE` in one transaction;
  refresh is not a protected request.
- **F4 — `rotate` relies on the generation-bump invariant.** `rotate` re-checks only
  `refresh_token_hash` and `revoked_at IS NULL`, not `generation = users.session_generation`. This
  is correct because every `sessionGeneration` bump revokes the user's open rows in the same
  transaction (ADR-010: sign-in, and password reset "the same way"). A refresh racing a sign-in
  then matches 0 rows. **US-01-10-api (reset) and the Google sign-in stories must keep this
  invariant.** If a bump did not revoke, a racing refresh would answer `200` with credentials that
  are already dead. That fails closed, but it would be a defect. This is stated in the `rotate`
  doc comment and proposed for ADR-010 (Promote).
- **F5 — DB-outage asymmetry (hand-off to US-01-15-web).** For the same transient database
  failure, the guard answers `401 session_invalid`: its catch-all predates this story, and the
  existing guard unit case "database down → session_invalid" stays. Refresh answers
  `500 internal_error`. The BFF can therefore end a session on a guard-side outage but not on a
  refresh-side one. Also, `sessionExpiresAt` is the **absolute** cap only. After a refresh the real
  end is `min(absoluteExpiresAt, lastActivityAt + 7 days)`, so the BFF must not schedule the end of
  a session from `sessionExpiresAt` alone. Both points go to the US-01-15-web hand-off. The code
  does not change for either.
- **Web interim:** none. The BFF does not refresh until US-01-15-web, so it sees only
  `session_invalid` (spec "No interim web impact").
- **Generated client:** it gains `refreshSession`, and `getAccount`'s 401 description changes. No
  existing type changes shape, but the web typecheck is run anyway (Checks).

## Migration

None (Q7). `auth_sessions.absolute_expires_at`, `last_activity_at`, `revoked_at` and the unique
index on `refresh_token_hash` exist. No `schema.prisma` change. `prisma:generate` is not needed.

## Decisions

| Topic | Choice | Why |
| ----- | ------ | --- |
| Single read of session + user generation | Typed `$queryRaw` join in the adapter, one helper for both lookups | Keeps ADR-010's one statement without the `relationJoins` preview feature (no schema/config change). The alternative (two PK lookups in one Unit of Work) is also acceptable at MVP scale, but it would make ADR-010's text inaccurate. |
| Lifetime limits | Pure `sessionState` in `domain/`, never in SQL | Approved F1. C1 / D-01-24 need expired told apart from invalid; api-patterns §9. |
| Rotation concurrency | Conditional `updateMany` under `READ COMMITTED`, no lock on the read | api-patterns §1. The loser re-evaluates the `WHERE` after the row lock and matches 0 rows (C3). |
| Refresh token hashing | `RefreshTokenGenerator.hash` (existing port) | One SHA-256 definition for store and lookup (ADR-010). No new port. |
| Live JWT for guard-at-limit e2e | **Seed + issue.** Seed the row with `insertSession({ createdAt, absoluteExpiresAt, lastActivityAt, refreshTokenHash })` and align `setSessionGeneration`. Then issue the JWT with `app.get(AccessTokenIssuer, { strict: false }).issue(claims, clock.now())` at the moment under test. | F7: the refresh path cannot reach the idle limit, because the JWT dies 15 min after a refresh resets `lastActivityAt`. The same path is used for the absolute limit for uniformity. No new fixture file. |
| Test clock | `createE2eApp({ clock: FakeClock })`, `compileIdentityTestModule()` | Existing (api-patterns §5). |

There is no new library and no project-wide convention. `session_expired` is a story-level code
that ADR-008 allows (D-01-24).

## AC → test matrix

Paths are relative to `apps/api/` (Changes uses repository paths). `T` = the instant of the limit under test.

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-3, AC-4, AC-5 | unit | `src/modules/identity/domain/session-lifetime.spec.ts` (extend) | `IDLE_LIFETIME_MS === 604_800_000`. `active` at `absoluteExpiresAt − 1 ms` and `expired` at `absoluteExpiresAt`. `active` at `lastActivityAt + 7 d − 1 ms` and `expired` at `+ 7 d`. `invalid` for revoked, and for `generation ≠ userGeneration`. Precedence: revoked + past absolute → `invalid`; older generation + past idle → `invalid`. The existing `newSessionTimes` case is kept. |
| AC-1…AC-5 | unit | `src/modules/identity/application/refresh-session.spec.ts` (create; fakes + `FakeClock`) | Success: looks up `hash:<sent token>`; log order `uow.begin, findByRefreshTokenHash, rotate, uow.commit, issue` (issue after commit); `rotate` gets `{ sessionId, currentHash, nextHash: 'refresh-hash', now }`; `issue` gets `{ userId, sessionId, generation }` and `now`; it returns `refreshToken: 'refresh-token'` and `sessionExpiresAt` = the snapshot's `absoluteExpiresAt`. `null` → `SessionInvalidError`, no rotate, no issue. Expired (absolute and idle) → `SessionExpiredError`, no rotate. Revoked → invalid. Older generation → invalid. Revoked + expired → invalid. `rotateResult = false` → `SessionInvalidError`, no issue. A repository error is rethrown unchanged. |
| AC-3, AC-4, AC-5 | unit | `src/modules/identity/application/authenticate-access-token.spec.ts` (rewrite the 3 cases, add) | Active → principal, `findById` called with `claims.sessionId`. Issuer `null` → invalid, log has no `findById`. `null` snapshot → invalid. `userId` mismatch → invalid. Claim `generation` mismatch → invalid. Revoked → invalid. `userGeneration` advanced → invalid. Past absolute → `SessionExpiredError`. Past idle → `SessionExpiredError`. Revoked + expired → `SessionInvalidError`. No case logs `rotate` (C2: no write). |
| AC-3, AC-4, AC-5 | unit | `src/modules/identity/presentation/session.guard.spec.ts` (extend) | Use case rejects with `SessionExpiredError` → `401 { code: 'session_expired' }`, no principal. The existing cases stay: `SessionInvalidError` and `Error('database down')` → `session_invalid` (F5). |
| AC-1, AC-3, AC-5, AC-7 | unit | `src/modules/identity/presentation/auth.controller.spec.ts` (create; pattern of `account.controller.spec.ts`) | `refresh` passes `{ refreshToken }` and maps Dates to ISO strings. `SessionExpiredError` → `ApiErrorException(401, 'session_expired')`. `SessionInvalidError` → `401 session_invalid`. Any other error is rethrown as is (→ 500, F5). |
| AC-6 | unit | `src/modules/identity/presentation/refresh-session.request.dto.spec.ts` (create; `createValidationPipe().transform`, as in `sign-in.request.dto.spec.ts`) | Accept: 1 char; exactly 1024 ASCII; 512 × U+1F600 (1024 UTF-16 units); `' a b '` kept untrimmed. Reject with `fieldErrors.refreshToken`: `''`; 1025 chars; 512 × U+1F600 + `'a'` (1025 units); `1`, `true`, `{}`, `null` (`is_string`); missing. Extra property → `{ extra: ['whitelist_validation'] }`. |
| AC-1 | unit | `src/modules/identity/infrastructure/crypto-refresh-token-generator.spec.ts` (extend) | For one generated pair, `hash(token) === hash`. `hash('abc')` equals the SHA-256 hex of `'abc'`. |
| AC-5 | integration | `src/modules/identity/application/authenticate-access-token.int-spec.ts` (create; `compileIdentityTestModule()`) | Sign in via `app.signIn`. A JWT from the real `AccessTokenIssuer` (`moduleRef.get(AccessTokenIssuer, { strict: false })`) with the right claims → principal. The same JWT with `sub` = another user's id → `SessionInvalidError`. With `gen` off by one → `SessionInvalidError`. Also: a seeded session at its absolute deadline → `SessionExpiredError`, so the guard read is exercised against the database. |
| AC-1, AC-2, AC-5 | integration | `src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts` (adapt; rewrites `isCurrent` per Impact table) | `findById` / `findByRefreshTokenHash` return the exact snapshot. Dates are `Date` instances equal to the seeded values, `revoked` is boolean, and `userGeneration` comes from `users`. Revoked row → `revoked: true`. Unknown id / hash → `null`. `rotate`: match → `true`; the row has the new hash and `last_activity_at = now`; `absolute_expires_at`, `generation`, `created_at` are unchanged. Wrong `currentHash` → `false`, row unchanged. Revoked row → `false`. **Two concurrent `rotate`** (`Promise.all` of two `unitOfWork.run`) with the same `currentHash` and different `nextHash` → exactly one `true`; the stored hash is the winner's; `revoked_at` is still null (C3). The existing `create` / `revokeOpen` cases stay. |
| AC-1 | e2e | `test/auth-refresh.e2e-spec.ts` (create; `createE2eApp({ clock, hasher: new FakePasswordHasher() })`) | Sign in over HTTP (with `uniqueClientIp()`), then refresh → `200`. Body has exactly `accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt`; `Cache-Control: no-store`; new token ≠ sent; `sessionExpiresAt` = row `absolute_expires_at`; row `last_activity_at` = clock now (advanced 1 h before refresh); the new access token gets `200` on `/api/v1/test/protected`; the new refresh token refreshes again → `200`; the used token → `401 session_invalid`, and afterwards the session is still valid (the latest token still refreshes, `revoked_at` null). |
| AC-2 | e2e | `test/auth-refresh.e2e-spec.ts` | Two refreshes with one token in `Promise.all` → statuses sorted `[200, 401]`. The 401 body is `{ code: 'session_invalid' }`. `revoked_at` is null. The winner's access token passes the guard and the winner's refresh token refreshes. |
| AC-3 | e2e | `test/auth-refresh.e2e-spec.ts` | Seeded row, `absoluteExpiresAt = T`, `lastActivityAt = T − 1 d`. Clock `T − 1 ms`: refresh → `200`, `sessionExpiresAt = T` and the row deadline is still `T`. Clock `T`: refresh with the new token → `401 session_expired`. |
| AC-3 | e2e | `test/session-guard.e2e-spec.ts` (extend) | Seed + issue (Decisions), `absoluteExpiresAt = T`, idle far. JWT issued at `T − 1 ms`: `200` at `T − 1 ms`; same JWT at `T` → `401 { code: 'session_expired' }`, `reached.count` 0. |
| AC-4 | e2e | `test/auth-refresh.e2e-spec.ts` | Seeded `lastActivityAt = L`, absolute far. Clock `L + 7 d − 1 ms`: refresh → `200`, `last_activity_at` = now. Then clock `L + 7 d + 1 h`: refresh with the new token → `200` (idle restarted). A second seeded session at clock `L + 7 d` → `401 session_expired`. |
| AC-4 | e2e | `test/session-guard.e2e-spec.ts` (extend) | **Seed + issue only (F7).** Seeded `lastActivityAt = L`, absolute far. JWT issued at `L + 7 d − 1 ms` → `200`, and `last_activity_at` is still `L` afterwards (no write, C2). Same JWT at `L + 7 d` → `401 session_expired`. |
| AC-5 | e2e | `test/auth-refresh.e2e-spec.ts` | Unknown 43-char token → `401 session_invalid`. Revoked session (`revokeSession`) → invalid. Replaced by a new sign-in (sign in again, then the first refresh token) → invalid. Older generation (`setSessionGeneration` +1) → invalid. Precedence: seeded past absolute and revoked → `session_invalid`; seeded past idle with the generation bumped → `session_invalid`. |
| AC-5 | e2e | `test/session-guard.e2e-spec.ts` (extend) | Precedence on the guard: seed + issue at `T − 1 ms`. Then revoke and set the clock to `T` → `session_invalid`. Then bump the generation at `T` → `session_invalid`. Tampered, mis-signed and `exp`-passed JWT: the existing cases stay. |
| AC-6 | e2e | `test/auth-refresh.e2e-spec.ts` | `{}`, `{ refreshToken: '' }`, `{ refreshToken: 1 }`, 1025 chars → `400 validation_failed` with `fieldErrors.refreshToken`. The raw bodies `{`, `[]`, `null`, `"x"` and `1` (with `content-type: application/json`, as in `auth-sign-in-validation.e2e-spec.ts`) → exactly `{ code: 'validation_failed' }`. `{ refreshToken: <valid live token>, extra: 1 }` → `400` with `fieldErrors.extra`; then the row's `refresh_token_hash` and `last_activity_at` are unchanged, and the same token still refreshes → `200`. 1024 chars → passes the DTO → `401 session_invalid`. |
| AC-7 | e2e | `test/auth-refresh.e2e-spec.ts` (`captureLogs()` after compile) | Across a `200`, a `401 session_expired`, a `401 session_invalid`, a `400` and a guard `session_expired`: `entries()` is empty, and `raw()` contains neither refresh token (sent or issued), its SHA-256 hex, the access token nor the session id. |
| AC-1, AC-6 | e2e | `test/openapi.e2e-spec.ts` (extend) | `POST /api/v1/auth/refresh` has `operationId: 'refreshSession'`, `requestBody` → `RefreshSessionRequestDto` (`refreshToken` required, `maxLength: 1024`), `200` → `SignInResponseDto` with header `Cache-Control` `{ type: 'string', enum: ['no-store'] }`, `400` / `401` → `ApiError`, no `security`, no `X-Client-Ip` parameter. The existing drift check covers the regenerated `openapi.json`. |

**AC-6 "No session is read or changed" (F6).** "Not changed" is asserted in e2e. The valid-token +
extra-property case leaves the row untouched, and the token still works afterwards. "Not read"
cannot be seen over HTTP. It holds by construction: the global `ValidationPipe` rejects before
`AuthController.refresh` runs (api-patterns §7). The pipe-level DTO spec proves that the body is
rejected there. No test claims more than this.

**AC-7 `500` path:** this story adds no log line. A `500` is logged only by the existing
`ApiExceptionFilter` via `describeError` (`errorClass` and `errorCode`, never a token), which
US-01-01-api covers. No new test is needed: there is no realistic way to force a refresh `500`
over HTTP without a test-only override.

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`):

- `pnpm db:up`, then `pnpm --filter @archipelago/api test:int` and **then**
  `pnpm --filter @archipelago/api test:e2e` (serially, api-patterns §3).
- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --exit-code
  packages/api-client` after the commit-ready state. The drift case in `test/openapi.e2e-spec.ts`
  must pass.
- `pnpm --filter @archipelago/web prisma:generate && pnpm --filter @archipelago/web typecheck`:
  the generated client changed.
- `grep -rn "isCurrent\|SessionReference" apps/api/src apps/api/test` → no hits.

## Promote at HUMAN_ACCEPTANCE

To be proposed to the owner. Nothing here is applied by IMPLEMENTATION.

| # | Target | Proposed change | Approval |
| - | ------ | --------------- | -------- |
| P1 | `apps/api/docs/api-patterns.md` §8 | "Any guard failure is `401 session_invalid`" becomes: "A session past its 30-day absolute or 7-day idle limit is `401 session_expired`; any other guard failure is `401 session_invalid`; invalid wins when both hold (D-01-24)". Add: "Session lifetime rules live in pure `domain/session-lifetime.ts` `sessionState`; the adapter reads the row with one statement and never filters by limits in SQL." | Story acceptance |
| P2 | `apps/web/docs/web-patterns.md` §7 | "Only `code: 'session_invalid'` means session ended" becomes "`session_invalid` or `session_expired`" (D-01-24). The owner may choose to land this with US-01-15-web, which implements the web side. Until then the web never receives `session_expired`. | Story acceptance |
| P3 | `docs/adr/ADR-010-session-generation.md` (Accepted) | **Proposed text change; needs the owner's explicit approval** (an Accepted ADR is not edited silently). Guard: "Any failure → `401 session_invalid`" → "a session past its absolute or idle limit → `401 session_expired`; any other failure → `401 session_invalid` (amended by D-01-24, US-01-04-api)". Refresh: add "conditional rotate". Add an invariant: "every `sessionGeneration` bump revokes the user's open sessions in the same transaction; refresh rotation relies on it (F4)". Alternative: a dated "Amended in part by D-01-24" note at the top, with the body unchanged. | Owner |
| P4 | `docs/adr/ADR-008-api-error-format.md` (Accepted), "401 is split by `code`" paragraph | **Proposed; needs the owner's approval.** "only `session_invalid` means 'session ended'" → "`session_invalid` or `session_expired` means 'session ended'" (D-01-24). Alternative: a dated reference note only. The code list is "typical", so the code itself needs no ADR change (F2). | Owner |
| P5 | US-01-15-web hand-off (backlog / that story's clarification) | The F5 points: the guard gives `401` and refresh gives `500` on a DB outage; `sessionExpiresAt` is only the absolute cap. | Owner / backlog-sync |
