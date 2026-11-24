---
artifact_type: tests
story: US-01-04-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-15T09:08:52Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/plan.md, version: 1 }
feedback:
  - {
      at: 2026-11-15T09:07:43Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-04-api/implementation.md,
      version: 1,
    }
---

# US-01-04-api — Tests

All paths are relative to `apps/api/`. Baseline on entry (before any edit): unit 351 passed, int 89 passed, e2e 85 passed.

## Tests

| AC                                       | Test file                                                                    | Test name (abridged)                                                                                                                                                                                                                                                                                                         | Level       |
| ---------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| AC-3, AC-4, AC-5                         | `src/modules/identity/domain/session-lifetime.spec.ts`                       | `IDLE_LIFETIME_MS` is 7 days; `sessionState` active / expired boundaries at absolute and idle (`-1 ms`, `0`, `+1 ms`); invalid for revoked and for generation mismatch (older, newer); invalid beats expired (revoked + past absolute, replaced + past idle); `newSessionTimes` kept                                         | unit        |
| AC-1…AC-5                                | `src/modules/identity/application/refresh-session.spec.ts`                   | success (hash lookup, log order `uow.begin, findByRefreshTokenHash, rotate, uow.commit, issue`, rotate args, issue args, result); unknown token; expired (absolute, idle) with no rotate/issue; 1 ms before each limit still refreshes; revoked / replaced / revoked + expired invalid; lost race; repository error rethrown | unit        |
| AC-3, AC-4, AC-5                         | `src/modules/identity/application/authenticate-access-token.spec.ts`         | rewrites of the 3 `isCurrent` cases (active principal and no write; issuer null without `findById`; revoked/superseded), plus null snapshot, other user, claim generation mismatch, revoked, user generation advanced, past absolute, past idle (+1 ms-before cases), revoked + expired                                      | unit        |
| AC-3, AC-4, AC-5                         | `src/modules/identity/presentation/session.guard.spec.ts`                    | `SessionExpiredError` -> `401 session_expired`, no principal (existing cases kept)                                                                                                                                                                                                                                           | unit        |
| AC-1, AC-3, AC-5                         | `src/modules/identity/presentation/auth.controller.spec.ts`                  | `refresh` ISO mapping and argument; expired -> `401 session_expired`; invalid -> `401 session_invalid`; other error rethrown                                                                                                                                                                                                 | unit        |
| AC-6                                     | `src/modules/identity/presentation/refresh-session.request.dto.spec.ts`      | accept 1 char, 1024 ASCII, 512 emoji (1024 units), padded untrimmed; reject `''`, 1025 chars, 1025 UTF-16 units; `is_string` for `1`, `true`, `{}`, `null`; missing; extra property `whitelist_validation`                                                                                                                   | unit        |
| AC-1                                     | `src/modules/identity/infrastructure/crypto-refresh-token-generator.spec.ts` | `hash(token)` equals the hash from `generate()`; `hash('abc')` is SHA-256 hex                                                                                                                                                                                                                                                | unit        |
| AC-3, AC-5                               | `src/modules/identity/application/authenticate-access-token.int-spec.ts`     | real JWT with matching claims; `sub` of another user; `gen` off by one; seeded session 1 ms before / at the absolute deadline                                                                                                                                                                                                | integration |
| AC-1, AC-2, AC-5                         | `src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts`  | rewrites the 6 `isCurrent` cases as snapshot cases (full snapshot by id and by hash, revoked, row vs user generation, unknown id/hash); `rotate` match, wrong hash, revoked, two concurrent rotations; `create` and `revokeOpen` kept                                                                                        | integration |
| AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7 | `test/auth-refresh.e2e-spec.ts`                                              | rotation and replay; concurrent refresh `[200, 401]`; absolute limit (`T-1 ms`, `T`); idle limit (`L+7d-1 ms`, restart, `L+7d`); session_invalid cases and precedence; validation (field errors, raw bodies, extra property leaves row untouched, 1024 chars passes DTO); log capture                                        | e2e         |
| AC-3, AC-4, AC-5                         | `test/session-guard.e2e-spec.ts`                                             | seed + issue: absolute `T-1 ms` / `T`; idle `L+7d-1 ms` (no write of `last_activity_at`) / `L+7d`; revoked and bumped generation at the limit stay `session_invalid`                                                                                                                                                         | e2e         |
| AC-1, AC-6                               | `test/openapi.e2e-spec.ts`                                                   | `refreshSession` operation, request body, `200` header and schema, `400`/`401` ApiError, no security, no `X-Client-Ip`; `RefreshSessionRequestDto` schema                                                                                                                                                                    | e2e         |

Plan TEST_FIRST rules: every seeded session that reaches the guard or refresh sets `createdAt`, `absoluteExpiresAt`, `lastActivityAt` explicitly relative to the test `FakeClock`; the malformed-body cases in `auth-refresh.e2e-spec.ts` are the same set as `auth-sign-in-validation.e2e-spec.ts` (`{`, `[]`, `null`, `"x"`, `1`, `content-type: application/json`).

