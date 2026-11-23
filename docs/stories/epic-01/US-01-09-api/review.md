---
artifact_type: review
story: US-01-09-api
layer: api
version: 1
status: APPROVED
risk: high
verdict: PASS
updated_at: 2026-11-23T13:30:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Review

Diff: `git diff a8b0ffe` plus untracked files (story base commit). `README.md`'s uncommitted line is
not part of this story and was not reviewed. Paths are relative to `apps/api/`; `id/` =
`src/modules/identity/`.

## Verdict

PASS — every check is green, every AC has a passing test, the 19 test files match their
`tests.md` hashes, and the review found no blocking issue.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (plan Checks 6) |
| `pnpm --filter @archipelago/shared build` | 0 | built (plan Checks 2) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks, 10 cache misses. api: 58 files, 898 tests passed. web: 129 files, 1763 passed. Lint, typecheck and build are clean in every package, and repo-wide typecheck covers `apps/web` against the regenerated client. |
| `pnpm --filter @archipelago/api test:int` | 0 | 24 files, 192 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 14 files, 240 tests passed (incl. `openapi.e2e-spec.ts` drift + new case) |
| `pnpm --filter @archipelago/api openapi:generate`, then hash compare of `packages/api-client/openapi.json` + `src/generated/*.ts` | 0 | identical before and after: no contract drift |
| `npx prettier --check src test prisma` (apps/api) | 0 | clean |
| `shasum -a 256` of the 19 files in `tests.md` → Test file hashes | — | all 19 match |
| Migration inspection (plan Checks 7) | — | `20261123140000_add_identity_password_reset_tokens/migration.sql`: CREATE TABLE, unique index on `token_hash`, index on `user_id`, FK `ON DELETE RESTRICT`, and nothing else. Same shape as the verification-token migration. |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `test/auth-password-reset.e2e-spec.ts` (204, empty body, equal headers for Verified, Unverified and unknown); `id/presentation/auth.controller.spec.ts` | yes |
| AC-2 | `id/application/request-password-reset.int-spec.ts` (one event `{ userId }` + locale, unverified and password-less included, unknown none, locale → `en`, normalized lookup, no PII in row); `request-password-reset.spec.ts` | yes |
| AC-3 | `id/domain/password-reset.spec.ts`; `password-reset-email.spec.ts`; `issue-password-reset-email.spec.ts`; `password-reset-requested.handler.spec.ts`; `password-reset-requested.handler.int-spec.ts` (Mailpit link, sha256 hash, `+1800 s`, skipped path, NFR-004 log check) | yes |
| AC-4 | `id/infrastructure/prisma-password-reset-token-repository.int-spec.ts`; handler int (e) | yes |
| AC-5 | `password-reset.spec.ts` (1 ms / 59 999 ms / 60 000 ms boundaries); `request-password-reset.spec.ts` + `.int-spec.ts` (other client, case and space variants, unknown email, no counter change, concurrency for known and unknown); e2e (429, `Retry-After: 50`, no log, 204 at +60 s); controller spec | yes |
| AC-6 | `attempt-throttle.spec.ts` (`lockCounter`); `request-password-reset.spec.ts` (max of the waits); int (6th accepted starts 900 s, then 1800 s, then the 3600 s cap, client scope 21/22, known = unknown); e2e (429 + warn line fields); `identity-config.spec.ts` (defaults, `RESET_*`, expiry ≥ 60 guard) | yes |
| AC-7 | `id/presentation/request-password-reset.request.dto.spec.ts` iterates `emailVectors.accept` / `.reject` from `@archipelago/shared/validation-vectors`; e2e 400 cases with no counter or event touched | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking | Readability | `id/identity.module.ts:17-20`, `id/presentation/auth.controller.ts:22` | The new imports are placed out of alphabetical order (`IssuePasswordResetEmail`…`RequestPasswordReset` before `IssueVerificationEmail`, and `RequestPasswordReset` before `RefreshSession`). Lint accepts this. | Optional: sort them with the neighbours the next time these files change. |
| 2 | non-blocking | Readability | `id/infrastructure/identity-config.ts:1,166` | The expiry guard reuses `RESEND_COOLDOWN_SECONDS` from `domain/verification-resend.ts`, as the plan decided (one source for the BR-004 60 s rule). The name reads as resend-specific in the reset policy. | Optional, later: rename it to a neutral name such as `EMAIL_REQUEST_COOLDOWN_SECONDS` if a third flow reuses it. |

