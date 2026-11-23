---
artifact_type: review
story: US-01-10-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T16:00:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-api/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f1671dd2dd8e }
---

# US-01-10-api — Review

Diff: `git diff 5649124` plus untracked files (code uncommitted). `README.md`'s uncommitted line is
not part of this story and was not reviewed. Paths below are relative to `apps/api/`;
`id/` = `src/modules/identity/`.

## Verdict

PASS — every check passes, every spec AC (AC-1..AC-7) is asserted by passing unit, integration and
e2e tests, test hashes match tests.md v2, and no blocking finding.

## Checks

Environment: macOS, Docker (PostgreSQL + Mailpit via `pnpm db:up`), run from the repo root on the
working tree.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/shared build` (plan Check 1) | 0 | built |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` (needed before web typecheck/test/build) | 0 | generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api unit 963 passed (60 files); web unit 1952 passed (139 files) |
| `pnpm --filter @archipelago/api test:int` (plan Check 4) | 0 | 216 passed (25 files) |
| `pnpm --filter @archipelago/api test:e2e` (after `test:int`, serially) | 0 | 259 passed (15 files) |
| `pnpm --filter @archipelago/api openapi:generate`, then compare `packages/api-client` with a pre-run copy (plan Check 3) | 0 | no drift: `openapi.json` and `src/generated` byte-identical |
| `pnpm exec vitest run --config ./vitest.config.integration.ts src/infrastructure/outbox/outbox-delivery.int-spec.ts` (8 runs, flake probe) | 0 ×8 | 3/3 passed each run |
| `shasum -a 256` of the 12 test files listed in tests.md v2 | — | all 12 match |

