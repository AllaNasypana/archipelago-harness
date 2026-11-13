---
artifact_type: implementation_report
story: US-01-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-13T17:10:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 9 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 0fd0c70ac820 }
---

# US-01-01-api — Implementation

Plan row numbers in brackets. Test files in `tests.md` are untouched (30 SHA-256 values re-checked, all equal).

## Changes

| File                                                                                                                                                     | Change                                                                                                                                                                   | AC                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| `pnpm-workspace.yaml`, `apps/api/package.json`, `pnpm-lock.yaml` [1, 2]                                                                                  | `argon2` in `onlyBuiltDependencies`; exact `argon2` 0.45.2 and `jose` 6.2.17; script `openapi:generate`                                                                  | AC-1, AC-8               |
| `apps/api/src/common/error-description.ts` (+ spec) [6]                                                                                                  | `git mv` from `infrastructure/outbox/`; outbox imports updated                                                                                                           | AC-5                     |
| `apps/api/src/common/api-error.ts` [7]                                                                                                                   | `ApiError`, Swagger `ApiErrorBody` (schema `ApiError`), `ApiErrorException` (constructor no longer throws)                                                               | AC-2, 6, 8               |
| `apps/api/src/common/api-exception.filter.ts` [8]                                                                                                        | Global filter: `ApiErrorException` as is; 4xx by status to the code table; else `500 internal_error`, logged once via `describeError`                                    | AC-5, 6                  |
| `apps/api/src/common/validation-pipe.ts` [9]                                                                                                             | `createValidationPipe()` with every option explicit; non-object body (F13) refused before class-validator; snake_case codes, dot paths                                   | AC-6                     |
| `apps/api/src/configure-app.ts`, `main.ts` [36, 39]                                                                                                      | Prefix `api/v1`, pipe, filter; `main.ts` calls it                                                                                                                        | AC-6                     |
| `apps/api/src/openapi.ts`, `generate-openapi.ts` [37, 38]                                                                                                | Document builder (no UI); script writes sorted pretty JSON to `packages/api-client/openapi.json` using `preview: true`                                                   | F15                      |
| `identity/domain/{email,session-lifetime}.ts` [10, 12]                                                                                                   | `normalizeEmail`, `newSessionTimes` (`errors.ts` kept from TEST_FIRST)                                                                                                   | AC-1                     |
| `identity/application/{sign-in,authenticate-access-token}.ts` [18, 19]                                                                                   | Use cases, flow as in plan "SignIn"; F11 `null` generation throws inside the transaction                                                                                 | AC-1, 2, 3, 5, 7, 8, F11 |
| `identity/infrastructure/{identity-config,argon2-password-hasher,jose-access-token-issuer,crypto-refresh-token-generator}.ts` [20-23]                    | Adapters per plan                                                                                                                                                        | AC-1, 2, 8               |
| `identity/infrastructure/{prisma-account-repository,prisma-session-repository}.ts` [24, 25]                                                              | Conditional raw `UPDATE ... WHERE id AND password_hash = verified RETURNING`; session repository via Prisma API                                                          | AC-1, 3, 7, 8, F11       |
| `apps/api/prisma/schema.prisma`, migration `20261113170141_add_identity_users_auth_sessions` [26-28]                                                     | `User`, `AuthSession`; additive; client regenerated                                                                                                                      | AC-1, 3                  |
| `identity/presentation/{sign-in.request.dto,max-utf16-length,sign-in.response.dto,auth.controller,session.guard,current-principal.decorator}.ts` [29-33] | DTOs, controller (`operationId: signIn`), guard, decorator                                                                                                               | AC-1, 2, 5, 6, 8         |
| `identity/contracts/index.ts`, `identity/identity.module.ts` [34, 35]                                                                                    | Contract type is re-exported from the use case; module wires ports, config (via `ConfigService`) and exports `SessionGuard`, `AuthenticateAccessToken`                   | AC-8                     |
| `apps/api/src/app.module.ts`; deleted `app.controller.ts`, `app.service.ts`, `app.controller.spec.ts`, `test/app.e2e-spec.ts` [40, 41]                   | `IdentityModule` added; template controller removed                                                                                                                      | AC-1                     |
| `apps/api/.env.example` [42]                                                                                                                             | Placeholders for the five new variables                                                                                                                                  | AC-1                     |
| `packages/api-client/{package.json,openapi-ts.config.ts,openapi.json,src/generated/**,src/index.ts}`, `.prettierignore` [47-49]                          | `@hey-api/openapi-ts` 0.99.0 (types only); `importFileExtension: '.js'` via config file; index re-exports generated types plus aliases `SignInRequest`, `SignInResponse` | F15                      |

