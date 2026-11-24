---
artifact_type: test_report
story: US-01-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-13T18:13:26Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/plan.md, version: 1 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 5843500a6b06 }
---

# US-01-12-api — Tests (TEST_FIRST)

Paths are relative to `apps/api/`. Test names carry their AC. ADR-004 shared vectors: none (spec
"Shared vectors"). Signature choices the plan left open are listed under **Decisions for
IMPLEMENTATION**; the hashed tests freeze them.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1, AC-3 | `src/modules/identity/domain/attempt-counter.spec.ts` | `waitSeconds` 1/5 → 0, 6 → 30 … 11/12/40/1000 → 900; client 20 → 0, 21 → 30, 26 → 900; custom cap; `isExpired` at `−1 ms` / `=` / `+1 ms`; `freshCounter`; `reserve` (count +1, wait from count, doubling to cap, expired row → 1, live at `expiresAt − 1 ms`, max = expiry ends together, input untouched); `release` (restores `previous` incl. `expiresAt`; later reservation → only count − 1, times untouched; floor 0) | unit |
| AC-1, AC-2, AC-3, AC-7 | same file | `decide`: admit; refuse with scope, count, `retryAfterSeconds`; `waitUntil − 1 ms` refused, `= waitUntil` and `+ 1 ms` admitted; ceil table (30 000, 29 001, 29 000, 1 001, 1 000, 1 ms → never 0); client scope; longer wait wins (client, account, tie → account); expired row ignored; no state change | unit |
| AC-1, AC-6, AC-7 | `src/modules/identity/application/attempt-throttle.spec.ts` | keys hashed; transaction log order (lock account, lock client, save, save, commit, then cleanup in its own transaction with limit 100); reserve values; admit at `waitUntil`; refuse writes nothing, no cleanup, no commit; both in wait → longer; cleanup error swallowed; `clearAfterSuccess` (account deleted, client restored; later reservation → −1; missing row → no-op); `release` (order, one transaction per scope, missing row, one failure does not stop the other, never throws) | unit |
| AC-1, AC-2, AC-3, AC-4, AC-7 | `src/modules/identity/application/sign-in.spec.ts` (modified) | existing cases now build `SignIn` with `AttemptThrottle` + fakes and pass `clientKey`. New: reserve before lookup from the normalized email and client key; refusal (known and unknown email, client scope) runs no lookup, verify, hash or write; equal errors for both; admitted wrong password / unknown email verifies once and keeps the reservation; conditional miss keeps it; success clears account and releases client inside the transaction; error before commit releases and rethrows; failing release still rethrows the original; error after commit does not release; refusal changes nothing | unit |
| AC-1 | `src/common/api-exception.filter.spec.ts` (modified) | `ApiErrorException(429, 'rate_limited', undefined, headers)` sets the header before the body, nothing logged, no header without `headers`; every header is set | unit |
| AC-1, AC-2 | `src/modules/identity/infrastructure/identity-config.spec.ts` (modified) | defaults 5/20/30/900/900 for both scopes and `throttleKeySecret`; explicit values; `THROTTLE_KEY_SECRET` missing / 31 bytes / multibyte 31 refused, 32 bytes accepted, JWT secret not reused; non-positive-integer per `SIGN_IN_*` variable; `900/900` accepted and `901/900` refused; base 31 / max 30 refused, equal accepted; messages hold no secret or value | unit |
| AC-5 | `src/modules/identity/infrastructure/hmac-throttle-key-hasher.spec.ts` | literal HMAC vector (ASCII and non-ASCII), 64 lowercase hex, secret-dependent, deterministic, raw value and secret absent | unit |
| AC-2 | `src/modules/identity/presentation/client-key.spec.ts` | 14 accepted forms (IPv4, padded, mapped dotted / hex / upper case, non-mapped, NAT64, IPv6 vectors, `::1`, `::`, full, short hextets) and 16 `unknown` forms (missing, empty, blank, word, literal `unknown`, leading zero, short / long / out-of-range IPv4, brackets, port, list, zone ID, empty zone, bracketed port, CIDR); same /64 → same key | unit |
| AC-6 | `src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts` | `lockOrCreate` (insert, existing unchanged, rollback leaves nothing, one row per policy / scope / key, second caller waits for the lock and sees the write); `lockById` (null, found, waits); `save` incl. `CHECK`; `deleteByKey` scope; `deleteExpired` (`= now` deleted, `+ 1 ms` kept, other policy kept, limit, oldest first, batch of 100 of 150, `SKIP LOCKED` returns without waiting); unique key, index and `CHECK` exist | integration |
| AC-3, AC-6, AC-7 | `src/modules/identity/sign-in-throttle.int-spec.ts` | **AC-6 (a)** 10 concurrent → 6 `InvalidCredentialsError`, 4 `ThrottledError`, 6 verifies, 6 lookups, both counters 6; **(b)** N = 5 and 3 → all verified, counters = N; **(c)** 10 different keys with 150 expired rows → all counted, no other error, expired rows gone (20 rows left); success deletes the account row and leaves the client count / wait / expiry as before; conditional miss keeps both reservations; release after an unexpected error (fresh rows back at 0 with their times, existing rows exact, row deleted during the verify, row deleted and recreated); success + failures concurrently without error (F2) | integration |
| AC-3 | `src/modules/identity/sign-in.int-spec.ts` (modified) | every `execute` call passes a `clientKey` (existing cases unchanged otherwise) | integration |
| AC-1 | `test/auth-sign-in-throttle.e2e-spec.ts` › AC-1 curve | 401 × 6, then `429 { code }` with `Retry-After: 30`; 29 001 ms → `1`; failures 7–11 → 60 / 120 / 240 / 480 / 900; three refused attempts leave both rows identical; `Retry-After` only on the 429 | e2e |
| AC-2 | same › AC-2 client scope | 21 failures across 21 emails then 429 / 30; 20 failures not refused (count 20); IPv6 /64 shares one row; `not-an-ip`, list, zone ID, empty, port → 401 and `unknown` +1; missing header ignores `X-Forwarded-For`; `unknown` bucket seeded at 20 → same curve | e2e |
| AC-3 | same › AC-3 recovery | after the wait the correct password gives 200, account row gone, client count / wait / expiry unchanged; `899 999 ms` keeps counting (4), `900 000 ms` restarts (1); after failure 11, 900 s later the attempt is admitted and counts 1 | e2e |
| AC-4 | same › AC-4 same answers | 8 attempts for an existing account vs 8 for an unknown email (own IPs): equal `[status, body, Retry-After]`; verifies 6 + 6, none for refused attempts | e2e |
| AC-5 | same › AC-5 log line, AC-5 no sensitive data | one `warn`, message `sign-in throttled`, only `scope`, `failureCount: 6`, `retryAfterSeconds: 30` as extra keys; a 401 adds no `warn`; the whole captured output has no email, normalized email, IP, key hash, user ID, password or password hash | e2e |
| AC-7 | same › AC-7 | (a) not counted: a 400 creates and changes no row, a 429 leaves both rows identical; (b) longer wait wins: client over account, account over client, tie → account, each with `Retry-After`, log `scope`, `failureCount` | e2e |
| AC-1, AC-2 | `test/openapi.e2e-spec.ts` (modified) | `429` → `ApiError` ref with integer `Retry-After` header; optional `X-Client-Ip` header parameter. The drift check stays and fails after IMPLEMENTATION changes the contract until `openapi:generate` is run | e2e |

