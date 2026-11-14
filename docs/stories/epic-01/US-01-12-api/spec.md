---
artifact_type: specification
story: US-01-12-api
layer: api
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-13T17:41:13Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 5843500a6b06 }
feedback:
  - {
      at: 2026-11-13T17:33:42Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-12-api/spec-review.md,
      version: 1,
    }
---

# US-01-12-api — Throttle sign-in attempts

## Summary

`POST /api/v1/auth/sign-in` (US-01-01-api) gains a server-side brake. Failed sign-ins are counted
per account (email) and per client (IP forwarded by the BFF). Past a threshold, further attempts
get `429 rate_limited` with a growing `Retry-After`, and the API answers before it looks up the
account or hashes anything. Each admitted attempt reserves its count atomically before the
password is verified, so concurrent bursts cannot get past the threshold (A5). Accounts are never
locked for good, and known and unknown emails behave identically. The throttle is a small
policy-driven component in `identity`; only the sign-in policy is defined in this story (C7).

## Acceptance criteria

Seven ACs: the four story ACs, with the clarified edge cases (client scope and header A3/C1,
concurrency A5, what counts A2) each split out so it is testable on its own.

- **AC-1** Given an email with 5 recorded failures within the counting window, when a 6th attempt
  fails (`401 invalid_credentials`, password checked), then every attempt in the next 30 s is
  answered `429 { "code": "rate_limited" }` with `Retry-After` = the remaining whole seconds
  (`30` at the instant of the 6th failure). Each later failure, made once the wait has passed,
  starts a wait of 60, 120, 240, 480, then 900 s, never more than 900 s (Curve table). A refused
  attempt does not change any counter or extend the wait. _(LOGIN-AC-05, LOGIN-04, NFR-008, C2,
  C3, C5)_
- **AC-2** Given 20 recorded failures from one client IP (`X-Client-Ip`, across any emails, keyed
  per decision D2), when a 21st attempt from it fails, then attempts from that IP get the same
  `429` curve (30 s, doubling, cap 900 s). A missing or malformed `X-Client-Ip` never causes a
  `400`; all such requests share the one `unknown` client bucket with the same curve. _(D-01-16,
  C1, C2, A3)_
- **AC-3** Given an account in a wait, when the wait has passed (`Clock` advanced to
  `waitUntil`), then the correct password signs in (`200`), the account counter is cleared, and
  the client counter is as it was before that attempt. Given a counter whose last failure was
  900 s ago or more, the next failure counts as the first. Nothing ever refuses an account for
  longer than 900 s after its last failure. _(LOGIN-AC-06, C2, C3)_
- **AC-4** Given the same sequence of attempts for an unknown email and for an existing account
  (wrong password), then each attempt yields the same status, body and `Retry-After`. A refused
  attempt performs zero account lookups and zero password verifications for either kind of email.
  _(BR-005, epic §7.4, §7.5, C3)_
- **AC-5** Given an attempt is refused, then exactly one `warn` log line is written: message
  `sign-in throttled`, fields `scope` (`account` | `client`), `failureCount` and
  `retryAfterSeconds`. Captured logs across AC-1 to AC-7 contain no submitted email, its
  normalized form, the client IP, any key hash, user ID, password, password hash or token.
  _(epic §7.5, NFR-004, ADR-007, C6)_
- **AC-6** Concurrency (A5): (a) given an email and IP with no recorded failures, when 10
  wrong-password attempts for them run concurrently, then exactly 6 (`freeFailures + 1`) are
  verified and answered `401`, the other 4 get `429` without a lookup or verify, and both counters
  are 6. (b) When N ≤ 5 such attempts run concurrently, all are verified and each counter rose by
  exactly N. (c) Concurrent failures on different keys, while expired rows of the policy exist,
  are all counted and none ends in a `5xx`. _(A5, LOGIN-AC-05, api-patterns §1)_
- **AC-7** (a) Given a `400 validation_failed` or a `429` attempt, then no counter changes.
  (b) Given both the account and the client counter are in a wait, then the response's
  `Retry-After` and the log line come from the longer wait, with that wait's `scope` (`account`
  on a tie). Each part has its own named test. _(A2, A3)_

## Out of scope

