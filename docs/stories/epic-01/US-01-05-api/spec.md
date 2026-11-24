---
artifact_type: specification
story: US-01-05-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-18T10:40:38Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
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
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 67528c7c4569 }
---

# US-01-05-api — Sign out

## Summary

The BFF gets `POST /api/v1/auth/sign-out`. It sends the refresh token it holds, and NestJS revokes
that `auth_session` row. From then on, the session's access token and refresh token are both
refused with `401 session_invalid` (SES-AC-05, SES-03, FR-004). Every well-formed request returns
`204`. When the token matches no session, or a session that is already revoked, superseded or
expired, nothing changes and the response reveals nothing (C2).

## Acceptance criteria

- **AC-1** Given a live session (`sessionState` = `active`), when sign-out is called with its
  refresh token, then it returns `204` with an empty body and the row's `revokedAt` = `now`.
  Afterwards the session's access token gets `401 session_invalid` from a protected route
  (`SessionGuard`), and its refresh token gets `401 session_invalid` from `POST /auth/refresh`.
  The user's `sessionGeneration` is unchanged. _(SES-AC-05, SES-03, FR-004, BR-003, C1, Q3,
  ADR-010)_
- **AC-2** Given a refresh token that matches no session, or a session that is already revoked
  or superseded (generation bump), when sign-out is called, then it returns `204` and no row
  changes (an already-revoked row keeps its original `revokedAt`). _(SES-03, C2)_
- **AC-3** Given a session that is past its 30-day absolute or 7-day idle limit and not revoked,
  when sign-out is called with its refresh token, then it returns `204` and `revokedAt` stays
  `null`. _(SES-02, C2, D-01-24; refines A2, see Domain rules)_
- **AC-4** Given a missing body, a body that is not a JSON object, a missing, non-string or empty
  `refreshToken`, a token longer than 1024 UTF-16 units, or an unknown extra property, when
  sign-out is called, then it returns `400 validation_failed` (in the ADR-008 shape) and no row
  changes. _(C2, A1, api-patterns §7)_
- **AC-5** Given a sign-out that runs concurrently with a refresh, or with a second sign-out, of
  the same token, then each request ends without a `500`: sign-out returns `204` in both cases,
  and the row is never un-revoked. If the refresh rotated the token first, sign-out matches
  nothing and changes nothing. If sign-out revoked first, the refresh gets
  `401 session_invalid`. _(A2, NFR-003 via api-patterns §1)_
- **AC-6** Given a sign-out that revokes a row (AC-1), then exactly one `info` log line
  `"session signed out"` is written, whose fields are `{ userId }` only: no token, hash or
  `sessionId`. A no-op (AC-2, AC-3, AC-5) or a `400` writes no line. _(C3, AGENTS.md §7,
  ADR-007)_

## Out of scope

- The BFF route, clearing the cookie and BFF session, propagation across tabs, and the
  "You have been signed out" page (US-01-05-web; SES-AC-06, SES-AC-07).
- Revoking every session of the user or bumping `sessionGeneration` (password reset,
  US-01-10-api; SES-AC-12).
- Throttling (C3). Cleanup of revoked rows (ADR-010: a later operational task).

## Design — api

### Endpoints

| Method | Path                    | Auth                                                                               | Success                      |
| ------ | ----------------------- | ---------------------------------------------------------------------------------- | ---------------------------- |
| `POST` | `/api/v1/auth/sign-out` | none: no `SessionGuard`, the refresh token in the body identifies the session (C1) | `204 No Content`, empty body |

- In `identity/presentation/auth.controller.ts`: `@Post('sign-out')`, `@HttpCode(204)`,
  `@ApiOperation({ operationId: 'signOut' })`, `@ApiNoContentResponse()`,
  `@ApiBadRequestResponse({ type: ApiErrorBody })`.
- The route never answers `401` (no guard, every outcome of a well-formed body is `204`), so it
  has no `@ApiUnauthorizedResponse`. No `Cache-Control` header is set, because the response has
  no body.