## Stubs

Created only so tests compile; IMPLEMENTATION fills or keeps them (the hashed tests do not edit them).

| File | Stub |
| ---- | ---- |
| `src/modules/identity/domain/throttle-policy.ts` | **Real, types only:** `ThrottleScope`, `ScopePolicy`, `ThrottlePolicy`, `SIGN_IN_POLICY_NAME` |
| `src/modules/identity/domain/attempt-counter.ts` | `CounterState`, `ThrottleDecision`; `isExpired(state, now)`, `waitSeconds(scopePolicy, failures)`, `freshCounter(scopePolicy, now)`, `reserve(scopePolicy, state, now)`, `release(current, reserved, previous)`, `decide(policy, { account, client }, now)` throw `not implemented` |
| `src/modules/identity/domain/errors.ts` | **Real:** `ThrottledError(scope, failureCount, retryAfterSeconds)`, `code = 'rate_limited'` |
| `src/modules/identity/application/attempt-counter-repository.ts` | **Real port:** `CounterKey`, `StoredCounter`, `lockOrCreate(key, fresh, tx)`, `lockById(id, tx)`, `save(id, state, tx)`, `deleteByKey(key, tx)`, `deleteExpired(policy, now, limit, tx)` |
| `src/modules/identity/application/throttle-key-hasher.ts` | **Real port:** `hash(value): string` |
| `src/modules/identity/application/attempt-throttle.ts` | `AttemptThrottle(unitOfWork, counters, keyHasher)`; `reserve(policy, { account, client }, now): Promise<Reservation>`, `clearAfterSuccess(reservation, tx)`, `release(reservation)` reject `not implemented`; `Reservation = { account, client }` of `{ id, previous, reserved }` |
| `src/modules/identity/application/sign-in.ts` | constructor gains `throttle: AttemptThrottle, policy: ThrottlePolicy` (unused); `SignInCommand.clientKey?: string` (**IMPLEMENTATION makes it required**); behavior unchanged |
| `src/modules/identity/infrastructure/hmac-throttle-key-hasher.ts` | `HmacThrottleKeyHasher(secret).hash` throws |
| `src/modules/identity/infrastructure/identity-config.ts` | `IdentityConfig` gains `throttleKeySecret`, `signInThrottle`; `parseIdentityConfig` returns the placeholders `''` and `{ name: 'sign_in' }` (no parsing, no validation) |
| `src/modules/identity/presentation/client-key.ts` | `clientKeyFrom(header)` throws |
| `src/common/api-error.ts` | `ApiErrorException` accepts a 4th `_headers` parameter and ignores it (IMPLEMENTATION stores it as `readonly headers`) |