- Policies for resend (US-01-14-api), password reset (US-01-09-api) and the Google callback
  (US-01-16-api). They reuse the throttle with their own policy name and values.
- Forwarding the client IP in the BFF, and the rate-limited UI (US-01-01-web, D-01-16).
- CAPTCHA, admin unlock, notifying the owner, IP allow/deny lists, rate limits on other endpoints.
- Holding requests open with artificial delays. The slowdown is the growing `Retry-After` (A1).

## Design — api

### Flow (changes to US-01-01-api's sign-in flow)

| Step | What happens                                                                                                                                                                                                                                                                                                                                                    |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `ValidationPipe`. On `400`, nothing is counted (A2).                                                                                                                                                                                                                                                                                                            |
| 2    | Keys: account = HMAC(`normalizeEmail(email)`), computed **whether or not the account exists**; client = HMAC(client key string, see header) or HMAC(`unknown`).                                                                                                                                                                                                 |
| 3    | **Check and reserve**, one short transaction (`UnitOfWork.run`), before any lookup: lock-or-create the account row, then the client row; the domain decides. **Refuse** (either scope has `now < waitUntil`) → roll back, throw `SignInThrottledError` with the longer remaining wait (A3); no lookup, no verify (C3). **Admit** → reserve one failure in both scopes, commit. |
| 4    | **Cleanup**, its own statement after step 3 commits (Persistence). It never fails the request.                                                                                                                                                                                                                                                                  |
| 5    | Unchanged: lookup, one verify (dummy hash for an unknown email or a `null` hash). **Changes US-01-01's invariant** "every failing path runs exactly one verify": the `429` path runs none, for every email alike.                                                                                                                                               |
| 6    | `InvalidCredentialsError` (including the conditional-update miss) → `401`. No further write: the reservation is the recorded failure.                                                                                                                                                                                                                           |
| 7    | Success → the existing sign-in transaction also deletes the account row and **releases** the client reservation (C3, A2). The client counter otherwise expires on its own.                                                                                                                                                                                      |
| 8    | Any other error after step 3 → release both reservations best-effort, then rethrow. If the release itself fails, that one reservation stays counted until expiry.                                                                                                                                                                                              |

An unknown email reserves exactly like an existing one; on a normal outcome it can only end in
`401`, so it never releases. Steps 3–6 are identical for both (BR-005).

### Endpoint

| Method | Path                   | Auth | Success | Change                                                                       |
| ------ | ---------------------- | ---- | ------- | ---------------------------------------------------------------------------- |
| `POST` | `/api/v1/auth/sign-in` | none | `200`   | Optional request header `X-Client-Ip`; new `429` response with `Retry-After` |

The request body DTO and the `200` response are unchanged.

### Client-IP header — `X-Client-Ip` (fixes D-01-16)

| Aspect     | Rule                                                                                                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name       | `X-Client-Ip`, matched case-insensitively. It is not `X-Forwarded-For`, because XFF is a hop list that Caddy and Node also handle. A dedicated header carries one value that the BFF chose, and NestJS reads it from nowhere else. |
| Set by     | The BFF only (US-01-01-web), from Caddy's `X-Forwarded-For`; the BFF **overwrites** any browser-sent `X-Client-Ip` and never passes one through. NestJS trusts it because only the BFF reaches the API (AGENTS.md §3.5). Express `trust proxy` stays off, so `req.ip` is never used. |
| Format     | Exactly one IP literal after trimming, accepted when `net.isIP(value) !== 0`. Not accepted: lists (`a, b`, which is also what repeated headers become), ports, brackets, IPv6 zone IDs (`%eth0`).                                  |
| Key string | IPv4: the address as given (`net.isIP` accepts only dotted decimal without leading zeros), e.g. `203.0.113.7`. IPv4-mapped IPv6 (`::ffff:203.0.113.7`) → the IPv4 form. Other IPv6, per D2 option B (recommended): expand to 8 hextets of 4 lowercase hex digits, keep the first 4, append `::/64`. Vectors: `2001:db8::1` → `2001:0db8:0000:0000::/64`; `2001:DB8:0:0:ffff::` → `2001:0db8:0000:0000::/64`; `::1` → `0000:0000:0000:0000::/64`. Under D2 option A the key is instead all 8 expanded hextets, e.g. `2001:0db8:0000:0000:0000:0000:0000:0001`. |
| Invalid    | Missing, empty or malformed → the client key string is `unknown`, one shared bucket on the client curve. Never a `400`, never logged.                                                                                              |
| Layer      | Read and turned into the key string in `identity/presentation` (HTTP concern; `node:net` stays out of `domain`). It reaches the use case as `clientKey: string` (`unknown` included).                                              |
| OpenAPI    | `@ApiHeader({ name: 'X-Client-Ip', required: false })`.                                                                                                                                                                            |

