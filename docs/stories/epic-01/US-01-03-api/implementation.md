---
artifact_type: implementation_report
story: US-01-03-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-11-19T08:20:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/tests.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 21 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: b468d173de63 }
---

# US-01-03-api — Implementation

Result: PASS. v3 re-runs all checks against `tests.md` v3 (REVIEW F1 cleanup in `auth-register.e2e-spec.ts`); no production code changed. Plan v2 Changes #44 applied; every check is green. No test file was edited (30 SHA-256
hashes of `tests.md` v3 re-verified with `shasum -a 256 -c`: 0 changed).

## Changes

Paths relative to `apps/api/` unless they start with `packages/`.

| File | Change | AC |
| ---- | ------ | -- |
| `src/modules/identity/domain/{full-name,password-policy,time-zone}.ts` | stubs replaced: `hasControlCharacter`, `meetsPasswordPolicy`, `resolveTimeZone` | AC-2, AC-6 |
| `src/modules/identity/domain/email.ts` | `EMAIL_PATTERN`, `isEmailAddress` | AC-2 |
| `src/modules/identity/domain/throttle-policy.ts` | `account?` optional, `REGISTRATION_POLICY_NAME`, `scopesOf` | AC-4 |
| `src/modules/identity/domain/attempt-counter.ts` | `decide` iterates `scopesOf(policy)`, skips absent scope | AC-4 |
| `src/modules/identity/application/attempt-throttle.ts` | `reserve`/`clearAfterSuccess`/`release` handle declared scopes only; `Reservation` is `Partial` | AC-4 |
| `src/modules/identity/application/account-registration.ts` | `begin`, `create`, `issueCredentials`, `abandon` | AC-1, AC-3–AC-6 |
| `src/modules/identity/infrastructure/prisma-account-repository.ts` | `insertUser`; only `P2002` on `email_normalized` (via `meta.driverAdapterError.cause.constraint`) becomes `EmailAlreadyRegisteredError` | AC-1, AC-3 |
| `src/modules/identity/infrastructure/identity-config.ts` | `throttleWaits` extracted, `registrationThrottle` (client only); `signInThrottle` typed with required `account` | AC-4 |
| `src/modules/identity/presentation/account-field.validators.ts` | `NoControlCharacters`, `IsEmailAddress`, `MeetsPasswordPolicy`, `MatchesPassword` | AC-2 |
| `src/modules/identity/contracts/index.ts` | exports the four validators | AC-2 |
| `src/modules/identity/identity.module.ts` | `REGISTRATION_*` env keys, `AccountRegistration` provider and export | all |
| `src/common/utf16-length.ts` | `MaxUtf16Length` moved, `MinUtf16Length` added (shared `utf16Length` helper) | AC-2 |
| `src/modules/identity/presentation/max-utf16-length.ts` | deleted (moved) | — |
| `src/modules/identity/presentation/{sign-in,refresh-session}.request.dto.ts` | import path only | — |
| `src/modules/workspaces/application/personal-workspaces.ts` | `createPersonal` delegates to the port | AC-1 |
| `src/modules/workspaces/infrastructure/prisma-workspace-repository.ts` | workspace `PERSONAL` + `OWNER` membership on the same `tx` | AC-1, AC-5 |
| `src/modules/workspaces/workspaces.module.ts` | new module, exports `PersonalWorkspaces` | AC-1 |
| `src/workflows/registration/register-account.ts` | workflow: `begin` → one `UnitOfWork.run` (create, workspace, outbox) → `issueCredentials`; `abandon` on any non-409 error before commit | AC-1, AC-3–AC-5 |
| `src/workflows/registration/register.request.dto.ts`, `register.response.dto.ts` | DTOs per spec table | AC-1, AC-2, AC-6 |
| `src/workflows/registration/registration.controller.ts` | `POST /auth/register`, 409/429 mapping, `user registered` / `registration throttled` logs | AC-1, AC-3–AC-5 |
| `src/workflows/registration/registration.module.ts` | real wiring (stub removed) | all |
| `src/app.module.ts` | imports `RegistrationModule` | all |
| `.env.example` | four `REGISTRATION_*` keys | AC-4 |
| `prisma/schema.prisma`, `prisma/migrations/20261118211533_add_registration_workspaces/migration.sql` | `users.time_zone` (nullable, backfill `UTC`, `SET NOT NULL`), `terms_accepted_at`, `Workspace`, `Membership`, enums; applied to the dev DB with `migrate dev` (additive) | AC-1, AC-6 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` | AC-1 |
| `src/modules/identity/infrastructure/jose-access-token-issuer.ts` | `verify` refuses only `gen < 0` (plan #44); `gen 0` is the registration session's legal claim, revocation still by the guard's `gen` comparison | AC-1 |

## Deviations from the plan

- `IdentityConfig.signInThrottle` is typed `ThrottlePolicy & { account }` (not plain `ThrottlePolicy`): the hashed `identity-config.spec.ts` reads `config.signInThrottle.account.freeFailures`. Behavior unchanged.
- Migration has no `-- end users` marker (TEST_FIRST proved the whole file runs in `pg_temp`).
- Prisma P2002 detection used the planned `meta.driverAdapterError.cause.constraint` shape; the `ON CONFLICT` fallback was not needed.

## Green run

All run in `apps/api` (PostgreSQL + Mailpit up).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm typecheck` | 0 | clean |
| `pnpm lint` | 0 | clean |
| `pnpm build` | 0 | clean |
| `pnpm test` | 0 | 643 passed (41 files) |
| `pnpm test:int` | 0 | 118 passed (16 files) |
| `pnpm test:e2e` | 0 | 179 passed (11 files) |

## Notes for review

- Throttle refactor touches shared sign-in code: `attempt-throttle.spec.ts`, `attempt-counter.spec.ts`,
  `sign-in*.spec.ts`, `sign-in-throttle.int-spec.ts` and `auth-sign-in-throttle.e2e-spec.ts` pass unchanged.
- `RegisterAccount` calls `abandon` for every error before commit except `EmailAlreadyRegisteredError`
  (counted failure); `ThrottledError` is raised by `begin` before the try block.
- Migration is additive; its single `UPDATE` backfills `UTC` on existing `users` rows. Applied to the
  local dev DB (`archipelago`, 1 existing row); `archipelago_test` is migrated by `globalSetup`.
- `prettier --write "src/**/*.ts"` was run over the package; no hashed test file changed.
- Review F2 (email regex written in `register.request.dto.ts` and `EMAIL_PATTERN`) was not changed: deriving the OpenAPI `pattern` from `EMAIL_PATTERN.source` would emit `\/` and change `openapi.json`/the generated client, which is outside this stage's scope. Left as is.
- Outbox events `identity.user_registered` have no handler until US-01-06-api (plan Impact).