Not touched (IMPLEMENTATION, plan rows): `auth.controller.ts`, `identity.module.ts`, `api-exception.filter.ts`,
`prisma/schema.prisma` and the migration, `.env.example`, READMEs, `packages/api-client`.

Test plumbing written here (hashed below): `test/support/{identity-fakes,identity-fixtures,identity-test-module,test-database.global-setup,throttle-fixtures,throttle-policy}.ts`
(plan rows 20, 23–26) and `vitest.config.{e2e,integration}.ts` (`THROTTLE_KEY_SECRET` test fallback; e2e
`fileParallelism: false`). Two guards exist only because the table is created by IMPLEMENTATION:
`clearThrottleCounters()` and the global-setup `TRUNCATE` run behind `to_regclass('app.throttle_counters')`.
They stay as they are (test files are frozen). `throttleKeyHash()` in the fixtures is the observer's own
`node:crypto` HMAC, independent of `HmacThrottleKeyHasher`, and reads `THROTTLE_KEY_SECRET` from the test env.

## Decisions for IMPLEMENTATION

The plan left these signatures open; the tests fix them.

- `waitSeconds`, `freshCounter`, `reserve` take a **`ScopePolicy`**; only `decide` takes the whole `ThrottlePolicy`.
- `release(current, reserved, previous)` returns `previous` when `current.failureCount` and `current.lastFailureAt`
  equal `reserved`'s, otherwise `current` with `failureCount = max(0, count − 1)`.
- `decide` refuses on `now < waitUntil` of a non-expired row; `failureCount` is the winning row's stored count.
- `AttemptThrottle.reserve` throws `ThrottledError` inside its transaction; cleanup runs in a second transaction with limit **100**,
  on the admit path only, and its error is swallowed. `release` runs one transaction per scope, account first, and never throws.
- The HMAC input is the raw value (`normalizeEmail(email)`, the client key string): no scope or policy prefix.
- A failed `release` must not replace the original error: `lockById` is the call that the fake makes fail.
- Existing e2e files send no `X-Client-Ip` and stay under the limits by inspection (≤ 5 header-less failures each, no email
  above 2), so `auth-sign-in.e2e-spec.ts`, `session-guard.e2e-spec.ts` and `auth-sign-in-validation.e2e-spec.ts` are unchanged.

## Red run

Run from `apps/api` with `pnpm db:up` running, sequentially. `pnpm typecheck`, `pnpm lint` and
`prettier --check` on `src`, `test` and the vitest configs are clean with the stubs in place.

| Command | Exit | Files | Tests |
| ------- | ---- | ----- | ----- |
| `pnpm test` | 1 | 7 failed, 20 passed | 127 failed (all new), 217 passed (all pre-existing) |
| `pnpm test:int` | 1 | 2 failed, 10 passed | 28 failed (all new), 56 passed (pre-existing, incl. the modified `sign-in.int-spec.ts`) |
| `pnpm test:e2e` | 1 | 2 failed, 3 passed | 27 failed (25 new throttle e2e + 2 new OpenAPI), 43 passed (pre-existing, drift check included) |

Reasons (no `Cannot find module`, `Failed to resolve`, `SyntaxError`, `TypeError` or `ReferenceError` in any output):