- Contract: `pnpm --filter @archipelago/api openapi:generate` regenerates
  `packages/api-client/openapi.json` and `src/generated`. `test/openapi.e2e-spec.ts` guards
  against drift (api-patterns §7).

### Request DTO

Reuse `RefreshSessionRequestDto` (`presentation/refresh-session.request.dto.ts`) as-is (A1). The
same field has the same rules, so the class is not duplicated. In OpenAPI the request body is
`$ref: RefreshSessionRequestDto`, and US-01-05-web sends the same `{ refreshToken }` shape it
sends to refresh.

| Field          | Type   | Rules (explicit, unchanged)                                                                                                                  |
| -------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `refreshToken` | string | `@IsString()`, `@IsNotEmpty()`, `@MaxUtf16Length(1024)`; never trimmed or case-folded, because it is hashed exactly as sent; no charset rule |

Any string within these bounds is well-formed. A string that is not a real token simply matches
no hash, so it gets `204` (AC-2). The global pipe's `whitelist` and `forbidNonWhitelisted` reject
extra properties (AC-4).

### Response DTO

None: `204` with no body.

### Errors (ADR-008, `ApiError = { code, fieldErrors? }`)

| Status | Code                | When                                                                                                                |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `400`  | `validation_failed` | Body missing or not a JSON object (no `fieldErrors`), or a `refreshToken` rule failed (`fieldErrors.refreshToken`). |
| `500`  | `internal_error`    | Unexpected failure (filter, logged once with `describeError`).                                                      |

No domain error is mapped. Unknown, revoked, superseded and expired sessions all get `204`
(C2), so a caller cannot probe which tokens exist.

### Authorization

- The caller proves possession of the refresh token. Only a token that matches a session can
  revoke it, and only that session (C1).
- No user or workspace ownership check applies. An outsider who sends a token that is not theirs
  gets the same `204` as anyone else, and nothing changes.
- The access token is neither required nor read. This keeps AC-2 and AC-3 out of the guard's
  `401` path (clarification Q1).

### Domain rules

- **No new rule.** A revoked row is already `invalid` in `domain/session-lifetime.ts`
  `sessionState` (`revoked` → `invalid`, D-01-24). Because of that, `SessionGuard` and
  `RefreshSession` refuse it with `401 session_invalid` with no code change (AC-1).
- Only the current row is revoked, and `sessionGeneration` is untouched (Q3, ADR-010
  Consequences). With one active session per user (SES-01), this ends every live credential.
- **Refinement of A2.** The clarification sketched a single
  `UPDATE … WHERE refresh_token_hash = $1 AND revoked_at IS NULL`. That would stamp `revokedAt` on
  an expired, unrevoked row, which breaks AC-3's "nothing changes" (C2). It would also put a
  lifetime rule in SQL, which api-patterns §8 forbids. So the use case decides on `sessionState`
  first and then makes a conditional write (api-patterns §1). The concurrency guarantee of A2 is
  kept.
- **Owner:** the `identity` module, through a new use case `application/sign-out.ts` (`SignOut`).
  It is wired in `identity.module.ts` like `RefreshSession`.

`SignOut.execute({ refreshToken }): Promise<{ userId: string } | null>`. It runs in one
`UnitOfWork.run`:

1. `now = clock.now()`; `hash = refreshTokens.hash(refreshToken)` (SHA-256, the existing
   `RefreshTokenGenerator`).
2. `found = sessions.findByRefreshTokenHash(hash, tx)`. If there is no row, return `null` (AC-2).
3. If `sessionState(found, now) !== 'active'` (revoked, superseded or expired), return `null`
   (AC-2, AC-3).
4. `revoked = sessions.revoke({ sessionId: found.sessionId, currentHash: hash, now }, tx)`. If it
   returns `false` (a concurrent refresh rotated the hash or a concurrent sign-out won), return
   `null` (AC-5).
5. Return `{ userId: found.userId }`.

The controller writes the AC-6 log line only when the result is not `null`:
`this.logger.log('session signed out', { userId })`. Use cases have no logger, the same as the
sign-in `warn`. It then returns nothing (`204`).

### Persistence

- No model change and no migration. `app.auth_sessions` already has `refresh_token_hash` and
  `revoked_at` (ADR-010).
