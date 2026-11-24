---
artifact_type: specification
story: US-01-04-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-15T08:34:45Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 17 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 1963cf3db0b5 }
---

# US-01-04-api — Session refresh and lifetime

## Summary

Adds `POST /api/v1/auth/refresh`. It rotates the opaque refresh token and issues a new access JWT.
It never moves the 30-day absolute deadline. Refresh and `SessionGuard` now both enforce the
30-day absolute and 7-day idle limits (BR-003, SES-02). A session that reached a limit is answered
`401 session_expired`; every other session failure stays `401 session_invalid` (D-01-24). The BFF
side (calling refresh, the Session Expired screen) is US-01-15-web.

## Acceptance criteria

- **AC-1** Given a live session and its current refresh token, when `POST /api/v1/auth/refresh`
  is called with `{ refreshToken }`, then the response is `200` with
  `{ accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt }` and the header
  `Cache-Control: no-store`. The new `refreshToken` differs from the sent one. `sessionExpiresAt`
  equals the session's stored `absoluteExpiresAt`, unchanged by rotation. The row's
  `last_activity_at` is now `now`. The new access token passes `SessionGuard`. The new refresh
  token works for the next refresh. The sent (used) refresh token then gets
  `401 session_invalid`, and the session stays valid. _(story AC-1, SES-05, SES-AC-03, BR-003, C2, C3, C5)_
- **AC-2** Given one refresh token, when two refresh requests with it run at the same time, then
  exactly one answers `200` and the other answers `401 session_invalid`. The session is not
  revoked. The winner's tokens keep working. _(story AC-1, C3, NFR-003)_
- **AC-3** Given a session whose `absoluteExpiresAt` is reached (`now >= absoluteExpiresAt`), when
  it refreshes or calls a protected route with an access JWT that has not passed its `exp`, then the
  response is `401 session_expired`. At `absoluteExpiresAt − 1 ms` both succeed, and refresh does
  not move `absoluteExpiresAt`. _(story AC-2, SES-AC-01, SES-AC-03, SES-AC-08, C4)_
- **AC-4** Given a session whose last sign-in or refresh was 7 days ago
  (`now >= lastActivityAt + 7 days`), when it refreshes or calls a protected route with an access
  JWT that has not passed its `exp`, then the response is `401 session_expired`. At
  `lastActivityAt + 7 days − 1 ms` both succeed. A successful refresh restarts the idle clock.
  A protected request never writes `last_activity_at`. _(story AC-3, SES-AC-02, SES-02, C2, C4)_
- **AC-5** Given a refused refresh or protected call that is not a lifetime limit, then the answer
  is `401 session_invalid`. This covers: an unknown or already-used refresh token; a revoked
  session; a session replaced by a newer sign-in (older generation); a tampered, mis-signed or
  `exp`-passed access JWT. When a session is both past a limit and revoked or replaced, the answer
  is `session_invalid`. _(story AC-4, SES-AC-08, SES-AC-11, UI-03, D-01-24, C1, A1)_
- **AC-6** Given a refresh body that is not `{ refreshToken: <non-empty string ≤ 1024 UTF-16
  units> }`, with no other properties, then the response is `400 validation_failed`. A field error
  on `refreshToken` is listed under `fieldErrors.refreshToken`. No session is read or changed.
  _(C5 / Q5: malformed body; ADR-008, api-patterns §7)_
- **AC-7** Given any refresh or guard outcome, then no log line contains a refresh token, its hash,
  an access token or a session id. A `200` and every `4xx` write no log line.
  _(C5 / Q8; AGENTS.md §7, ADR-007, api-patterns §7)_

## Out of scope

- The BFF calls refresh, serializes refreshes per session, and shows the Session Expired screen:
  US-01-15-web.
- Logout (US-01-05-api), revocation on password reset (US-01-10-api), cleanup of old session rows
  (ADR-010).
- Reuse detection: a used token never revokes the session (C3). There is no grace window for the
  previous token.
- Throttling refresh (Q8).
- Writing `last_activity_at` on protected requests (C2).
- Renaming `SignInResponseDto` or changing the sign-in contract.

