---
artifact_type: specification
story: US-01-14-api
layer: api
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-23T06:43:57Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
---

# US-01-14-api — Resend the verification email

## Summary

A signed-in Unverified user can ask NestJS for a new verification email. The request is refused
for 60 seconds after the last accepted request (registration or resend, D-01-32) and is further
rate-limited per account and per client (`verification_resend` policy, C2). An accepted request
enqueues one outbox event. When that event is dispatched, the existing US-01-06-api use case issues
a new token and invalidates the earlier unused ones.

Risk stays `high`. The story adds a Prisma migration on `app.users`, touches the outbox, and
changes registration's write. (`stage-map.yaml` `high_when`)

## Acceptance criteria

- **AC-1** Given a signed-in Unverified user whose last accepted verification-email request was at
  least 60 s ago, or who has none (`NULL`, A2), when they `POST /api/v1/account/verification-email`,
  then:
  - the answer is `204` with an empty body;
  - in one transaction, `users.verification_email_requested_at` is set to `now` (from `Clock`);
  - in the same transaction, exactly one outbox event
    `{ type: 'identity.verification_email_requested', ids: { userId }, locale }` is written.

  `locale` is the body's `locale` when it is `en` or `uk`; anything else, or no value, gives `en`.
  Exactly 60 000 ms after the last request is accepted. _(EV-AC-07, EV-04, BR-004, D-01-32, C6,
  D-01-04)_
- **AC-2** Given an Unverified user whose last accepted request was less than 60 s ago, when they
  resend, then:
  - the answer is `429 rate_limited` with `Retry-After` = the remaining cooldown in whole seconds,
    rounded up, minimum 1;
  - no outbox event, timestamp or throttle counter changes.

  This also applies to a resend within 60 s of registration, because registration sets the
  timestamp in its own transaction. _(EV-AC-06, EV-04, D-01-32, C4, A3)_
- **AC-3** Given the `verification_resend` policy with its defaults, then:
  - every accepted resend counts once per scope: `account` keyed by `userId`, and `client` keyed by
    `X-Client-Ip` via `clientKeyFrom` (D-01-16);
  - counts are never cleared;
  - the 6th accepted resend on an account starts a 900 s wait, and every later accepted resend
    doubles it, up to 3600 s;
  - for the client, the 21st accepted resend starts the wait;
  - a counter expires 3600 s after its last accepted resend.

  While a wait runs, a resend gets `429 rate_limited` with `Retry-After` = the larger of the
  throttle wait and any remaining cooldown, and nothing changes. The wait applies even after the
  60 s cooldown has passed. _(EV-AC-06, NFR-008, C2, C4)_
- **AC-4** Given a request without a valid session, then the answer is `401` from `SessionGuard`
  (`session_expired` or `session_invalid`, api-patterns §8, D-01-24), whatever the body contains.
  The guard runs before validation. No outbox event, timestamp or counter is written. Given a valid
  session and a body naming `token`, `email` or any other extra property, then the answer is
  `400 validation_failed` and nothing is written. A link the caller holds never plays a part.
  _(EV-AC-12, EV-07, C5)_
- **AC-5** Given a signed-in Verified user, then the answer is `409 email_already_verified`. Nothing
  is enqueued, the timestamp is unchanged and no throttle counter is created or counted. This
  holds even while a cooldown or throttle wait would apply. _(EV-AC-09 "eligible", C3)_
- **AC-6** Given an accepted resend, when the outbox dispatches its event, then the existing
  `IssueVerificationEmail` does all of the following:
  - stores a new token;
  - invalidates every earlier unused token of the user in the same transaction;
  - emails the link `<WEB_BASE_URL>/<locale>/verify-email?token=…` in the event's locale.

  An earlier link then answers `verification_link_invalid`. If the user is Verified at dispatch,
  nothing is sent (`skipped`). _(EV-AC-07, BR-004, D-01-12, D-01-29, D-01-30, C8)_
- **AC-7** Given two resend requests for the same eligible user at the same time, then exactly one
  gets `204` and enqueues one event. The other gets `429 rate_limited` (cooldown). _(C7, D-01-32)_

## Out of scope

