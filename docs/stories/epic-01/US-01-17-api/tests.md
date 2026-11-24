---
artifact_type: test_report
story: US-01-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-24T08:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: a6b033101dbc }
---

# US-01-17-api — Tests (TEST_FIRST)

Plan rows #11–#20 are written. The N1/N2 rewrites (#15c, #16) follow the approved plan. No shared
validation vectors (ADR-004): no web form mirrors a rule here.

## Tests

| AC   | Test file                                                                                       | Test name (short)                                                                                                                               | Level |
| ---- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| AC-1 | `apps/api/src/modules/identity/application/google-sign-in.spec.ts`                              | `link`: null for no account (normalized lookup only); call order; identity fields, one tx and now; session generation; throttle                 | unit  |
| AC-2 | same                                                                                            | `removePassword` true for `emailVerifiedAt` null, false for a Date                                                                              | unit  |
| AC-4 | same                                                                                            | `email_unverified` / `email_unusable` before any lookup; `already_linked` passes through, nothing written after the insert                      | unit  |
| AC-1 | `apps/api/src/workflows/registration/continue-with-google.spec.ts`                              | link branch: log without `create` / `createPersonal` / `enqueue`; null falls through; same pending, now and tx; `link` failure abandons         | unit  |
| AC-4 | same                                                                                            | `already_linked` keeps the reservation (no abandon)                                                                                             | unit  |
| AC-1 | `apps/api/src/workflows/registration/continue-with-google.int-spec.ts`                          | links a Verified account (rows, tokens, sessions, counts); counter not raised                                                                   | int   |
| AC-1 | same (`link all-or-nothing`)                                                                    | rolls back when `applyGoogleLink`, `invalidateUnused`, `revokeOpen`, `sessions.create` fails (real adapters)                                    | int   |
| AC-2 | same                                                                                            | Unverified: password removed, email verified at START; Verified keeps the hash                                                                  | int   |
| AC-3 | same                                                                                            | a linked sub ignores another account's email and `email_verified: false` (it.each)                                                              | int   |
| AC-4 | same                                                                                            | `email_unverified` for a matching account; `already_linked` for another sub; target untouched, failure count 1                                  | int   |
| AC-5 | same                                                                                            | same sub twice; two different subs: one identity, no non-refusal error, no new account; rewritten US-01-16 race test (reason dropped)           | int   |
| AC-1 | `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts`            | `lockLinkTarget` (found, Unverified, unknown, holds the row); `applyGoogleLink` (verified date, generation, hash, untouched fields, unknown id) | int   |
| AC-2 | same                                                                                            | `removePassword` true / false                                                                                                                   | int   |
| AC-1 | `apps/api/src/modules/identity/infrastructure/prisma-email-verification-repository.int-spec.ts` | `invalidateUnused`: only unused rows, other users untouched, no-op                                                                              | int   |
| AC-4 | `apps/api/src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts`  | rewritten (#16, N1): second GOOGLE identity for one user is `already_linked`, one row                                                           | int   |
| AC-4 | `apps/api/test/auth-google-sign-in.e2e-spec.ts`                                                 | rewritten refusals (#19): `email_verified` false + matching account; matching account linked to another sub; byte-identical 401                 | e2e   |
| AC-1 | `apps/api/test/auth-google-link.e2e-spec.ts`                                                    | Verified account: 200, `isNewAccount` false, token passes the protected route, one open session of the existing user                            | e2e   |
| AC-2 | same                                                                                            | Unverified: old access and refresh tokens `session_invalid`, password sign-in `invalid_credentials`; Verified keeps password sign-in            | e2e   |
| AC-6 | same                                                                                            | Google-created account and account linked from Unverified: same 401 as a wrong password, account counter 1                                      | e2e   |
| AC-7 | same                                                                                            | reset request 204 + event, `IssuePasswordResetEmail` `sent`, Mailpit link, confirm 204, link row unchanged, password and Google sign-in         | e2e   |

## Stubs

Smallest production changes so tests compile and run (IMPLEMENTATION fills or removes them):

| File                                                                                   | Stub                                                                                                                                              |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/modules/identity/domain/errors.ts`                                       | `'already_linked'` added to `GoogleSignInFailureReason` (type only; final per plan #1).                                                           |
| `apps/api/src/modules/identity/application/account-repository.ts`                      | `LinkTarget`, `ApplyGoogleLink`, abstract `lockLinkTarget`, `applyGoogleLink` (final per plan #2).                                                |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.ts`            | `lockLinkTarget`, `applyGoogleLink` reject with `not implemented`.                                                                                |
| `apps/api/src/modules/identity/application/email-verification-repository.ts`           | abstract `invalidateUnused` (final per plan #3).                                                                                                  |
| `apps/api/src/modules/identity/infrastructure/prisma-email-verification-repository.ts` | `invalidateUnused` rejects with `not implemented`; `issue` unchanged (plan #7 refactor is left to IMPLEMENTATION).                                |
| `apps/api/src/modules/identity/application/google-sign-in.ts`                          | constructor gains `verifications` after `sessions` (final per plan #5); `link` rejects with `not implemented`. The workflow does not call it yet. |
| `apps/api/src/modules/identity/identity.module.ts`                                     | `GoogleSignIn` factory passes `EmailVerificationRepository` (final per plan #10).                                                                 |

Test support written in this stage (plan #11, #12): `apps/api/test/support/identity-fakes.ts`,
`apps/api/test/support/registration-test-module.ts`. Not changed: the `issue` fake, `external-identity-repository.ts` doc.

## Red run

Environment: local PostgreSQL and Mailpit running, no DB reset.

| Command                                             | Exit  | Result                                                                                                                                                                        |
| --------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/api test`               | 1     | 17 failed, 1183 passed. All failures are `GoogleSignIn.link` (`not implemented`, so every `link` unit test) and `ContinueWithGoogle` link-branch tests (`link` never called). |
| `pnpm --filter @archipelago/api test:int`           | 1     | 25 failed, 265 passed (see below).                                                                                                                                            |
| `pnpm --filter @archipelago/api test:e2e`           | 1     | 4 failed, 306 passed (see below).                                                                                                                                             |
| `pnpm --filter @archipelago/api typecheck` / `lint` | 0 / 0 | clean; prettier check clean on all changed files.                                                                                                                             |

Failing for the right reason (behavior missing):

- `google-sign-in.spec.ts` `GoogleSignIn.link` (9 cases): the stub rejects with `not implemented`.
- `continue-with-google.spec.ts`: create-path log lacks `link`; `link` is never called, so the link-branch, same-args, fall-through, `already_linked` and `link`-failure-abandon tests fail.
- `continue-with-google.int-spec.ts` (14): an existing account's email still ends in `account_exists` (`GoogleSignInFailedError`) instead of a link, the AC-5 races yield no fulfilled call, and the `LINK_FAILING_STEPS` errors never occur (the old refusal is thrown instead of the injected `failure`).
- `prisma-account-repository.int-spec.ts` `Google link` (8): `lockLinkTarget` / `applyGoogleLink` are the stubs.
- `prisma-email-verification-repository.int-spec.ts` `invalidateUnused` (3): the stub.
- `prisma-external-identity-repository.int-spec.ts` (1): the violation is still rethrown as `P2002`, not `already_linked`.
- `auth-google-link.e2e-spec.ts` (4): AC-1 and AC-2 flows get `401` (the old refusal) where `200` is expected, including the Unverified-link AC-6 case.

## Green on entry

Not a re-entry. These pass now, each with a reason:

| Test                                                                                              | Reason                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `continue-with-google.int-spec.ts`: refuses `email_verified: false` for a matching account (AC-4) | The existing `create` path already runs `creatableEmail` and refuses with `email_unverified`; guards that the link never runs for an unverified claim.             |
| `continue-with-google.int-spec.ts`: rewritten US-01-16 race test (AC-5, #15b)                     | The assertion that depended on the reason was dropped (F1), so it now passes by design.                                                                            |
| `auth-google-sign-in.e2e-spec.ts`: two rewritten refusals (AC-4)                                  | Both are `401` with the generic body today (`account_exists`); the spec keeps the response byte-identical. They guard against a wrong status when linking arrives. |
| `auth-google-link.e2e-spec.ts` AC-6 (Google-created account) and AC-7                             | Plan: AC-6/7 need no production code, tests only (GOOG-AC-11/12); the existing password sign-in and reset flow already satisfy them.                               |

## Test file hashes

| Test file                                                                                       | SHA-256                                                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/modules/identity/application/google-sign-in.spec.ts`                              | `091218cf84d7c6f4672d350c2fa2f7d38105936d27c9287658820d916db0dabf` |
| `apps/api/src/workflows/registration/continue-with-google.spec.ts`                              | `1af34f7ad0114270d45ff0414e73eec8bd65a01ba5528498f30a33cb5dc36767` |
| `apps/api/src/workflows/registration/continue-with-google.int-spec.ts`                          | `c8bd15d3c8f6c1fefa6dd072fb49c1c5cd3431c9f3aab374e70cf25b8a2f8f3f` |
| `apps/api/src/modules/identity/infrastructure/prisma-external-identity-repository.int-spec.ts`  | `89371cd1e27eceb65e28e0a7519a0612e877c78006abebea1bef921ec6ea60d3` |
| `apps/api/src/modules/identity/infrastructure/prisma-account-repository.int-spec.ts`            | `cce066255db2c78555dfc332f5fba3263e7d60b71662eb69e7a99bc42c937947` |
| `apps/api/src/modules/identity/infrastructure/prisma-email-verification-repository.int-spec.ts` | `37bdd360fb63b616256540c3cdd2abab69e2714eda46536b20abe4dd3933d225` |
| `apps/api/test/auth-google-sign-in.e2e-spec.ts`                                                 | `211106fc5e00c3a03e86e526d6ff582f7aaf47cebd6a6335f2ad6e9821b0c52c` |
| `apps/api/test/auth-google-link.e2e-spec.ts`                                                    | `bafe86400cac58c05b25ae35e8604cb35243d77842b3b8a4bc666f3cf777bb45` |
| `apps/api/test/support/identity-fakes.ts`                                                       | `9e9aa4904c465e4adf2a274c9123afc19dfa4a5a1d69afd689fe98eebd0a9248` |
| `apps/api/test/support/registration-test-module.ts`                                             | `da6bababa40ef31ea22c21b16387e08e3a708a54bc7151a5cb2b135b8ac2d1b4` |
