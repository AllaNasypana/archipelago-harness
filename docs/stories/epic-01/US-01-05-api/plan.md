---
artifact_type: implementation_plan
story: US-01-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-18T11:13:23Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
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
  - { path: apps/api/docs/api-patterns.md, commit: 67528c7c4569 }
---

# US-01-05-api — Implementation plan

## Approach

Add one use case, `SignOut`, in `identity/application/`, built like `RefreshSession`. In one
`UnitOfWork.run` it hashes the sent token, finds the session by hash, keeps going only when
`sessionState(found, now) === 'active'`, and revokes the row with a new conditional port method
`SessionRepository.revoke`. That method is a `updateMany` on id, current hash and
`revokedAt: null`, the same shape as `rotate` (api-patterns §1, §8). `AuthController` gets a
`POST sign-out` handler (`204`). It reuses `RefreshSessionRequestDto` (A1) and writes the AC-6
`info` line only when the use case returns `{ userId }`. No migration, no new dependency, no
domain change: a revoked row is already `invalid` in `domain/session-lifetime.ts`, so
`SessionGuard` and `RefreshSession` refuse it with no code change (AC-1). This is the smallest
change: one use case, one port method with its adapter, one route, and the regenerated contract.

## Changes

| #   | File (create / modify)                                                                  | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                         | AC                     |
| --- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | modify `apps/api/src/modules/identity/application/session-repository.ts`                | Add `export interface RevokeSession { sessionId: string; currentHash: string; now: Date }` and `abstract revoke(command: RevokeSession, tx: TransactionContext): Promise<boolean>`. Its doc comment, like `rotate`'s: "Conditional on the current hash and an open row; `false` when a concurrent refresh rotated the hash or the row is already revoked. Touches only `revokedAt`." No domain file changes.                                                         | AC-1, AC-2, AC-5       |
| 2   | create `apps/api/src/modules/identity/application/sign-out.ts`                          | `SignOut` (constructor: `UnitOfWork`, `Clock`, `SessionRepository`, `RefreshTokenGenerator`). `execute({ refreshToken }): Promise<{ userId: string } \| null>`. Steps 1–5 of spec "Domain rules" inside one `unitOfWork.run`: `now` and `hash` are taken before `run`, as in `RefreshSession`. It throws no domain error: every no-op returns `null`. No logger (the spec keeps logging in `presentation/`).                                                     | AC-1, AC-2, AC-3, AC-5 |
| 3   | modify `apps/api/src/modules/identity/infrastructure/prisma-session-repository.ts`      | Implement `revoke`: `prismaClientOf(tx).authSession.updateMany({ where: { id: sessionId, refreshTokenHash: currentHash, revokedAt: null }, data: { revokedAt: now } })` → `count === 1`. `lastActivityAt` and the hash are not touched.                                                                                                                                                                                                                               | AC-1, AC-2, AC-5       |
| 4   | modify `apps/api/src/modules/identity/identity.module.ts`                               | Register `SignOut` with a `useFactory` and `inject: [UnitOfWork, Clock, SessionRepository, RefreshTokenGenerator]`, with `ConstructorParameters<typeof SignOut>`, the same as `RefreshSession`. No export (only the identity controller uses it).                                                                                                                                                                                                                       | AC-1                   |
| 5   | modify `apps/api/src/modules/identity/presentation/auth.controller.ts`                  | Inject `SignOut` as the 3rd constructor parameter. New handler `signOut(@Body() body: RefreshSessionRequestDto): Promise<void>` with `@Post('sign-out')`, `@HttpCode(204)`, `@ApiOperation({ operationId: 'signOut' })`, `@ApiNoContentResponse()`, `@ApiBadRequestResponse({ type: ApiErrorBody })`. No guard, no `@ApiUnauthorizedResponse`, no `Cache-Control`. When the result is not `null`, it calls `this.logger.log('session signed out', { userId })` and nothing else. No `try/catch`: there is no domain error to map, and anything unexpected goes to the filter (`500 internal_error`). | AC-1, AC-4, AC-6       |
| 6   | modify `apps/api/test/support/identity-fakes.ts`                                        | `FakeSessionRepository` implements the new abstract `revoke`: it pushes `'revoke'` to the call log, records the command in `revocations: RevokeSession[]`, and answers `revokeResult` (default `true`; `false` simulates a lost race). Required because the class extends the port.                                                                                                                                                                                       | AC-1, AC-5 (tests)     |
| 7   | regenerate `packages/api-client/openapi.json` and `packages/api-client/src/generated/*` | `pnpm --filter @archipelago/api openapi:generate`. Never edited by hand. Commit both with the source change (api-patterns §7).                                                                                                                                                                                                                                                                                                                                         | AC-1, AC-4             |

