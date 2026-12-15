# 1. Unit of Work and transactions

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
- An edit of a resource with a `version` (ADR-012) is one conditional write in the use case's transaction: `updateMany({ where: { id, version, archivedAt: null }, data: { …, version: { increment: 1 } } })`. Count 0 → the port returns `null`, and the use case re-reads in the same `tx`: a row in a blocking state (e.g. Archived) → that resource's own `409` code (ADR-016 §4), which wins over a stale version (D-02-17); otherwise `409 stale_write` with no `fieldErrors`. The name is never pre-checked: a stale write matches no row, so the unique index cannot fire. The request DTO bounds `version` with `@IsInt @Min(1) @Max(2147483647)` (PostgreSQL `integer`) (US-02-04-api).
- A save of a versioned resource whose part is outside its versions (a plan's order, D-06-16)
  locks the row `FOR UPDATE` and compares `version` after the access, range and week checks and
  before the eligibility of the Goals; that part alone is written without incrementing `version`
  (a later save at the same version may overwrite it), a versioned change is the conditional
  write above (US-06-07-api).
- The first create of a versioned resource keyed by a natural key (a week's plan) carries
  `version: 0` (`@IsInt @Min(0) @Max(0)`, ADR-012 One name) and inserts with
  `ON CONFLICT (<natural key>) DO NOTHING RETURNING`; no row back, a repeat included, is
  `409 stale_write` (ADR-016 §1), not re-read into `200` as a `requestId` create. No
  `P2010` catch, no retry (US-06-02-api).
- A payload-free state transition (archive, restore, complete, reopen) takes no `version`. It is one `updateMany({ where: { id, <start state> }, data: { <target>, version: { increment: 1 } } })` after the load-then-check. When the count is 0, the port returns `null` and the use case re-reads in the same `tx`. A Project at its target state, or one that a concurrent opposite transition moved, gets `200` with the re-read resource. A state the transition is not allowed from gets the resource's own `409` (ADR-016 §4). Neither case retries. The route is `POST /<resource>/:id/<verb>` with `@HttpCode(200)` (US-02-05-api). A child whose parent's state can refuse the transition (a Goal under an archived Project) first answers a target-state repeat with the current resource, with no parent lock and no write, then takes the parent lock (`lockOfChild`, pattern 08) for a real change (D-03-27). A row with a raw-only column (pattern 06) writes the same guard as a raw `UPDATE … WHERE <start state> RETURNING`; a history row of the transition is inserted in the same `tx` only when a row came back (US-03-07-api).
- A hard delete is DELETE /<resource>/:id with @HttpCode(204), no body and no version. After the load-then-check (and any locks), it runs one conditional DELETE … WHERE id AND workspace_id AND <column the locks depend on> = <value read> RETURNING. If no row comes back, re-read in the same tx: gone → 404 <resource>_not_found (ADR-016 §5), present → 409 stale_write. No retry (US-04-08-api).
- A create keyed by a client `requestId` (ADR-016 §3) first looks the row up by `(workspace_id, request_id)` in its Unit of Work; found → `200` with the stored row before any refusal, nothing compared (D-04-24). Otherwise it runs its checks and inserts with `ON CONFLICT (workspace_id, request_id) DO NOTHING RETURNING …`; no row back means a concurrent first request won: re-read in the same `tx` and answer `200`, a miss throws. No `P2010` catch, no retry. The controller sets `201`/`200` per call with `@Res({ passthrough: true })` (US-04-16-api).
- A mutation of week-owned data calls `WeekLock.assertOpen(workspaceId, weekStarts, tx)` (`weeks` contract) once, for every week it touches (both weeks of a cross-week edit), before it locks or writes its own rows. Lock order: week rows first, ascending `week_start`, then the module's own rows. The call raises `WeekFinalizedError` (`weekStart` = lowest finalized week), which the caller maps to its own `409` (ADR-014, US-04-01-api).
- A read that shows whether a week is finalized calls `WeekStatus.finalizedOf({ workspaceId, dates }, tx)` (`weeks` contract): unlocked, creates no week row, and a week without a row is open. `WeekLock.assertOpen` is only for mutations (US-04-05-api).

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