Support files edited (not tests, but hashed): `test/support/identity-fakes.ts` (`FakeSessionRepository` gets `snapshot`, `snapshotByHash`, `rotateResult`, `failure`, `found`, `foundByHash`, `rotations` and the three new calls; `FakeRefreshTokenGenerator.hash`), `test/support/identity-fixtures.ts` (`insertSession` takes `createdAt`, `absoluteExpiresAt`, `lastActivityAt`).

## Stubs

Created or extended only so tests load; IMPLEMENTATION fills or removes them. No behavior in any of them.

- `src/modules/identity/domain/errors.ts`: `SessionExpiredError` (a declaration; file is already "declarations only").
- `src/modules/identity/domain/session-lifetime.ts`: `IDLE_LIFETIME_MS = Number.NaN` (placeholder), `SessionStateInput`, `sessionState` throws `not implemented`.
- `src/modules/identity/application/session-repository.ts`: `SessionSnapshot`, `RotateRefreshToken`, abstract `findById`, `findByRefreshTokenHash`, `rotate`. `isCurrent` and `SessionReference` are deliberately left (so the current guard and adapter still compile and the green e2e stay green); IMPLEMENTATION removes them.
- `src/modules/identity/application/refresh-token-generator.ts`: abstract `hash`.
- `src/modules/identity/infrastructure/crypto-refresh-token-generator.ts`: `hash` throws `not implemented`.
- `src/modules/identity/infrastructure/prisma-session-repository.ts`: `findById`, `findByRefreshTokenHash`, `rotate` throw `not implemented`.
- `src/modules/identity/application/refresh-session.ts`: `RefreshSession` with the planned constructor; `execute` throws `not implemented`.
- `src/modules/identity/presentation/refresh-session.request.dto.ts`: `RefreshSessionRequestDto` with no validation rules.
- `test/support/identity-fakes.ts`: v1 kept a rejecting `isCurrent` on the fake; removed in v2 (with the `SessionReference` import) because the port no longer declares it. `SessionReference` in `application/session-repository.ts` is now unused and is IMPLEMENTATION's to delete.

Not stubbed on purpose: `AuthController.refresh`, the `RefreshSession` provider in `identity.module.ts`, the `SessionGuard` change. Each would need production behavior or break Nest DI for the green tests. Consequence: `pnpm --filter @archipelago/api typecheck` reports 5 errors, all in `auth.controller.spec.ts` (`AuthController` takes 1 argument; no `refresh`). IMPLEMENTATION clears them.

## Red run

Commands (repository root), baseline taken before any edit, red run after:

- `pnpm --filter @archipelago/api test` — exit 1: 50 failed, 349 passed (399).
- `pnpm --filter @archipelago/api test:int` — exit 1: 9 failed, 86 passed (95).
- `pnpm --filter @archipelago/api test:e2e` — exit 1: 24 failed, 91 passed (115).
- `pnpm --filter @archipelago/api lint` — clean. Prettier `--check` clean on authored files.

Unit failures (reason):

- `session-lifetime.spec.ts` (9): `IDLE_LIFETIME_MS` is NaN; `sessionState` throws `not implemented`.
- `refresh-session.spec.ts` (11): `RefreshSession.execute` throws `not implemented`.
- `authenticate-access-token.spec.ts` (10): the use case still calls the removed `isCurrent` instead of `findById`/`sessionState`.
- `session.guard.spec.ts` (1): `SessionExpiredError` still answers `session_invalid`.
- `auth.controller.spec.ts` (4): `controller.refresh is not a function`.
- `refresh-session.request.dto.spec.ts` (13): DTO has no rules (valid values rejected as non-whitelisted, invalid ones not reported on `refreshToken`).
- `crypto-refresh-token-generator.spec.ts` (2): `hash` throws `not implemented`.

Integration failures (reason):

- `prisma-session-repository.int-spec.ts` (8): `findById`, `findByRefreshTokenHash`, `rotate` throw `not implemented`.
- `authenticate-access-token.int-spec.ts` (1): the session at its absolute deadline still authenticates (resolved instead of `SessionExpiredError`).

E2E failures (reason):

- `auth-refresh.e2e-spec.ts` (20): `POST /api/v1/auth/refresh` is not routed (`404` where `200`/`400`/`401` is expected; the guard-after-refresh case gets `401` because no token came back).
- `session-guard.e2e-spec.ts` (2): a session at its absolute or idle limit still answers `200` instead of `401 session_expired`.
- `openapi.e2e-spec.ts` (2): no `refreshSession` operation, no `RefreshSessionRequestDto` schema.

## Re-entry v2 (IMPLEMENTATION `test_gap`)

Both claims verified against spec/plan; neither test was catching a production defect.

1. `test/support/identity-fakes.ts` still imported `type SessionReference` and kept a rejecting `isCurrent`, which the port no longer has. Both removed; nothing else in the fake changed.
2. `test/auth-refresh.e2e-spec.ts` AC-7 log test issued the guard JWT at `START+1h` and then set the clock to the absolute limit `START+2h`; with `JWT_ACCESS_TTL_SECONDS=900` the JWT had expired, so `session_invalid` was the correct answer (spec C1 precedence: the issuer rejects first). Timeline fixed: the clock is set to `limit - 1 ms` before issuing (as in `session-guard.e2e-spec.ts`), then to `limit`, so the guard reaches `sessionState` and answers `session_expired`. Assertions unchanged.