`git diff --exit-code packages/api-client` after a commit (plan Check 3) cannot run before the
story commit; the byte comparison above replaces it.

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 consume + new Argon2id hash, reuse allowed, 204 empty, rollback | `id/application/confirm-password-reset.spec.ts` U1–U4; `confirm-password-reset.int-spec.ts` I1–I3; `prisma-password-reset-token-repository.int-spec.ts`; `prisma-account-repository.int-spec.ts`; `test/auth-password-reset-confirm.e2e-spec.ts` E1, E2 (real Argon2id, sign-in with new password, old one 401) | yes |
| AC-2 generation +1, open sessions revoked, old access/refresh refused, no session issued | unit U5; int I4; e2e E3 (`401 session_invalid` on protected route and `POST /auth/refresh`) | yes |
| AC-3 Unverified → Verified, `sign_in` account counter deleted only | unit U6; `attempt-throttle.spec.ts` `clearCounter`; int I5, I6 + counter case; e2e E4 (counter seeded by a real padded mixed-case failed sign-in) | yes |
| AC-4 expired vs invalid, nothing changes, no hash computed | `domain/password-reset.spec.ts` outcome table (−1 ms / 0 / +1 ms, superseded beats expiry); unit U7 (no `hash`); int I7 (`hashCalls` empty, rows unchanged); e2e E5 (byte-identical invalid bodies, `{ code }` only) | yes |
| AC-5 BR-002 / confirmation via shared vectors, 400, same token still usable | `presentation/confirm-password-reset.request.dto.spec.ts` iterates `passwordVectors`, `passwordConfirmationVectors`, `passwordConfirmationPassword` from `@archipelago/shared/validation-vectors` (ADR-004, no copied cases); e2e E6 | yes |
| AC-6 one winner among concurrent submissions | unit U6a/U6b; int I8 (5 parallel, winner's hash, generation +1); repository int `findForUpdate` blocks (mutation-checked in tests.md v2); e2e E7 | yes |
| AC-7 logs: one `{ userId }` line, no token/hash/password/email | `presentation/auth.controller.spec.ts`; e2e E8, E9 | yes |
| Contract | `test/openapi.e2e-spec.ts` (operation, 204/400/422, schema limits, drift) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking | Contract | `id/presentation/confirm-password-reset.request.dto.ts:34` | Spec §Request DTO requires the Swagger description "Must equal `password` exactly." on `passwordConfirmation` (as `RegisterRequestDto` has). The DTO uses a bare `@ApiProperty()`, so `openapi.json` `ConfirmPasswordResetRequestDto.passwordConfirmation` has no description. Validation behavior is correct; only the documented contract differs. | `@ApiProperty({ description: 'Must equal \`password\` exactly.' })`, then `openapi:generate`. Can be done with this story's acceptance or in US-01-10-web's preparation. |
| 2 | non-blocking | Correctness (outside story) | `src/infrastructure/outbox/outbox-delivery.int-spec.ts:41` | tests.md v2 records one failure of `enqueued with locale %j is stored and sent as %s (AC-6)`; it passed in the full `test:int` run here and in 8 isolated runs. The test depends on external Mailpit (SMTP delivery plus a search API polled for at most 5 s, `test/support/mailpit.ts:27`), the likely source of an intermittent miss. **This story cannot affect it:** it changes no outbox, email or Mailpit code, writes no outbox event, and int files run serially (`fileParallelism: false`), so no shared-state interference. The failure output was not kept, so the root cause is not proven. | Follow-up outside this story: keep the failure output on the next occurrence; consider a longer Mailpit wait or asserting the SMTP send before searching. |
| 3 | non-blocking | Process | `docs/stories/epic-01/US-01-10-api/implementation.md` front matter | `updated_at: 2026-11-23T16:30:00Z` is later than the clock at review time (≈15:55Z); artifact-schema says it always comes from the clock. No effect on the code. | Use the runtime clock in later runs. |

Reviewed and fine (no finding):

- **Boundaries:** everything stays in `identity` (application → ports, infrastructure implements
  them, domain imports nothing framework); no `contracts/` change, no cross-module import, no
  Prisma type in a DTO; `app` schema only; no migration; one Unit of Work for the atomic success
  path (token, user, sessions, counter), slow Argon2 hash outside any transaction (api-patterns §1).
- **Concurrency:** lock order token row → `users` → `sign_in` account counter; no other flow takes
  them in reverse (sign-in: `users` → counters; reset request: `password_reset` counter → token
  rows). Conditional consume (`consumed_at IS NULL AND invalidated_at IS NULL`) backs the row lock.
- **Security:** public endpoint authorized by token possession; the token is used only as its
  SHA-256 hash; the refusals are identical for every non-matching token and reveal no account;
  `204` with no body or cookie; one log line with `userId` only, 4xx unlogged (AGENTS.md §7,
  ADR-007); `resetPassword` throws a message without user data (D3); raw SQL uses bound
  parameters only.
- **Spec/plan:** endpoint, DTO rules, error mapping, use-case steps, `clock.now()` once (F2),
  pre-check before hashing (F1 scope), D1–D5 all as planned; no deviation; no stubs left
  (`grep "not implemented"` finds none in the changed files).
- **Readability:** small use case (85 lines) with one private `assertUsable` helper shared by the
  pre-check and the locked re-decision; names match existing verify-email code.

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §1 "Unit of Work and transactions", append after the
  one-time emailed token bullet:
  "- A one-time token endpoint that also hashes a password (password reset) first decides the token with an unlocked `find` in a short Unit of Work, so a bad token never costs an Argon2 hash; it then hashes outside any transaction and, in the success transaction, re-decides under `findForUpdate` with the same `now` before the conditional consume. A concurrent loser may hash once before it is refused (US-01-10-api)."
- `P2` — `apps/api/docs/api-patterns.md` §8 "Authentication of protected routes", append:
  "- Revoking every session of an account (sign-in, password reset) bumps `users.session_generation` and calls `SessionRepository.revokeOpen(userId, now, tx)` in the same transaction as the change that causes it; a password reset issues no session (ADR-010, US-01-10-api)."
- `P3` — `apps/api/docs/api-patterns.md` §9 "Attempt throttling", append:
  "- A use case that must reset another flow's counter calls `AttemptThrottle.clearCounter(policy, scope, key, tx)` inside its own transaction, after its `users` row lock; it deletes only that policy/scope/key row (example: password reset clears the `sign_in` account counter of the normalized email, D-01-34, US-01-10-api)."

## For the human

- Look at `id/application/confirm-password-reset.ts` (the whole flow) and the two raw SQL
  statements in `id/infrastructure/prisma-account-repository.ts` (`resetPassword`) and
  `prisma-password-reset-token-repository.ts` (`findForUpdate`).
- Residual risk: no throttle on this endpoint (clarification C1). Bad tokens cost one indexed
  read, no hash; only a holder of a valid token can make the server hash, and concurrent
  submissions of that token each hash once before losing (F1).
- Finding 1 is a one-line Swagger description fix with a regenerate; US-01-10-web reads the
  generated client, which carries no behavioral difference either way.
- Finding 2: the outbox locale test is a pre-existing Mailpit-dependent test, unaffected by this
  story; track it as a separate follow-up.
- Unused email-verification tokens and a "password changed" email are out of scope by spec.
