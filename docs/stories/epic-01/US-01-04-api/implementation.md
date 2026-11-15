---
artifact_type: implementation
story: US-01-04-api
layer: api
version: 2
status: APPROVED
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/tests.md, version: 2 }
---

# US-01-04-api — Implementation

Result: PASS. All checks green; no deviations.

## Changes

Paths relative to `apps/api/src/modules/identity/` unless noted.

| File | Change | AC |
| ---- | ------ | -- |
| `domain/session-lifetime.ts` | `IDLE_LIFETIME_MS` = 7 d; `sessionState` (invalid > expired > active, `>=` on ms) | AC-3, AC-4, AC-5 |
| `domain/errors.ts` | `SessionExpiredError` kept as declared by TEST_FIRST | AC-3, AC-4 |
| `application/session-repository.ts` | `isCurrent` removed; `rotate` doc states the generation-bump invariant (F4); `SessionReference` removed | AC-1, AC-2, AC-5 |
| `application/refresh-token-generator.ts` | stub comment removed (`hash` port method) | AC-1 |
| `application/refresh-session.ts` | use case: hash, one Unit of Work (find, `sessionState`, `rotate`), issue after commit | AC-1…AC-5 |
| `application/authenticate-access-token.ts` | `findById` + claim checks + `sessionState`; `SessionExpiredError`; no write | AC-3, AC-4, AC-5 |
| `infrastructure/crypto-refresh-token-generator.ts` | `hash` = SHA-256 hex, used by `generate` | AC-1 |
| `infrastructure/prisma-session-repository.ts` | `findById` / `findByRefreshTokenHash` through one typed `$queryRaw` join; conditional `rotate` (`updateMany`); `isCurrent` dropped | AC-1, AC-2, AC-5 |
| `presentation/refresh-session.request.dto.ts` | `@IsString @IsNotEmpty @MaxUtf16Length(1024)`, no trim | AC-6 |
| `presentation/session.guard.ts` | `SessionExpiredError` -> `401 session_expired` | AC-3, AC-4 |
| `presentation/auth.controller.ts` | `POST /auth/refresh` (`refreshSession`, `no-store`, 400/401 ApiError), error mapping | AC-1, AC-3…AC-7 |
| `presentation/account.controller.ts` | 401 description | AC-3, AC-4 |
| `identity.module.ts` | `RefreshSession` provider | AC-1 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` | AC-1, AC-6 |

## Deviations from the plan

None.

## Green run

Repository root. Exit codes are real. `grep -rn "isCurrent\|SessionReference" apps/api/src apps/api/test` returns nothing.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 399 passed (32 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 95 passed (14 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 115 passed (7 files) |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | `git diff packages/api-client` identical before and after: no drift |
| `pnpm --filter @archipelago/api build` | 0 | |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | |
| `pnpm --filter @archipelago/web typecheck` | 0 | |

## Notes for review

- A first e2e run also failed `openapi.e2e-spec.ts` because I had added a `description` to the `Cache-Control` header; removed so the header is exactly `{ schema }` as the test expects.
- `prettier --write` ran only on files I authored or edited.
- DB-outage asymmetry (F5) and the `rotate` invariant (F4) are as in the plan; nothing logged by this story.
