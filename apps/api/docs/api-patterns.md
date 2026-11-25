# API patterns — `apps/api`

How recurring problems are solved in `apps/api`. Read together with [`AGENTS.md`](../AGENTS.md);
root [`AGENTS.md`](../../../AGENTS.md) wins on conflict. Implementation and review of `api`
stories check code against this document. A pattern lands here when a story settles it; the story
artifacts that settled it are not kept.

## 1. Unit of Work and transactions

Settled in US-00-01-api. Code: `src/common/unit-of-work.ts` (port),
`src/infrastructure/database/` (Prisma implementation).

- `UnitOfWork.run(work)` runs `work(tx)` in one PostgreSQL transaction: commit when it resolves,
  rollback and **rethrow the original error unchanged** when it rejects. No catch, wrap or log
  inside the Unit of Work.
- The transaction is passed **explicitly**: a workflow (or a use case) calls `run`, and hands the
  opaque `TransactionContext` to each module port it calls. No async-context library.
- Only infrastructure adapters open it: `prismaClientOf(tx)` returns the Prisma transaction client
  and throws on a context it did not create. Application and domain code never see Prisma.
- `UnitOfWork` and `TransactionContext` live in `src/common/` (technical, no Prisma or NestJS
  import); `DatabaseModule` exports only `UnitOfWork`.
- Isolation `READ COMMITTED`, Prisma's default timeouts, **no automatic retry**. Invariants under
  concurrency are enforced by database constraints (unique index, FK) and version checks in the
  story that owns the invariant (NFR-003), not by a stricter isolation level.
- Reads outside a write also go through a short `UnitOfWork.run` (`DatabaseModule` exports
  only `UnitOfWork`).
- Slow work (password hashing) runs outside the transaction. A decision based on data read
  before it is re-checked by a conditional write in the transaction, such as
  `UPDATE … WHERE <column> = <value read> RETURNING`; 0 rows aborts the use case.

```ts
// Illustrative: workflows/registration — one Unit of Work across modules (AGENTS.md §3.9)
await this.unitOfWork.run(async (tx) => {
  const user = await this.identity.createUser(command, tx);
  await this.workspaces.createPersonalWorkspace(user.id, tx);
  await this.outbox.enqueue(userRegistered(user.id), tx);
});

// identity/infrastructure — the adapter opens the context
async createUser(command: CreateUser, tx: TransactionContext) {
  return prismaClientOf(tx).user.create({ data: toRow(command) });
}
```

- A cross-module workflow is a module under `src/workflows/<name>/` that owns its controller, request/response DTOs and the use case class. It imports other modules only through their `contracts/` (its `*.module.ts` may import the module classes) and passes one `tx` to each contract call. Module contracts expose application services, never repositories (US-01-03-api, `workflows/registration`).
- An external identity provider is a port (abstract class) in `identity/application/` whose infrastructure adapter takes an injectable `fetch` and `jose` `JWTVerifyGetKey`; its unit test signs tokens with a local key (`createLocalJWKSet`), int and e2e tests override the port with a fake, and every outbound call happens before the Unit of Work with an `AbortSignal.timeout` (US-01-16-api, ADR-002).

- A one-time emailed token (verification, reset) is 32 random bytes, base64url, stored only as its SHA-256 hex digest under a unique index. It is consumed in one transaction: `SELECT … WHERE token_hash = $1 FOR UPDATE`, then a pure domain decision (`valid | expired | invalid`, expiry exclusive, time from `Clock`), then a conditional `UPDATE … WHERE consumed_at IS NULL AND invalidated_at IS NULL`. Issuing a new token invalidates the user's unused ones in the same transaction (US-01-06-api).

- A one-time token endpoint that also hashes a password (password reset) first decides the token with an unlocked `find` in a short Unit of Work, so a bad token never costs an Argon2 hash; it then hashes outside any transaction and, in the success transaction, re-decides under `findForUpdate` with the same `now` before the conditional consume. A concurrent loser may hash once before it is refused (US-01-10-api).

## 2. Configuration and startup

- `ConfigModule.forRoot()` (`@nestjs/config`) in `AppModule` reads `apps/api/.env`.
- Database configuration is validated at startup and the app **fails fast**: `DATABASE_URL`
  missing or invalid, a user other than `app_user`, or a schema other than `app` aborts bootstrap
  (`parseDatabaseConfig`, `DatabaseConfigError`).
