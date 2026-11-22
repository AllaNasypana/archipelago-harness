---
artifact_type: review
story: US-01-06-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-22T14:05:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-api/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: e0465dff97ba }
---

# US-01-06-api — Review

## Verdict

PASS. All checks are green, every spec AC has a passing test, the test files match their hashes, and no finding blocks the story.

## Checks

Run from the repository root on 2026-11-22. The diff is the working tree against `faf2843`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks pass; api unit 48 files / 725 tests; web 103 files / 1291 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 12 files / 204 tests pass (incl. `auth-verify-email`, OpenAPI drift guard) |
| `pnpm --filter @archipelago/api test:int` (plan Checks 2) | 0 | 19 files / 144 tests pass |
| `pnpm --filter @archipelago/api openapi:generate` (plan Checks 3) | 0 | regenerated; `packages/api-client` diff is the same 3 files as before the run (+85/−1), so there is no drift (the e2e drift guard also passes) |
| `pnpm --filter @archipelago/api-client typecheck` (plan Checks 4) | 0 | clean |
| Migration SQL review (plan Checks 5) | — | additive only: `CREATE TABLE`, `CREATE UNIQUE INDEX`, `CREATE INDEX`, `ADD CONSTRAINT … FOREIGN KEY … ON DELETE RESTRICT`. No `DROP`, `ALTER` of existing columns or backfill |
| `grep -rn forwardRef apps/api/src` (plan Checks 6) | 1 | empty. `identity` imports no other module's code (only `common/` and `infrastructure/{database,email}`) |
| SHA-256 of the 20 test and support files vs `tests.md` | — | all 20 match |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 issue + send after commit, locale, link, retry supersedes | `issue-verification-email.spec.ts` (call order, args, locale, error propagation), `verification-email.spec.ts` (en/uk copy, link, escaping), `user-registered.handler.spec.ts`, `user-registered.handler.int-spec.ts` (uk email via Mailpit, `de`→en, earlier token invalidated, retry → second link), `prisma-email-verification-repository.int-spec.ts` (`issue`) | yes |
| AC-2 skip Verified or missing user, `{ userId }` log | `issue-verification-email.spec.ts` (Verified, missing, empty id), `user-registered.handler.int-spec.ts` (Verified and unknown user: DELIVERED, no token, no mail, one skip line) | yes |
| AC-3 32-byte base64url token, only SHA-256 stored, never in row, log or error | `crypto-email-verification-token-generator.spec.ts`, handler int-spec (stored hash = sha256 of link token; no secret in logs, outbox row or `last_error`), e2e log capture | yes |
| AC-4 204, consume + verify in one tx, `email_verified_at` kept, replay → invalid | `verify-email.spec.ts`, `verify-email.int-spec.ts`, `prisma-account-repository.int-spec.ts` (`markEmailVerified`), `auth.controller.spec.ts`, `auth-verify-email.e2e-spec.ts` (204 empty body, no session, GET → 404) | yes |
| AC-5 expired / invalid 422, no `fieldErrors`, enumeration-neutral, 400 `validation_failed` | `email-verification.spec.ts` (exclusive boundary), `verify-email.request.dto.spec.ts`, `auth.controller.spec.ts`, e2e (`now == expires_at` expired, `−1 ms` valid, unknown, consumed, invalidated, byte-identical bodies, 400 cases), `openapi.e2e-spec.ts` | yes |
| AC-6 N concurrent → exactly one 204 | `verify-email.int-spec.ts` (5 parallel, one consumed row, `email_verified_at` = winner's instant), e2e (5 parallel POSTs) | yes |
| AC-7 `WEB_BASE_URL` fail-fast, messages without the value | `identity-config.spec.ts` (all accept/reject vectors from spec, no value or `cause` in the error). The boot wiring is exercised by every int/e2e compile through `IDENTITY_ENV` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | non-blocking | Readability | `apps/api/src/modules/identity/application/user-registered.handler.ts:21` | The log message is `` `verification email ${outcome}` ``. Its only values are the two spec messages, but api-patterns §6 asks for a constant message, and a grep for `verification email sent` finds nothing in the source. | Use two literal messages, e.g. `this.logger.log(outcome === 'sent' ? 'verification email sent' : 'verification email skipped', { userId })`. |
| 2 | non-blocking | Scope | `README.md:74` | The diff adds a README line about `THROTTLE_KEY_SECRET`, which an earlier story introduced. `implementation.md` does not list it, and it is unrelated to this story. Developers with an existing `apps/api/.env` now also need `WEB_BASE_URL` or the API will not boot, and the README does not say so. | Either drop the line from this story's commit or extend it to name `WEB_BASE_URL` too. Owner's call. |
| 3 | non-blocking | Security (residual) | `apps/api/src/modules/identity/application/verify-email.ts:23` | `now` is read before the row lock. A request that waits on the lock across the 24 h boundary is judged at its arrival time. The window is milliseconds and the outcome is still single-use, so this is acceptable. | None needed. Noted for awareness. |

Checked without findings:
- Boundaries: everything stays in `identity` and the `app` schema. Ports are in `application/` and the Prisma code in `infrastructure/`. The domain has no framework imports. The send runs after commit and its error propagates to the outbox retry. Prisma types never reach DTOs.
- Security: the route is public by design (A1). The token travels only in the body. Only the hash is stored, under a unique index. Raw SQL is a parameterized tagged template. No secret appears in error messages or logs, and 4xx responses are not logged. The `WEB_BASE_URL` errors carry no value or `cause`. The email HTML escapes the link and contains no user-authored content.
- Contract: the OpenAPI diff matches the spec (operationId `verifyEmail`, tag `auth`, 204/400/422 with `ApiError`, `token` `maxLength: 1024`, no security requirement). The spec sets no Shared vectors (ADR-004 does not apply).
- Plan: the one deviation (no `emailSender` override in the outbox test module) is justified in `tests.md`. No stubs remain (`@Optional()` was removed from the controller).

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §1 (or the section on use cases and transactions), new bullet: "A one-time emailed token (verification, reset) is 32 random bytes, base64url, stored only as its SHA-256 hex digest under a unique index. It is consumed in one transaction: `SELECT … WHERE token_hash = $1 FOR UPDATE`, then a pure domain decision (`valid | expired | invalid`, expiry exclusive, time from `Clock`), then a conditional `UPDATE … WHERE consumed_at IS NULL AND invalidated_at IS NULL`. Issuing a new token invalidates the user's unused ones in the same transaction (US-01-06-api)."
- `P2` — `apps/api/docs/api-patterns.md` §5 (outbox), new bullet: "An outbox handler's use case returns an outcome (`'sent' | 'skipped'`) and the handler logs it with a constant message and `{ userId }`. The email is sent after the use case's transaction commits, and a send error propagates unchanged so the outbox retries (US-01-06-api)."
- `P3` — `apps/api/docs/api-patterns.md` §2 (configuration), new bullet: "Emailed links are built in `identity` from `WEB_BASE_URL` (an origin, `https` except `http://localhost`, parsed in `identity-config.ts`) with `new URL('/<locale>/<path>', webBaseUrl)` and `searchParams.set(...)`. The email module stays transport-only (US-01-06-api)."

## For the human

- **Look at:** the email copy in `apps/api/src/modules/identity/application/verification-email.ts`. It matches the spec verbatim, and the CTA has inline button styling with raw colours, as expected for email HTML. Also look at the migration `apps/api/prisma/migrations/20261122135814_add_identity_email_verification_tokens/migration.sql`, which is additive but still needs the AGENTS.md §7 migration review.
- **Production:** `WEB_BASE_URL` must be set to the public `https://` web origin before deploy, or the api will not boot. That needs its own review (out of scope).
- **Accepted races:** (1) verifying with an old link while a retry issues a new one can send an extra email. (2) A link superseded mid-click answers `verification_link_invalid` while the newer email is still in transit. US-01-06-web's EV-07 recovery state should cover (2).
- **Follow-ups:** `identity.user_registered` events that `FAILED` before this handler existed are not replayed; those users rely on resend (US-01-14-api). Token rows are never cleaned up. D-01-30 should record that superseded tokens are `verification_link_invalid`.
- The working tree also changes `docs/stories/epic-01/{backlog,decisions}.md` and `US-01-06-api/story.md`. These are orchestrator or clarification edits and were not reviewed here.