- The Account page, its resend button and countdown (US-01-08-web); BFF forwarding of
  `X-Client-Ip` for this call (US-01-08-web, D-01-16).
- Resend from a verify result page or Check Your Inbox; any unauthenticated resend (EV-07).
- Changes to `IssueVerificationEmail`, the token rules or the email text (US-01-06-api).
- Clearing throttle counters on verification or on any success.

## Design — api

### Endpoints

| Method | Path                                     | Auth                                                     | Success                    |
| ------ | ---------------------------------------- | -------------------------------------------------------- | -------------------------- |
| `POST` | `/api/v1/account/verification-email`     | `SessionGuard` (Bearer access token), own account only   | `204 No Content`, no body  |

- Lives in `identity`'s `presentation/account.controller.ts` next to `GET /account`. It imports
  `SessionGuard` and `CurrentPrincipal` from `presentation/` (api-patterns §8, US-01-13-api).
- Swagger:
  - `@ApiTags('account')`, `@ApiBearerAuth()`, `operationId: 'requestVerificationEmail'`.
  - `@ApiNoContentResponse`, plus `ApiErrorBody` responses for `400`, `401` (both codes described),
    `409` (`email_already_verified`) and `429` (`rate_limited`, `Retry-After` header integer ≥ 1).
  - `@ApiHeader('X-Client-Ip', required: false)`, with the same description as sign-in and
    registration.
- `pnpm --filter @archipelago/api openapi:generate` regenerates `packages/api-client`. The OpenAPI
  e2e test covers the new operation (api-patterns §7).

### Request DTO — `RequestVerificationEmailDto`

| Field    | Type                  | Rules                                                                                                    |
| -------- | --------------------- | -------------------------------------------------------------------------------------------------------- |
| `locale` | optional, `unknown`   | `@Allow()`, never rejected. Normalized by the outbox (`normalizeLocale`): `'uk'` → `uk`, anything else → `en` (C6). `@ApiPropertyOptional({ type: String, enum: ['en','uk'] })`, as in `RegisterRequestDto` |

- No other property. `forbidNonWhitelisted` refuses extras such as `token` or `email` with `400
  validation_failed` (AC-4).
- The body is a JSON object; `{}` is valid.
  - A body that is not an object (`[]`, `null`, a primitive) is `400 validation_failed`
    (api-patterns §7).
  - A request with no body is accepted like `{}`, because `ValidationPipe` treats a nil body as an
    empty object. An e2e test confirms this, since US-01-08-web relies on it (Open points).

### Response

`204`, empty body. No response DTO.

### Errors (ADR-008 `{ code }`)

