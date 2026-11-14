---
artifact_type: implementation
story: US-01-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-13T18:25:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/tests.md, version: 1 }
---

# US-01-12-api — Implementation

Paths relative to `apps/api/` unless noted.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `src/common/api-error.ts`, `src/common/api-exception.filter.ts` | `ApiErrorException.headers`; the filter sets them before the body | AC-1 |
| `src/modules/identity/domain/attempt-counter.ts` | curve, expiry, `reserve`, `release`, `decide` (pure) | AC-1, AC-2, AC-3, AC-7 |
| `src/modules/identity/domain/errors.ts` | `ThrottledError` (stub removed) | AC-1 |
| `src/modules/identity/application/attempt-throttle.ts` | reserve (one transaction, then `SKIP LOCKED` cleanup), `clearAfterSuccess`, best-effort `release`; `Reservation` also keeps the counter key | AC-1..AC-4, AC-6, AC-7 |
| `src/modules/identity/application/sign-in.ts` | reserves before the lookup, clears in the success transaction, releases on unexpected errors before commit; `clientKey` required | AC-1..AC-4, AC-6, AC-7 |
| `src/modules/identity/infrastructure/hmac-throttle-key-hasher.ts` | HMAC-SHA256 hex | AC-4, AC-5 |
| `src/modules/identity/infrastructure/prisma-attempt-counter-repository.ts` | raw SQL per the plan | AC-1..AC-3, AC-6 |
| `src/modules/identity/infrastructure/identity-config.ts` | `THROTTLE_KEY_SECRET`, `SIGN_IN_*`, cross-checks | AC-1, AC-2 |
| `src/modules/identity/presentation/client-key.ts` | `clientKeyFrom` | AC-2 |
| `src/modules/identity/presentation/auth.controller.ts` | `X-Client-Ip`, 429 + `Retry-After`, `warn` line, OpenAPI | AC-1, AC-2, AC-4, AC-5 |
| `src/modules/identity/identity.module.ts` | env allowlist, providers, explicit `SignIn` factory | all |
| `prisma/schema.prisma`, `prisma/migrations/20261113181840_add_identity_throttle_counters/migration.sql` | `throttle_counters` (additive; `CHECK failure_count >= 0` appended by hand) | AC-6 |
| `.env.example`, `README.md`, `apps/api/README.md` | placeholder and upgrade note | AC-1 |
| `apps/api/.env` (git-ignored) | `THROTTLE_KEY_SECRET` line added (value not shown) | none |
| `packages/api-client/openapi.json`, `packages/api-client/src/generated/types.gen.ts` | regenerated | AC-1, AC-2 |

Test plumbing, vitest configs and the stubs listed in `tests.md` came from TEST_FIRST; every stub is now real.

## Deviations from the plan

- `Reservation` is `Record<scope, { id, key, previous, reserved }>` (the stub had no `key`), as the plan row 8 says.
- `decide` keeps its `policy` parameter (fixed by the tests) but does not use it (`_policy`).
- Prettier was run over `src`, `test` and the vitest configs; the SHA-256 of every file in `tests.md` still matches.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 27 files, 344 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 12 files, 84 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 5 files, 70 passed (drift check included) |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | `packages/api-client` regenerated |
| `pnpm typecheck` (repo, after both `prisma:generate`) | 0 | 6 tasks successful |

## Notes for review

- Not run: `pnpm build`, `pnpm test` for other packages, and the contract before/after diff of Checks step 6 (the contract was regenerated once).
- Migration `20261113181840_add_identity_throttle_counters` is additive only; applied to `archipelago` locally, to `archipelago_test` by globalSetup.
- Production needs `THROTTLE_KEY_SECRET` (unverified, outside this story).
- `AttemptThrottle.release` and the cleanup swallow errors silently, as the plan decided (F12).
