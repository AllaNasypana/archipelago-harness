# 5. Outbox and email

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
