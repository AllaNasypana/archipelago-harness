---
artifact_type: test_report
story: US-01-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-18T11:25:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 67528c7c4569 }
feedback:
  - at: 2026-11-18T11:20:44Z
    from: IMPLEMENTATION
    key: test_gap
    artifacts:
      - { path: docs/stories/epic-01/US-01-05-api/implementation.md, version: 1 }
    blocking_issues:
      - "pnpm --filter @archipelago/api typecheck fails: auth.controller.spec.ts controllerWith builds AuthController with 2 args (TS2554); the test file is hashed in tests.md, so TEST_FIRST must add a stub SignOut as the 3rd argument."
---

# US-01-05-api — Test report

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | apps/api/src/modules/identity/application/sign-out.spec.ts | hashes the token, looks the session up by hash and revokes it in one transaction | unit |
| AC-2 | sign-out.spec.ts | changes nothing and returns null: unknown token / revoked / superseded (it.each) | unit |
| AC-3 | sign-out.spec.ts | expiry limits: null at absolute deadline and at 7 idle days; revokes 1 ms before each (it.each) | unit |
| AC-5 | sign-out.spec.ts | returns null without throwing when a concurrent request won the row | unit |
| AC-6 | apps/api/src/modules/identity/presentation/auth.controller.spec.ts | AuthController.signOut: logs one line with exactly { userId }; no log on null; rethrows failure unchanged | unit |
| AC-5 | apps/api/src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts | revoke: stamps revokedAt only; false on wrong hash; false on revoked row keeping revokedAt; concurrent revoke+rotate; two concurrent revokes | int |
| AC-1 | apps/api/test/auth-sign-out.e2e-spec.ts | a live session: 204 empty body + revokedAt = now; access token 401; refresh token 401; sessionGeneration unchanged | e2e |
| AC-2 | auth-sign-out.e2e-spec.ts | nothing to revoke: unknown, already revoked, superseded, twice in sequence | e2e |
| AC-3 | auth-sign-out.e2e-spec.ts | an expired session: absolute limit, exactly 7 idle days, still revokes 1 ms before idle limit | e2e |
| AC-4 | auth-sign-out.e2e-spec.ts | request validation: field errors (5 cases incl. 1026 UTF-16 units), non-object bodies (5), no body, extra property, 1024-unit accepted (ASCII and emoji) | e2e |
| AC-5 | auth-sign-out.e2e-spec.ts | concurrency: sign-out racing refresh; two simultaneous sign-outs | e2e |
| AC-6 | auth-sign-out.e2e-spec.ts | logging: one line with only userId and no secret; no line for no-ops and 400 | e2e |
| contract | apps/api/test/openapi.e2e-spec.ts | describes POST /api/v1/auth/sign-out as signOut ... (US-01-05-api AC-1, AC-4) | e2e |

No vector set (spec "Shared vectors": ADR-004 does not apply).

## Stubs

Files created or edited only so tests compile (IMPLEMENTATION fills or keeps them):

- `apps/api/src/modules/identity/application/sign-out.ts` (new): `SignOut` with the planned constructor and `execute`, which rejects with `not implemented`.
- `apps/api/src/modules/identity/application/session-repository.ts`: `RevokeSession` and abstract `revoke` (final port shape, Changes #1).
- `apps/api/src/modules/identity/infrastructure/prisma-session-repository.ts`: `revoke` rejects with `not implemented` (IMPLEMENTATION writes the `updateMany`).
- `apps/api/test/support/identity-fakes.ts`: `FakeSessionRepository.revoke`, `revokeResult`, `revocations` (plan Changes #6, pulled forward because the unit tests need it; hashed below, so IMPLEMENTATION keeps it as is).

Not stubbed: the controller handler and module wiring of `SignOut` (adding the constructor parameter without the provider would break every e2e app). In v1 the `AuthController.refresh` helper `controllerWith` still passed two constructor arguments; v2 passes `{} as unknown as SignOut` as the third (refresh tests never call it).

## Red run

v1 run (before IMPLEMENTATION):


- `pnpm --filter @archipelago/api test`: exit 1, 12 failed / 399 passed. sign-out.spec.ts: 9 fail with `not implemented`; auth.controller.spec.ts: 3 fail with `controller.signOut is not a function`.
- `pnpm --filter @archipelago/api test:int`: exit 1, 5 failed / 95 passed. All 5 new `revoke` tests fail with `not implemented`.
- `pnpm --filter @archipelago/api test:e2e`: exit 1, 26 failed / 119 passed. auth-sign-out.e2e-spec.ts: every test fails because the route does not exist (`expected 404 to be 204/400`, `expected 200 to be 401` for the access token still accepted); openapi: `expected undefined to be 'signOut'`. The existing suites and the drift check stay green.
- `pnpm --filter @archipelago/api lint`: clean.

v2 re-entry run (2026-11-18, implementation in place): no behavior is missing, so no test is red.

- `pnpm --filter @archipelago/api typecheck`: exit 0 (was 1 × TS2554 at auth.controller.spec.ts:12).
- `pnpm --filter @archipelago/api lint`: exit 0.
- `pnpm --filter @archipelago/api test`: exit 0, 33 files / 411 tests passed.
- `pnpm --filter @archipelago/api test:int`: exit 0, 14 files / 100 tests passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 8 files / 145 tests passed.

## Green on entry

Every test in the table passes on this re-entry: IMPLEMENTATION v1 delivered `SignOut`, `PrismaSessionRepository.revoke`, the `POST /api/v1/auth/sign-out` handler, module wiring and the OpenAPI/client regeneration. The only change in v2 is the compile fix in `auth.controller.spec.ts`; no test assertions changed.

## Feedback addressed

| Blocking issue | Change |
| -------------- | ------ |
| typecheck TS2554 in `auth.controller.spec.ts` `controllerWith` (2 args) | Added `{} as unknown as SignOut` as the third `AuthController` argument; typecheck now exits 0. Hash re-recorded. |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/api/src/modules/identity/application/sign-out.spec.ts | 84447560c96cdfc4ae4bb97f1eddde8cd52006dcd9dcffe75930af95b6fb1dfd |
| apps/api/src/modules/identity/presentation/auth.controller.spec.ts | a4c311ab618bb1f59a42a6f1a14eed99b21fd362435f25122fa6aee4f6cec258 |
| apps/api/src/modules/identity/infrastructure/prisma-session-repository.int-spec.ts | 3b0160881b8793526a171184836616b68c00fbfab5b901006090582b9adba5a7 |
| apps/api/test/auth-sign-out.e2e-spec.ts | 65b5788f9d55df34dc6a36571961dece7a50a4c2e6f66469dfaf8028aff796e8 |
| apps/api/test/openapi.e2e-spec.ts | ee8e7b0248c55ac5e0e4ea4b76327419e3402634e08c99acf53569b896aebc16 |
| apps/api/test/support/identity-fakes.ts | 2896924ee2370fd9089e019c4a2fe30373165fa27e8b9f10aea3257f4ea0f27a |