## Design — api

### Endpoints

| Method | Path                   | Auth                                         | Success                           |
| ------ | ---------------------- | -------------------------------------------- | --------------------------------- |
| POST   | `/api/v1/auth/refresh` | None (the refresh token in the body is the credential; no `SessionGuard`) | `200` + `Cache-Control: no-store` |

- New handler `refresh` on the existing `AuthController` (`presentation/auth.controller.ts`):
  `@Post('refresh')`, `@HttpCode(200)`, `@Header('Cache-Control', 'no-store')`.
- OpenAPI: `@ApiOperation({ operationId: 'refreshSession' })`,
  `@ApiOkResponse({ type: SignInResponseDto, headers: { 'Cache-Control': { schema: { type:
  'string', enum: ['no-store'] } } } })` (the same header shape as `getAccount`),
  `@ApiBadRequestResponse({ type: ApiErrorBody })`,
  `@ApiUnauthorizedResponse({ type: ApiErrorBody, description: 'session_expired: the 30-day
  absolute or 7-day idle limit was reached; session_invalid: unknown, used, revoked or replaced.'
  })`. There is no bearer security and no `X-Client-Ip` header.
- Protected routes that use `SessionGuard` (`getAccount` today) add `session_expired` to their
  `401` description. The guard is shared, so the statuses do not change.
- Regenerate with `pnpm --filter @archipelago/api openapi:generate` and commit
  `packages/api-client/openapi.json` and `src/generated`. `test/openapi.e2e-spec.ts` gains a case
  for `refreshSession` and guards drift (api-patterns §7, AGENTS.md §6).

### Request DTO — `RefreshSessionRequestDto` (`presentation/refresh-session.request.dto.ts`)

| Field          | Type     | Rules (`class-validator`, global `ValidationPipe` of api-patterns §7)                        |
| -------------- | -------- | -------------------------------------------------------------------------------------------- |
| `refreshToken` | `string` | `@IsString()`, `@IsNotEmpty()`, `@MaxUtf16Length(1024)`; `@ApiProperty({ maxLength: 1024 })` |

- The token is opaque, so it is **not** trimmed or normalized: it is hashed exactly as received.
  There is no format check. A string of the wrong shape simply matches no row and gets
  `401 session_invalid`.
- 1024 is the same transport bound as `SignInRequestDto`. A real token is 43 base64url characters
  (ADR-010).
- Unknown properties → `400 validation_failed` (`forbidNonWhitelisted`). A body that is not a JSON
  object → `400 validation_failed` without `fieldErrors` (api-patterns §7).

### Response DTO — `SignInResponseDto` (reused unchanged)

| Field                  | Value on refresh                                              |
| ---------------------- | ------------------------------------------------------------- |
| `accessToken`          | New HS256 JWT `{ sub, sid, gen, iat, exp }` for the same session (ADR-010) |
| `accessTokenExpiresAt` | `now + JWT_ACCESS_TTL_SECONDS`, ISO 8601 UTC (ADR-006)        |
| `refreshToken`         | New opaque token. Only its SHA-256 is stored.                 |
| `sessionExpiresAt`     | The stored `absoluteExpiresAt`, unchanged (SES-AC-03)         |

The same class gives one OpenAPI schema for sign-in and refresh, as Q5 decided. The BFF stores
both results the same way.

### Errors (ADR-008 `ApiError = { code, fieldErrors? }`)

| Status | `code`              | When                                                                                                             | From          |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------- |
| 400    | `validation_failed` | Body fails the DTO (AC-6)                                                                                        | refresh       |
| 401    | `session_expired`   | The session is open and current, but `now >= absoluteExpiresAt` or `now >= lastActivityAt + 7 days` (AC-3, AC-4) | refresh, guard |
| 401    | `session_invalid`   | Unknown or used refresh token, lost rotation race, revoked session, older generation (AC-2, AC-5). The guard also uses it for a missing, malformed, tampered or `exp`-passed JWT, and for any other guard failure (unchanged). | refresh, guard |
| 500    | `internal_error`    | Unexpected failure. The filter logs it once with `describeError`.                                                | both          |