### Response — `429`

- Body: `{ "code": "rate_limited" }` (ADR-008), with no `fieldErrors` and no extra fields.
- Header: `Retry-After: <integer seconds>` = `ceil((waitUntil − now) / 1000 ms)`, minimum `1`.
  This is the remaining wait, not the full wait.
- It is identical for known and unknown emails (BR-005). No other response carries `Retry-After`.
- OpenAPI: `@ApiTooManyRequestsResponse({ type: ApiErrorBody, headers: { 'Retry-After': integer } })`.
- **Header transport:** `src/common/` stays module-agnostic. `ApiErrorException` gains optional
  response headers, and `ApiExceptionFilter` sets them before it writes the body.
  `identity/presentation` maps `SignInThrottledError` to
  `ApiErrorException(429, 'rate_limited', undefined, { 'Retry-After': … })`. The plan may choose
  another generic mechanism with the same effect.

### Errors (ADR-008)

| Status | `code`                | When                                                                        |
| ------ | --------------------- | --------------------------------------------------------------------------- |
| `400`  | `validation_failed`   | unchanged (US-01-01-api); not counted                                       |
| `401`  | `invalid_credentials` | unchanged; its reservation (step 3) stays as one failure per scope          |
| `429`  | `rate_limited`        | `now < waitUntil` for either scope at step 3; `Retry-After` set; no writes |

The filter does not log `4xx`, so the `429` produces only the throttle's own `warn` line (AC-5).

### Authorization

Sign-in stays public. The throttle is applied before any account data is read.

### Domain rules (module `identity`, C7)

**Policy** (a plain value in `identity/domain`): `name`, and per scope `freeFailures`, plus
`baseWaitSeconds`, `maxWaitSeconds`, `counterExpirySeconds`. The sign-in policy is `sign_in`,
with account `freeFailures = 5` and client `freeFailures = 20`. Both scopes share base 30, cap 900
and expiry 900 (C2). Invariant: `baseWaitSeconds ≤ maxWaitSeconds ≤ counterExpirySeconds`
(enforced at startup, Configuration).

| Rule                                                                                                                                                                                     | Source   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| A counter is **expired** iff `now ≥ expiresAt` (`expiresAt = lastFailureAt + counterExpirySeconds`, stored). Expired = 0. A missing row = 0.                                            | C2       |
| An attempt is **refused** iff, for some scope, the row is not expired and `now < waitUntil` (strict). At `now = waitUntil` the attempt is admitted. Because `maxWait ≤ expiry`, `waitUntil ≤ expiresAt` always, so the two rules never disagree. | C3, AC-3 |
| **Reserving** (admitted attempt, both scopes): `count = expired ? 1 : count + 1`, `lastFailureAt = now`, `waitUntil = now + wait(count)`, `expiresAt = now + counterExpirySeconds`.      | C2, A5   |
| `wait(n) = 0` if `n ≤ freeFailures`, otherwise `min(baseWaitSeconds × 2^(n − freeFailures − 1), maxWaitSeconds)`.                                                                        | C2       |
| A refused attempt changes no counter value. It neither counts nor extends the wait.                                                                                                      | C3, A2   |
| The reservation of an admitted attempt becomes its failure on `401`. On success it is undone: the account counter is deleted, the client reservation released. On any other outcome both are released (best-effort). | A2, C3   |
| **Releasing** a reservation: if the row still holds this reservation's values (`lastFailureAt` and `count` as it wrote them), write back the row exactly as it was before the reservation (count, `lastFailureAt`, `waitUntil`, `expiresAt`, as returned by step 3's lock-or-create). Otherwise a later reservation has written since: only `count = count − 1` (never below 0), times untouched. A success therefore never moves a counter's expiry (a success is not a failure, C2, A2). A row back at count 0 stays until cleanup. | A2, C2   |
| Both scopes in a wait: the larger remaining wait wins. On a tie, `account`.                                                                                                              | A3       |
| All time comes from `Clock` (ADR-006), and SQL receives `now` as a parameter. No SQL `now()` is used in a rule.                                                                          | ADR-006  |