- An error message names the failed check only, never the URL, user password or other secret
  (AGENTS.md §7).
- `main.ts` enables shutdown hooks so Prisma disconnects on `SIGTERM` / `SIGINT`.
- The Prisma CLI config is `prisma.config.ts` (CLI default); the app does not read it.
- Application and workflow classes carry no NestJS decorators, so a `*.module.ts` wires each one
  with `provide(Type, [tokens])` (`src/common/provide.ts`): the tokens are listed in constructor
  order. A class whose last constructor argument is a part of the module's configuration uses a
  module-local variant (`provideWithConfig(Type, [tokens], (config) => config.part)` in
  `identity.module.ts`). A hand-written `useFactory` stays only where the factory does more than
  `new Type(...deps)` (parsing configuration, an adapter built from several settings); a port is
  bound to its adapter with `useClass`.

- Emailed links are built in `identity` from `WEB_BASE_URL` (an origin, `https` except `http://localhost`, parsed in `identity-config.ts`) with `new URL('/<locale>/<path>', webBaseUrl)` and `searchParams.set(...)`. The email module stays transport-only (US-01-06-api).

## 3. Test levels and files

| Level       | File                             | Command         | Database     | Use for                                                                      |
| ----------- | -------------------------------- | --------------- | ------------ | ---------------------------------------------------------------------------- |
| unit        | `*.spec.ts` next to the code     | `pnpm test`     | none         | domain rules, value objects, use cases with in-memory fakes of ports         |
| integration | `*.int-spec.ts` next to the code | `pnpm test:int` | `pnpm db:up` | Prisma adapters, Unit of Work, transactions, authorization, sessions, outbox |
| e2e         | `test/*.e2e-spec.ts`             | `pnpm test:e2e` | `pnpm db:up` | HTTP contract: status codes, DTO validation, error format                    |

- `pnpm test` stays database-free; anything that needs PostgreSQL is `int` or `e2e`.
- Atomicity across modules is proven in an integration test with test-only fixtures (fake module
  adapters, test-created tables), not with production models.
- An all-or-nothing integration test of a single-module step injects the failure into the **real** Prisma adapter, replacing only the failing method (`Object.assign(new PrismaXRepository(), { method: () => Promise.reject(failure) })`), so the earlier steps really write and the rollback is proven; it asserts the same error is rethrown, the touched rows deep-equal their snapshot and the throttle counter equals its pre-call value (US-01-17-api).
- Mirrored validation rules iterate the shared vector sets (ADR-004).
- `test:int` and `test:e2e` run against `archipelago_test`, derived from `DATABASE_URL` (path
  only) in the vitest configs; `globalSetup` creates and migrates it and a per-worker setup file
  fails closed unless the URL names it. Never point tests at the dev database `archipelago`.
  Run `test:int` and `test:e2e` one after the other.
- Integration tests that need logs build the module with `.setLogger(new JsonLogger())` before
  `compile()` (the testing logger drops `log` and `warn`), and override `OutboxPoller` with an
  inert value.
- Filtered api commands skip turbo's `^build`. Run `pnpm --filter @archipelago/shared build`
  first when a test imports `@archipelago/shared/validation-vectors`.
- `test:e2e` runs files serially (`fileParallelism: false`), like `test:int`. `cleanIdentity()` clears `app.throttle_counters`; sign-in tests send `uniqueClientIp()` as `X-Client-Ip` (or pass it as `clientKey`) so they do not share the `unknown` client bucket.
- A test that makes the API create a user tracks it for cleanup (`userByEmailNormalized` or `trackUser`), so `cleanIdentity()` also removes its sessions, memberships, workspaces and outbox events; nothing it wrote may stay in `archipelago_test` (US-01-03-api).

## 4. Not decided yet

Decided: ID strategy ([ADR-005](../../../docs/adr/ADR-005-id-strategy.md)), date/time handling
([ADR-006](../../../docs/adr/ADR-006-date-time-handling.md)), logging format
([ADR-007](../../../docs/adr/ADR-007-logging-format.md)), API error format
([ADR-008](../../../docs/adr/ADR-008-api-error-format.md), §7 below).

Accepted on 2026-11-25 and not implemented yet. When the story that first implements an ADR is
accepted, its rule gets a section in this file.

