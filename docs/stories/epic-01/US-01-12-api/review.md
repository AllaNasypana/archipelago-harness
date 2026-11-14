---
artifact_type: review
story: US-01-12-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T09:14:50Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 5843500a6b06 }
---

# US-01-12-api — Review

Diff reviewed: `git diff 5843500` plus untracked files (story base commit, changes uncommitted).

## Verdict

PASS — every check passes, all 7 spec ACs are covered by passing tests, the 20 frozen test files
match `tests.md`, and no finding blocks.

## Checks

Run from the repository root, in this order, on 2026-11-14.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated (needed by web typecheck/build) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks successful (6 from turbo cache, unchanged packages); api unit 27 files / 344 tests, web 26 files / 257 tests; web build OK |
| `pnpm --filter @archipelago/api test:int` | 0 | 12 files, 84 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 5 files, 70 tests passed (incl. OpenAPI drift) |
| `git diff packages/api-client` → `openapi:generate` → diff again (plan Checks 6) | 0 / 0 | no difference: committed contract is current |
| Test-file SHA-256 vs `tests.md` (20 files) | — | all 20 match |
| Migration SQL additive only (plan Checks 8) | — | `CREATE TABLE`, 2 × `CREATE INDEX`, `ADD CONSTRAINT … CHECK`; nothing else |
| `git check-ignore -q apps/api/.env` | 0 | ignored |
| `THROTTLE_KEY_SECRET` references (plan Checks 9) | — | config + spec, module allowlist, `.env.example` (placeholder), both READMEs, both vitest configs (test-only fallback), test fixtures; no real value outside the ignored `.env` |

`pnpm --filter @archipelago/shared build` (plan Checks 2) was covered by the turbo run.

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 curve, 429 body, `Retry-After`, refused attempt changes nothing | `domain/attempt-counter.spec.ts`; `common/api-exception.filter.spec.ts`; `infrastructure/identity-config.spec.ts`; `test/auth-sign-in-throttle.e2e-spec.ts` › AC-1 curve; `test/openapi.e2e-spec.ts` | yes |
| AC-2 client scope, `X-Client-Ip` keys, `unknown` bucket, never `400` | `presentation/client-key.spec.ts`; e2e › AC-2 client scope | yes |
| AC-3 recovery, clear on success, client release, expiry, cap | `domain/attempt-counter.spec.ts`; `sign-in-throttle.int-spec.ts`; e2e › AC-3 recovery | yes |
| AC-4 same answers, no lookup/verify on `429` | `application/sign-in.spec.ts`; e2e › AC-4 same answers | yes |
| AC-5 one `warn` line, no sensitive data | e2e › AC-5 log line, AC-5 no sensitive data; `hmac-throttle-key-hasher.spec.ts` | yes |
| AC-6 concurrency (a) 10 → 6/4, (b) N ≤ 5, (c) expired rows | `sign-in-throttle.int-spec.ts` › AC-6 (a)–(c); `prisma-attempt-counter-repository.int-spec.ts`; `attempt-throttle.spec.ts` | yes |
| AC-7 (a) not counted, (b) longer wait wins | `attempt-counter.spec.ts` (`decide`); `sign-in.spec.ts`; e2e › AC-7 (a), AC-7 (b) | yes |

## Findings

No blocking findings.

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| 1 | non-blocking | Readability | `apps/api/src/modules/identity/domain/attempt-counter.ts:82` | `decide` takes `_policy` and never uses it; the signature is frozen by the hashed tests. | Drop the parameter in a later story that touches these tests. |
| 2 | non-blocking | Readability | `apps/api/src/modules/identity/domain/errors.ts:329` | `ThrottledError.scope` repeats `'account' \| 'client'` instead of `ThrottleScope`. | Type it as `ThrottleScope`. |
| 3 | non-blocking | Readability | `apps/api/src/modules/identity/application/sign-in.ts:169` | Domain import placed among the application imports. | Group with the other `../domain` imports. |
| 4 | non-blocking | Correctness | `apps/api/src/modules/identity/domain/attempt-counter.ts:67` | When two overlapping reservations are released in reverse order, the second release only decrements and keeps the later reservation's `waitUntil`, so a slightly longer wait can remain. This is exactly the spec's release rule (Domain rules, "otherwise … times untouched") and needs concurrent non-401 errors; noted, not a defect. | None. |
| 5 | non-blocking | Correctness | `apps/api/src/modules/identity/identity.module.ts:412` | The `SignIn` factory lists all 9 parameters by hand to pass `config.signInThrottle`; correct but long. | Acceptable; could pass the policy via its own provider token later. |

Reviewed with no finding:

- **Boundaries:** domain is pure (no NestJS/Prisma/`node:net`); ports in `application/`; raw SQL only in `PrismaAttemptCounterRepository` via `prismaClientOf(tx)`; `node:net` kept in `presentation/`; `src/common` change is generic (headers on `ApiErrorException`, applied by the filter); no `contracts/` change, no cross-module import; table in `app` schema; the success clear runs inside the existing sign-in Unit of Work (api-patterns §1).
- **Locking:** step 3 locks account then client in one transaction; the success transaction locks `users` → account → client; release uses one transaction per scope; cleanup is a separate `FOR UPDATE SKIP LOCKED` statement whose error is swallowed. No lock cycle.
- **Security:** `429` thrown before any lookup or verify for every email (BR-005); HMAC-SHA256 keyed with its own ≥ 32-byte secret, raw email/IP never stored; the `warn` line carries only `scope`, `failureCount`, `retryAfterSeconds` (AGENTS.md §7, ADR-007); config errors name the variable, never its value; `trust proxy` untouched, `req.ip` unused; no secret committed.
- **Contract:** generated OpenAPI has the optional `X-Client-Ip` header and `429` → `ApiError` with integer `Retry-After` (minimum 1); regeneration produced no diff. Shared vectors: none, as the spec states.
- **Scope:** only `apps/api`, `packages/api-client` (regenerated) and the two README notes; no web code.