- Domain errors: the existing `SessionInvalidError`, and a new `SessionExpiredError`
  (`code = 'session_expired'`) in `domain/errors.ts`.
- `AuthController.refresh` maps `SessionExpiredError` → `ApiErrorException(401,
  'session_expired')` and `SessionInvalidError` → `ApiErrorException(401, 'session_invalid')`.
  Other errors are rethrown, so they become `500`.
- `SessionGuard` maps `SessionExpiredError` → `401 session_expired`. Every other failure stays
  `401 session_invalid`, as today. Its doc comment is updated.

### Authorization

- Refresh: the caller proves possession of the current refresh token. Nothing else identifies them.
  The session and user come only from the row that matches the token's hash. No id is accepted
  from the request.
- Protected routes: unchanged (api-patterns §8), with the lifetime limits added to the guard's
  check.

### Domain rules (module `identity`)

**`domain/session-lifetime.ts`** (pure, `now` passed in, no NestJS / Prisma):

| Rule                                                                                         | Function                           |
| -------------------------------------------------------------------------------------------- | ---------------------------------- |
| Absolute lifetime 30 days from creation (existing constant; BR-003)                          | `newSessionTimes(now)` (unchanged) |
| Idle limit `IDLE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000` beside `ABSOLUTE_LIFETIME_MS` (SES-02) | —                                  |
| `sessionState(session, now): 'active' \| 'expired' \| 'invalid'`                              | new                                |

`sessionState` takes `{ revoked: boolean; generation: number; userGeneration: number;
absoluteExpiresAt: Date; lastActivityAt: Date }`. It applies, in order:

1. `revoked` or `generation !== userGeneration` → `'invalid'`. Invalid wins over expired (C1,
   D-01-24).
2. `now >= absoluteExpiresAt` or `now >= lastActivityAt + IDLE_LIFETIME_MS` → `'expired'` (C4).
3. Otherwise → `'active'`.

Unit tests cover each limit at −1 ms and exactly at the limit, and both precedence cases (revoked +
expired, older generation + expired).

**Ports** (`application/`):

- `SessionRepository`: replace `isCurrent` with two methods. Both are reads that take no lock.
  - `findById(sessionId, tx): Promise<SessionSnapshot | null>`;
  - `findByRefreshTokenHash(hash, tx): Promise<SessionSnapshot | null>`.

  `SessionSnapshot = { sessionId, userId, generation, userGeneration, revoked, absoluteExpiresAt,
  lastActivityAt }` is a plain read model. Each method is one indexed query: the session row plus
  the user's `sessionGeneration` (`id` PK / `refresh_token_hash` unique). This keeps ADR-010's one
  read per protected request.

  **Why the limits are not in the `WHERE`.** Q6 says the guard's query "also requires" both
  limits. Here the query reads the row and `sessionState` decides instead. With the limits in the
  `WHERE`, an expired row would look the same as an unknown or revoked one, and C1 / D-01-24 need
  to tell them apart. It is still one indexed read (ADR-010). This is the same choice as
  api-patterns §9: the rule lives in `domain/`, not in SQL. The effect Q6 asks for is unchanged:
  the guard and refresh refuse a session past either limit.
- `SessionRepository.rotate({ sessionId, currentHash, nextHash, now }, tx): Promise<boolean>`.
  It runs one conditional update,
  `UPDATE auth_sessions SET refresh_token_hash = nextHash, last_activity_at = now WHERE id =
  sessionId AND refresh_token_hash = currentHash AND revoked_at IS NULL`. It returns `true` when
  one row changed. Under `READ COMMITTED` a concurrent rotation or sign-in (which revokes open
  rows, ADR-010) makes the loser match 0 rows (C3, api-patterns §1). `absolute_expires_at` and
  `generation` are never written.
- `RefreshTokenGenerator` gains `hash(token): string` (SHA-256 hex, ADR-010). `generate()` uses it,
  so the refresh lookup and token generation hash the same way.

