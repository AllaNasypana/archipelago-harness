---
artifact_type: specification_review
story: US-01-06-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-19T14:39:43Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 24 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: e0465dff97ba }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
---

# US-01-06-api — Spec review

## Verdict

PASS: the spec covers every story AC and clarification decision (D-01-29, D-01-30, C1–C3, A1, A2)
and every Spec-checklist item. Its design follows the identity/outbox/email patterns and
ADR-005–008. No finding blocks it. The findings below are small precision fixes, plus the two
items the human must decide at the gate (Open points 1 and 6).

## Findings

| #   | Severity     | Area         | Spec location                             | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                      | Fix                                                                                                                                                                                                                                                                                                            |
| --- | ------------ | ------------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | AC-3, Test levels                         | AC-3 says the recipient address never appears "in … an error message". No one can enforce that for errors from a third party: nodemailer rejection errors may quote the recipient in `message`. What actually protects the address is `describeError`/`lastErrorOf`, which keep only class and code (`src/common/error-description.ts`), plus Application step 3. The test matrix checks log capture but never `outbox_events.last_error` after a failed send. | Limit AC-3 to errors this story creates and to what is stored or logged (log lines, `last_error`). Add an integration assertion: after the sender throws an error whose message contains the address and the link, neither `last_error` nor the logs contain them.                                             |
| F2  | non-blocking | Testability  | AC-6, Test levels                         | "`email_verified_at` is written once" cannot be observed when the parallel requests share one FakeClock instant, because every write would store the same value.                                                                                                                                                                                                                                                                             | Name the evidence, for example: the number of rows `markEmailVerified` reports as updated across the N requests is exactly 1, or each request reads a different clock instant and the stored value is the winner's.                                                                                            |
| F3  | non-blocking | Contract     | Endpoints, OpenAPI                        | The decorator list leaves out `@HttpCode(204)`. Without it, NestJS answers a POST with `201`, so the documented `204` would not hold. The precedent is `signOut` in `auth.controller.ts`.                                                                                                                                                                                                                                                    | List `@HttpCode(204)` with the decorators.                                                                                                                                                                                                                                                                     |
| F4  | non-blocking | Faithfulness | Open point 1, AC-5                        | D-01-30 defines `verification_link_invalid` as "unknown or already used". The spec also maps superseded (invalidated) tokens to it, whatever their expiry. BR-004 ("a new token invalidates prior unused ones") supports this, and the spec raises it for the gate, so it is not a clarification gap.                                                                                                                                        | The human confirms it at HUMAN_SPEC_APPROVAL. Once confirmed, record it in D-01-30 so US-01-06-web and US-01-14-api read the same rule.                                                                                                                                                                        |
| F5  | non-blocking | Design       | Email content (en HTML, uk HTML)          | The HTML copy says "Select the button below" / «Натисніть кнопку нижче», but the markup is a plain `<a>`, and the spec gives no button styling beyond "inline styles only". The plain-text body says "Open the link below".                                                                                                                                                                                                                  | Either say the anchor gets inline button styling, or word the HTML copy as a link. The human approves the final wording at the gate (C3).                                                                                                                                                                      |
| F6  | non-blocking | Coverage     | Concurrency, "Accepted race"              | The race note covers only "verify first, then issue". The reverse order is not described: the handler's `issue` invalidates T1, and while that transaction is open the user posts T1. The POST waits on the row lock, then answers `verification_link_invalid` even though the user just clicked a fresh link, and the new email is still in transit. This follows from at-least-once delivery (D-01-12) and is acceptable, but it is not written down. | Add this order to the accepted race so the planner and the web story (EV-07 recovery state) know it can happen.                                                                                                                                                                                              |

## Checked

- Coverage: OK. Story AC-1–AC-5 map to spec AC-1–AC-6. D-01-29 → AC-7 and Configuration. D-01-30 → AC-4/AC-5. C1, C2 and C3 → Out of scope, AC-2 and Email content. A1, A2 → Authorization and Email content. Every Spec-checklist item is present. See also F6.
- Testability: F1, F2. Every other AC is observable and has its own test level, including the exclusive `now == expiresAt` boundary.
- Faithfulness: OK, with F4 for the gate. Nothing contradicts BR-004, EV-01–EV-07, epic §7.3/§7.4/§7.8 or FR-005. AC-7 is backed by D-01-29. No GET route (EV-03, EV-AC-04).
- Boundaries: OK.
  - Everything stays in `identity`, and only the `app` schema changes.
  - The handler extends the `OutboxHandler` port, and `IdentityModule` imports `EmailModule` as api-patterns §5 describes.
  - The email is sent after commit (AGENTS.md §3.10).
  - The FK uses `ON DELETE RESTRICT` with a schema-only back-relation (api-patterns §6).
  - Lock order is tokens → users. The handler's FK insert takes only a KEY SHARE lock, which `UPDATE users` does not conflict with, so there is no deadlock.
- Security: OK.
  - The POST is stated as public (A1), and only the token's SHA-256 hash is stored.
  - The token travels in the body only and never reaches the outbox payload (D-01-12).
  - Logs carry `userId` only (ADR-007, NFR-004), and `last_error` stores class and code only. See also F1.
  - No rate limit, per C1.
  - The constant-time comparison exemption (epic §7.3) is justified.
- Contract: F3. ADR-008: `422` is used for business refusals, with no `fieldErrors` except on `400`. "No shared vectors" is justified: the web page mirrors no Zod rule for the token (ADR-004).
- Design (web): not applicable (api).
- Conventions: OK.
  - ID `uuidv7()` (ADR-005); `Clock` for every rule and a `created_at` default `now()` (ADR-006).
  - Error format per ADR-008 and log format per ADR-007.
  - The UTF-16 transport bound matches `RefreshSessionRequestDto`.
  - `WEB_BASE_URL` is parsed in the `parseEmailConfig` style (api-patterns §2). No new project-wide convention.
- Size and quality: OK, but at the upper edge: new table and migration, handler, email copy, config and endpoint, all in one module. Seven spec ACs refine the story's five. No speculative layers.
- Risk: OK. `risk: high` matches `story_rules.risk.high_when`: an `app` migration, authentication, and outbox handling.