Test files (written by TEST_FIRST, listed in the matrix): `application/sign-out.spec.ts` (new),
`presentation/auth.controller.spec.ts` (modify), `infrastructure/prisma-session-repository.int-spec.ts`
(modify), `test/auth-sign-out.e2e-spec.ts` (new), `test/openapi.e2e-spec.ts` (modify).

## Impact

- **`AuthController` constructor** gets a 3rd parameter. `auth.controller.spec.ts`
  `controllerWith(...)` builds the controller with two arguments today. TEST_FIRST adds a third
  argument (a stub `SignOut`) to that helper. The existing `refresh` and `sign-in` tests keep
  their assertions unchanged.
- **`SessionRepository` port** gets an abstract method. Every subclass must implement it:
  `PrismaSessionRepository` (Changes #3) and `FakeSessionRepository` (Changes #6). There are no
  other subclasses (`grep "extends SessionRepository"`). No test module registers
  `AuthController` by hand: every e2e app imports `AppModule`, so the new `SignOut` provider
  resolves through `IdentityModule`.
- **Unchanged behavior:** `refresh`, `sign-in`, `SessionGuard`, `sessionState` and
  `revokeOpen`. `sessionGeneration` is never written by sign-out (Q3, ADR-010). The existing
  `auth-refresh`, `session-guard` and `auth-sign-in*` e2e suites and the
  `prisma-session-repository` int suite must stay green unchanged.
- **OpenAPI:** one new operation `signOut` on `/api/v1/auth/sign-out`. Its request body is
  `$ref: RefreshSessionRequestDto`, the schema refresh already publishes (spec-review F3: the name
  is kept, see Decisions). No existing operation or schema changes.
- **Residual for US-01-05-web (spec-review F1):** when a refresh wins the race (AC-5), sign-out
  matches nothing and the rotated row stays live until its idle or absolute limit. The api cannot
  close this without the new token. US-01-05-web must not run sign-out concurrently with its own
  refresh of the same BFF session, or must sign out with the token it holds after that refresh.
  This is a note for that story's clarification, not an api change.

## Migration

None. `app.auth_sessions` already has `refresh_token_hash` and `revoked_at` (ADR-010). No Prisma
schema change and no `prisma:generate` for the api.

## Decisions

| Topic                               | Choice                                                                                                                                                                                                       | Why                                                                                                                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request DTO name (spec-review F3)   | Reuse `RefreshSessionRequestDto` unchanged.                                                                                                                                                                  | A1. The same field has the same rules, so a second class would only duplicate them (AGENTS.md §5: no abstraction without a need). The generated name is a naming detail only, and the spec accepts it.  |
| Where AC-6 log assertions live      | e2e (`test/auth-sign-out.e2e-spec.ts`) with `captureLogs()`. `createE2eApp` already compiles with `JsonLogger`. Plus a unit test on the controller (`vi.spyOn(Logger.prototype, 'log')`).                    | Same as `auth-refresh.e2e-spec.ts` "logging (AC-7)". The e2e covers the real JSON line, the `400` case and no-ops through the real pipeline. No new int harness is needed (spec Open point).            |
| No-op signalling from the use case  | `SignOut.execute` returns `{ userId } \| null`; no domain error class.                                                                                                                                         | Every outcome is `204` (C2). An error class would exist only to be swallowed.                                                                                                                              |
| Concurrency                         | `READ COMMITTED` + conditional `updateMany` (`id`, `refreshTokenHash`, `revokedAt: null`). No retry, no lock, no stricter isolation.                                                                          | api-patterns §1. The same shape as `rotate`: the row lock serializes `rotate` and `revoke`, and the loser matches 0 rows.                                                                                  |
| Libraries                           | None added.                                                                                                                                                                                                  | `@nestjs/swagger` already supplies `ApiNoContentResponse`.                                                                                                                                                  |

No ADR is needed: nothing here is architectural or project-wide. ADR-007 (`userId` is
allowlisted), ADR-008, ADR-010 and api-patterns §1, §3, §7 and §8 are applied as they stand.
ADR-004 does not apply: no web form mirrors `refreshToken` (spec "Shared vectors"), so there is
no vector set.

## AC → test matrix

Unit tests use `FakeClock`, `PassThroughUnitOfWork`, `FakeSessionRepository` and
`FakeRefreshTokenGenerator` from `test/support/`. e2e tests use `createE2eApp({ clock, hasher })`,
`identity-fixtures` (`createUser`, `insertSession`, `revokeSession`, `sessionRows`,
`setSessionGeneration`, `userRow`, `cleanIdentity`), `captureLogs()` and `uniqueClientIp()` for
sign-in. Times are explicit and relative to the test clock, as in `auth-refresh.e2e-spec.ts`.

| AC   | Test level | Test file                                                                         | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---- | ---------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit       | `apps/api/src/modules/identity/application/sign-out.spec.ts`                      | Active snapshot: the token is hashed (`hash:sent-token`), looked up by that hash, and `revoke` is called once with `{ sessionId, currentHash, now: clock.now() }`. The result is `{ userId }`. Call order: `uow.begin`, `findByRefreshTokenHash`, `revoke`, `uow.commit`.                                                                                                                                                                            |
| AC-1 | e2e        | `apps/api/test/auth-sign-out.e2e-spec.ts`                                         | Sign in, then sign out → `204` and an empty body (`response.text === ''`). The row's `revoked_at` equals the clock `now`. The access token on `/api/v1/test/protected` → `401 { code: 'session_invalid' }`. The refresh token on `/auth/refresh` → `401 { code: 'session_invalid' }`. `userRow(user.id).session_generation` is unchanged. `refresh_token_hash` and `last_activity_at` are unchanged.                                                 |
| AC-2 | unit       | `sign-out.spec.ts`                                                                | Unknown hash (`snapshotByHash = null`), `revoked: true`, and `generation !== userGeneration` → each returns `null`, and `revoke` is not called.                                                                                                                                                                                                                                                                                                         |
| AC-2 | e2e        | `auth-sign-out.e2e-spec.ts`                                                       | Random unknown token → `204`, and the other users' rows are unchanged. A row revoked earlier (`revokeSession(id, T0)`) → `204` and `revoked_at` stays `T0`. A superseded row (`setSessionGeneration` above the row's generation) → `204` and `revoked_at` stays `null`. Signing out twice in sequence → `204` both times, and `revoked_at` keeps the first value.                                                                                       |
| AC-3 | unit       | `sign-out.spec.ts`                                                                | At `now === absoluteExpiresAt` and at `now === lastActivityAt + IDLE_LIFETIME_MS` → `null`, `revoke` not called. At 1 ms before each boundary → `revoke` is called (active).                                                                                                                                                                                                                                                                         |
| AC-3 | e2e        | `auth-sign-out.e2e-spec.ts`                                                       | A seeded row past its absolute limit and one past its idle limit (`insertSession` with explicit times, clock at the boundary) → `204` and `revoked_at` still `null`.                                                                                                                                                                                                                                                                                  |
| AC-4 | e2e        | `auth-sign-out.e2e-spec.ts`                                                       | Mirror the `auth-refresh.e2e-spec.ts` "request validation" cases. Exactly `{ code: 'validation_failed' }` for raw `application/json` bodies `{`, `[]`, `null`, `"x"` and `1`. `400 validation_failed` with only `fieldErrors.refreshToken` for `{}`, `{ refreshToken: 1 }`, `{ refreshToken: '' }`, `'a'.repeat(1025)` and `'😀'.repeat(513)` (1026 UTF-16 units). A request with no body at all → `400`, `code: 'validation_failed'` (assert the code only: the pipe sees `{}`). `{ refreshToken, extra: 1 }` → `fieldErrors` keys `['extra']`, and the live session stays unrevoked. Accepted: `'a'.repeat(1024)` and `'😀'.repeat(512)` → `204`. No row changes in any `400` case.                         |
| AC-5 | unit       | `sign-out.spec.ts`                                                                | Active snapshot but `revokeResult = false` → `null`, with no throw.                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-5 | int        | `apps/api/src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts` | New `describe('revoke')`: open row with the right hash → `true`; `revoked_at = now`; hash, `last_activity_at`, generation and deadlines unchanged. Wrong hash (after a `rotate`) → `false`, row unchanged. Already revoked → `false`, and `revoked_at` keeps its original value. Concurrent `revoke` and `rotate` with the same current hash (`Promise.all`) → exactly one returns `true`; the row ends either revoked with the old hash or rotated and not revoked, never both. Two concurrent `revoke` calls → exactly one `true`. |
| AC-5 | e2e        | `auth-sign-out.e2e-spec.ts`                                                       | `Promise.all` of sign-out and refresh with one token → no `500`. Sign-out is `204`. Refresh is either `200` (and the row is not revoked) or `401 session_invalid` (and the row is revoked). `Promise.all` of two sign-outs → both `204`, `revoked_at` is set once, and exactly one log line is written.                                                                                                                                               |
| AC-6 | unit       | `apps/api/src/modules/identity/presentation/auth.controller.spec.ts`              | `signOut` with the use case returning `{ userId: 'user-1' }` → resolves `undefined`, `execute` is called with `{ refreshToken }`, and `Logger.prototype.log` is called once with `('session signed out', { userId: 'user-1' })`. Returning `null` → no `log` call. A use case rejection is rethrown unchanged.                                                                                                                                       |
| AC-6 | e2e        | `auth-sign-out.e2e-spec.ts`                                                       | `logs.clear()`, then one revoke → exactly one entry with `message === 'session signed out'`, `toMatchObject({ level: 'log', message: 'session signed out', userId: user.id })` (Nest `Logger.log` is ADR-007's info level; `JsonLogger` uses `flattenParams`, so `userId` is a top-level key). Its keys outside `{ level, message, context, timestamp }` are exactly `['userId']`. This is the same assertion style as the `sign-in throttled` line in `auth-sign-in-throttle.e2e-spec.ts`. Unknown, revoked, expired and `400` requests → no entry. `logs.raw()` contains none of: the refresh token, its SHA-256, the access token, or the session id.                                                                                                        |
| —    | e2e        | `apps/api/test/openapi.e2e-spec.ts`                                               | New case: `/api/v1/auth/sign-out` `post` has `operationId: 'signOut'`, a request body `$ref` to `RefreshSessionRequestDto`, a `204` with no `content`, and a `400` with `$ref` to `ApiError`. It has no `401`, no `security` and no `X-Client-Ip` parameter. The existing drift check passes after `openapi:generate`.                                                                                                                                  |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api` and
`@archipelago/api-client`):

1. `pnpm db:up`
2. `pnpm --filter @archipelago/api openapi:generate`. A second run leaves the working tree
   unchanged, and the `openapi.e2e-spec.ts` drift check passes.
3. `pnpm --filter @archipelago/api test:int` (adapter `revoke` and concurrency)
4. `pnpm --filter @archipelago/api test:e2e` (run after `test:int`, not in parallel;
   api-patterns §3), including `auth-sign-out`, `auth-refresh`, `session-guard` and `openapi`.
5. `pnpm build` before the PR.
