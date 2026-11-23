---
artifact_type: implementation
story: US-01-16-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-23T20:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/stories/epic-01/US-01-16-api/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f595312fc8e5 }
---

# US-01-16-api — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `apps/api/src/modules/identity/domain/google-claims.ts` | `verifiedSubject`, `creatableEmail` (stubs replaced) | AC-3 |
| `apps/api/src/modules/identity/domain/google-full-name.ts` | `googleFullName` (stub replaced) | AC-2 |
| `apps/api/src/modules/identity/domain/throttle-policy.ts` | `GOOGLE_SIGN_IN_POLICY_NAME` | AC-5 |
| `apps/api/src/modules/identity/application/google-sign-in.ts` | `GoogleSignIn` (`begin`, `signInKnown`, `create`, `issueCredentials`, `abandon`) | AC-1–AC-5 |
| `apps/api/src/modules/identity/application/account-repository.ts` | `NewUser.emailVerifiedAt` now required (tests.md N2) | AC-2 |
| `apps/api/src/modules/identity/application/account-registration.ts` | `create` passes `emailVerifiedAt: null` (plan #6) | AC-2 |
| `apps/api/src/modules/identity/infrastructure/google-oidc-identity-provider.ts` | token exchange (`fetch`, 2 s timeout), `jwtVerify` (RS256, both issuers, `aud`, `exp` without tolerance), `azp`, `createGoogleJwks()` | AC-3, AC-6 |
| `apps/api/src/modules/identity/infrastructure/prisma-external-identity-repository.ts` | lookup by `(provider, subject)`; `(provider, subject)` violation to `account_exists` | AC-1, AC-4 |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.ts` | `advanceSessionGenerationOf` (one `UPDATE … RETURNING`) | AC-1 |
| `apps/api/src/modules/identity/infrastructure/identity-config.ts` | `google`, `googleSignInThrottle`; `GOOGLE_REDIRECT_URI` validated, raw string kept | AC-7 |
| `apps/api/src/modules/identity/identity.module.ts` | env names, `ExternalIdentityRepository`, `GoogleIdentityProvider`, `GoogleSignIn`; exports `GoogleSignIn` | AC-1–AC-7 |
| `apps/api/src/workflows/registration/continue-with-google.ts` | `ContinueWithGoogle` (stub replaced) | AC-1, AC-2, AC-5 |
| `apps/api/src/workflows/registration/google-sign-in.request.dto.ts` | field rules per the spec | AC-7 |
| `apps/api/src/workflows/registration/google-sign-in.response.dto.ts` | new | AC-1, AC-2 |
| `apps/api/src/workflows/registration/google-sign-in.controller.ts` | new; `POST /auth/google/sign-in`, `401` / `429` mapping, four constant log lines | AC-3, AC-5, AC-6 |
| `apps/api/src/workflows/registration/registration.module.ts` | controller and `ContinueWithGoogle` factory | all |
| `apps/api/prisma/schema.prisma` | `IdentityProvider`, `ExternalIdentity`, `User.externalIdentities`, `User` comment | AC-2, AC-4, AC-6 |
| `apps/api/prisma/migrations/20261123201826_add_identity_external_identities/migration.sql` | generated; additive (enum, table, 2 unique indexes, FK `RESTRICT`) | AC-2, AC-4 |
| `apps/api/.env.example`, `apps/api/README.md` | Google placeholders, `GOOGLE_SIGN_IN_*` defaults, existing-.env note | AC-7 |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated with `openapi:generate` | — |

Unchanged by design: all test files and test support (hashes of the 25 files in `tests.md` re-verified OK), root `README.md`.

## Deviations from the plan

None. Notes: the migration timestamp is `20261123201826`; `ExternalIdentityRepository` and `GoogleIdentityProvider` stay abstract-class ports as planned; the Prisma adapter's conflict helper is a second private copy as the plan decided.

## Green run

Environment: local Postgres + Mailpit (`pnpm db:up`), `archipelago_test` migrated by `globalSetup`. The dev database got the migration through `prisma migrate dev` (additive; no reset or drop). Int and e2e were run one after the other.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/api test` | 0 | 66 files, 1184 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 27 files, 265 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 18 files, 303 passed (incl. `openapi.e2e-spec.ts` after regeneration) |
| `pnpm --filter @archipelago/api lint` | 0 | oxlint clean |
| `pnpm --filter @archipelago/api typecheck` | 0 | clean |
| `pnpm --filter @archipelago/api build` | 0 | `nest build` |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | api-client regenerated |
| `pnpm --filter @archipelago/api-client typecheck` / `build` | 0 / 0 | clean |
| `prettier --check src test vitest.config*.ts` (api) | 0 | clean |
| `grep` of new files for `console.`, `error.message`, `.body` | — | no hits |

Not run: `pnpm lint/test/build` for packages other than `api` and `api-client` (not changed).

## Notes for review

- **Migration (AGENTS.md §7):** additive only; SQL matches the plan (`identity_provider` enum, `external_identities`, `external_identities_provider_subject_key`, `external_identities_user_id_provider_key`, FK `ON DELETE RESTRICT ON UPDATE CASCADE`). The `app` schema comes from the connection's `search_path`, as in earlier migrations.
- **Adapter error handling:** every `catch` in `google-oidc-identity-provider.ts` drops the original error and throws only `GoogleSignInFailedError(reason)`; no Google or `jose` text can reach a log (AC-6).
- **Success is not counted (AC-5):** `GoogleSignIn.startSession` calls only `clearAfterSuccess(reservation, tx)`; no counter delete or reset.
- **Session generation:** `issueCredentials` uses the account's own generation (not the hard-coded 0 of registration); the e2e protected-route check covers it.
- **N2 (tests.md):** `NewUser.emailVerifiedAt` is required and `AccountRegistration.create` passes `null`.
- **Local `.env`:** a developer's existing `apps/api/.env` needs the three `GOOGLE_*` values to boot the dev server (README note added); tests use the vitest defaults.
