---
artifact_type: specification_review
story: US-01-05-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-18T11:00:46Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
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
---

# US-01-05-api — Spec review

## Verdict

PASS — the spec covers both story ACs and every clarification decision (C1–C3, Q3, A1, A2 with a
justified refinement), stays inside `identity`, and every AC has a named test; only non-blocking
notes remain.

## Findings

| #   | Severity     | Area             | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                                                  |
| --- | ------------ | ---------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Security / Risk  | AC-5, Persistence → Concurrency  | When a refresh wins the race, sign-out is a no-op and the `auth_session` row stays live with the new refresh token until it expires (≤ 7 days idle). This is accepted by A2 (the BFF holds the only copy and discards it), but SES-AC-05/06 say the server-side session is invalidated; the spec states the no-op but not this residual.                          | Name the residual in the spec (or Open points) so US-01-05-web knows sign-out must not run concurrently with its own refresh, or must sign out with the token it ends up holding. No API change needed. |
| F2  | non-blocking | Size and quality | Acceptance criteria              | 6 ACs, while `story_rules.small` says at most 5. The story itself has 2 ACs; the spec split edge cases (expired, validation, concurrency, logging) into their own ACs as Testability requires, and scope did not grow.                                                                                                                                           | None required; AC-3 could merge into AC-2 if the count matters.                                                                                                                                       |
| F3  | non-blocking | Contract         | Request DTO, Open points         | Reusing `RefreshSessionRequestDto` puts that schema name on the `signOut` operation in OpenAPI and the generated client. Shape and rules are identical (A1), and the spec flags it.                                                                                                                                                                             | Optional: keep as is, or let planning decide on a neutral name; either is consistent with A1.                                                                                                        |

## Checked

- Coverage: OK — story AC-1 → spec AC-1; story AC-2 → AC-2, AC-3, AC-4; C1 (body token, no guard), C2 (always `204`, `400 validation_failed`), C3 (no throttle, one `info` with `userId`) → AC-6; Q3 (current row, `sessionGeneration` unchanged) → AC-1; A1 → Request DTO; A2 → AC-5; every Spec-checklist item present (operationId, `@HttpCode(204)`, OpenAPI responses, regenerated client, use case, port method, unit/int/e2e tests).
- Testability: OK — each AC observable alone (status, `revokedAt`, `sessionGeneration`, log line); edge cases (unknown, revoked, superseded, expired at the boundary millisecond, 1024/1025 UTF-16 units, concurrency) have their own AC or test rows. F2.
- Faithfulness: OK — SES-03, SES-AC-05, FR-004, BR-003, D-01-24, ADR-010 Consequences ("US-01-05-api (logout revokes the current row)"). AC-3 (expired row stays unrevoked) follows story AC-2 "nothing changes"; the A2 refinement is explained and keeps lifetime rules out of SQL (api-patterns §8). Nothing added beyond story, rules and decisions.
- Boundaries: OK — `identity` only (application use case, port method, Prisma adapter, presentation controller); no cross-module access, no migration, no outbox, `app` schema only; logger stays in `presentation/` like the sign-in `warn`; the conditional `updateMany` mirrors existing `rotate`.
- Security: OK — authorization stated (possession of the refresh token; no ownership check; uniform `204` prevents token probing); log fields `{ userId }` only, no token, hash or `sessionId` (AGENTS.md §7, ADR-007); no cookie/CSRF effect in the api layer. F1.
- Contract: OK — no web form mirrors `refreshToken`, so no shared vector set is needed (ADR-004); `openapi:generate` and `openapi.e2e-spec.ts` drift check named. F3.
- Conventions: OK — error format ADR-008, logging ADR-007, time via `Clock` (ADR-006), UoW per api-patterns §1, validation pipe per §7; nothing new invented.
- Size and quality: OK — one capability, one module, no speculative layers. F2.
- Risk: OK — `risk: high` in story and spec; matches `story_rules.risk` ("touches authentication, sessions").