## Promote

- `P1` — `apps/api/docs/api-patterns.md`, new section `## 9. Attempt throttling` — text:
  "Settled in US-01-12-api. Code: `src/modules/identity/{domain/attempt-counter.ts,domain/throttle-policy.ts,application/attempt-throttle.ts,infrastructure/prisma-attempt-counter-repository.ts,presentation/client-key.ts}`.
  - A throttle is a `ThrottlePolicy` (`name`, per scope `freeFailures`, `baseWaitSeconds`, `maxWaitSeconds`, `counterExpirySeconds`; startup enforces `base ≤ max ≤ expiry`) run by the one `AttemptThrottle`. A new use case adds a policy (name + `<POLICY>_*` config), not a new mechanism.
  - Counters live in `app.throttle_counters`, unique on `(policy, scope, key_hash)`; `key_hash` is HMAC-SHA256 with `THROTTLE_KEY_SECRET` (shared by every policy), never a raw email or IP.
  - `AttemptThrottle.reserve` checks and reserves before any lookup or slow work, in one Unit of Work that locks the account row, then the client row (`INSERT … ON CONFLICT DO UPDATE … RETURNING`). Refusal throws `ThrottledError` and rolls back. The curve lives only in `domain/`, never in SQL; SQL gets `now` from `Clock`.
  - A failure keeps its reservation; success calls `clearAfterSuccess` inside the success transaction (lock order `users` → account → client); any other error before commit calls `release` (best effort, never throws).
  - Cleanup of expired rows is one `DELETE … FOR UPDATE SKIP LOCKED LIMIT 100` after the reserve commits; its error is swallowed.
  - The client key comes only from the BFF-set `X-Client-Ip` header via `clientKeyFrom` (IPv4 as is, IPv4-mapped → IPv4, other IPv6 → /64, anything else `unknown`). `req.ip` and `trust proxy` are not used.
  - `presentation/` maps `ThrottledError` to `429 rate_limited` with `Retry-After` and writes one `warn` line."
- `P2` — `apps/api/docs/api-patterns.md`, §6 "Persistence naming and logging", append bullet — text:
  "- Allowlisted log fields added by US-01-12-api: `scope` (`account` | `client`), `failureCount`, `retryAfterSeconds`."
- `P3` — `apps/api/docs/api-patterns.md`, §7 "HTTP pipeline and errors", append bullet — text:
  "- A response header that belongs to an error (e.g. `Retry-After` on `429`) is passed as the optional 4th argument of `ApiErrorException(status, code, fieldErrors?, headers?)`; the filter sets it before the body."
- `P4` — `apps/api/docs/api-patterns.md`, §3 "Test levels and files", append bullet — text:
  "- `test:e2e` runs files serially (`fileParallelism: false`), like `test:int`. `cleanIdentity()` clears `app.throttle_counters`; sign-in tests send `uniqueClientIp()` as `X-Client-Ip` (or pass it as `clientKey`) so they do not share the `unknown` client bucket."
- `P5` — `apps/api/docs/api-patterns.md`, §8 "Authentication of protected routes", append bullet — text:
  "- Sign-in runs no password verify on a throttled (`429`) attempt; every admitted attempt still runs exactly one verify, against a dummy hash when there is nothing to check (BR-005)."

## For the human

- **Look at:** `apps/api/src/modules/identity/application/sign-in.ts` (reserve before lookup, `settled` flag, release only for non-`InvalidCredentialsError` before commit) and `application/attempt-throttle.ts` (lock order, cleanup, release). The migration `20261113181840_add_identity_throttle_counters` is additive only; it still needs the task-appropriate migration review (AGENTS.md §7) before production.
- **BFF rule to carry (not promotable from an api story):** US-01-01-web must set `X-Client-Ip` from Caddy's client-facing `X-Forwarded-For` entry, **overwrite** any browser-sent value, never pass one through, and handle `429` + `Retry-After` (spec Open point 1, D-01-16). Promote it to `apps/web/docs/web-patterns.md` at that story's acceptance.
- **Residual risks:**
  - Until US-01-01-web ships the header, every sign-in shares the `unknown` client bucket: 20 failures across all users trigger client waits for everyone (account scope unaffected).
  - `X-Client-Ip` is trusted as is; that is safe only while the NestJS API is reachable solely from the BFF (AGENTS.md §3.5). The production Caddy config must not route the API publicly.
  - Anyone who knows an email can keep that account in waits (≤ 900 s each, ~11 attempts per 30 min); inherent to LOGIN-AC-05, bounded by LOGIN-AC-06.
  - Production `.env` needs `THROTTLE_KEY_SECRET` before deploy, or the API refuses to start (unverified, outside the story).
- **Follow-ups:** US-01-14/09/16-api reuse `AttemptThrottle` with their own policies (C7); the non-blocking findings 1–3 can ride along with them.