**Use case `RefreshSession`** (`application/refresh-session.ts`, wired in `IdentityModule` with a
`useFactory` like `AuthenticateAccessToken`). Its dependencies are `UnitOfWork`, `Clock`,
`SessionRepository`, `AccessTokenIssuer` and `RefreshTokenGenerator`.
`execute({ refreshToken }): Promise<SignInResult>`:

1. `now = clock.now()`, `currentHash = refreshTokens.hash(refreshToken)`, `next =
   refreshTokens.generate()`.
2. One `UnitOfWork.run`:
   - `findByRefreshTokenHash(currentHash)`. If it returns `null`, throw `SessionInvalidError`.
   - `sessionState(snapshot, now)`: `'invalid'` throws `SessionInvalidError`; `'expired'` throws
     `SessionExpiredError`.
   - `rotate(...)`. If it returns `false`, throw `SessionInvalidError` (lost race, C3).
3. After commit: `tokens.issue({ userId, sessionId, generation }, now)`. Then return
   `{ accessToken, accessTokenExpiresAt, refreshToken: next.token, sessionExpiresAt:
   snapshot.absoluteExpiresAt }`.

**`AuthenticateAccessToken`** (used by `SessionGuard`):

1. `tokens.verify(token, now)`. A `null` result throws `SessionInvalidError`. There is no `exp`
   leeway (C4), and an `exp`-passed JWT is invalid (A1).
2. One `UnitOfWork.run`: `findById(claims.sessionId)`. If it returns `null`, or
   `snapshot.userId !== claims.userId`, or `snapshot.generation !== claims.generation`, throw
   `SessionInvalidError`.
3. `sessionState(snapshot, now)`: `'invalid'` throws `SessionInvalidError`; `'expired'` throws
   `SessionExpiredError`.
4. It never writes (C2).

**Sign-in** is unchanged. `newSessionTimes` already sets `lastActivityAt = now` (C2).

### Persistence (`app` schema)

- No schema change and no migration (Q7). `auth_sessions.absolute_expires_at`, `last_activity_at`
  and `revoked_at`, and the unique index on `refresh_token_hash`, already exist.
- `PrismaSessionRepository` implements `findById`, `findByRefreshTokenHash` and `rotate`, and
  drops `isCurrent`. `rotate` uses `updateMany` with the `where` above and checks `count === 1`.
- `test/support/identity-fixtures.ts` `insertSession` gains optional `createdAt`,
  `absoluteExpiresAt` and `lastActivityAt`, so int and e2e tests can seed a session at a limit. The
  existing defaults stay. The fake `SessionRepository` in `test/support/identity-fakes.ts` follows
  the new port.

### Side effects and logging

- No outbox event and no email.
- Nothing is logged on `200` or on any `4xx` (api-patterns §7). No log line ever carries a token,
  a hash or a session id (AGENTS.md §7). No new allowlisted log field.

### Shared vectors

None. No web form mirrors `refreshToken`; the BFF sends the stored token (ADR-004 does not apply).

### Tests (levels per api-patterns §3)