**Bound under concurrency (A5, AC-6):** step 3 is serialized per key by the row lock, and the
attempt whose reservation reaches `freeFailures + 1` writes the wait before the next one can read
the row. So per wait cycle at most `freeFailures + 1` attempts per account (`+ 1` per client after
a wait ends) reach the verify, however many run in parallel. While an admitted attempt is still
verifying, its reservation already counts toward the threshold (decision D1).

**Curve** (account scope; the client scope is the same table with failure numbers + 15):

| Failure # | 1–5 | 6    | 7    | 8     | 9     | 10    | 11+   |
| --------- | --- | ---- | ---- | ----- | ----- | ----- | ----- |
| Wait      | 0   | 30 s | 60 s | 120 s | 240 s | 480 s | 900 s |

Failures 7 and later can only happen after the previous wait has passed. At the cap, the wait
(900 s) and the counter expiry (900 s after the last failure) end at the same instant, so the
counter resets when the wait ends. This is intended, not a bug: it guarantees no permanent lockout
(LOGIN-AC-06). One cycle allows about 11 guesses per email in about 30 min, and about 26 per IP,
concurrent or not.

**Components** (names are indicative; the plan fixes them):

| Place                      | Contents                                                                                                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `identity/domain/`         | policy type, the `wait` / expiry / refusal / reserve / release functions, `SignInThrottledError { retryAfterSeconds, scope, failureCount }`                                      |
| `identity/application/`    | ports `AttemptCounterRepository` (lock-or-create, write, release, delete, cleanup) and `ThrottleKeyHasher`; `SignIn` uses them in the steps above                                |
| `identity/infrastructure/` | Prisma adapter for the counters, HMAC-SHA256 adapter (`node:crypto`), config parsing                                                                                             |
| `identity/presentation/`   | reads `X-Client-Ip`, maps `SignInThrottledError` → `ApiErrorException(429, …)` and writes the `warn` line (presentation is the NestJS layer; `application` stays free of NestJS) |
| `src/common/`              | optional headers on `ApiErrorException`, applied by the filter (generic; knows no module)                                                                                        |

No new module, no `contracts/` change, no cross-module dependency.

### Persistence (`app` schema, one additive migration)

New table `throttle_counters` (Prisma model name chosen in the plan; api-patterns §6):

| Column            | Type                      | Notes                                                 |
| ----------------- | ------------------------- | ----------------------------------------------------- |
| `id`              | `uuid` PK, `uuidv7()`     | ADR-005                                               |
| `policy`          | `varchar(50)` not null    | `sign_in` (later stories add theirs)                  |
| `scope`           | `varchar(20)` not null    | `account` \| `client`                                 |
| `key_hash`        | `char(64)` not null       | HMAC-SHA256 hex. Never a raw email or IP (C4).        |
| `failure_count`   | `integer` not null        | ≥ 0 (0 only after a release or on a fresh row)        |
| `last_failure_at` | `timestamptz(3)` not null | from `Clock`                                          |
| `wait_until`      | `timestamptz(3)` not null | equals `last_failure_at` when there is no wait        |
| `expires_at`      | `timestamptz(3)` not null | `last_failure_at + counterExpirySeconds`, for cleanup |

- **Unique** `(policy, scope, key_hash)`: the natural key (ADR-005: natural keys are unique
  constraints, not PKs). **Index** `(policy, expires_at)` for cleanup. `CHECK (failure_count >= 0)`.
- **Check and reserve (step 3, A5):** one transaction. Per scope, in the order account then
  client, one statement locks or creates the row and returns it:
  `INSERT … VALUES (fresh row: count 0, all times = now, expires_at = now + expiry) ON CONFLICT
  (policy, scope, key_hash) DO UPDATE SET policy = EXCLUDED.policy RETURNING …` — a no-op update
  that takes the row lock in the same statement, so no gap exists for cleanup or a concurrent
  insert. The domain decides from the two returned rows. Refuse → roll back (no value changed, a
  fresh row disappears). Admit → one `UPDATE` per scope with the domain-computed values, commit.
  The curve therefore lives once, in `identity/domain`, never in SQL. The transaction does no
  lookup and no hashing, so it holds the locks only for a few statements.
