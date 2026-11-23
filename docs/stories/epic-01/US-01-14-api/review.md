---
artifact_type: review
story: US-01-14-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T07:56:24Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
---

# US-01-14-api — Review

Diff: `git diff d4d1abd` plus untracked files, restricted to `apps/api`, `packages/api-client` and
the story folder. `README.md` is a pre-existing change outside this story's scope and was ignored.

## Verdict

PASS. Every check passes, all seven spec ACs are covered by passing tests, all 19 test-file hashes
match `tests.md` v2, and nothing blocking was found.

## Checks

Environment: local PostgreSQL and Mailpit (`pnpm db:up`). Integration and e2e tests ran against
`archipelago_test`. The dev database `archipelago` was **not** migrated.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (needed before the web typecheck, test and build) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks successful. Fresh runs: `api:test` (52 files passed), `web:test` (121 files passed), `api:build`, `web:build` (`next build`, 36 pages). Turbo cache hits, replayed with the same input hashes: `api:lint` (0 warnings, 0 errors), `api:typecheck`, `web:lint`, `web:typecheck`, and the `shared`/`api-client` build and typecheck. `web:build` printed two Turbopack Edge-runtime `BroadcastChannel` warnings ("Ecmascript file had an error") for `use-signed-out-listener.ts` and `use-log-out.ts`. Both files predate this story, are not in its diff, and the build exited 0 |
| `pnpm --filter @archipelago/api test:int` | 0 | 21 files, 164 tests passed |
| `pnpm --filter @archipelago/api test:e2e` (after `test:int`) | 0 | 13 files, 227 tests passed |
| `pnpm --filter @archipelago/api openapi:generate`, then a diff against the working tree | 0 | `openapi.json` and `src/generated/**` byte-identical: the client matches |
| `prisma migrate status` against `archipelago_test` | 0 | 7 migrations, up to date |
| `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` against `archipelago_test` | 0 | "No difference detected": the hand-written migration matches `schema.prisma` |
| `prisma migrate status` against dev `archipelago` (read-only) | n/a | `20261123080000_add_identity_users_verification_email_requested_at` is pending (expected; see For the human) |
| SHA-256 of the 19 files in `tests.md` v2 | 0 | all match |
| F4 guard (plan Checks 5): `git diff d4d1abd` on `attempt-throttle.spec.ts`, `identity-config.spec.ts`, `account-registration.spec.ts`, `account.controller.spec.ts` and `test/support/**` | 0 | No assertion was removed. The only removed lines are an import widened, the `controllerWith` helper gaining a second stub (plan Impact), and `cleanIdentity`'s outbox filter widened (plan 19). `sign-in-throttle.int-spec.ts`, `auth-sign-in-throttle.e2e-spec.ts` and `auth-register-throttle.e2e-spec.ts` are unmodified and pass |
| Architecture or dependency checker | not run | None exists (no depcruise, madge or `arch`/`deps` script). Checked by reading the code instead: `OutboxModule` imports only `DatabaseModule` and `DiscoveryModule`, so `IdentityModule → OutboxModule` adds no cycle. No `forwardRef` is used, and nothing is imported from another business module |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `domain/verification-resend.spec.ts` (null, exactly 60 000 ms, 60 001 ms); `request-verification-email.spec.ts` (call order inside one `run`, event shape, locale mapping, `now` read after the lock); `request-verification-email.int-spec.ts` (time and event committed together, locale `en` fallback); `prisma-account-repository.int-spec.ts` (lock, ms precision, column through `information_schema`); `account-verification-email.e2e-spec.ts` (204 with empty body, `{}`, **no body at all**, `fr`/`42`/`null` give `en`, exactly 60 000 ms, log has only `{ userId }`) | yes |
| AC-2 | `verification-resend.spec.ts` (ceil, minimum 1); `request-verification-email.spec.ts`; int: cooldown refusal leaves no counter row, event or new time (rollback proof); `register-account.int-spec.ts` and `account-registration.spec.ts` (registration writes the anchor); e2e: `Retry-After` 60 / 1 / 30, nothing changes, no warn, 30 s after `POST /auth/register` gives `Retry-After: 30` | yes |
| AC-3 | `attempt-throttle.spec.ts` (`reserveInTransaction`); `request-verification-email.spec.ts` (C4 larger wait, keys, never cleared); `identity-config.spec.ts` (defaults 5/20/900/3600/3600, validation); int: 6th accepted starts 900 s, 7th refused with 840 s, doubling, cap 3600, client 21st, expiry restart; e2e: wait applies after the cooldown, `Retry-After: 600`, one warn with four fields, larger wait wins | yes |
| AC-4 | e2e: no token gives 401 `session_invalid` before validation (also with a `{ token, email }` body); 401 `session_expired`; `{ token }`, `{ email }`, extra property give 400; `[]` gives 400 without `fieldErrors`; user row gone gives 401; nothing written. `request-verification-email.request.dto.spec.ts`; `account.controller.spec.ts` | yes |
| AC-5 | `request-verification-email.spec.ts` (only `lockVerificationRequest` is called, even with a running cooldown and throttle wait); e2e: 409 `email_already_verified`, counters, time and outbox unchanged, no log | yes |
| AC-6 | `verification-email-requested.handler.spec.ts`; `verification-email-requested.handler.int-spec.ts` (real outbox and Mailpit: `/uk/verify-email?token=` link, earlier token `invalidated_at`, `VerifyEmail` with the earlier token gives `VerificationLinkInvalidError`, Verified at dispatch gives `skipped`) | yes |
| AC-7 | `request-verification-email.int-spec.ts` (`Promise.allSettled`: one fulfills, one gets `VerificationEmailCooldownError` with 1–60 s, one event, `failure_count` 1) | yes |
| Contract | `openapi.e2e-spec.ts` (operation, bearer, DTO, 204, error bodies 400/401/409/429, `Retry-After` integer ≥ 1, optional `X-Client-Ip`) plus the regeneration diff above | yes |