| Convention             | ADR                                                                      | Decision in one line                                                                                     | First needed by             |
| ---------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | --------------------------- |
| Workspace scoping      | [ADR-011](../../../docs/adr/ADR-011-workspace-scoping.md)                | Workspace resolved from the principal; `workspace_id` on every table; another Workspace's resource → `403` | EPIC-02, first api story    |
| Optimistic concurrency | [ADR-012](../../../docs/adr/ADR-012-optimistic-concurrency.md)           | Integer `version` in the DTO and the request body; stale write → `409 stale_write`                        | EPIC-02, Edit Project       |
| Pagination             | [ADR-013](../../../docs/adr/ADR-013-pagination.md)                       | Cursor for every list: `?limit=&cursor=` → `{ items, nextCursor }`                                        | EPIC-02 list; EPIC-04 list  |
| Week                   | [ADR-014](../../../docs/adr/ADR-014-weeks-module.md)                     | `weeks` module: per-week timezone fixed at week start, finalized state, lock taken by every mutation      | EPIC-04, first api story    |
| Unique names           | [ADR-015](../../../docs/adr/ADR-015-unique-name-comparison.md)           | Stored NFC with inner whitespace collapsed; `name_key` (lower case, apostrophes unified) + unique index; `409 …_name_taken` | EPIC-02, Create Project     |

Still open (AGENTS.md §5). Each is decided once — by an ADR, or by a decision promoted to this
file — never per story. The first story that needs one is `BLOCKED` until it is settled; the epic
backlog's Open questions name that story.

| Open convention                                                                                          | First needed by                                | Why it is one decision                                                                   |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Idempotency of retried mutations                                                                         | EPIC-08 finalization (epic decision D23); EPIC-02 epic §13.4 | Affects the error format and the BFF retry policy                                        |
| The date library for timezone arithmetic                                                                 | The story that creates `weeks` (ADR-014)       | ADR-006 leaves it to the first story that needs it; only `weeks` uses it                 |

## 5. Outbox and email

Settled in US-00-02-api. Code: `src/common/{outbox,email-sender,clock}.ts` (ports),
`src/infrastructure/outbox/`, `src/infrastructure/email/` (adapters).

- Ports live in `src/common/` (no NestJS or Prisma import); adapters in `src/infrastructure/`.
  `src/common/` also holds the technical HTTP plumbing of §7 (NestJS imports allowed there,
  never Prisma or a module) and `describeError`.
  A module's composition file imports `OutboxModule` / `EmailModule` to get `Outbox` /
  `EmailSender` injected; application code imports only the ports.
- A side effect is enqueued with `Outbox.enqueue(event, tx)` inside the use case's
  `UnitOfWork.run`; never sent inline. The event holds a `type` constant, `ids` (lowercase
  UUIDs only) and a locale (`en` | `uk`, anything else → `en`); never a token, link, address or
  body (D-01-12). The handler loads what it needs.
- A handler is a provider extending `OutboxHandler` listed in the owning module's `providers`;
  it is discovered at startup, one per type. Resolving = delivered, throwing = failed attempt;
  delivery is at-least-once, so handlers must tolerate a repeat.
- Rule decisions read time from the `Clock` port, never `new Date()` (ADR-006); tests inject
  `FakeClock`.

- An outbox handler's use case returns an outcome (`'sent' | 'skipped'`) and the handler logs it with a constant message and `{ userId }`. The email is sent after the use case's transaction commits, and a send error propagates unchanged so the outbox retries (US-01-06-api).

## 6. Persistence naming and logging

- Prisma models use `@@map` / `@map` to snake_case tables and columns in `app`; a model whose
  name would clash with a contract type is suffixed `Record` (`OutboxRecord`).
- `main.ts` logs through `JsonLogger` (ADR-007). Log calls pass a constant message and a field
  object of allowlisted identifiers; never an `Error`, its `message` or `stack`. Failures are
  described with `describeError` (`errorClass`, `errorCode`).
- Allowlisted log fields added by US-01-12-api: `scope` (`account` | `client`), `failureCount`, `retryAfterSeconds`.
- Allowlisted log field added by US-01-16-api: `reason`, a value from a closed, code-defined set (e.g. `GoogleSignInFailedError.reason`); never free text from an external system.
- A required column added to a table that may hold rows is migrated in three statements: `ADD COLUMN` nullable, backfill `UPDATE`, `SET NOT NULL`; no default is kept unless the spec sets one. The backfill is proven by an int test that runs the committed `migration.sql` on a `TEMP` table (`SET LOCAL search_path TO pg_temp`) in a rolled-back transaction, plus an `information_schema` check of the real column (US-01-13-api).
- A foreign key across module tables (e.g. `memberships.user_id` → `users`) is allowed in `schema.prisma`, `ON DELETE RESTRICT` unless the spec says otherwise; the back-relation field it forces on the other model is schema-only, and neither module's code reads the other's relation (US-01-03-api).