## Deviations from the plan

- **Length constraint (TEST_FIRST note 1):** a small `MaxUtf16Length` decorator (`presentation/max-utf16-length.ts`) replaces `@MaxLength`, counts `string.length` and reports the code `max_length`. Reason: `@MaxLength` counts code points and accepts the 513 x key-emoji vector.
- **Generator invocation (row 47):** options live in `packages/api-client/openapi-ts.config.ts` and the script is `openapi-ts`; the CLI flags alone cannot set `importFileExtension`.
- **`operationId` (row 31):** `@ApiOperation({ operationId: 'signIn' })` added, so generated names are `SignInData`/`SignInResponses`, not `AuthControllerSignInWithPasswordData`.
- **`AuthenticatedPrincipal` (row 34):** declared in `application/authenticate-access-token.ts` and re-exported by `contracts/` (one definition).
- **Alias note (row 49):** the generated operation response union is also called `SignInResponse`; the explicit `SignInResponse` alias (the DTO) shadows it in the package index. Rename the operation if the web story prefers otherwise.
- Preview mode registered the routes, so the fallback of row 38 was not needed.

## Green run

All from the repository root unless stated; `pnpm db:up` was running.

| Command                                                                                 | Exit      | Result                                                                                         |
| --------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/shared build`                                               | 0         | built                                                                                          |
| `pnpm --filter @archipelago/api test`                                                   | 0         | 23 files, 218 passed                                                                           |
| `pnpm --filter @archipelago/api test:int`                                               | 0         | 10 files, 56 passed (incl. F11 lock re-check, AC-7 x20)                                        |
| `pnpm --filter @archipelago/api test:e2e`                                               | 0         | 4 files, 43 passed (incl. OpenAPI drift check)                                                 |
| `pnpm --filter @archipelago/api lint` / `typecheck` / `build`                           | 0 / 0 / 0 | 0 warnings, 0 errors                                                                           |
| `pnpm --filter @archipelago/api-client typecheck` / `build`                             | 0 / 0     |                                                                                                |
| `pnpm lint`, `pnpm test` (turbo, all packages)                                          | 0         | 4 of 4 tasks each; web 257 passed                                                              |
| Regeneration diff (plan Check 4)                                                        | 0         | `diff -r` of `openapi.json` and `src/generated` before/after `openapi:generate`: no difference |
| `prisma migrate status`                                                                 | 0         | database schema up to date                                                                     |
| `git grep forwardRef apps/api/src`; identity deep imports in `protected-test.module.ts` | no match  |                                                                                                |
| `prettier --check` on changed source dirs                                               | 0         | clean                                                                                          |

Not run: root `pnpm typecheck` and `pnpm build` across all packages (api, api-client and shared were run individually); `shared` has no `lint` script.

## Notes for review

- F11: `PrismaAccountRepository.advanceSessionGeneration` is the single conditional `UPDATE`; `SignIn` throws `InvalidCredentialsError` inside the transaction when it returns `null`.
- `JWT_ACCESS_SECRET` is now required at startup; `apps/api/.env` of a developer needs it (tests use a fallback value in the vitest configs).
- `needsRehash` of `argon2` compares parameters only; it does not check the algorithm of a foreign PHC string.
- Files staged by `git mv` / `git rm` only (no commit).
- Promote items listed in plan "Impact" remain for HUMAN_ACCEPTANCE.
