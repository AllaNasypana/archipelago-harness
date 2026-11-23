---
artifact_type: review
story: US-01-16-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T21:00:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/stories/epic-01/US-01-16-api/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f595312fc8e5 }
---

# US-01-16-api — Review

Diff: `git diff bfbd3a4` plus untracked files (code uncommitted). The two docs-only commits on top
of the base (`a3b7f75`, `e7e72ec`, ADR-002) are not part of the code diff. The root `README.md`
change is unrelated and was not reviewed. Paths below are relative to `apps/api/`;
`id/` = `src/modules/identity/`, `wf/` = `src/workflows/registration/`.

## Verdict

PASS — every check passes, spec AC-1..AC-7 are each asserted by passing unit, integration and e2e
tests, all 25 hashed test files match tests.md v2, and there is no blocking finding.

## Checks

Environment: macOS, Docker (PostgreSQL + Mailpit via `pnpm db:up`), repo root, working tree.
`test:int` and `test:e2e` were run one after the other.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated (needed by web typecheck/build) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings 0 errors; api unit 66 files / 1184 tests passed; web 148 files / 2160 tests passed; builds OK (web build warnings pre-existing, web untouched) |
| `pnpm --filter @archipelago/api test:int` | 0 | 27 files / 265 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 18 files / 303 tests passed (incl. `test/openapi.e2e-spec.ts`) |
| `pnpm --filter @archipelago/api openapi:generate` + SHA-1 compare of `packages/api-client/openapi.json` and `src/generated/**` (plan Check 3) | 0 | no drift: regeneration reproduces the working tree byte for byte |
| `shasum -a 256 -c` over the 25 files in tests.md "Test file hashes" | 0 | 25/25 OK |
| `grep` new files for `console.`, `.message`, logged body (plan Check 5) | — | no hits |
| Migration SQL hand review (plan Check 4, AGENTS.md §7) | — | see below: additive only |

**Migration `20261123201826_add_identity_external_identities`** (reviewed by hand): `CREATE TYPE
"identity_provider" AS ENUM ('GOOGLE')`; `CREATE TABLE "external_identities"` (`id uuid DEFAULT
uuidv7()`, `user_id uuid NOT NULL`, `provider`, `subject varchar(255)`, `email_at_link text`,
`linked_at timestamptz(3)`); unique indexes `external_identities_provider_subject_key` and
`external_identities_user_id_provider_key`; FK `external_identities_user_id_fkey` → `users(id)`
`ON DELETE RESTRICT ON UPDATE CASCADE`. No `DROP`, `ALTER` of existing columns, or data change; no
token column. Unqualified names resolve to `app` through the connection `search_path`, as in every
earlier migration. Not destructive.

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 known `sub` signs in, generation bump, revoke, email/name unchanged, any `email_verified` | `wf/continue-with-google.int-spec.ts` (AC-1 group); `id/infrastructure/prisma-account-repository.int-spec.ts` (`advanceSessionGenerationOf`); `test/auth-google-sign-in.e2e-spec.ts` (200 shape, new token passes protected route, old token `401 session_invalid`) | yes |
| AC-2 atomic creation, no verification email, `isNewAccount: true` | `id/domain/google-full-name.spec.ts`; `id/application/google-sign-in.spec.ts` (`create`); `wf/continue-with-google.int-spec.ts` (rows, rollback per failing write, counter restored); `id/application/user-registered.handler.int-spec.ts` (skipped); `id/application/account-registration.spec.ts` (`emailVerifiedAt: null`); e2e create | yes |
| AC-3 one generic `401 google_sign_in_failed`, nothing written | `id/infrastructure/google-oidc-identity-provider.spec.ts` (signature, `alg`, both `iss`, `aud`, `azp`, `exp` no tolerance, exchange failures, raw `redirect_uri`); `id/domain/google-claims.spec.ts`; int (existing email other case, unverified, unusable, nonce, missing sub); e2e seven causes byte-identical | yes |
| AC-4 concurrent first calls → one of each row, no 500 | `wf/continue-with-google.int-spec.ts` (`Promise.allSettled`, real DB); `id/infrastructure/prisma-external-identity-repository.int-spec.ts` (taken `(GOOGLE, sub)` → `account_exists`, other violation rethrown) | yes |
| AC-5 `google_sign_in` client throttle; success not counted | `google-sign-in.spec.ts` + `continue-with-google.spec.ts` (outcome table, `abandon` only before commit); int (seeded `failure_count = 3` stays exactly 3 after a success); `test/auth-google-sign-in-throttle.e2e-spec.ts` (11 failures → `429` + `Retry-After`, no Google call; success between failures shifts nothing) | yes |
| AC-6 no Google code/tokens/email/name persisted or logged | adapter spec (result has only claim keys; errors carry no Google/jose text); repo int (`external_identities` columns exactly six); e2e `captureLogs()` (only four constant messages, allowed fields) | yes |
| AC-7 startup config and request body | `id/infrastructure/identity-config.spec.ts`; `wf/google-sign-in.request.dto.spec.ts`; `test/auth-google-sign-in-validation.e2e-spec.ts` (Google never called) | yes |