| Level       | File (suggested)                                                  | Covers                                                                                      |
| ----------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| unit        | `domain/session-lifetime.spec.ts` (extend)                        | `sessionState` limits at −1 ms and exactly at the limit, precedence (AC-3, AC-4, AC-5)      |
| unit        | `application/refresh-session.spec.ts` (fakes, `FakeClock`)        | flow and error mapping; deadline unchanged; rotate `false` → invalid (AC-1…AC-5)            |
| unit        | `application/authenticate-access-token.spec.ts` (extend)          | expired vs invalid, claim mismatch, no write (AC-3…AC-5)                                     |
| unit        | `presentation/session.guard.spec.ts` (extend)                     | `SessionExpiredError` → `401 session_expired`, other → `session_invalid` (AC-5)              |
| unit        | `presentation/refresh-session.request.dto.spec.ts`                | DTO accept/reject at the 1024 boundary, empty, non-string, extra property (AC-6)             |
| integration | `infrastructure/prisma-session-repository.int-spec.ts` (adapt)    | `findById` / `findByRefreshTokenHash` snapshots; `rotate` conditions; two concurrent `rotate` on one hash → exactly one `true` (AC-2) |
| unit        | `infrastructure/crypto-refresh-token-generator.spec.ts` (extend)  | for one generated pair, `hash(token) === hash` returned by `generate()`                      |
| e2e         | `test/auth-refresh.e2e-spec.ts` (`createE2eApp({ clock })`)        | AC-1…AC-7 over HTTP: contract, header, used token, replaced by a new sign-in, revoked, limits via `FakeClock` and seeded rows, log capture |
| e2e         | `test/session-guard.e2e-spec.ts` (extend)                         | guard `session_expired` at each limit and `session_invalid` precedence (AC-3…AC-5)          |
| e2e         | `test/openapi.e2e-spec.ts` (extend)                               | `refreshSession` operation, `no-store` header, `400`/`401` `ApiError`; drift                 |

- E2E for the guard at a limit needs an access JWT whose `exp` has not passed at that moment. Get
  one by refreshing with `FakeClock` set just before the limit. Or seed a row with
  `insertSession(...)` and issue a JWT through the app's `AccessTokenIssuer` at the chosen time.
  The planner picks one.
- The existing `isCurrent` int and unit cases are rewritten against the new methods. They keep the
  same conditions (revoked, claim generation, user generation) and are not dropped (AGENTS.md §6).

## Open points

- **Promote at HUMAN_ACCEPTANCE (D-01-24):** api-patterns §8 "Any guard failure is
  `401 session_invalid`" becomes "a lifetime limit is `401 session_expired`, any other guard failure
  `401 session_invalid`". web-patterns §7 "only `session_invalid` means session ended" becomes
  "`session_invalid` or `session_expired`".
- **No interim web impact.** Until US-01-15-web, the BFF never refreshes. Its access token (15 min)
  therefore always passes `exp` long before a 7- or 30-day limit, so the current web only ever sees
  `session_invalid` from the guard. `session_expired` reaches the web only once US-01-15-web
  refreshes, and that story handles it.
- **Access JWT near the deadline.** A refresh shortly before `absoluteExpiresAt` issues a JWT whose
  `exp` may lie past the deadline. The guard still answers `session_expired` at the deadline, so
  the JWT `exp` is not clamped. The BFF reads `sessionExpiresAt` for the real end.
- **Lost credentials after commit.** As with sign-in, the access JWT is signed after the rotation
  commits. If the response is lost, the client keeps only the used token, and its next refresh is
  `session_invalid` (C3: no grace window). This is accepted by C3; the BFF serializes refreshes.
- **Guard catch-all.** The guard keeps mapping every non-expired failure, including an unexpected
  database error, to `401 session_invalid` (behavior from US-01-01-api). This story does not
  change that.

## Spec checklist trace (clarification)

| Checklist item                                                                     | Where                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Endpoint, request DTO, response DTO reusing sign-in shape, `no-store`, OpenAPI codes, client + drift | Endpoints; Request DTO; Response DTO; Errors; AC-1, AC-6          |
| `RefreshSession`: hash lookup, revoked, generation, limits, atomic rotation, `lastActivityAt`, new JWT, deadline unchanged, one Unit of Work | Domain rules → Use case `RefreshSession`; AC-1…AC-5 |
| `SessionGuard` / `AuthenticateAccessToken`: same limits in one query, expired vs invalid, invalid wins, no write | Domain rules → `AuthenticateAccessToken`, "Why the limits are not in the `WHERE`"; AC-3…AC-5 |
| Domain idle limit beside the 30-day constant, pure functions, boundary unit tests   | Domain rules → `domain/session-lifetime.ts`                       |
| Tests: unit, integration (concurrent rotation, repository), e2e (contract, codes, headers, used token, replaced session, test clock) | Tests                                                             |
| Promote api-patterns §8, web-patterns §7 (D-01-24)                                  | Open points                                                       |
