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

## 2. Configuration and startup

- `ConfigModule.forRoot()` (`@nestjs/config`) in `AppModule` reads `apps/api/.env`.
- Database configuration is validated at startup and the app **fails fast**: `DATABASE_URL`
  missing or invalid, a user other than `app_user`, or a schema other than `app` aborts bootstrap
  (`parseDatabaseConfig`, `DatabaseConfigError`).
- An error message names the failed check only, never the URL, user password or other secret
  (AGENTS.md §7).
- `main.ts` enables shutdown hooks so Prisma disconnects on `SIGTERM` / `SIGINT`.
- The Prisma CLI config is `prisma.config.ts` (CLI default); the app does not read it.

## 3. Test levels and files

| Level       | File                             | Command         | Database     | Use for                                                                      |
| ----------- | -------------------------------- | --------------- | ------------ | ---------------------------------------------------------------------------- |
| unit        | `*.spec.ts` next to the code     | `pnpm test`     | none         | domain rules, value objects, use cases with in-memory fakes of ports         |
| integration | `*.int-spec.ts` next to the code | `pnpm test:int` | `pnpm db:up` | Prisma adapters, Unit of Work, transactions, authorization, sessions, outbox |
| e2e         | `test/*.e2e-spec.ts`             | `pnpm test:e2e` | `pnpm db:up` | HTTP contract: status codes, DTO validation, error format                    |

- `pnpm test` stays database-free; anything that needs PostgreSQL is `int` or `e2e`.
- Atomicity across modules is proven in an integration test with test-only fixtures (fake module
  adapters, test-created tables), not with production models.
- Mirrored validation rules iterate the shared vector sets (ADR-004).
- `test:int` and `test:e2e` run against `archipelago_test`, derived from `DATABASE_URL` (path
  only) in the vitest configs; `globalSetup` creates and migrates it and a per-worker setup file
  fails closed unless the URL names it. Never point tests at the dev database `archipelago`.
  Run `test:int` and `test:e2e` one after the other.
- Integration tests that need logs build the module with `.setLogger(new JsonLogger())` before
  `compile()` (the testing logger drops `log` and `warn`), and override `OutboxPoller` with an
  inert value.

## 4. Not decided yet

Decided: ID strategy ([ADR-005](../../../docs/adr/ADR-005-id-strategy.md)), date/time handling
([ADR-006](../../../docs/adr/ADR-006-date-time-handling.md)), logging format
([ADR-007](../../../docs/adr/ADR-007-logging-format.md)). Still without an ADR (AGENTS.md §5):
API error format, pagination. The first story that needs one is `BLOCKED` until its ADR is
accepted; the epic backlog's Open questions name that story.

## 5. Outbox and email

Settled in US-00-02-api. Code: `src/common/{outbox,email-sender,clock}.ts` (ports),
`src/infrastructure/outbox/`, `src/infrastructure/email/` (adapters).

- Ports live in `src/common/` (no NestJS or Prisma import); adapters in `src/infrastructure/`.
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

## 6. Persistence naming and logging

- Prisma models use `@@map` / `@map` to snake_case tables and columns in `app`; a model whose
  name would clash with a contract type is suffixed `Record` (`OutboxRecord`).
- `main.ts` logs through `JsonLogger` (ADR-007). Log calls pass a constant message and a field
  object of allowlisted identifiers; never an `Error`, its `message` or `stack`. Failures are
  described with `describeError` (`errorClass`, `errorCode`).
