---
artifact_type: review
story: US-01-01-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T17:08:16Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 0fd0c70ac820 }
---

# US-01-01-api — Review

## Verdict

PASS — every check passes and each of AC-1…AC-8 has a passing test. All 30 test-file hashes match
`tests.md`. No blocking finding in correctness, boundaries, security, contract or readability.

Staleness: every input's version matches. The spec's pinned project documents (epic, BRD, PRD,
ADR-001…010) still resolve to their recorded commits, and `decisions.md` is still `version: 9`.
Diff base `ba72148` plus untracked files. `docs/adr/*` shows in that diff only through the human's
commit `d62ca60`, so it is not story scope.

## Checks

Run from the repository root on 2026-11-13. `pnpm db:up` was running. Exit codes were captured
without pipes.

| Command                                                                         | Exit | Result                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                    | 0    | postgres and mailpit healthy                                                                                                                                              |
| `pnpm --filter @archipelago/api prisma:generate`                                | 0    | Prisma Client 7.10.1 generated                                                                                                                                            |
| `pnpm turbo run lint typecheck test build`                                      | 0    | 12/12 tasks. api: 23 files, 218 tests passed, lint 0 warnings / 0 errors. web: 26 files, 257 passed. The build of every package succeeded.                                   |
| `pnpm --filter @archipelago/api test:int`                                       | 0    | 10 files, 56 passed                                                                                                                                                       |
| `pnpm --filter @archipelago/api test:e2e`                                       | 0    | 4 files, 43 passed (incl. the OpenAPI drift deep-equal)                                                                                                                   |
| SHA-256 of the 30 files in `tests.md` (`shasum -a 256 -c`)                      | 0    | 30 / 30 `OK`                                                                                                                                                              |
| Plan Check 4: copy `openapi.json` and `src/generated`, then `pnpm --filter @archipelago/api openapi:generate`, then `diff -r` | 0    | Regeneration succeeded with no difference                                                                                                                                 |
| Plan Check 5: `pnpm --filter @archipelago/api-client typecheck`                 | 0    | clean                                                                                                                                                                     |
| Plan Check 6: `pnpm --filter @archipelago/api exec prisma migrate status`       | 0    | 2 migrations found; the database schema is up to date                                                                                                                    |
| Plan Check 7: `git grep` for identity layer deep imports in `protected-test.module.ts`, and for `forwardRef` in `apps/api/src` | 1    | No match in either (the expected result)                                                                                                                                  |

## AC coverage

| AC                                       | Test                                                                                                                                                                                                                         | Passing |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 sign-in issues tokens + session     | `test/auth-sign-in.e2e-spec.ts` (padded upper-case email → 200, exact keys, ISO expiries +900 s / +30 d, row with generation 1, token accepted on `/test/protected`); `sign-in.spec.ts`; `email.spec.ts`; `session-lifetime.spec.ts`; `jose-access-token-issuer.spec.ts`; `crypto-refresh-token-generator.spec.ts`; `identity-config.spec.ts`; `prisma-*-repository.int-spec.ts` | yes     |
| AC-2 one invalid-credentials outcome     | `auth-sign-in.e2e-spec.ts`: an unknown email, a wrong password and a `null` hash each give an identical `401` body and text, with `verify` called once each; no row and no generation change. `sign-in.spec.ts`: the dummy hash is the verify argument and no write port is called. `argon2-password-hasher.int-spec.ts`: the dummy hash matches nothing. | yes     |
| AC-3 new sign-in kills earlier sessions  | `auth-sign-in.e2e-spec.ts`: S1 gets `401 session_invalid` and S2 gets `200`. S1 is revoked with a lower generation. Also covered by `sign-in.int-spec.ts`, `prisma-session-repository.int-spec.ts` and `authenticate-access-token.spec.ts`. | yes     |
| AC-4 Unverified signs in                 | `auth-sign-in.e2e-spec.ts` ("signs an Unverified account in exactly like a verified one")                                                                                                                                   | yes     |
| AC-5 no strength rule, nothing in logs   | `auth-sign-in.e2e-spec.ts`: `x` and `'   '` sign in, `' x'` gets 401. The log capture covers the AC-1, AC-2, AC-6 and AC-8 requests plus `/test/boom` and checks the forbidden values. `api-exception.filter.spec.ts` and `validation-pipe.spec.ts` check that no value is echoed. | yes     |
| AC-6 validation errors                   | `test/auth-sign-in-validation.e2e-spec.ts` (11 bodies, invalid JSON, F13 non-object bodies, 404/413/415, verify never called); `sign-in.request.dto.spec.ts` iterating the shared vectors; `validation-pipe.spec.ts`         | yes     |
| AC-7 concurrent sign-ins                 | `sign-in.int-spec.ts` runs the concurrent pair 20 times: generation +2, one open row, exactly one token accepted                                                                                                                         | yes     |
| AC-8 guard failures                      | `test/session-guard.e2e-spec.ts` (no header, Basic, garbage, other secret, `alg: none`, HS512, expiry at +900 s vs +899 s, revoked, bumped generation; the handler is never reached); `session.guard.spec.ts`; `jose-access-token-issuer.spec.ts` | yes     |
| F11 (plan, gate comment)                 | `prisma-account-repository.int-spec.ts` (lock re-check), `sign-in.int-spec.ts` [F11]/[F11b], `sign-in.spec.ts`                                                                                                           | yes     |

