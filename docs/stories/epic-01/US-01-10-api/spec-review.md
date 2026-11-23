---
artifact_type: specification_review
story: US-01-10-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T15:15:12Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f1671dd2dd8e }
---

# US-01-10-api — Spec review

## Verdict

PASS — every story AC, clarification decision (D-01-34, C1, A1, Q4) and checklist item is
specified testably within `identity`, consistent with ADR-004/006/007/008/009/010 and
api-patterns §1, §7–§9; only clarity nits remain.

Staleness: all inputs match the versions and commits the spec records (no uncommitted changes to
project documents). No `dependency_spec` (api story).

## Findings

| #  | Severity     | Area        | Spec location                     | Finding                                                                                                                                                                                                                                                                                          | Fix                                                                                                                                                                          |
| -- | ------------ | ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 | non-blocking | Testability | AC-4 "no password hash is computed" vs AC-6 | AC-4 says "in every case … no password hash is computed", but a token that passes the pre-check and is consumed by a concurrent request before the transaction (AC-6 loser) does get hashed and answers `422 password_reset_link_invalid`. The two ACs are consistent only if AC-4 means "invalid/expired at pre-check". | Planning/tests scope AC-4's "no hash" assertion to a token already invalid or expired at request time (unit test: pre-check failure never calls `hasher.hash`); AC-6 covers the race. |
| F2 | non-blocking | Faithfulness | Use case step 1 (`now` once)      | `now` is read before the Argon2 hash and reused for the in-transaction re-decision and `consumedAt`, so validity is judged at request receipt; a token within hashing time (~hundreds of ms) of `expiresAt` can be consumed slightly after it. Defensible reading of RESET-02 "strictly before expiry" (verify precedent also takes `now` before its transaction) and stated explicitly. | None required; implementation keeps exactly one `clock.now()` call so the FakeClock boundary tests (`now == expiresAt` → expired) stay deterministic.                            |

## Checked

- Coverage: OK — story AC-1→AC-1, AC-2→AC-2+AC-3, AC-3→AC-4, AC-4→AC-5, AC-5→AC-6; D-01-34 (verify email, clear `sign_in` account counter only), C1 (no throttle, no `X-Client-Ip`), A1 (`204`, two `422` codes), Q4 (lock/decide/conditional consume, revocation per ADR-010, reuse allowed, RESET-05 null hash) and every Spec-checklist line are present; AC-7 (logs) comes from the checklist.
- Testability: OK — each AC names observable rows/statuses; errors, boundary (`now >= expiresAt`), superseded, consumed, validation, rollback and concurrency each have their own AC; F1 is a wording nit.
- Faithfulness: OK — nothing beyond RESET-02..05, RESET-AC-02/05–10, SES-AC-12, BR-002/003/004, D-01-11/30/34; pre-check justified by C1 + ADR-009 cost; no notification email (out of scope); F2 noted.
- Boundaries: OK — single module `identity`, no `contracts/` or workflow change, validators reused from `presentation/account-field.validators.ts`, no Prisma types in DTOs, no schema change, `app` schema only, no after-commit side effects. Lock order token → `users` → `sign_in` account counter is consistent with sign-in (`users` → sessions → counters, api-patterns §9) and with `IssuePasswordResetEmail` (token rows, then an FK insert taking only `KEY SHARE` on `users`, compatible with the reset's non-key `UPDATE`).
- Security: OK — public endpoint, token possession is the authorization, identical `422` for every non-matching token, no credential in the response, all sessions revoked + generation bumped in the same transaction (ADR-010 invariant on `SessionRepository.rotate`), logs carry `userId` only (ADR-007).
- Contract: OK — `password` / `passwordConfirmation` reuse `passwordVectors`, `passwordConfirmationVectors`, `passwordConfirmationPassword` (exist in `@archipelago/shared/validation-vectors`); `token` is not a typed form field, no vector set needed; OpenAPI regenerated with drift test.
- Design (web): n/a (api story).
- Conventions: OK — `422` business refusal per ADR-008 and verify-email precedent; `Clock` per ADR-006; `updated_at = now()` follows `advanceSessionGeneration`; no new project-wide convention.
- Size and quality: OK — one endpoint, one use case, three small port additions, no migration; Open points leave only a domain-function reuse choice to planning.
- Risk: OK — `high` (authentication, sessions; story_rules.risk `high_when` first bullet); matches story.md.
