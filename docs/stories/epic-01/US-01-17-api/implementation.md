---
artifact_type: implementation
story: US-01-17-api
layer: api
version: 1
status: APPROVED
produced_by: nest-implementor
---

# US-01-17-api — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `modules/identity/application/google-sign-in.ts` | `link` implemented (lock, identity insert, `applyGoogleLink`, `invalidateUnused`, `revokeOpen`, session); doc updated | AC-1, AC-2, AC-4 |
| `modules/identity/infrastructure/prisma-account-repository.ts` | `lockLinkTarget` (`FOR UPDATE`), `applyGoogleLink` (one `UPDATE … RETURNING`) replace the stubs | AC-1, AC-2 |
| `modules/identity/infrastructure/prisma-email-verification-repository.ts` | `invalidateUnused` implemented; `issue` reuses it | AC-1 |
| `modules/identity/infrastructure/prisma-external-identity-repository.ts` | generic `violatesUniqueIndex`; `(user_id, provider)` violation maps to `already_linked` | AC-4, AC-5 |
| `modules/identity/application/external-identity-repository.ts` | `insert` doc names both reasons | AC-4 |
| `workflows/registration/continue-with-google.ts` | `link` branch between `signInKnown` and `create`; no workspace or outbox on it | AC-1, AC-3 |

Plan #1–#3 and #10 were already final from TEST_FIRST. No migration, DTO, OpenAPI or api-client change.

## Deviations from the plan

None.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api lint` | 0 | clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api test` | 0 | 66 files, 1200 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 27 files, 290 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 19 files, 310 passed (includes openapi) |

Test file SHA-256 values match `tests.md` for all ten files.

## Notes for review

- `link` calls `creatableEmail`, so an unverified or unusable Google email refuses before any lookup.
- AC-5 relies on the row lock plus both unique indexes; the race tests do not assert the log reason.