- **Lock order (F2):** every transaction that touches counters takes them account row first, then
  client row. The success transaction (step 7) locks `users` (conditional update), then the
  account counter (delete), then the client counter (release). Step 3 never touches `users`, so
  the two transactions cannot form a cycle; two step-3 transactions share the same counter order.
- **Lazy cleanup (C4), outside every counter transaction:** after step 3 commits, one statement
  `DELETE FROM app.throttle_counters WHERE id IN (SELECT id FROM app.throttle_counters WHERE
  policy = $policy AND expires_at <= $now ORDER BY expires_at LIMIT $n FOR UPDATE SKIP LOCKED)`
  with `$now` from `Clock` and a fixed small `$n` (plan sets it, e.g. 100). `SKIP LOCKED` means it
  never waits on a row an in-flight attempt holds, so it cannot deadlock or delay recording. A
  cleanup error is swallowed for the response (the next attempt retries the cleanup). If cleanup
  deletes an expired row just before a step-3 upsert for the same key, the upsert inserts a fresh
  row, which is the same as resetting an expired counter: harmless.
- **Clear on success:** `DELETE` by `(sign_in, account, key_hash)` and the client release
  `UPDATE` (conditional on the row still holding this reservation's `last_failure_at` and count;
  the use case keeps the pre-reservation row from step 3), both inside the existing sign-in transaction, so a conditional-update miss (`401`)
  rolls them back and the reservation stays counted.
- No change to `users` or `auth_sessions`.

### Configuration (validated at startup in `parseIdentityConfig`, fail fast, messages name the check only)

| Variable                         | Default | Rule                                                  |
| -------------------------------- | ------- | ----------------------------------------------------- |
| `THROTTLE_KEY_SECRET`            | none    | required, ≥ 32 bytes UTF-8, its own variable (A4, C4) |
| `SIGN_IN_ACCOUNT_FREE_FAILURES`  | `5`     | positive integer                                      |
| `SIGN_IN_CLIENT_FREE_FAILURES`   | `20`    | positive integer                                      |
| `SIGN_IN_BASE_WAIT_SECONDS`      | `30`    | positive integer (ADR-006 unit in name)               |
| `SIGN_IN_MAX_WAIT_SECONDS`       | `900`   | positive integer, ≥ base, **≤ counter expiry**        |
| `SIGN_IN_COUNTER_EXPIRY_SECONDS` | `900`   | positive integer                                      |

- `maxWait > counterExpiry` is rejected at startup (F3): it would let a wait outlive its counter.
  Unit-tested with `900/900` accepted and `901/900` rejected.
- `THROTTLE_KEY_SECRET` has no `SIGN_IN_` prefix: it keys every later policy's counters.
- `.env.example` gets a placeholder. The plan must add the secret to the local `.env`, the test
  setup and CI. A new required variable otherwise fails every existing int and e2e run at startup.

### Side effects and logging

- No outbox event, no email.
- One `warn` per refused attempt, from `identity/presentation`: constant message
  `sign-in throttled`, fields `{ scope, failureCount, retryAfterSeconds }` (C6, ADR-007). It
  carries no email, IP, key hash, user ID or credential. `failureCount` is the stored count of the
  winning scope (it includes reservations still verifying).
- `scope`, `failureCount` and `retryAfterSeconds` are new ADR-007 allowlist fields. They are a
  Promote item for api-patterns §6 at HUMAN_ACCEPTANCE.
- Failed `401` attempts that are not refused add no log line. A swallowed cleanup error adds none
  either (no key or row data may reach a log).

### Shared vectors (ADR-004)

None. No form field mirrors a rule of this story: the throttle is server-only, and the header is
set by the BFF, not entered by the user.

### Tests (levels per api-patterns §3)

