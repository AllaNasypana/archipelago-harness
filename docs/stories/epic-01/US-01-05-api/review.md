---
artifact_type: review
story: US-01-05-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-18T13:30:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 67528c7c4569 }
---

# US-01-05-api — Review

## Verdict

PASS. Every check passes, AC-1…AC-6 each have passing tests, and all 6 test-file hashes match
`tests.md` v2. There is no blocking finding.

Staleness: the input versions agree (spec v1 → plan v1 → tests v2 → implementation v2). The
rule files are still at the commits the spec and plan recorded. The diff is from base `2f4ec30`,
plus the untracked files.

## Checks

Run from the repository root on 2026-11-18. Exit codes were taken under `bash` with no pipes.

| Command                                                   | Exit | Result                                                                                                     |
| --------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                              | 0    | postgres and mailpit healthy                                                                              |
| `pnpm --filter @archipelago/api prisma:generate`          | 0    | Prisma Client 7.10.1 generated                                                                            |
| `pnpm --filter @archipelago/web prisma:generate`          | 0    | needed so the web typecheck, test and build tasks can run                                                  |
| `pnpm turbo run lint typecheck test build`                | 0    | 12/12 tasks succeeded. api unit: 33 files / 411 tests. web: 80 files / 895 tests                           |
| `pnpm --filter @archipelago/api test:int`                 | 0    | 14 files / 100 tests, including 5 new `revoke` tests                                                       |
| `pnpm --filter @archipelago/api test:e2e`                 | 0    | 8 files / 145 tests, including `auth-sign-out` and `openapi`                                               |
| `pnpm --filter @archipelago/api openapi:generate` (rerun) | 0    | `openapi.json`, `generated/index.ts` and `generated/types.gen.ts` are byte-identical before and after: no drift |
| `shasum -a 256` of the 6 hashed test files                | 0    | all 6 match `tests.md` v2                                                                                  |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                       | Passing |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `sign-out.spec.ts` "hashes the token, looks the session up by hash and revokes it in one transaction". `auth-sign-out.e2e-spec.ts` "a live session (AC-1)": 204 with an empty body and `revokedAt` = now; access token → 401; refresh token → 401; generation unchanged. Int `revoke` "stamps revokedAt and touches nothing else" | yes |
| AC-2 | `sign-out.spec.ts` "changes nothing and returns null" (unknown / revoked / superseded). e2e "nothing to revoke (AC-2)": 4 cases, including sign-out twice in sequence. Int: an already revoked row keeps its `revokedAt` | yes |
| AC-3 | `sign-out.spec.ts` "expiry limits": the boundary millisecond and 1 ms before it, for both limits. e2e "an expired session (AC-3)" | yes |
| AC-4 | e2e "request validation (AC-4)": 5 field-error cases including 1026 UTF-16 units, 5 non-object bodies, no body, an extra property, and 1024 units accepted (ASCII and emoji) | yes |
| AC-5 | `sign-out.spec.ts` "returns null without throwing when a concurrent request won the row". Int: revoke+rotate race and two concurrent revokes. e2e "concurrency (AC-5)" | yes |
| AC-6 | `auth.controller.spec.ts` "AuthController.signOut" (3 cases). e2e "logging (AC-6)": exactly `{ userId }`, and no token, hash or session id in `logs.raw()`; no line on a no-op or a 400 | yes |
| contract | `openapi.e2e-spec.ts`: `signOut` with 204 and 400, request `$ref RefreshSessionRequestDto`, no 401 and no security | yes |

## Findings

| #   | Severity     | Part  | File:line      | Finding                                                                                                                                                                                                               | Fix                                                                                                                                       |
| --- | ------------ | ----- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Scope | `README.md:74` | The working tree has a one-line README change (`THROTTLE_KEY_SECRET` setup note). It belongs to the throttling work (US-01-12-api), not to sign-out, and neither the plan nor `implementation.md` lists it. | The human decides whether it goes into this story's commit or a separate `docs:` commit. It is harmless and accurate. |

Correctness, boundaries, security, contract and readability have no other findings:

- **Correctness:** the code follows spec "Domain rules" steps 1–5 and plan Changes #1–#7
  exactly. No deviations, no stubs left (`not implemented` is gone from `sign-out.ts` and the
  adapter).
- **Boundaries:** the use case depends only on ports (`UnitOfWork`, `Clock`,
  `SessionRepository`, `RefreshTokenGenerator`). The lifetime rule stays in
  `domain/session-lifetime.ts` and the SQL has none (api-patterns §8). The write is one
  conditional `updateMany` inside one Unit of Work (api-patterns §1). The `app` schema is the
  only one touched, and there is no migration.
- **Security:** the route has no guard by design (C1). Every well-formed request gets `204`, so
  the endpoint cannot be used to probe tokens (C2). The log carries only `userId`, an ADR-007
  allowlisted ID, and the e2e test proves that the token, its hash, the access token and the
  session id never appear (AGENTS.md §7). Input is validated by the global pipe through the reused
  DTO. No secrets are in the diff. `sessionGeneration` is never written (ADR-010).
- **Contract:** the generated `openapi.json` and the client types match the spec. ADR-004 does
  not apply, because no form mirrors `refreshToken`.
- **Readability:** `SignOut` is 30 lines, built the same way as `RefreshSession`. The controller
  field is named `signOutSession` to avoid clashing with the handler name, which is clear.

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §8 "Authentication of protected routes", append a
  bullet:
  `- Ending one session is a conditional write: \`SessionRepository.revoke({ sessionId, currentHash, now })\` sets only \`revokedAt\` where the id, the current hash and \`revokedAt IS NULL\` all match, and returns \`false\` when a concurrent refresh or revoke won. The use case revokes only a session that \`sessionState\` calls \`active\`, so an expired row is never stamped. A revoked row is already \`invalid\`, so the guard and refresh need no change. Sign-out never bumps \`sessionGeneration\`; that is only for revoking every session (ADR-010, US-01-05-api).`

## For the human

- **Residual race (spec-review F1, plan Impact):** if a refresh wins against a concurrent
  sign-out, the rotated session stays live until its idle or absolute limit. The api cannot close
  this gap without the new token. US-01-05-web must sign out with the token it holds *after* any
  refresh it has in flight, or must not run the two concurrently. Carry this into that story's
  clarification.
- **No throttle** on an unauthenticated route (C3, decided). It costs one SHA-256 and one indexed
  lookup per call, so the risk is low. Revisit if abuse shows up.
- **Generated schema name:** the BFF sees `RefreshSessionRequestDto` as the sign-out body (A1).
  This is a naming detail only.
- **Commit scope:** decide about the `README.md` line (Finding 1).
