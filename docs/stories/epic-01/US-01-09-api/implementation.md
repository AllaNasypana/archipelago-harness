---
artifact_type: implementation
story: US-01-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-23T13:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Implementation

Paths relative to `apps/api/`; `id/` = `src/modules/identity/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `id/domain/password-reset.ts` | `RESET_TOKEN_TTL_SECONDS = 1800`, `resetTokenExpiresAt`, `passwordResetCooldown` (stub replaced) | AC-3, AC-5 |
| `id/domain/throttle-policy.ts` | `PASSWORD_RESET_POLICY_NAME` | AC-6 |
| `id/application/attempt-throttle.ts` | `lockCounter` (stub replaced) | AC-5, AC-6 |
| `id/application/request-password-reset.ts` | `execute`: lock account counter, cooldown, reserve (max wait), `findCredentials`, enqueue, cleanup | AC-2, AC-5, AC-6 |
| `id/application/escape-html.ts`, `verification-email.ts` | `escapeHtml` extracted, output unchanged | AC-3 |
| `id/application/password-reset-email.ts` | link and en/uk copy (stub replaced) | AC-3 |
| `id/application/issue-password-reset-email.ts` | token in one UoW, send after commit (stub replaced) | AC-3, AC-4 |
| `id/application/password-reset-requested.handler.ts` | handler with the two constant log messages (stub replaced) | AC-3 |
| `prisma/schema.prisma`, `prisma/migrations/20261123140000_add_identity_password_reset_tokens/migration.sql` | `PasswordResetToken` model, `User` back-relation, CREATE TABLE + 2 indexes + FK RESTRICT (copy of the verification-token migration with names swapped) | AC-3, AC-4 |
| `id/infrastructure/prisma-password-reset-token-repository.ts` | `issue`: invalidate unused, create | AC-4 |
| `id/infrastructure/identity-config.ts` | `passwordResetThrottle`, `RESET_*` parsing, expiry >= 60 guard | AC-5, AC-6 |
| `id/presentation/request-password-reset.request.dto.ts` | decorators as in `RegisterRequestDto.email`, `locale` `@Allow()` | AC-7 |
| `id/presentation/auth.controller.ts` | `POST /auth/password-reset`, 204, cooldown/throttle mapping to 429 + `Retry-After` | AC-1, AC-5, AC-6 |
| `id/identity.module.ts`, `.env.example` | providers, `RESET_*` env keys | all |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `pnpm --filter @archipelago/api openapi:generate` | AC-1, AC-7 |

All stubs listed in `tests.md` are removed. No test file was edited.

## Deviations from the plan

None. Order inside the use case follows spec steps 1-5; `now` is read once at the start of the transaction.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test` | 0 | 58 files, 898 passed, 0 failed |
| `pnpm --filter @archipelago/api test:int` | 0 | 24 files, 192 passed, 0 failed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 14 files, 240 passed, 0 failed |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api-client typecheck` | 0 | clean |
| `npx prettier --check src test` (apps/api) | 0 | clean |
| SHA-256 of every test file in `tests.md` | - | all match |

## Notes for review

- Cooldown relies on `password_reset` staying success-counting and never cleared; the expiry guard (>= 60 s) protects the counter row. Never call `clearAfterSuccess` or `release` for this policy (plan Impact, F1).
- `pnpm build` was not run in this stage.
- Pattern to promote at HUMAN_ACCEPTANCE: spec Open point 1 (`lockCounter` as cooldown accessor).