Run after v2 (repository root, after `pnpm db:up`, exit 0), production code already implemented:

- `pnpm --filter @archipelago/api test` — exit 0: 399 passed (32 files).
- `pnpm --filter @archipelago/api test:int` — exit 0: 95 passed (14 files).
- `pnpm --filter @archipelago/api test:e2e` — exit 0: 115 passed (7 files).
- `pnpm --filter @archipelago/api typecheck` — exit 0.
- `pnpm --filter @archipelago/api lint` — exit 0. Prettier `--write` on the two changed files: unchanged.

No red test remains: both fixes target tests whose behavior the production code already delivers (see Green on entry). Remaining production item, not a test: delete the now-unused `SessionReference` from `src/modules/identity/application/session-repository.ts` (nothing blocks on it).

## Green on entry

Re-entry v2: every test passes on entry because IMPLEMENTATION already delivered the behavior; the fixed AC-7 test passes because the guard answers `session_expired` once the JWT is still valid at the limit.

v1 entries:

Tests that pass on entry, each because the current code already does it. They guard against regression.

- `authenticate-access-token.spec.ts`: "refuses a token the issuer rejects, without touching the database" (the guard already stops at the issuer).
- `authenticate-access-token.int-spec.ts`: real JWT with matching claims; `sub` of another user; `gen` off by one (the old `isCurrent` already gives the same results through a real database).
- `auth-refresh.e2e-spec.ts` raw-body cases `{`, `null`, `"x"`, `1`: the JSON body parser rejects them with `400 validation_failed` before routing, so they pass on a non-existent route. The `[]` case does fail (red) because an array parses and then hits `404`.
- `session-guard.e2e-spec.ts`: "revoked at the limit" and "generation bumped at the limit" stay `session_invalid` (the guard answers `session_invalid` for everything today; they pin precedence C1/D-01-24 for IMPLEMENTATION).
- Unchanged existing tests (`create`, `revokeOpen`, other guard, sign-in, account cases) stay green.
- Not testable over HTTP (plan F6): AC-6 "no session is read". Covered by construction plus the DTO spec; the e2e only proves "not changed".

## Test file hashes

| Test file                                                                             | SHA-256                                                            |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/modules/identity/domain/session-lifetime.spec.ts`                       | `1720e1f41e571e51d123c29664102f24a9d6b937b1dbe3303b5d1b09897be09b` |
| `apps/api/src/modules/identity/application/refresh-session.spec.ts`                   | `0dbe9eef4a70697b0446b52097dc89091da9b745afc75e634077ad3725571128` |
| `apps/api/src/modules/identity/application/authenticate-access-token.spec.ts`         | `08cf8d5bd28de5444b53f8bc16bb80fbeac906de27af716cefad7e834cae73dd` |
| `apps/api/src/modules/identity/presentation/session.guard.spec.ts`                    | `05d5d257cf49c4d46e8d773743fc7b0d3a81dcf957d692cb413677254fba9794` |
| `apps/api/src/modules/identity/presentation/auth.controller.spec.ts`                  | `058ea8123cd97d46517a4813c296bbb87834b3f6bce139573047c14937b33660` |
| `apps/api/src/modules/identity/presentation/refresh-session.request.dto.spec.ts`      | `5bd48b4aa1bce776cc136330b6dfcf1ed32437ad3c099d9ac00fc9be1cacc0aa` |
| `apps/api/src/modules/identity/infrastructure/crypto-refresh-token-generator.spec.ts` | `9da600dfb1cbc25905d9e4156b42e4db141a510ac080ec67c47e99638f64f1cc` |
| `apps/api/src/modules/identity/application/authenticate-access-token.int-spec.ts`     | `196faab3891494198dd294a329da99d60dec6e5b9ffcf822fff7646150d51473` |
| `apps/api/src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts`  | `e4d2f1ecfa5aad0286eff4ddd33fe2b27845a4222a4bdd23b1e3c5e5643d9af7` |
| `apps/api/test/auth-refresh.e2e-spec.ts`                                              | `d3661e63def9017bbe123de466e673d5908899e0bd3a0ecce7ee5d922da89918` |
| `apps/api/test/session-guard.e2e-spec.ts`                                             | `95d5fa03a4edc8635903863e943a290575c9454ec129e6f2da17c3e12b2c6a37` |
| `apps/api/test/openapi.e2e-spec.ts`                                                   | `dc7a75dae45e5dafee8c81345af0c916a48e1fa5a7a1941e398579bb7e0cfcbf` |
| `apps/api/test/support/identity-fakes.ts`                                             | `8454976acd207232be23a3cc6e3efd5b5a10727e7aa1e975d102b0ec37f16719` |
| `apps/api/test/support/identity-fixtures.ts`                                          | `6b8fea387e87c67f85bfe87e77c62b53027952218a8459cbe3aa39d76a61f54b` |