## 7. HTTP pipeline and errors

Settled in US-01-01-api. Code: `src/configure-app.ts`,
`src/common/{api-error,api-exception.filter,validation-pipe}.ts`.

- `configureApp(app)` applies the `/api/v1` prefix, the global `ValidationPipe` and the global
  `ApiExceptionFilter`. `main.ts` and every e2e app (`test/support/e2e-app.ts`) call it, so tests
  run the production pipeline.
- Every non-2xx body is `ApiError = { code, fieldErrors? }`, with no `message`, stack or English
  text. A module maps its domain errors to `ApiErrorException(status, code)` in
  `presentation/`, and the filter knows no module.
- Framework and HTTP-stack 4xx keep their status: `400 validation_failed`,
  `404 route_not_found`, `413 payload_too_large`, `415 unsupported_media_type`, any other 4xx
  `request_rejected`. Everything else is `500 internal_error`, logged once with `describeError`.
  4xx are not logged.
- `createValidationPipe()` sets every option explicitly: `whitelist`, `forbidNonWhitelisted`,
  `forbidUnknownValues`, `transform`, `enableImplicitConversion: false`,
  `stopAtFirstError: false`, `validationError: { target: false, value: false }`. `fieldErrors`
  maps a dot-path property to snake_case constraint codes. A body that is not a JSON object is
  `400 validation_failed` without `fieldErrors`.
- A length bound counts UTF-16 units (`string.length`) with `MinUtf16Length` / `MaxUtf16Length` from `src/common/utf16-length.ts` (codes `min_length` / `max_length`; a non-string fails). `class-validator`'s `@MinLength` / `@MaxLength` count code points and are not used for bounds mirrored in Zod (US-01-03-api).
- The OpenAPI document comes from the decorators. `pnpm --filter @archipelago/api openapi:generate`
  writes `packages/api-client/openapi.json` and regenerates `src/generated` (types only, never
  edited by hand). `test/openapi.e2e-spec.ts` fails on drift. A contract change commits both.
- A response header that belongs to an error (e.g. `Retry-After` on `429`) is passed as the optional 4th argument of `ApiErrorException(status, code, fieldErrors?, headers?)`; the filter sets it before the body.

## 8. Authentication of protected routes

Settled in US-01-01-api.

- A protected controller's module imports `IdentityModule`. The controller uses
  `@UseGuards(SessionGuard)` and reads the caller with `@CurrentPrincipal()`
  (`{ userId, sessionId }`). Both, and the `AuthenticatedPrincipal` type, come only from
  `modules/identity/contracts/`.
- Inside `identity` itself, controllers import `SessionGuard` and `CurrentPrincipal` from `presentation/` directly; `contracts/` is for other modules (US-01-13-api).
- A session past its 30-day absolute or 7-day idle limit is `401 session_expired`; any other guard
  failure is `401 session_invalid`; invalid wins when both hold (D-01-24, US-01-04-api).
  Authorization of the resource itself is still the owning module's job.
- Session lifetime rules live in the pure `domain/session-lifetime.ts` `sessionState`, never in
  SQL: the adapter reads the session row and the user's `sessionGeneration` with one statement
  and filters by no limit (US-01-04-api).
- An HTTP route that exists only for tests lives in `test/support/` and is never registered in
  `AppModule`.
- Sign-in runs no password verify on a throttled (`429`) attempt; every admitted attempt still runs exactly one verify, against a dummy hash when there is nothing to check (BR-005).
- Ending one session is a conditional write: `SessionRepository.revoke({ sessionId, currentHash, now })` sets only `revokedAt` where the id, the current hash and `revokedAt IS NULL` all match, and returns `false` when a concurrent refresh or revoke won. The use case revokes only a session that `sessionState` calls `active`, so an expired row is never stamped. A revoked row is already `invalid`, so the guard and refresh need no change. Sign-out never bumps `sessionGeneration`; that is only for revoking every session (ADR-010, US-01-05-api).
- A new user's first session carries `generation 0` (`users.session_generation` starts at 0, ADR-010), so `AccessTokenIssuer.verify` accepts any integer `gen >= 0`; revocation stays the guard's equality check against the session row and the user's current generation (US-01-03-api).
- Revoking every session of an account (sign-in, password reset) bumps `users.session_generation` and calls `SessionRepository.revokeOpen(userId, now, tx)` in the same transaction as the change that causes it; a password reset issues no session (ADR-010, US-01-10-api).

