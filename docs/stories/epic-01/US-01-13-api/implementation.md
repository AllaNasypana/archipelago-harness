---
artifact_type: implementation_report
story: US-01-13-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-14T20:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/tests.md, version: 1 }
  - { path: AGENTS.md, commit: 7eb57fc }
  - { path: apps/api/AGENTS.md, commit: 7eb57fc }
  - { path: apps/api/docs/api-patterns.md, commit: 7eb57fc }
---

# US-01-13-api — Implementation report

## Changes

`M` = `apps/api/src/modules/identity`.

| File | Change | AC |
| ---- | ------ | -- |
| `apps/api/prisma/schema.prisma` | `User.fullName` (`full_name`, required, no default) and owner doc comment | AC-5 |
| `apps/api/prisma/migrations/20261114200000_add_identity_users_full_name/migration.sql` | ADD COLUMN, backfill `split_part(email,'@',1)`, SET NOT NULL | AC-5 |
| `apps/api/test/support/identity-fixtures.ts` | `createUser` inserts `full_name` (default `'Test User'`); see Deviations | AC-1, AC-3, AC-5 |
| `M/application/get-account.ts` | stub replaced: one `unitOfWork.run` read, null -> `SessionInvalidError`, `emailVerified` mapping | AC-1, AC-3, AC-6 |
| `M/infrastructure/prisma-account-repository.ts` | `findAccount` via `user.findUnique` with `select` | AC-1 |
| `M/presentation/account.response.dto.ts` | new `AccountResponseDto` (three required fields) | AC-1 |
| `M/presentation/account.controller.ts` | stub replaced: guard, `Cache-Control: no-store`, Swagger, `SessionInvalidError` -> 401; handler name `getAccount` kept | AC-1, AC-2, AC-4, AC-6, AC-7 |
| `M/identity.module.ts` | `AccountController` registered; `GetAccount` `useFactory` provider | AC-1 |
| `packages/api-client/openapi.json`, `src/generated/index.ts`, `src/generated/types.gen.ts` | regenerated with `openapi:generate` | AC-1 |

All TEST_FIRST stubs listed in tests.md are removed (get-account, controller, repository). `account-repository.ts` keeps the port declaration (a real declaration, not a stub).

## Deviations from the plan

- Migration file was written by hand into a new directory named `20261114200000_add_identity_users_full_name` instead of `prisma migrate dev --create-only`, because the final body is fully specified. `prisma migrate dev` then applied it and reported the schema in sync (no drift). The SQL has the three planned statements plus two comment lines; no DROP, no DEFAULT.
- Fixture edit (plan D4, row 3), as requested: `test/support/identity-fixtures.ts` now inserts `full_name` (`$3`, `options.fullName ?? 'Test User'`) and the stale TEST_FIRST doc comment on `fullName` was removed. Its SHA-256 changed from `c61a7a513ea59da45b647040eb9fb0786485fc8102858523949d2ec9f680ff72` (tests.md) to `1a7691a2103430d5eefab9b4c98750a3ca04cfb8fabe6754c168f50b80f9b2c6`. This is the single expected edit of a hashed file; all other hashed test files are unchanged (verified against tests.md).

## Green run

Environment: local PostgreSQL up. Commands in `apps/api`:

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm prisma:generate`; `pnpm exec prisma migrate dev` | 0 | migration applied, schema in sync |
| `pnpm lint` | 0 | clean |
| `pnpm typecheck` | 0 | clean |
| `pnpm test` | 0 | 29 files, 351 passed |
| `pnpm test:int` | 0 | 13 files, 89 passed |
| `pnpm test:e2e` | 0 | 6 files, 85 passed |
| `pnpm openapi:generate` (twice) | 0 | api-client regenerated; second run left the same 3 changed files |
| root `pnpm typecheck` (after web `prisma:generate`) | 0 | 6 tasks successful (web compiles against the new client) |

Not run: root `pnpm lint`/`pnpm test` for other packages (only api and api-client changed), `pnpm build`.

## Notes for review

- AC-6 mapping is proved at unit level only (plan D3).
- `AccountController` imports guard and decorator from `presentation/` (D1); the api-patterns §8 line is a HUMAN_ACCEPTANCE promotion (plan Impact), not edited here.
- Backfill may produce names outside BR-006 2-100 (A2, accepted; local/test data only). Production run needs the separate migration review (AGENTS.md §7).
- README.md was modified before this story and is not part of it.