- New port method on `application/session-repository.ts`:
  `revoke(command: { sessionId; currentHash; now }, tx): Promise<boolean>`. Document it like
  `rotate`: it is conditional on the current hash and an open row.
- `PrismaSessionRepository.revoke`:
  `authSession.updateMany({ where: { id: sessionId, refreshTokenHash: currentHash, revokedAt: null }, data: { revokedAt: now } })`,
  which returns `count === 1`. `lastActivityAt` is not touched.
- Concurrency: `READ COMMITTED` and the conditional `WHERE` are enough. A concurrent `rotate`
  and `revoke` on the same row serialize on the row lock, and the loser re-evaluates its `WHERE`
  and matches 0 rows (AC-5). No stricter isolation and no retry (api-patterns §1).

### Side effects

None: no outbox event and no email. The BFF ends its own session (US-01-05-web, ADR-010 "BFF").

### Logging

- One `info` line, `"session signed out"`, with `{ userId }` (ADR-007 allowlist: entity IDs).
  No new allowlisted field (C3).
- `sessionId`, the token and its hash are never logged (AGENTS.md §7). `400` responses are not
  logged (api-patterns §7).

### Shared vectors

None. No web form mirrors `refreshToken`: the BFF forwards the token it holds and validates
nothing (ADR-004 applies only to rules that a form mirrors).

### Tests (levels per api-patterns §3)

| AC   | Level | Where / what                                                                                                                                                                                                                                                                                                        |
| ---- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit  | `application/sign-out.spec.ts`: active session → `revoke` called with id, hash and `now`; returns `{ userId }`                                                                                                                                                                                                      |
| AC-1 | e2e   | `test/auth-sign-out.e2e-spec.ts`: sign in, sign out → `204` with empty body; access token on a protected route → `401 session_invalid`; refresh → `401 session_invalid`; `sessionGeneration` unchanged                                                                                                              |
| AC-2 | unit  | unknown hash, revoked row, generation mismatch → `null`, `revoke` not called                                                                                                                                                                                                                                        |
| AC-2 | e2e   | unknown token and already-revoked token → `204`; the revoked row's `revokedAt` is unchanged                                                                                                                                                                                                                         |
| AC-3 | unit  | absolute and idle expiry (at the boundary millisecond) → `null`, `revoke` not called                                                                                                                                                                                                                                |
| AC-3 | e2e   | expired unrevoked row → `204`, `revokedAt` still `null`                                                                                                                                                                                                                                                             |
| AC-4 | e2e   | no body, non-object body, missing, number or empty `refreshToken`, 1025 UTF-16 units, an extra property → `400 validation_failed`; 1024 units accepted (`204`)                                                                                                                                                      |
| AC-5 | unit  | `sign-out.spec.ts`: active session but `revoke` returns `false` → `null`                                                                                                                                                                                                                                            |
| AC-5 | int   | `infrastructure/prisma-session-repository.int-spec.ts`: `revoke` returns `false` after `rotate` changed the hash and on an already-revoked row; it does not overwrite `revokedAt`. A concurrent sign-out and refresh of one token both finish without error, and the row ends either revoked or rotated, never both |
| AC-6 | unit  | `presentation/auth.controller.spec.ts`: use case returns `{ userId }` → one `log` call with exactly `{ userId }`; returns `null` → no log call                                                                                                                                                                      |
| AC-6 | e2e   | `log-capture` / `JsonLogger`: one `info` line `{ userId }` on a revoke; none on a no-op or `400`; no token or `sessionId` in any field                                                                                                                                                                              |
| —    | e2e   | `test/openapi.e2e-spec.ts` passes after `openapi:generate` (operation `signOut`, `204`, `400`)                                                                                                                                                                                                                      |

## Open points

- Planning decides whether to add the AC-6 log assertions to the e2e file or put them in an
  identity int test with `.setLogger(new JsonLogger())` (api-patterns §3). Either works.
- US-01-05-web sees the request schema as `RefreshSessionRequestDto` in the generated client.
  That is a naming detail only, and the shape is identical.