| Status | Code                     | When                                                                                                      |
| ------ | ------------------------ | --------------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`      | Valid session, but the body is not a JSON object or has an unknown property. Without a valid session the guard answers `401` first |
| 401    | `session_expired`        | `SessionGuard`: session past its absolute or idle limit (D-01-24)                                         |
| 401    | `session_invalid`        | `SessionGuard` otherwise. Also returned when the user row no longer exists under a valid token, mirroring `GetAccount` |
| 409    | `email_already_verified` | The caller's `email_verified_at` is set (new code; ADR-008 lets stories add codes)                         |
| 429    | `rate_limited`           | Cooldown running (AC-2) or throttle wait running (AC-3). `Retry-After` = seconds, larger wait wins (C4)    |

New domain errors in `identity/domain/errors.ts`:

- `EmailAlreadyVerifiedError` (`code = 'email_already_verified'`).
- `VerificationEmailCooldownError(retryAfterSeconds)` (`code = 'rate_limited'`).

The existing `ThrottledError` is reused. The controller maps all three; `429` goes through
`ApiErrorException(429, 'rate_limited', undefined, { 'Retry-After': … })` (api-patterns §7).

### Authorization

- Any authenticated principal may call it. It acts only on `principal.userId`, and the request
  names no user, token or email (C5, EV-07). There is no outsider case, so there is no 403 or 404.

### Domain rules (module `identity`)

| Rule | Where | Content |
| ---- | ----- | ------- |
| Cooldown (BR-004, EV-04, D-01-32) | new pure `domain/verification-resend.ts` | `RESEND_COOLDOWN_SECONDS = 60` (fixed by BR-004, not configurable). `resendCooldown(requestedAt: Date \| null, now: Date)` admits when `requestedAt` is `null` or `now − requestedAt ≥ 60 000 ms`; otherwise it refuses with `retryAfterSeconds = max(1, ceil((requestedAt + 60 s − now) / 1000))` (A3) |
| Eligibility (C3) | use case | `email_verified_at` set → `EmailAlreadyVerifiedError`, checked first, before any counter is locked |
| Throttle (NFR-008, C2) | `ThrottlePolicy` `verification_resend`, the existing `AttemptThrottle` | `account` 5 free / `client` 20 free, base 900 s, max 3600 s, expiry 3600 s. Every accepted resend reserves once per scope and is never released or cleared (`clearAfterSuccess` is not called) |
| Larger wait wins (C4) | use case | Throttle refused → `ThrottledError` carrying `max(throttle wait, remaining cooldown)`. Throttle admitted but cooldown running → `VerificationEmailCooldownError` |

**Use case `RequestVerificationEmail`** (`identity/application/`). It runs in one `UnitOfWork.run`.
The lock order is `users` → account counter → client counter, the order api-patterns §9 already
sets for `clearAfterSuccess`.

1. Lock the user row and read `emailVerifiedAt` and `verificationEmailRequestedAt` (a new
   `AccountRepository` method, `SELECT … FOR UPDATE`). No row → `SessionInvalidError`. Read `now`
   once from `Clock` after the lock is held, so a request that waited on the lock (AC-7) never
   computes a negative elapsed time or a `Retry-After` above 60.
2. Verified → `EmailAlreadyVerifiedError`.
3. `cooldown = resendCooldown(requestedAt, now)`.
4. Reserve the throttle in this transaction. A refusal becomes `ThrottledError` with the larger wait
   (C4).
5. `cooldown` refuses → `VerificationEmailCooldownError`. The rollback discards the reservation of
   step 4.
6. Set `verification_email_requested_at = now`.
7. `Outbox.enqueue({ type: VERIFICATION_EMAIL_REQUESTED_EVENT, ids: { userId }, locale }, tx)`.

After commit, the expired-counter cleanup of §9 runs best effort, as it does after `reserve`. Any
refusal throws inside the transaction, so nothing written in it survives. This keeps A1's guarantee
("a refused request changes nothing"). A1 put the cooldown check before the throttle check; here
the throttle is checked first so that C4 holds. The decision C4 wins over the assumption A1, and the
only visible difference is that `Retry-After` reports the longer wait.

**Throttle reserve inside a caller's transaction.** `AttemptThrottle.reserve` opens its own
transaction today, so it cannot share the `users` lock. The same class gains a variant that takes
the caller's `tx`, and `reserve` delegates to it. This extends the one mechanism of §9; it is not a
new mechanism.

- The decision curve stays in `domain/attempt-counter.ts`.
- The variant uses the same lock order.
- A refusal or a later error rolls back with the caller's transaction, which replaces `release`.
- Cleanup runs after the caller's commit.

**Registration (D-01-32).** `AccountRegistration.create` (identity) writes
`verification_email_requested_at` with the registration instant, the same `now` as
`termsAcceptedAt`. It does this in the registration Unit of Work that also enqueues
`identity.user_registered`, through `NewUser`. The `workflows/registration` contract is unchanged
apart from what `create` writes; no new cross-module dependency.

**Outbox handler.** A new event type is used because the trigger is not a registration. The handler
reuses the US-01-06-api path unchanged (C8):

- `VERIFICATION_EMAIL_REQUESTED_EVENT = 'identity.verification_email_requested'`.
- A new `VerificationEmailRequestedHandler extends OutboxHandler`, registered in `IdentityModule`
  providers.
- It calls `IssueVerificationEmail.execute({ userId, locale })` and logs the outcome like
  `UserRegisteredHandler`.

### Persistence (`app` schema)

- `User.verificationEmailRequestedAt DateTime? @map("verification_email_requested_at")
  @db.Timestamptz(3)`. The column is nullable, has no default and no backfill (A2: `NULL` = no
  cooldown running). ADR-006 instant.
- Migration: `ALTER TABLE app.users ADD COLUMN verification_email_requested_at timestamptz(3)`,
  one statement and non-destructive. The three-step rule of api-patterns §6 does not apply, because
  the column stays nullable.
- No new index: the column is read only through the locked primary-key row.
- `throttle_counters` is unchanged; the new policy name is `verification_resend`
  (`varchar(50)`).

### Configuration (C2, api-patterns §9)

| Env                                     | Default |
| --------------------------------------- | ------- |
| `RESEND_ACCOUNT_FREE_FAILURES`          | 5       |
| `RESEND_CLIENT_FREE_FAILURES`           | 20      |
| `RESEND_BASE_WAIT_SECONDS`              | 900     |
| `RESEND_MAX_WAIT_SECONDS`               | 3600    |
| `RESEND_COUNTER_EXPIRY_SECONDS`         | 3600    |

- Parsed in `identity-config.ts`. Each value must be a positive integer, and startup enforces base ≤
  max ≤ expiry; the error message names only the variable. The variables are added to
  `IDENTITY_ENV` and `.env.example`.
- The prefix is `RESEND_`, as approved in C2. Under the policy name, api-patterns §9 would suggest
  `VERIFICATION_RESEND_`. The approved decision is kept.

### Side effects and logging

- Email only through the outbox after commit (AGENTS.md §3.10). The event holds `userId` and
  `locale` only, never a token, link or address (D-01-12).
- Logs, per ADR-007 and api-patterns §6, with constant messages and no token, email or body:
  - accepted: `log` `'verification email requested'` `{ userId }`;
  - throttle refusal: one `warn` `'verification resend throttled'`
    `{ userId, scope, failureCount, retryAfterSeconds }` (§9);
  - cooldown-only refusal and `409`: not logged (ordinary 4xx, §7);
  - handler: `log` `'verification email <sent|skipped>'` `{ userId }`.

### Shared vectors

None. The only input is `locale`, which is normalized and never rejected, and no web form mirrors a
validation rule of this endpoint (AGENTS.md §6).

## Spec checklist coverage (clarification)

| Item | Where |
| ---- | ----- |
| Endpoint, guard, DTO, responses, OpenAPI + client | Endpoints, Request DTO, Errors |
| Use case in `identity`, one UoW, check order, timestamp, throttle, enqueue; registration sets the time | Domain rules (in `identity`: registration's write is `AccountRegistration.create`, no workflow move) |
| Migration, column name, no backfill | Persistence |
| Outbox event type, reuse of `IssueVerificationEmail` | Domain rules → Outbox handler (new type) |
| `ThrottlePolicy` + `RESEND_*` with startup checks | Domain rules, Configuration |
| Clock for all time decisions; logging by user ID only | Domain rules (`now` from `Clock`), Side effects and logging |
| Tests (unit / int / e2e) | Test design belongs to `plan.md`'s AC → test matrix. Each AC above is written to be testable at the level the checklist names |

## Open points

1. **Pattern to promote at HUMAN_ACCEPTANCE.** Add to api-patterns §9: the throttle may reserve
   inside a caller's Unit of Work, after locking `users`, with a refusal rolled back by that
   transaction. Also add the `verification_resend` policy as an example of "every success counts,
   never cleared".
2. **Per-policy defaults.** `throttleWaits` in `identity-config.ts` falls back to 30/900/900. The
   resend policy needs 900/3600/3600 defaults, so planning gives `throttleWaits` per-policy defaults
   without changing sign-in or registration.
3. **Absent body.** NestJS `ValidationPipe` treats a nil body as `{}`. An e2e test proves that a
   no-body `POST` gets `204`, so US-01-08-web may send either no body or `{ locale }`.
4. **Registration and resend events in flight together.** A registration event that is still
   retrying could dispatch after a resend event and supersede the newer link. Every earlier unused
   link still stops working (AC-6), but "the latest email's link works" is not guaranteed while the
   outbox is behind. This follows from D-01-12 (token at dispatch) and is not fixed here.
5. **Touches DONE code of US-01-03-api.** `NewUser` and `AccountRegistration.create` gain the
   timestamp, and the registration int tests may assert it. No behavior of registration changes
   otherwise.