Verified with no finding:

- **Boundaries.** All code stays in `identity`. Layering is domain → application → infrastructure and
  presentation. `domain/password-reset.ts` is pure. No Prisma type leaves the adapter. The table is in the `app`
  schema. The request runs in one Unit of Work, and the event is enqueued there (AGENTS.md §3.9–3.10). The
  token is issued and the email sent only at dispatch (D-01-12).
- **Security (AGENTS.md §7, NFR-004).** The event holds only `ids.userId` and `locale`. Only the
  SHA-256 hash of the token is stored. The handler logs constant messages with `{ userId }`. The
  throttle warn carries only `scope`, `failureCount` and `retryAfterSeconds`. A cooldown refusal and
  a success log nothing. The int and e2e log captures assert that no email, token, hash or link
  appears. The counter key is an HMAC. The route is public by design (spec Authorization), and
  every answer is the same for known and unknown emails (BR-005). No secrets are added, and
  `.env.example` holds defaults only.
- **Contract.** `openapi.json` and the generated client have `requestPasswordReset` (204, 400, 429
  + integer `Retry-After`, optional `X-Client-Ip`), and regeneration produces no drift. The DTO
  decorators and pattern string match `RegisterRequestDto.email`. The DTO spec iterates the ADR-004
  `emailVectors`.
- **Plan conformance.** Rows #1–#26 are implemented as planned. `implementation.md` reports no
  deviation, and the diff agrees. No stubs remain. Neither `clearAfterSuccess` nor `release` is
  called for `password_reset`, so the cooldown coupling (plan Impact F1) holds.
- **Scope.** Only api, the regenerated api-client, `.env.example`, the schema and the migration
  changed. The `escapeHtml` extraction is the planned #7/#8, and the verification email output is
  unchanged (its spec passes as is).

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §9 "Attempt throttling", append as a new bullet:
  `- A flow that needs a short cooldown on a key with no row of its own (e.g. an email that may not exist) reads the success-counting policy's account counter under its lock with AttemptThrottle.lockCounter(policy, 'account', key, now, tx) before reserveInTransaction: with failureCount > 0, lastFailureAt is the last accepted request. Retry-After is the larger of the throttle wait and the cooldown wait, and a cooldown refusal is thrown after the reservation so the rollback discards it. The policy's counter expiry must be at least the cooldown (startup guard), and the use case never calls clearAfterSuccess or release for that policy (example: password_reset, RESET_* config, 60 s cooldown, US-01-09-api).`

## For the human

- **Look at:** `id/application/request-password-reset.ts`. It covers the lock, the cooldown, the
  reservation and the max-wait rethrow, and the order of these steps is what makes the
  concurrency and "nothing changes on refusal" guarantees hold. The int tests prove both.
- **Residual risk (accepted, spec Out of scope C2):** the response time can still differ between
  known emails (extra outbox insert) and unknown ones. The status, body and headers are identical.
- **Residual risk:** the cooldown depends on `password_reset` staying success-counting and never
  cleared. P1 records this rule so later stories keep it.
- **Follow-ups:**
  - US-01-10-api consumes `password_reset_tokens` (`consumed_at`) and fixes the completion path.
  - US-01-09-web forwards `X-Client-Ip` and imports the same `emailVectors`.
  - The reset page path `/<locale>/reset-password` waits on US-01-10-web's confirmation (spec Open
    point 3).
- **Email copy** (en/uk) was confirmed at HUMAN_SPEC_APPROVAL. The test asserts it verbatim.
