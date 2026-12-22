# 3. Test levels and files

| Level       | File                             | Command                                   | Database     | Use for                                                                      |
| ----------- | -------------------------------- | ----------------------------------------- | ------------ | ---------------------------------------------------------------------------- |
| unit        | `*.spec.ts` next to the code     | `pnpm test`                               | none         | domain rules, value objects, use cases with in-memory fakes of ports         |
| integration | `*.int-spec.ts` next to the code | `pnpm --filter @archipelago/api test:int` | `pnpm db:up` | Prisma adapters, Unit of Work, transactions, authorization, sessions, outbox |
| e2e         | `test/*.e2e-spec.ts`             | `pnpm --filter @archipelago/api test:e2e` | `pnpm db:up` | HTTP contract: status codes, DTO validation, error format                    |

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
- A table the database keeps append-only by trigger (e.g. `app.goal_progress_events`) is cleaned only through one test-support helper beside `cleanIdentity()` (`deleteProgressEventsOf`). The helper uses one pooled client and `BEGIN; SET LOCAL lock_timeout`, returns early when nothing matches, and disables only the named row trigger around a `workspace_id`-scoped `DELETE`. It never uses `TRUNCATE`, `session_replication_role` or a bypass under `src`. An int test proves scope, the triggers back on after a failure, and no `ALTER` when nothing matches (US-05-08-api). A test-support transaction that `ALTER`s a Workspace table after writing to it first runs `SET CONSTRAINTS ALL IMMEDIATE`, otherwise the deferred revision trigger's pending events refuse the `ALTER` (US-05-13-api).
- `createUserWithWorkspace()` (`test/support/project-fixtures.ts`) gives the Workspace one timezone entry (`UTC` from Monday `2000-01-03`) so `WeekCalendar.today` answers; `{ withTimeZone: false }` gives a Workspace with none (the `500` path). An e2e test that moves the `FakeClock` past the access-token lifetime sets the clock before signing in (US-03-12-api).