## Findings

No blocking findings.

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Correctness (product) | `id/infrastructure/google-oidc-identity-provider.ts` `verify` / `exchange` | A Google outage (token endpoint or JWKS unreachable) is `exchange_failed` / `id_token_invalid`, a counted client failure; after 10 such failures a client is throttled for something it did not do. This is what spec AC-3/AC-5 state, so it is not a defect. | Owner to confirm the trade-off; no change in this story. |
| F2 | non-blocking | Readability | `wf/continue-with-google.ts` `let outcome;` | Relies on TypeScript's evolving-`let` inference; the result type is not visible at the declaration. | Optionally declare `let outcome: { account: SignedInAccount; isNewAccount: boolean };` in a later touch. |
| F3 | non-blocking | Readability | `id/identity.module.ts` imports | The three new `application/` imports sit between `account-registration` and `account-repository`, and the two `infrastructure/` imports before `prisma-account-repository`, breaking the file's alphabetical order. Lint does not enforce it. | Reorder when the file is next touched. |
| F4 | non-blocking | Docs (other stage) | `docs/stories/epic-01/US-01-16-api/story.md` AC-4; `clarification.md` Q4/C4 | Still say a success "clears" the throttle; spec v4 AC-5 (owner decision) says a success is not counted and keeps earlier failures. Clarification Q3–Q6 labels still read "open". Known follow-ups F9/F10, owned by the orchestrator/clarifier. | Fix before HUMAN_ACCEPTANCE as the owner asked. |
| F5 | non-blocking | Contract | `packages/api-client/openapi.json` `GoogleSignInRequestDto.locale` | Documented as `enum: [en, uk]` while the server accepts any value and falls back to `en`. Identical to `RegisterRequestDto`, as the spec requires. | None now; note for US-01-11-web. |

Checked and fine: module layering (workflow uses only `identity/contracts` and
`workspaces/contracts`; no Prisma types leave infrastructure; ports are abstract classes), one Unit
of Work for creation (AGENTS.md §3.9), outbox enqueued in the transaction (§3.10), Google I/O
outside the transaction, `app` schema only, no `forwardRef`, every adapter `catch` drops the
original error, log lines carry only `userId` / `reason` / `scope` / `failureCount` /
`retryAfterSeconds`, no secrets committed (`.env.example` and vitest configs hold placeholders
only), `NewUser.emailVerifiedAt` is required (tests.md N2 resolved), the existing password
`SignIn` already handles a `null` hash (`id/application/sign-in.ts:61`), registration behavior
unchanged.

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §6 "Persistence naming and logging", after the line
  "Allowlisted log fields added by US-01-12-api: …" — insert:
  "- Allowlisted log field added by US-01-16-api: `reason`, a value from a closed, code-defined set (e.g. `GoogleSignInFailedError.reason`); never free text from an external system."
- `P2` — `apps/api/docs/api-patterns.md` §1 "Unit of Work and transactions", after the
  cross-module workflow bullet — insert:
  "- An external identity provider is a port (abstract class) in `identity/application/` whose infrastructure adapter takes an injectable `fetch` and `jose` `JWTVerifyGetKey`; its unit test signs tokens with a local key (`createLocalJWKSet`), int and e2e tests override the port with a fake, and every outbound call happens before the Unit of Work with an `AbortSignal.timeout` (US-01-16-api, ADR-002)."
- `P3` — `apps/api/docs/api-patterns.md` §9 "Attempt throttling", at the end of the bullet that
  starts "A policy may declare only the `client` scope" — append:
  " Example: `google_sign_in` (`GOOGLE_SIGN_IN_*` config, US-01-16-api); a success there calls `clearAfterSuccess`, which gives back only its own reservation and keeps earlier failures counted."

## For the human

- **Where to look:** `id/application/google-sign-in.ts` (reserve → Google → claim checks;
  `signInKnown` / `create` in the workflow's transaction), `wf/continue-with-google.ts` (abandon
  only for a non-domain error before the commit), `id/infrastructure/google-oidc-identity-provider.ts`
  (exchange and verification; `azp` hardening beyond ADR-002 §3), the migration SQL above.
- **Derived choices the spec flagged for the owner** (implemented as specified): an unusable Google
  email is a generic failure; given or family name alone counts; a control-character candidate is
  skipped; 2 s Google timeouts; the `azp` check; a racing second call may sign in instead of `401`
  (revoking the first call's session, SES-01).
- **Residual risk:** F1 (Google outage counts against the client throttle).
- **Developer setup:** an existing `apps/api/.env` needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  and `GOOGLE_REDIRECT_URI`, or the API refuses to start (README note added). Any future CI
  workflow needs the same placeholders.
- **Follow-ups:** F4 (story/clarification wording) before HUMAN_ACCEPTANCE. US-01-11-web must use
  the same redirect URI, 32-byte base64url `nonce`/`codeVerifier`, route on `isNewAccount`, and
  map `401 google_sign_in_failed` to GOOG-07 (not "session ended"). US-01-17-api adds the link
  branch at the `account_exists` point and must handle password reset / resend for Google-only
  accounts (GOOG-AC-11, 12).
