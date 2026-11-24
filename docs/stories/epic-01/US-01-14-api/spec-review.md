---
artifact_type: specification_review
story: US-01-14-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T06:50:20Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-14-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
---

# US-01-14-api — Spec review

## Verdict

PASS — every story AC and clarification decision is covered by a testable AC and a design that
fits the module, Unit of Work, outbox and throttle patterns; the findings below are for the human
at HUMAN_SPEC_APPROVAL and for planning.

## Findings

| #  | Severity     | Area        | Spec location                         | Finding | Fix |
| -- | ------------ | ----------- | ------------------------------------- | ------- | --- |
| F1 | non-blocking | Conventions | Configuration                         | `RESEND_*` departs from api-patterns §9 (`<POLICY>_*` → `VERIFICATION_RESEND_*`). The spec flags it and keeps C2. The bare prefix is also ambiguous next to the password-reset resend cooldown still to come (RESET-02, US-01-09-api). | Human confirms `RESEND_*` or allows `VERIFICATION_RESEND_*` at the gate. Either choice is fine for the plan. |
| F2 | non-blocking | Coverage    | Domain rules → use case, A1 vs C4     | The check order changes from A1 (cooldown, then throttle) to throttle, then cooldown, so that C4 (larger wait wins) holds. The result is still "a refused request changes nothing", because the transaction rolls back. When both waits apply, the `warn` line is also written now. The deviation is explained in the spec. | No spec change. The human should note it at the gate. |
| F3 | non-blocking | Testability | Request DTO, AC-1                     | `locale` is `@Allow()` `unknown`, but `NewOutboxEvent.locale` is `string` and `normalizeLocale(locale?: string)` expects a string. A non-string value such as `42` must become `undefined` before `enqueue`, as `RegisterAccount` does. The AC-1 outcome (`en`) is already stated. | The plan names this conversion, and a test sends a non-string `locale`. |
| F4 | non-blocking | Boundaries  | AttemptThrottle in caller's tx        | `reserve` delegates to a new tx-taking variant that runs after the `users` lock. That extends a binding §9 rule ("reserve … in one Unit of Work … before any lookup"). Open point 1 already plans to promote it. | The plan keeps the behavior of `sign_in` and `registration` unchanged, with their existing tests as the proof. It also adds the §9 wording at HUMAN_ACCEPTANCE. |
| F5 | non-blocking | Testability | AC-7                                  | The loser of a race gets "429 (cooldown)". But when the winner's reservation starts a throttle wait (the 6th resend on an account), the loser gets the throttle's longer `Retry-After` (C4). | The test asserts `429 rate_limited` with `Retry-After` ≤ 60 only when the throttle is below its limit. |
| F6 | non-blocking | Contract    | Out of scope; Open point 3            | No read model exposes the remaining cooldown: `GET /account` is unchanged. The web side (EV-AC-06 "unavailable until 60 seconds", EV-AC-09 "eligible resend action", UI-13 "resend cooldown", D-01-32 affects US-01-08-web) learns the wait only from a `429` `Retry-After`. That is not wrong for this story, and inventing a field would be unfaithful. | Take this to US-01-08-web CLARIFICATION. If the page must show a cooldown on load, that is an api contract gap (`web_depends_on_api`). |
| F7 | non-blocking | Faithfulness | Open point 4                         | A registration event still retrying can be dispatched after a resend event and supersede the newer link. AC-1 and EV-AC-07 still hold, but "the newest email's link works" is not guaranteed while the outbox is behind. This follows from D-01-12. | No change. Human awareness only. |

## Checked

- Coverage: OK. Story AC-1…5 map to spec AC-1…5. C8 adds AC-6 and C7 adds AC-7. Every item of the clarification's spec checklist is mapped, and test design is deferred to the plan as allowed (F2).
- Testability: OK. Boundaries are stated: exactly 60 000 ms, ceil with minimum 1, the 6th and 21st reservation, expiry 3600 s. Error and edge cases each have their own AC (F3, F5).
- Faithfulness: OK. Everything traces to BR-004, EV-04/07, EV-AC-06/07/12, NFR-008, D-01-04/12/16/24/29/30/32 and C2–C8, with no contradiction of BRD, epic or PRD (F7).
- Boundaries: OK. Everything stays in `identity`; registration changes only through `AccountRegistration.create` inside the existing workflow UoW, with no new cross-module dependency. Email goes through the outbox after commit, the migration is `app` only, and no Prisma types appear in DTOs (F4).
- Security: OK. `SessionGuard` and own account only; no token, link or email in the request or the event. Logs carry IDs and allowlisted fields only (ADR-007, §6).
- Contract: OK. No mirrored validation rule, so "Shared vectors: none" is justified. The OpenAPI operation, `Retry-After` and `X-Client-Ip` are documented, and the client is regenerated (F6).
- Design (web): n/a (api).
- Conventions: OK. ADR-006 (Clock, timestamptz), ADR-007 and ADR-008 apply (new code `email_already_verified` is allowed). No new project-wide convention (F1).
- Size and quality: OK. One endpoint, one column, one handler, one policy. The throttle extension is needed for D-01-32 and C4.
- Risk: OK. `high` matches `story_rules.risk`: a Prisma migration, an outbox change, and touched session-protected code.