## 9. Attempt throttling

Settled in US-01-12-api. Code: `src/modules/identity/{domain/attempt-counter.ts,domain/throttle-policy.ts,application/attempt-throttle.ts,infrastructure/prisma-attempt-counter-repository.ts,presentation/client-key.ts}`.

- A throttle is a `ThrottlePolicy` (`name`, per scope `freeFailures`, `baseWaitSeconds`, `maxWaitSeconds`, `counterExpirySeconds`; startup enforces `base ≤ max ≤ expiry`) run by the one `AttemptThrottle`. A new use case adds a policy (name + `<POLICY>_*` config), not a new mechanism.
- Counters live in `app.throttle_counters`, unique on `(policy, scope, key_hash)`; `key_hash` is HMAC-SHA256 with `THROTTLE_KEY_SECRET` (shared by every policy), never a raw email or IP.
- `AttemptThrottle.reserve` checks and reserves before any lookup or slow work, in one Unit of Work that locks the account row, then the client row (`INSERT … ON CONFLICT DO UPDATE … RETURNING`). Refusal throws `ThrottledError` and rolls back. The curve lives only in `domain/`, never in SQL; SQL gets `now` from `Clock`.
- A failure keeps its reservation; success calls `clearAfterSuccess` inside the success transaction (lock order `users` → account → client); any other error before commit calls `release` (best effort, never throws).
- Cleanup of expired rows is one `DELETE … FOR UPDATE SKIP LOCKED LIMIT 100` after the reserve commits; its error is swallowed.
- The client key comes only from the BFF-set `X-Client-Ip` header via `clientKeyFrom` (IPv4 as is, IPv4-mapped → IPv4, other IPv6 → /64, anything else `unknown`). `req.ip` and `trust proxy` are not used.
- `presentation/` maps `ThrottledError` to `429 rate_limited` with `Retry-After` and writes one `warn` line.
- A policy may declare only the `client` scope (`ThrottlePolicy.account` is optional; `scopesOf(policy)` gives the scopes in lock order). `reserve`, `clearAfterSuccess` and `release` touch only declared scopes. Use it when no per-account key exists (registration, US-01-03-api); never use a constant account key, which serializes every request on one row. Example: `google_sign_in` (`GOOGLE_SIGN_IN_*` config, US-01-16-api); a success there calls `clearAfterSuccess`, which gives back only its own reservation and keeps earlier failures counted.
- A use case that must hold another row lock while it reserves calls `AttemptThrottle.reserveInTransaction(policy, keys, now, tx)` inside its own Unit of Work, after locking `users` (lock order `users` → account → client). A refusal or any later error rolls the reservation back with that transaction, so `release` is not called; the caller runs `AttemptThrottle.deleteExpired(policy.name, now)` after its commit, best effort. `reserve` is this method wrapped in its own Unit of Work (US-01-14-api).
- A policy may count every success instead of failures: each accepted request reserves once per scope, and the use case never calls `clearAfterSuccess` or `release` (example: `verification_resend`, `RESEND_*` config, 5 per account / 20 per client, waits 900 s → 3600 s, US-01-14-api).
- A flow that needs a short cooldown on a key with no row of its own (e.g. an email that may not exist) reads the success-counting policy's account counter under its lock with AttemptThrottle.lockCounter(policy, 'account', key, now, tx) before reserveInTransaction: with failureCount > 0, lastFailureAt is the last accepted request. Retry-After is the larger of the throttle wait and the cooldown wait, and a cooldown refusal is thrown after the reservation so the rollback discards it. The policy's counter expiry must be at least the cooldown (startup guard), and the use case never calls clearAfterSuccess or release for that policy (example: password_reset, RESET_* config, 60 s cooldown, US-01-09-api).
- A use case that must reset another flow's counter calls `AttemptThrottle.clearCounter(policy, scope, key, tx)` inside its own transaction, after its `users` row lock; it deletes only that policy/scope/key row (example: password reset clears the `sign_in` account counter of the normalized email, D-01-34, US-01-10-api).
