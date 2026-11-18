---
artifact_type: implementation
story: US-01-05-api
layer: api
version: 2
status: APPROVED
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/tests.md, version: 2 }
---

# US-01-05-api — Implementation

Result: PASS. Code verified against tests.md v2 (TEST_FIRST added the third `SignOut` argument in `auth.controller.spec.ts`); all package checks pass.

## Changes

Paths relative to `apps/api/` unless noted.

| File | Change | AC |
| ---- | ------ | -- |
| `src/modules/identity/application/sign-out.ts` | `SignOut` use case: hash, one Unit of Work (find by hash, `sessionState === 'active'`, `revoke`); `{ userId }` or `null`, no throw | AC-1, AC-2, AC-3, AC-5 |
| `src/modules/identity/application/session-repository.ts` | `RevokeSession` and abstract `revoke` (kept from TEST_FIRST) | AC-1, AC-2, AC-5 |
| `src/modules/identity/infrastructure/prisma-session-repository.ts` | `revoke`: conditional `updateMany` (id, current hash, `revokedAt: null`) setting only `revokedAt` | AC-1, AC-2, AC-5 |
| `src/modules/identity/identity.module.ts` | `SignOut` provider (factory, same shape as `RefreshSession`) | AC-1 |
| `src/modules/identity/presentation/auth.controller.ts` | `SignOut` as 3rd constructor parameter; `POST sign-out`, `204`, `signOut` operation, 400 documented; logs `session signed out { userId }` only when a session was revoked | AC-1, AC-4, AC-6 |
| `test/support/identity-fakes.ts` | unchanged (TEST_FIRST already added `revoke`) | AC-1, AC-5 |
| `../../packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` | AC-1, AC-4 |

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/api lint`: exit 0.
- `pnpm --filter @archipelago/api typecheck`: exit 0.
- `pnpm --filter @archipelago/api test`: exit 0, 33 files, 411 tests passed.
- `pnpm --filter @archipelago/api test:int`: exit 0, 14 files, 100 tests passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 8 files, 145 tests passed (incl. `auth-sign-out`, `openapi`).
- `pnpm --filter @archipelago/api build`: exit 0.
- `openapi:generate` ran earlier; `packages/api-client` updated, drift e2e passes.

## Notes for review

- Residual race (spec-review F1): a refresh that wins the race leaves the rotated row live; US-01-05-web must not sign out concurrently with its own refresh.
- `sessionGeneration` is never written by sign-out (ADR-010).
