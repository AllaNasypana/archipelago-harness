---
artifact_type: specification_review
story: US-01-09-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T12:40:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Spec review

## Verdict

PASS. Every story AC, clarification decision and Spec-checklist item is covered by testable ACs
that respect the module, outbox, throttle and logging patterns. The claims about existing code
were checked against `apps/api` and hold. The findings below are non-blocking; F1 and F2 are
design choices the human should see at HUMAN_SPEC_APPROVAL.

## Findings

| #  | Severity     | Area         | Spec location                                    | Finding | Fix |
| -- | ------------ | ------------ | ------------------------------------------------ | ------- | --- |
| F1 | non-blocking | Coverage     | Domain rules → Cooldown storage                  | The clarification's Spec checklist expected cooldown storage with a "migration in `app`". The spec instead reuses the `password_reset` account counter (`app.throttle_counters`, HMAC of the normalized email) and adds no migration for it. This meets D-01-33, which only requires a key on the HMAC of the normalized email and not the user row. I checked the mechanics against `attempt-counter.ts` and `prisma-attempt-counter-repository.ts`: `reserve` sets `lastFailureAt = now` and `expiresAt = now + expiry`, so with expiry ≥ 60 s the row outlives the cooldown. The cost is coupling: the cooldown now depends on the policy staying success-counting and never cleared. | No spec change needed. The human confirms this deviation from the checklist at HUMAN_SPEC_APPROVAL. If it is promoted (Open point 1), api-patterns §9 must state the coupling. |
| F2 | non-blocking | Boundaries   | Cooldown storage → `AttemptThrottle.lockCounter` | api-patterns §9 says "a new use case adds a policy, not a new mechanism", and `lockCounter` adds a public method to `AttemptThrottle`. It only reads existing rows under lock, through the existing `lockOrCreate`, and it is justified. Without it, `Retry-After` could not take the larger of a client-scope throttle wait and this email's cooldown, as AC-6 requires. Using `Reservation.account.previous` would not work, because `reserveInTransaction` throws before it returns. | Keep it. Record it with Open point 1 when the pattern is promoted. |
| F3 | non-blocking | Testability  | AC-6 last bullet; Tests and fixtures             | The concurrency case sits under AC-6 (throttle), but the cooldown enforces it (AC-5). The planned int test asserts "one event and one `PasswordResetCooldownError`", and that proves nothing for an unknown email, where no event exists either way. Story AC-4 says "identically for known and unknown". | Move the bullet to AC-5, or reference it from there, and have it assert one acceptance and one `429`/cooldown error for both a known and an unknown email. |
| F4 | non-blocking | Testability  | AC-6 sequence                                    | "Requests 1–6 within the counter life are accepted" matches the `verification_resend` int test (6th accepted request starts 900 s; `request-verification-email.int-spec.ts:142`). However, it leaves out that consecutive requests must be ≥ 60 s apart, or the cooldown refuses them first. The story's "5 per email" means 5 free, after which the 6th accepted request starts the wait. | State that the sequence assumes requests ≥ 60 000 ms apart, and that "5 free" means the 6th accepted request starts the 900 s wait. |
| F5 | non-blocking | Conventions  | Outbox handler                                   | The handler log message is `password reset email ${outcome}`. ADR-007 asks for a constant message that is never interpolated with data. `outcome` is a closed `'sent' \| 'skipped'` enum and the existing `VerificationEmailRequestedHandler` does the same, so this is consistent with current code. | Optional. Name the two constant messages explicitly; AC-3 already does. |

## Checked

- Coverage: OK. Story AC-1 → spec AC-1, AC-2 → AC-2 and AC-3, AC-3 → AC-4, AC-4 → AC-5 and AC-6, AC-5 → AC-7. D-01-33, C1–C3, A1 and every Spec-checklist item are present; F1 notes the one deviation.
- Testability: OK. Each AC can be tested on its own, and boundaries are given (60 000 ms exact, `Retry-After ≥ 1`, expiry exclusive, 6th → 900 s). See F3 and F4.
- Faithfulness: OK. RESET-01/02, RESET-AC-01–04, BR-004, BR-005, FR-006, NFR-004 and NFR-008 are met. The PRD adds no conflicting reset rule. The `≥ 60` expiry guard and `lockCounter` follow from the D-01-33 design; nothing beyond the story was invented. RESET-05/GOOG-AC-12 correctly stay with US-01-17-api.
- Boundaries: OK. All of it is inside `identity`, with no cross-module import. The event payload is `{ ids.userId, locale }` only (D-01-12). Email is sent after commit through the outbox, and the new table is in the `app` schema. `findCredentials` does not filter on `password_hash` (verified). See F2.
- Security: OK. The route is public by design, with no account data in the response. Answers are identical for known and unknown emails, and the throttle and cooldown are keyed on the HMAC. Only the token hash is stored, under a unique index. Logs carry `userId` or allowlisted throttle fields only, and NFR-004 has a log-capture test.
- Contract: OK. The `emailVectors` (US-01-03-api) set is iterated at DTO level, and no new mirrored rule needs a vector set. `operationId`, `204`, `400` and `429` + `Retry-After` follow ADR-008 and api-patterns §7. Regenerating OpenAPI and the client is required.
- Design (web): n/a (api story).
- Conventions: OK. Errors follow ADR-008, IDs ADR-005 (`uuidv7()`), time comes from `Clock` (ADR-006), and logging follows ADR-007 (see F5). No new project-wide convention is introduced.
- Size and quality: OK. There is one module and one endpoint, plus a handler, a table and a policy. It is near the upper bound but cohesive.
- Risk: OK. `high` matches `story_rules.risk`: Prisma migration, outbox, authentication flow.
