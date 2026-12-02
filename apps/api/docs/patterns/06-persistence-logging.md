# 6. Persistence naming and logging

- Prisma models use `@@map` / `@map` to snake_case tables and columns in `app`; a model whose
  name would clash with a contract type is suffixed `Record` (`OutboxRecord`).
- `main.ts` logs through `JsonLogger` (ADR-007). Log calls pass a constant message and a field
  object of allowlisted identifiers; never an `Error`, its `message` or `stack`. Failures are
  described with `describeError` (`errorClass`, `errorCode`).
- Allowlisted log fields added by US-01-12-api: `scope` (`account` | `client`), `failureCount`, `retryAfterSeconds`.
- Allowlisted log field added by US-01-16-api: `reason`, a value from a closed, code-defined set (e.g. `GoogleSignInFailedError.reason`); never free text from an external system.
- Allowlisted log fields added by US-02-03-api: `resourceType`, a value from the closed, code-defined `WorkspaceResourceType` set (`project`, …); `resourceId`, the loaded row's entity ID (ADR-005).
- A required column added to a table that may hold rows is migrated in three statements: `ADD COLUMN` nullable, backfill `UPDATE`, `SET NOT NULL`; no default is kept unless the spec sets one. The backfill is proven by an int test that runs the committed `migration.sql` on a `TEMP` table (`SET LOCAL search_path TO pg_temp`) in a rolled-back transaction, plus an `information_schema` check of the real column (US-01-13-api).
- A foreign key across module tables (e.g. `memberships.user_id` → `users`) is allowed in `schema.prisma`, `ON DELETE RESTRICT` unless the spec says otherwise; the back-relation field it forces on the other model is schema-only, and neither module's code reads the other's relation (US-01-03-api).
- A unique name (ADR-015) uses `normalizeName` / `nameKey` from `src/common/name.ts`: the request DTO normalizes in `@Transform` before validation, and the adapter writes `name` and `name_key` in one insert, with no pre-check. A P2002 on that index (under `@prisma/adapter-pg` the constraint is in `meta.driverAdapterError.cause.constraint`) becomes the module's `…NameTakenError`, mapped to `409 …_name_taken` with `fieldErrors.name` in `presentation/` (US-02-01-api).
- A calendar-date column (ADR-006, `@db.Date`) is written and read only in raw SQL: `${value}::date` in, `to_char(col, 'YYYY-MM-DD')` out, so the value is a `YYYY-MM-DD` string end to end and never a `Date`; the typed client never selects it. A unique violation raised by `$queryRaw` is `P2010`, not `P2002`: match `meta.driverAdapterError.cause.kind === 'UniqueConstraintViolation'` and `cause.constraint.index`; rethrow any other `P2010` (US-03-01-api).
