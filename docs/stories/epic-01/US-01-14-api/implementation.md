---
artifact_type: implementation_report
story: US-01-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-23T08:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
---

# US-01-14-api — Implementation report

`M` = `apps/api/src/modules/identity`. Result: **PASS** (v2, re-verified against tests.md v2; no code change).

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `M/domain/verification-resend.ts` | `resendCooldown` implemented (60 s, ceil, min 1) [plan 1] | AC-1, AC-2 |
| `M/domain/errors.ts` | unchanged (TF declarations kept) [2] | AC-2, AC-5 |
| `M/domain/throttle-policy.ts` | `VERIFICATION_RESEND_POLICY_NAME` [3] | AC-3 |
| `apps/api/prisma/schema.prisma` | `User.verificationEmailRequestedAt` (`timestamptz(3)`, nullable); `prisma format` also realigned the model's columns [4] | AC-1, AC-2 |
| `apps/api/prisma/migrations/20261123080000_add_identity_users_verification_email_requested_at/migration.sql` | one `ALTER TABLE "users" ADD COLUMN ... TIMESTAMPTZ(3)`, written by hand, not `migrate dev` [5] | AC-1, AC-2 |
| `M/application/account-repository.ts` | `NewUser.verificationEmailRequestedAt` now required [6] | AC-2 |
| `M/infrastructure/prisma-account-repository.ts` | `lockVerificationRequest` (raw `SELECT ... FOR UPDATE`), `recordVerificationEmailRequest` [7] | AC-1, AC-7 |
| `M/application/account-registration.ts` | registration writes `verificationEmailRequestedAt = termsAcceptedAt` [8] | AC-2 |
| `M/application/attempt-throttle.ts` | `reserve` split into `reserveInTransaction` + wrapper; `deleteExpired` public [9] | AC-3 |
| `M/infrastructure/identity-config.ts` | `throttleWaits` defaults argument; `verificationResendThrottle` from `RESEND_*` [10] | AC-3 |
| `apps/api/.env.example` | five `RESEND_*` variables [11] | AC-3 |
| `M/application/request-verification-email.ts` | use case in one Unit of Work: lock, cooldown, throttle (C4 larger wait), record, enqueue, cleanup after commit [12] | AC-1..5, AC-7 |
| `M/application/verification-email-requested.handler.ts` | handler calling `IssueVerificationEmail` [13] | AC-6 |
| `M/presentation/request-verification-email.request.dto.ts` | `locale` with `@ApiPropertyOptional` + `@Allow` [14] | AC-1, AC-4 |
| `M/presentation/account.controller.ts` | `POST /account/verification-email` (204), error mapping, logs; second constructor parameter required, `@Optional()` removed [15] | AC-1..5 |
| `M/identity.module.ts` | imports `OutboxModule`; `RESEND_*` in `IDENTITY_ENV`; providers for the use case and handler [16] | AC-1, AC-6 |
| `apps/api/test/support/identity-test-module.ts` | `OutboxPoller` override, plan row 17b (assigned to IMPLEMENTATION); its SHA-256 differs from `tests.md` for this reason only [17b] | AC-3, AC-7 |
| `packages/api-client/openapi.json`, `src/generated/index.ts`, `src/generated/types.gen.ts` | regenerated with `pnpm --filter @archipelago/api openapi:generate` [21] | AC-1 |

Stubs from `tests.md` removed: all nine (resend rule, repository methods, `reserveInTransaction`, use case, handler, DTO, controller method and `@Optional()`, `NewUser` optionality).

## Deviations from the plan

- Migration SQL written by hand instead of `prisma migrate dev --create-only` (same single statement, same name pattern). It was applied only to `archipelago_test` by the suites' `globalSetup` (`migrate deploy`). **The local dev database `archipelago` was not migrated.** The human must run `pnpm --filter @archipelago/api exec prisma migrate dev` (or `migrate deploy`) before using the route locally.
- `prisma format` realigned the whole `User` model in `schema.prisma` (whitespace only besides the new field).
- Otherwise none.

## Green run

Environment: local PostgreSQL and Mailpit up.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 795 passed (52 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 164 passed (21 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 227 passed (13 files) |
| `pnpm --filter @archipelago/api openapi:generate`, twice | 0 | `packages/api-client` byte-identical across runs (no drift) |
| SHA-256 of every file in `tests.md` v2 | 0 | all match, incl. `identity-test-module.ts` |
| `pnpm lint`, `pnpm typecheck` (root) | 0 | all tasks successful |

`pnpm test` at root and `pnpm build` were not run (`next build` forbidden; root `test` not needed beyond the api package, which is the only changed code package besides the generated client).

## Notes for review

- v1 test gap (`undefined` locale row) fixed in tests.md v2; the use case was unchanged and the row now passes.
- Lock order `users` -> account counter -> client counter holds; `clock.now()` is read after the lock; a refusal throws inside the transaction so the counter reservation rolls back (int cases pass).
- F4 guard: `attempt-throttle.spec.ts` existing cases, `sign-in-throttle.int-spec.ts`, `auth-sign-in-throttle.e2e-spec.ts`, `auth-register-throttle.e2e-spec.ts` pass unmodified.
- All test files match the SHA-256 in `tests.md` v2.
- Promotion items for HUMAN_ACCEPTANCE are unchanged from plan "Checks".