| Level       | Covers                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | the `wait` curve and boundaries (`n = 5, 6, 10, 11`, cap), expiry at `= / −1 ms`, refusal at `waitUntil − 1 ms` and `= waitUntil`, reserve and release (reservation + release restores the prior row incl. `expiresAt`; release after a later reservation only decrements; count never below 0), ceil of `Retry-After`; `SignIn` with fakes: zero lookups and verifies on `429` (AC-4), success releases, other error releases; header key strings incl. the IPv6 vectors; config incl. `maxWait ≤ expiry` |
| integration | Prisma adapter + `SignIn` with a counting, delayed fake hasher to force overlap: AC-6 (a) 10 concurrent → 6 verifies, 4 refused, counters 6; (b) N ≤ 5 → +N; (c) different emails and IPs concurrently while expired rows exist → all counted, no error, expired rows removed; reset after expiry; clear on success and client release (a client row with N real failures, then a success from that IP: count, `wait_until` and `expires_at` unchanged) |
| e2e         | status, body and `Retry-After` per the curve with `FakeClock` (AC-1 to AC-3); known vs unknown sequences equal, each from its own `X-Client-Ip` or after a counter reset so the client scope does not interfere (AC-4); `X-Client-Ip` scenarios (AC-2); log capture (AC-5); AC-7 (a) "not counted" and AC-7 (b) "longer wait wins" as two named tests; OpenAPI drift                              |

**Test isolation:** existing e2e suites send no `X-Client-Ip`, so they all share the `unknown`
bucket and could reach 20 failures. Test setup truncates `throttle_counters` per test, or tests
send distinct IPs. The plan chooses.

## Decisions at HUMAN_SPEC_APPROVAL

The spec proceeds with each recommendation; approving the spec confirms them.

| #   | Question                                                    | Options                                                                                                                                                                                                                                                                                                                                                                       | Recommendation                                                                                                                                                                                                                                                                                                                       |
| --- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | A5 vs A2: an attempt still verifying counts provisionally   | **A** Reserve before verify (this spec): A5 holds (at most `freeFailures + 1` verifies per cycle). Side effect beyond A2's letter: while the attempt that reaches the threshold is still verifying (~Argon2 time), a concurrent attempt for that email/IP gets `429`, even if that attempt then succeeds; if a release fails after a `5xx`, that one attempt stays counted. · **B** Check, then record after verify (spec v1): A2 exact, but a concurrent burst gets as many verifies as it has requests in flight, which waives A5's purpose. | **A.** A5 was approved to stop parallel guesses skipping the threshold; B cannot meet it. A's side effect needs concurrent attempts on the same email or IP at the threshold, and after a success the reservation is undone, so the owner is never slowed afterwards. A2 still holds for every completed attempt.                                   |
| D2  | IPv6 key granularity for the client scope                   | **A** Full address (/128) · **B** The /64 prefix. IPv4 is always the full address. The key strings of both options are fixed under "Client-IP header".                                                                                                                                                                                                                       | **B.** One IPv6 subscriber usually owns a whole /64, so /128 lets one attacker rotate addresses and never reach 20. The account scope still protects each account under either option. The cost: users behind one /64 share a bucket. Choosing A changes only the key string row, AC-2's keying and its header test vectors. |

## Open points

Non-blocking, for planning:

1. **Production behaviour without the header:** until US-01-01-web forwards `X-Client-Ip`, every
   sign-in shares the `unknown` bucket. Then 20 failures from all users together trigger
   client-scope waits for everyone. The account scope is unaffected. US-01-01-web must ship the
   header (D-01-16), and it depends on this story: it must **overwrite** any browser-sent
   `X-Client-Ip` with the address it takes from Caddy's client-facing `X-Forwarded-For` entry and
   never pass one through, and it must handle `429` with `Retry-After` (its AC-4). Both belong in
   US-01-01-web's `depends_on` and spec.
2. **OpenAPI and client:** adding the header parameter and the `429` response changes
   `packages/api-client/openapi.json`. `test/openapi.e2e-spec.ts` fails until
   `pnpm --filter @archipelago/api openapi:generate` is run and both files are committed
   (api-patterns §7).
3. **Library:** the design needs no new dependency (`node:crypto`, `node:net`, Prisma).
   `@nestjs/throttler` counts requests, not failures, and keeps no HMAC-keyed PostgreSQL store. If
   the plan considers it anyway, it records the choice (apps/api/AGENTS.md).