- **unit, `Error: not implemented`** (stubs): `attempt-counter.spec.ts` (all), `attempt-throttle.spec.ts` (all), `hmac-throttle-key-hasher.spec.ts` (all), `client-key.spec.ts` (all).
- **unit, assertion on missing behavior:** `sign-in.spec.ts` throttle block (13: no reserve, no refusal, nothing released or cleared); `identity-config.spec.ts` (15: placeholders, no throw for a missing secret or `901/900`); `api-exception.filter.spec.ts` (2: `setHeader` never called).
- **integration:** `prisma-attempt-counter-repository.int-spec.ts` (17) `Nest could not find AttemptCounterRepository` (no provider) or the missing `app.throttle_counters` table; `sign-in-throttle.int-spec.ts` (11): `{ invalid: 10, throttled: 0 }` instead of `6 / 4`, missing table, no counter rows.
- **e2e:** `auth-sign-in-throttle.e2e-spec.ts` (25): `expected 401 to be 429`, no rows, no log line (`expected '' to contain 'sign-in throttled'`); `openapi.e2e-spec.ts` (2): no `429` response and no `X-Client-Ip` parameter.

Not covered by a test file (for IMPLEMENTATION and REVIEW, plan Checks): contract regeneration and drift
(`openapi:generate`, then `openapi.e2e-spec.ts` drift check), migration is additive only, the `.env` and README upgrade
notes, production `THROTTLE_KEY_SECRET`.

## Green on entry

None (first run of this stage).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `src/common/api-exception.filter.spec.ts` | `fb0e4de40720b6d02556a05b57d7fc2c5a3aa882b5df3d3e37354cf67add683a` |
| `src/modules/identity/application/attempt-throttle.spec.ts` | `e2d2657aad134d804c490a8cd7c6dacdb3e6d9619f1364627f5affec249df49f` |
| `src/modules/identity/application/sign-in.spec.ts` | `12c9a21591bdb61df626716d67fa9ad27e012ded01112275d85e60e6973edbfe` |
| `src/modules/identity/domain/attempt-counter.spec.ts` | `c5b0253dd5b40ca230ba1f5d93394f5f3b5536b1ffdf387ae13460ca1627a44f` |
| `src/modules/identity/infrastructure/hmac-throttle-key-hasher.spec.ts` | `3ca5e1482e05fbba02abedca4829ef5d851c8b480bf470f54adbc1472be97d03` |
| `src/modules/identity/infrastructure/identity-config.spec.ts` | `f61e042937d92a7498336f9fdc859f879055e4d280efac87a9f8b0bd64187ef4` |
| `src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts` | `85568406f8b3fbbfd988023c1fd896e074813e25ace6e8dcd90232a18b111002` |
| `src/modules/identity/presentation/client-key.spec.ts` | `e67aecdf145b76117cbe1b937729fcc8168dded37dcbd9dd28981f8b80034df1` |
| `src/modules/identity/sign-in-throttle.int-spec.ts` | `58bd411a9326ee4ff6d4f4e47254016cea93d6185c052d9bdd448aaad26d011b` |
| `src/modules/identity/sign-in.int-spec.ts` | `52ab0f34998dbbfa763f87c0d58fe4460c0bcdc7864310578100632c74b22426` |
| `test/auth-sign-in-throttle.e2e-spec.ts` | `be142aad6a0a84e56d84bd22d3646aab178d725cd4eec0e58613528a547eab37` |
| `test/openapi.e2e-spec.ts` | `f040a0cea7cf6062d09262397b4bde18a3bb0ab6f01f2f4c088dc90e6c58d395` |
| `test/support/identity-fakes.ts` | `d2ec607717d5bbba9aee9fb895a85f18637e135b6c5a6b001c5765897073fbe3` |
| `test/support/identity-fixtures.ts` | `d97fbe9824a52d258bf7e15aedebbec75d3e6391b910a18348bf548e4ae9e385` |
| `test/support/identity-test-module.ts` | `e607116fb0bc4176d33ffbd32ca38bc8cfd430d49c424ba107fd7947cce3caef` |
| `test/support/test-database.global-setup.ts` | `f72f046950139100659bb8fdbc5f607b22a6d8854d78de0f3551d46c7d937ae4` |
| `test/support/throttle-fixtures.ts` | `fbac4f24e9c346ce105a069b3508b482d032faa4e247cb553e4d24f98ec6b5b8` |
| `test/support/throttle-policy.ts` | `7ed16452378551048b2ef1fc96ad8abf236fd94739ea4b1604267fa5750d32b1` |
| `vitest.config.e2e.ts` | `a81d7f2130574c6ee77a250fdfa55a97937e2cb122157db7bd8e5f6ac08306b3` |
| `vitest.config.integration.ts` | `11acd7c8c49a9c52b5a93f4d8a64c41d6ad18d2d0ffcd6ec780e072c045e3c29` |