## Findings

All findings are non-blocking.

| #   | Severity     | Part        | File:line                                                                                                                                          | Finding                                                                                                                                                                                                                                                       | Fix                                                                                                                          |
| --- | ------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Readability | `apps/api/src/modules/identity/application/{password-hasher,account-repository,session-repository,access-token-issuer,refresh-token-generator}.ts` (port comment); `domain/errors.ts:1` | Workflow-stage comments are left in production code: "Declaration only (US-01-01-api TEST_FIRST)" and "IMPLEMENTATION may keep them as they are". They no longer describe the code (AGENTS.md §5, comments aligned with behavior). | Keep "Port." (and "(ADR-009)") and drop the stage text. Drop the `errors.ts` line. Any later story touching identity can do this. |
| 2   | non-blocking | Correctness | `apps/api/src/common/validation-pipe.ts:30`                                                                                                        | `ApiValidationPipe` refuses any non-object value whenever `metadata.type === 'body'`. That includes a future `@Body('field') x: string`, which would get a spurious `400`. There is no such user today.                                                       | Also require `metadata.data === undefined` (the whole body) before the F13 check.                                             |
| 3   | non-blocking | Security    | `apps/api/src/modules/identity/presentation/session.guard.ts:29`                                                                                   | Every failure of `AuthenticateAccessToken` becomes `401 session_invalid`, a database outage included, and nothing is logged. This follows spec "Guard flow" step 4 and plan row 32, so it is not a defect. The effect is that an infrastructure fault looks like a dead session to the BFF. | No change in this story. See "For the human".                                                                              |
| 4   | non-blocking | Contract    | `packages/api-client/src/index.ts:4-7`                                                                                                             | The explicit alias `SignInResponse` (the DTO) shadows the generated operation union `SignInResponse` from `export type *`. Typecheck passes and implementation.md notes it, but two meanings share one name.                                                  | US-01-01-web picks the names it consumes. Otherwise rename the alias (for example `SignInResult`) or the operation.        |
| 5   | non-blocking | Readability | `apps/api/src/modules/identity/presentation/current-principal.decorator.ts:9`                                                                      | Without the guard, `principal as AuthenticatedPrincipal` returns `undefined` typed as a principal. The JSDoc states the precondition.                                                                                                                        | Acceptable now. Revisit if a route ever uses the decorator without `SessionGuard`.                                           |

Boundaries were checked with no finding:
- `domain/` imports nothing framework-related.
- `application/` sees only ports and `common/` (`UnitOfWork`, `Clock`).
- Prisma appears only in `identity/infrastructure` through `prismaClientOf`.
- The DTOs have no Prisma types.
- Only the `app` schema is used (`app.users` in the raw query).
- The sign-in write is one `UnitOfWork.run`.
- There is no outbox event, as the spec requires.
- No `forwardRef`.
- The test-only route imports only `contracts/` from the identity layers.

Security was checked with no finding:
- JWT verification pins `HS256` with a `Clock`-based `exp`.
- The claim shapes are checked before the DB query.
- Only the SHA-256 of the refresh token is stored.
- `validationError: { target: false, value: false }` is set.
- The filter logs only `500`, through `describeError`.
- No new log line on the sign-in or guard path.
- `.env.example` and the vitest configs hold placeholder or test-only values.

## Promote

Apply these at HUMAN_ACCEPTANCE (spec Open point 4, plan "Impact").

- `P1` — `apps/api/docs/api-patterns.md` §4 "Not decided yet". Replace the paragraph with:
  > Decided: ID strategy ([ADR-005](../../../docs/adr/ADR-005-id-strategy.md)), date/time handling
  > ([ADR-006](../../../docs/adr/ADR-006-date-time-handling.md)), logging format
  > ([ADR-007](../../../docs/adr/ADR-007-logging-format.md)), API error format
  > ([ADR-008](../../../docs/adr/ADR-008-api-error-format.md), §7 below). Still without an ADR
  > (AGENTS.md §5): pagination. The first story that needs one is `BLOCKED` until its ADR is
  > accepted; the epic backlog's Open questions name that story.