4. **Size (F7):** the story is at the limit (7 ACs; `src/common`, config, a migration and a
   cross-layer header). The concurrency bound was folded into AC-6 rather than added. No split is
   proposed; the planner should keep the tasks in that order.
5. **Promote at HUMAN_ACCEPTANCE:**
   - The throttle pattern (policy, counters table, check-and-reserve with lock order, `SKIP LOCKED`
     cleanup, `THROTTLE_KEY_SECRET`, `X-Client-Ip`) for US-01-14/09/16-api.
   - The BFF rule for `X-Client-Ip` (overwrite, never pass through) to D-01-16 / web-patterns.
   - Optional headers on `ApiErrorException` (api-patterns §7).
   - The new log allowlist fields (api-patterns §6).
   - US-01-01's "exactly one verify" invariant is now qualified by the `429` path.

## Feedback addressed (SPEC_REVIEW v1, 2026-11-13T17:33:42Z)

| #  | Finding                                         | Change                                                                                                                                                                                                                                                                                        |
| -- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 | Concurrent bursts bypass the threshold (A5)     | Flow steps 3–8 now check **and reserve** atomically before the lookup and verify; success and other errors release. New domain rules (reserve, release) and "Bound under concurrency". AC-6 (a) bounds the verifies (10 concurrent → 6 verified, 4 refused), tested at integration level with a delayed counting hasher. v1's D1-A and its wrong Argon2 rationale are removed. D1 now asks the human to confirm the one side effect beyond A2's letter. |
| F2 | Cleanup inside the recording tx can deadlock    | Cleanup moved out of every counter transaction into one `DELETE … FOR UPDATE SKIP LOCKED LIMIT n` statement that never waits and never fails the request. Lock order fixed (account → client; `users` → account → client on success) with the no-cycle argument. Lock-or-create is one statement, so no gap. AC-6 (c) + integration test: different keys concurrently with expired rows. |
| F3 | `maxWait > counterExpiry` contradicts the rules | Startup rejects it (`base ≤ max ≤ expiry`), unit-tested `900/900` vs `901/900`. The refusal rule now also requires a non-expired row, and the invariant note explains why the rules agree.                                                                                                      |
| F4 | AC-2 assumed D2-B                               | AC-2 says "keyed per decision D2"; D2 states what changes under option A.                                                                                                                                                                                                                     |
| F5 | Ambiguous /64 key string                        | "Key string" row defines it from the expanded form with three vectors, plus the /128 form.                                                                                                                                                                                                   |
| F6 | AC-7 combines two rules                         | Kept as AC-7 (a) and (b), each with its own named test (Tests, e2e row).                                                                                                                                                                                                                     |
| F7 | 7 ACs, at the limit                             | F1 folded into AC-6; still 7 ACs. Open point 4 notes the size.                                                                                                                                                                                                                               |
| F8 | BFF must overwrite `X-Client-Ip`; web depends   | Header "Set by" row, Open point 1 and the Promote list now carry the overwrite rule and US-01-01-web's dependency on the header and the `429`/`Retry-After` contract.                                                                                                                       |

## Spec checklist trace

| Clarification checklist item                                         | Covered in                                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Endpoint behaviour; OpenAPI `429` with `Retry-After`                 | Endpoint, Response — `429`; AC-1; Open point 2                   |
| Client-IP header: name, format, validation, `unknown` bucket         | Client-IP header; AC-2; D2                                       |
| Policy values, config names, retry-after formula and cap             | Domain rules, Curve, Configuration; AC-1                         |
| Order of checks; what counts; success clears; both scopes and longer | Flow, Domain rules; AC-3, AC-4, AC-7; D1                         |
| Prisma model, additive migration, lazy expiry, HMAC secret           | Persistence, Configuration                                       |
| Atomic counting with an integration test (A5)                        | Flow step 3, Persistence (check and reserve, lock order), Bound under concurrency, Tests (integration); AC-6 (a)–(c); D1 |
| Identical responses for known and unknown emails, with a test        | Flow step 2 and note under Flow; AC-4                            |
| `warn` log line, allowlisted fields                                  | Side effects and logging; AC-5                                   |
| `Clock` for all time decisions                                       | Domain rules (last row), cleanup `$now`; Tests (FakeClock)       |
