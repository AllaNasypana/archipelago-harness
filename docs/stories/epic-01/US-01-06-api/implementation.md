---
artifact_type: implementation_report
story: US-01-06-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-22T14:05:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: e0465dff97ba }
  - { path: docs/stories/epic-01/US-01-06-api/tests.md, version: 2 }
---

# US-01-06-api — Implementation report

Paths are relative to `apps/api/` unless they start with `packages/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/modules/identity/domain/email-verification.ts` | stub replaced: `verificationExpiresAt`, `verificationOutcome` (exclusive boundary) | AC-1, AC-4, AC-5 |
| `src/modules/identity/application/{email-verification-repository,email-verification-token-generator}.ts` | ports finalized (stub comments removed) | AC-1, AC-3, AC-4 |
| `src/modules/identity/application/account-repository.ts`, `infrastructure/prisma-account-repository.ts` | `markEmailVerified`: `updateMany where emailVerifiedAt null` | AC-4, AC-6 |
| `src/modules/identity/application/verification-email.ts` | `verificationLink`, `verificationEmail` (en/uk copy verbatim, HTML-escaped link, inline styles) | AC-1 |
| `src/modules/identity/application/issue-verification-email.ts` | use case: issue in one UoW, send after commit, `'sent' \| 'skipped'` | AC-1, AC-2, AC-3 |
| `src/modules/identity/application/user-registered.handler.ts` | `OutboxHandler` for `identity.user_registered`; logs `verification email sent/skipped { userId }` | AC-1, AC-2 |
| `src/modules/identity/application/verify-email.ts` | use case: lock by hash, decide, consume, mark verified, one UoW | AC-4, AC-5, AC-6 |
| `src/modules/identity/infrastructure/crypto-email-verification-token-generator.ts` | `randomBytes(32)` base64url + SHA-256 hex | AC-3 |
| `src/modules/identity/infrastructure/prisma-email-verification-repository.ts` | new: `issue`, `findForUpdate` (`FOR UPDATE` raw SQL), conditional `consume` | AC-1, AC-4, AC-6 |
| `src/modules/identity/infrastructure/identity-config.ts` | `webBaseUrl` with the four spec checks, returns origin | AC-7 |
| `src/modules/identity/presentation/verify-email.request.dto.ts` | decorators (`IsString`, `IsNotEmpty`, `MaxUtf16Length(1024)`) | AC-5 |
| `src/modules/identity/presentation/auth.controller.ts` | `POST verify-email` 204, 422 mapping, OpenAPI decorators; `@Optional()` removed | AC-4, AC-5 |
| `src/modules/identity/identity.module.ts` | imports `EmailModule`; `WEB_BASE_URL` in `IDENTITY_ENV`; providers wired | AC-1, AC-4, AC-7 |
| `prisma/schema.prisma`, `prisma/migrations/20261122135814_add_identity_email_verification_tokens/migration.sql` | model + additive migration (CREATE TABLE, unique index, index, FK RESTRICT) | AC-1, AC-3 |
| `packages/api-client/openapi.json`, `packages/api-client/src/generated/*` | regenerated with `openapi:generate` | AC-4, AC-5 |
| `.env.example`, `.env` (local, git-ignored) | `WEB_BASE_URL="http://localhost:3000"` | AC-7 |
| `vitest.config.integration.ts`, `vitest.config.e2e.ts` | test-only `WEB_BASE_URL` default | AC-1, AC-7 |

Domain errors (`errors.ts`) and the test support files were already final from TEST_FIRST; unchanged.

## Deviations from the plan

none. (Plan #26 `emailSender` option was already dropped at TEST_FIRST, see tests.md.)

## Green run

Against tests.md v2. Test and support file SHA-256s from tests.md all match (checked for every listed file).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 48 files, 725 passed, 0 failed |
| `pnpm --filter @archipelago/api test:int` | 0 | 19 files, 144 passed, 0 failed (default timeout) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 12 files, 204 passed, 0 failed |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | stable; drift guard green in e2e |
| `grep -rn forwardRef apps/api/src` | - | empty |

v1 `test_gap` (AC-2 Verified-user no-mail int test timeout) is resolved by the test-side `waitMs` option; no implementation change was needed in this run.

## Notes for review

- Migration is additive only; applied to the dev DB `archipelago` with `migrate dev` (no drift or reset).
- Local step: `WEB_BASE_URL="http://localhost:3000"` appended to the git-ignored `apps/api/.env`. Production env needs the same key before deploy (out of scope, plan Impact).
- Handler logs outcome (plan D3); the use case has no Logger. Send errors propagate unchanged, so the outbox processor logs class and code only.
- `VerifyEmail` computes `now` before the transaction (one clock read per call); the concurrency int test relies on this per-call `now`.
- `email-verification.ts` `verificationOutcome` treats `row == null`, consumed or invalidated as `invalid` before the time check.