- `P2` — `apps/api/docs/api-patterns.md`, new §7 "HTTP pipeline and errors" (settled in US-01-01-api).
  Insert:
  > Code: `src/configure-app.ts`, `src/common/{api-error,api-exception.filter,validation-pipe}.ts`.
  >
  > - `configureApp(app)` applies the `/api/v1` prefix, the global `ValidationPipe` and the global
  >   `ApiExceptionFilter`. `main.ts` and every e2e app (`test/support/e2e-app.ts`) call it, so tests
  >   run the production pipeline.
  > - Every non-2xx body is `ApiError = { code, fieldErrors? }`, with no `message`, stack or English
  >   text. A module maps its domain errors to `ApiErrorException(status, code)` in
  >   `presentation/`, and the filter knows no module.
  > - Framework and HTTP-stack 4xx keep their status: `400 validation_failed`,
  >   `404 route_not_found`, `413 payload_too_large`, `415 unsupported_media_type`, any other 4xx
  >   `request_rejected`. Everything else is `500 internal_error`, logged once with `describeError`.
  >   4xx are not logged.
  > - `createValidationPipe()` sets every option explicitly: `whitelist`, `forbidNonWhitelisted`,
  >   `forbidUnknownValues`, `transform`, `enableImplicitConversion: false`,
  >   `stopAtFirstError: false`, `validationError: { target: false, value: false }`. `fieldErrors`
  >   maps a dot-path property to snake_case constraint codes. A body that is not a JSON object is
  >   `400 validation_failed` without `fieldErrors`.
  > - A length bound counts UTF-16 units (`string.length`) with `MaxUtf16Length`.
  >   `class-validator`'s `@MaxLength` counts code points and is not used for bounds mirrored in
  >   Zod.
  > - The OpenAPI document comes from the decorators. `pnpm --filter @archipelago/api openapi:generate`
  >   writes `packages/api-client/openapi.json` and regenerates `src/generated` (types only, never
  >   edited by hand). `test/openapi.e2e-spec.ts` fails on drift. A contract change commits both.
- `P3` — `apps/api/docs/api-patterns.md` §5 "Outbox and email", first bullet. Replace
  "Ports live in `src/common/` (no NestJS or Prisma import); adapters in `src/infrastructure/`." with:
  > Ports live in `src/common/` (no NestJS or Prisma import); adapters in `src/infrastructure/`.
  > `src/common/` also holds the technical HTTP plumbing of §7 (NestJS imports allowed there,
  > never Prisma or a module) and `describeError`.
- `P4` — `apps/api/docs/api-patterns.md`, new §8 "Authentication of protected routes" (settled in
  US-01-01-api). Insert:
  > - A protected controller's module imports `IdentityModule`. The controller uses
  >   `@UseGuards(SessionGuard)` and reads the caller with `@CurrentPrincipal()`
  >   (`{ userId, sessionId }`). Both, and the `AuthenticatedPrincipal` type, come only from
  >   `modules/identity/contracts/`.
  > - Any guard failure is `401 session_invalid`. Authorization of the resource itself is still the
  >   owning module's job.
  > - An HTTP route that exists only for tests lives in `test/support/` and is never registered in
  >   `AppModule`.
- `P5` — `apps/api/docs/api-patterns.md` §1 "Unit of Work and transactions". Append bullets:
  > - Reads outside a write also go through a short `UnitOfWork.run` (`DatabaseModule` exports
  >   only `UnitOfWork`).
  > - Slow work (password hashing) runs outside the transaction. A decision based on data read
  >   before it is re-checked by a conditional write in the transaction, such as
  >   `UPDATE … WHERE <column> = <value read> RETURNING`; 0 rows aborts the use case.
- `P6` — `apps/api/docs/api-patterns.md` §3 "Test levels and files". Append bullet:
  > - Filtered api commands skip turbo's `^build`. Run `pnpm --filter @archipelago/shared build`
  >   first when a test imports `@archipelago/shared/validation-vectors`.

## For the human

- **Look at:**
  - `prisma-account-repository.ts` (the F11 conditional `UPDATE`).
  - `sign-in.ts` (the order: one verify, then the rehash outside the transaction, then advance → revoke → create).
  - `session.guard.ts` and `jose-access-token-issuer.ts`.
  - `api-exception.filter.ts`.
  - The migration `20261113170141_add_identity_users_auth_sessions` (additive, two new tables).
- **Framework error codes (F12):**
  - `route_not_found`, `payload_too_large`, `unsupported_media_type` and `request_rejected` are implemented as the approved spec states.
  - ADR-008 lists only `<resource>_not_found`.
  - Confirm them in an ADR-008 amendment, or accept P2 as their record.
- **ADR-010 wording:** it still says `JWT_ACCESS_TTL`. The code uses `JWT_ACCESS_TTL_SECONDS` (decision D2). Align the ADR text.
- **Risk for US-01-01-web and US-01-04-api (finding 3):** the guard answers `401 session_invalid` during a database outage too. A BFF that clears its session on that code would log users out on a transient fault. Consider distinguishing infrastructure errors (`500`) when US-01-04-api extends the guard.
- **Deployment:** `.env.example`'s placeholder `JWT_ACCESS_SECRET` is ≥ 32 bytes, so it passes the fail-fast check. A copy-paste deploy would start with a public secret. Production secret handling belongs to the deployment review (AGENTS.md §7).
- **F11 carry-over:** US-01-10-api (reset) and Change Password must change `password_hash` in a transaction that also bumps `session_generation`. A concurrent rehash during a parameter upgrade can cause a one-off `401` on the second of two simultaneous sign-ins (plan "Impact").
- **Not checked by this review:** behavior against a real production-sized Argon2 cost on target hardware, and timing equality of the success and failure paths. Only the verify count is asserted.
