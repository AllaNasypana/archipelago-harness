---
artifact_type: review
story: US-01-13-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T19:30:18Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 3c82d73c5bdb }
---

# US-01-13-api — Review

## Verdict

PASS — every check is green, all seven spec ACs have passing tests, the hashed test files match
`tests.md` (with the one planned fixture edit, plan D4), and there is no blocking finding.

## Checks

Diff reviewed: `git diff 7eb57fc` plus untracked files. Environment: local Docker PostgreSQL + Mailpit.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` (plan Checks 4) | 0 | generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api lint 0 warnings/0 errors; api unit 29 files / 351 passed; web 42 files / 417 passed; all builds OK |
| `pnpm --filter @archipelago/api test:int` | 0 | 13 files / 89 passed |
| `pnpm --filter @archipelago/api test:e2e` (after int, serially) | 0 | 6 files / 85 passed (includes `account.e2e-spec.ts`, `openapi.e2e-spec.ts`) |
| `pnpm --filter @archipelago/api openapi:generate` (plan Checks 3) | 0 | `openapi.json` byte-identical to the committed diff; no further change in `packages/api-client` |
| Migration diff (plan Checks 5) | — | three statements (`ADD COLUMN … TEXT`, `UPDATE … split_part`, `SET NOT NULL`) plus two comments; no `DROP`, no `DEFAULT` |
| `sha256` of hashed test files | — | 7 of 8 match `tests.md`; `test/support/identity-fixtures.ts` = `1a7691a2…f9b2c6`, the hash `implementation.md` reports for the planned D4 edit (insert writes `full_name`) — expected |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `test/account.e2e-spec.ts` "returns the caller account with no-store…"; `prisma-account-repository.int-spec.ts` findAccount; `openapi.e2e-spec.ts` getAccount + AccountResponseDto (exact keys, required) | yes |
| AC-2 | `account.e2e-spec.ts` refusals: no header, `Basic`, garbage, other secret (+ control), expired, revoked (+ control), older generation → `401 {code:'session_invalid'}` | yes |
| AC-3 | `get-account.spec.ts` null/date mapping, one transaction; `account.e2e-spec.ts` Unverified → `200 emailVerified:false`; int null `emailVerifiedAt` | yes |
| AC-4 | `account.e2e-spec.ts` query string and GET body with A's id/email → B's account, never `400`; `/account/<id>` → `404 route_not_found`; `account.controller.spec.ts` passes `principal.userId` | yes |
| AC-5 | `users-full-name-migration.int-spec.ts` runs the committed `migration.sql` on a temp table (backfill incl. `a@b@c`, case kept; NOT NULL, no default) and checks real `app.users.full_name` (`NO`/null default/`text`, insert without it → `23502`) | yes |
| AC-6 | `get-account.spec.ts` null → `SessionInvalidError`; `account.controller.spec.ts` → `ApiErrorException(401,'session_invalid')`, other errors rethrown. Unit-only by design (spec Open points, plan D3) | yes |
| AC-7 | `account.e2e-spec.ts` logging: no entries on `200`; no email or Full Name in raw output on `200` and `401` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking | Scope | `apps/web/src/features/auth/hooks/use-sign-in-form.ts:1` | Working tree has `'use client';` indented by two spaces. Not produced by this story (file mtime precedes `clarification.md`; not listed in `implementation.md`), outside the `api` layer, and fails `prettier --check` (web `pnpm lint` still passes). | Exclude it from the story commit (like `README.md`) and restore it with `git checkout -- <file>` or fix it separately. |
| 2 | non-blocking | Readability | `apps/api/src/modules/identity/identity.module.ts:10` | `GetAccount` import placed between `AttemptThrottle` and `AuthenticateAccessToken`, breaking the alphabetical import order of the block. Lint does not enforce it. | Move it after `AuthenticateAccessToken` when the file is next touched. |
| 3 | non-blocking | Process | `docs/stories/epic-01/US-01-13-api/implementation.md` front matter | Rule inputs are pinned to `7eb57fc` (7 chars, the base commit) instead of each file's `git log -1 --abbrev=12` commit (`artifact-schema.md`); `updated_at` 20:30Z is later than the real write time (~19:28Z). Same files, so no staleness effect. | None needed now; implementor skill should pin per-file commits. |

Boundaries, security and contract checked with no finding:

- Layering: controller (`presentation/`) → `GetAccount` (`application/`) → `AccountRepository` port → `PrismaAccountRepository` (`infrastructure/`); `AccountProfile` is a plain read model, no Prisma type crosses the port; read in one short `UnitOfWork.run` (api-patterns §1); `useFactory` wiring like `AuthenticateAccessToken`; `exports` unchanged; no cross-module import.
- Authorization: `SessionGuard` on the handler; account read only by `principal.userId`; handler binds no `@Query`/`@Body`/`@Param` (NFR-002). Missing row → `401 session_invalid`, not `404` (A1).
- No logger in controller or use case; no token, session id, email or name logged (AGENTS.md §7). `Cache-Control: no-store` on `200` only (C3). Response has exactly three fields, no id (C2).
- `app` schema only; migration additive. The only `app.users` writer is the test fixture (grep), so no production insert breaks.
- OpenAPI and generated client match the spec (`getAccount`, `AccountResponseDto`, `Cache-Control` enum, `401 ApiError`, `bearer`). No shared vectors required (spec: no request input).
- No stubs left (`not implemented` removed from all four TEST_FIRST stubs).

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §8 "Authentication of protected routes", insert after the
  first bullet (resolves spec-review F1, plan D1):

  ```markdown
  - Inside `identity` itself, controllers import `SessionGuard` and `CurrentPrincipal` from `presentation/` directly; `contracts/` is for other modules (US-01-13-api).
  ```

- `P2` — `apps/api/docs/api-patterns.md` §6 "Persistence naming and logging", append as a new
  last bullet:

  ```markdown
  - A required column added to a table that may hold rows is migrated in three statements: `ADD COLUMN` nullable, backfill `UPDATE`, `SET NOT NULL`; no default is kept unless the spec sets one. The backfill is proven by an int test that runs the committed `migration.sql` on a `TEMP` table (`SET LOCAL search_path TO pg_temp`) in a rolled-back transaction, plus an `information_schema` check of the real column (US-01-13-api).
  ```

## For the human

- Look at: `apps/api/src/modules/identity/presentation/account.controller.ts` (guard, `no-store`,
  error mapping), `prisma/migrations/20261114200000_add_identity_users_full_name/migration.sql`, and
  `test/support/identity-fixtures.ts` (the one planned post-TEST_FIRST edit, default
  `'Test User'`).
- Commit scope: leave `README.md` and `apps/web/src/features/auth/hooks/use-sign-in-form.ts` out
  of the story commit (Finding 1).
- Residual risks: the backfill can yield a Full Name outside BR-006's 2–100 (one-character local
  part, or > 100); accepted under A2 for local/test data. Running this migration in production
  needs the separate migration review (AGENTS.md §7).
- AC-6 is proven at unit level only, by design (plan D3).
- Follow-ups: US-01-03-api and US-01-16-api must write `full_name` on every user insert (D-01-17,
  BR-006); until then no production path creates users. Web consumers (US-00-04-web,
  US-01-07-web, US-01-08-web) treat `401 session_invalid` from `getAccount` as "session ended".
