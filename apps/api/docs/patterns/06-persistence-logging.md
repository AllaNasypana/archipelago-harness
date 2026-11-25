# 6. Persistence naming and logging

- Prisma models use `@@map` / `@map` to snake_case tables and columns in `app`; a model whose
  name would clash with a contract type is suffixed `Record` (`OutboxRecord`).
- `main.ts` logs through `JsonLogger` (ADR-007). Log calls pass a constant message and a field
  object of allowlisted identifiers; never an `Error`, its `message` or `stack`. Failures are
  described with `describeError` (`errorClass`, `errorCode`).
- Allowlisted log fields added by US-01-12-api: `scope` (`account` | `client`), `failureCount`, `retryAfterSeconds`.
- Allowlisted log field added by US-01-16-api: `reason`, a value from a closed, code-defined set (e.g. `GoogleSignInFailedError.reason`); never free text from an external system.
- A required column added to a table that may hold rows is migrated in three statements: `ADD COLUMN` nullable, backfill `UPDATE`, `SET NOT NULL`; no default is kept unless the spec sets one. The backfill is proven by an int test that runs the committed `migration.sql` on a `TEMP` table (`SET LOCAL search_path TO pg_temp`) in a rolled-back transaction, plus an `information_schema` check of the real column (US-01-13-api).
- A foreign key across module tables (e.g. `memberships.user_id` → `users`) is allowed in `schema.prisma`, `ON DELETE RESTRICT` unless the spec says otherwise; the back-relation field it forces on the other model is schema-only, and neither module's code reads the other's relation (US-01-03-api).