## Findings

No blocking findings.

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking | Readability | `apps/api/src/modules/identity/presentation/account.controller.ts:66-82` | The `X-Client-Ip` `@ApiHeader` description and the 429 `Retry-After` header schema are now copied in three controllers (`auth.controller.ts`, `registration.controller.ts`, `account.controller.ts`). The spec asked for "the same description", so the copy follows the plan | A later story could extract shared Swagger decorators or constants in `presentation/` (`workflows/registration` would need them through `contracts/`). Not for this story |
| 2 | non-blocking | Readability | `apps/api/src/modules/identity/application/request-verification-email.ts:44,47` | The inner `const now` (read after the lock) shadows the outer `now` returned from `run` for cleanup. The behavior is correct, and both hold the same value | Optionally rename the outer one (`acceptedAt`) |
| 3 | non-blocking | Correctness (process) | `apps/api/prisma/migrations/20261123080000_add_identity_users_verification_email_requested_at/migration.sql` | Written by hand instead of `prisma migrate dev --create-only` (implementation.md, "Deviations"). It is justified: one non-destructive `ADD COLUMN`, `migrate diff` reports no difference, and the migration sorts last | None |
| 4 | non-blocking | Correctness (process) | `apps/api/prisma/schema.prisma:53-67` | `prisma format` realigned the whole `User` model, which adds whitespace-only noise to the diff | None |

Review notes with no finding:

- **Boundaries.** Everything stays in `identity`. The user lock uses raw SQL on `app.users` in the infrastructure adapter. No Prisma type appears in a DTO or port. One Unit of Work covers the lock, the throttle reservation, the timestamp and the outbox event, and the email goes out only through the outbox (AGENTS.md §3.9–3.10). `workflows/registration` is untouched.
- **Security.** `SessionGuard` runs before validation. The request names no user, token or email, and `forbidNonWhitelisted` refuses extras. The event carries `userId` and `locale` only (D-01-12). Logs carry `userId`, `scope`, `failureCount` and `retryAfterSeconds` only; the e2e asserts that neither the email nor the token appears. No secret is committed: `.env.example` gains placeholders only.
- **Concurrency.** The lock order is `users` → account counter → client counter (api-patterns §9). A refusal throws inside the transaction, so the reservation rolls back, and the int test proves it. `Clock` is read after the lock.
- **Contract.** The OpenAPI and the generated client match the spec. The spec declares no shared vectors (ADR-004 does not apply).
- **Scope.** Only `apps/api`, the regenerated `packages/api-client`, and the story artifacts changed.

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §9 "Attempt throttling", appended as a new bullet:
  `- A use case that must hold another row lock while it reserves calls `AttemptThrottle.reserveInTransaction(policy, keys, now, tx)` inside its own Unit of Work, after locking `users` (lock order `users` → account → client). A refusal or any later error rolls the reservation back with that transaction, so `release` is not called; the caller runs `AttemptThrottle.deleteExpired(policy.name, now)` after its commit, best effort. `reserve` is this method wrapped in its own Unit of Work (US-01-14-api).`
- `P2` — `apps/api/docs/api-patterns.md` §9 "Attempt throttling", appended as a new bullet:
  `- A policy may count every success instead of failures: each accepted request reserves once per scope, and the use case never calls `clearAfterSuccess` or `release` (example: `verification_resend`, `RESEND_*` config, 5 per account / 20 per client, waits 900 s → 3600 s, US-01-14-api).`

## For the human

- **Run the migration on the dev database.** `prisma migrate status` shows
  `20261123080000_add_identity_users_verification_email_requested_at` pending on `archipelago`.
  Run `pnpm --filter @archipelago/api exec prisma migrate dev` (or `migrate deploy`) before you use
  the route or start the API locally. Until then, registration fails on the dev database, because
  it now writes the new column.
- **Restart web dev.** The required `next build` overwrote `apps/web/.next`. If `next dev` was
  running, stop it, run `rm -rf apps/web/.next`, then start dev again.
- **Migration review (AGENTS.md §7).** This story adds a migration on `app.users`: one nullable
  `timestamptz(3)` column, with no default, backfill or index. It is non-destructive, but it needs
  your explicit look.
- **What to look at in the diff:**
  - `request-verification-email.ts`: the check order is lock → verified → cooldown computed →
    throttle reserved → cooldown refused. C4 deliberately overrides A1 here.
  - The `reserve`/`reserveInTransaction` split in `attempt-throttle.ts`.
  - `account-registration.ts`, which now writes the cooldown anchor in registration's Unit of Work
    (DONE story US-01-03-api touched, spec Open point 5).
- **Residual risks:**
  - Spec Open point 4: a registration event still retrying in the outbox can dispatch after a
    resend event and supersede the newer link. Earlier links are still invalidated.
  - The `RESEND_` env prefix deviates from the §9 `<POLICY>_*` naming, as C2 approved.
- **Follow-ups:**
  - US-01-08-web can send either no body or `{ locale }`; the no-body `204` is proven by e2e.
  - US-01-08-web must forward `X-Client-Ip` for this call (D-01-16).
  - Finding 1 is a possible later cleanup.
