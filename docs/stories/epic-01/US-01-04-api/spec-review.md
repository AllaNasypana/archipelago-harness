---
artifact_type: specification_review
story: US-01-04-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T08:41:19Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 17 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 1963cf3db0b5 }
---

# US-01-04-api — Spec review

## Verdict

PASS. Every story AC and clarification decision (C1–C5, A1, D-01-24) is covered by testable ACs.
The design keeps the module boundaries, ADR-008, ADR-010 and api-patterns §1/§7/§8. Refresh
rotation is a correct atomic conditional update under `READ COMMITTED`. The findings below are
non-blocking and can be settled in planning or at HUMAN_SPEC_APPROVAL.

## Findings

| #  | Severity     | Area                    | Spec location                                                     | Finding | Fix |
| -- | ------------ | ----------------------- | ----------------------------------------------------------------- | ------- | --- |
| F1 | non-blocking | Faithfulness (Q6)       | Ports → "Why the limits are not in the `WHERE`"; checklist trace  | Q6 (answered-from-repo, not a human answer) worded the limits as part of the guard's query. Taken literally, that conflicts with C1 / D-01-24 (a human decision): a row filtered out by limits cannot be told apart from an unknown or revoked one. The spec resolves this in favor of C1. It keeps one read and moves the rule into pure `sessionState` (api-patterns §9: "the curve lives only in `domain/`, never in SQL"). The effect Q6 asks for (refuse past either limit) is kept. This is consistent with the clarification's intent. | None needed. The human should see this deviation at HUMAN_SPEC_APPROVAL. The trace row "same limits in one query" could say "same limits on the one read". |
| F2 | non-blocking | Conventions / ADR       | Open points → "Promote at HUMAN_ACCEPTANCE"                       | ADR-010 (Accepted), Decision → Guard, says "Any failure → `401 session_invalid` (ADR-008)". ADR-008's "401 is split by `code`" paragraph says "only `session_invalid` means 'session ended'". D-01-24 changes both for lifetime limits. ADR-008's code list is "typical", not closed, so adding the code is allowed. The promotion list names api-patterns §8 and web-patterns §7 but neither ADR. A later reader would find rules the code no longer follows. | Add ADR-010 and ADR-008 (the 401 paragraph) to the promotion note. The owner decides at acceptance between a "superseded in part by D-01-24" note and leaving it, so that the Accepted ADR is not silently out of date. |
| F3 | non-blocking | Persistence / ADR-010   | Ports → `findById` / `findByRefreshTokenHash`                     | The spec says each method is "one indexed query" that returns the session row **plus** `users.session_generation`. `isCurrent` today compares the generation in a relation filter (one statement). The schema has no `relationJoins` preview feature. A Prisma relation `select` returning the value may therefore run as two statements (both PK / unique lookups in one transaction). ADR-010 accepts "one indexed read per protected request". | The planner states how the single read is achieved (for example, a typed `$queryRaw` join) or explicitly accepts two PK reads in the one Unit of Work. Either way, no schema change. |
| F4 | non-blocking | Concurrency (C3, NFR-003) | Ports → `rotate` WHERE                                          | `rotate` re-checks `refresh_token_hash` and `revoked_at IS NULL`, but not `generation = users.session_generation`. This is safe today, because every generation bump also revokes open rows in the same transaction (ADR-010 sign-in; reset "the same way"). A concurrent sign-in therefore makes the loser match 0 rows. If a future bump did not revoke rows, a refresh racing it would answer `200` with credentials that are already dead (the guard and the next refresh refuse them). That fails closed, but the spec does not state the reliance. | Add one sentence: `rotate` relies on "every `sessionGeneration` bump revokes open rows in the same transaction" (ADR-010). US-01-10-api must keep this. |
| F5 | non-blocking | Security / behavior     | Errors; Open points → "Guard catch-all"                           | The guard maps any non-expired failure, including a database outage, to `401 session_invalid`. The BFF then ends the session on a transient DB error, while refresh answers `500` for the same cause. This behavior predates this story and is stated, and point (4) asked to confirm it. The inconsistency is still worth knowing for US-01-15-web. Related: Open points says "The BFF reads `sessionExpiresAt` for the real end". After a refresh, the real end is `min(absoluteExpiresAt, lastActivityAt + 7 days)`, so `sessionExpiresAt` is only the absolute cap. | Reword that sentence so `sessionExpiresAt` is described as the absolute deadline. Optionally mention both points in the US-01-15-web hand-off. |
| F7 | non-blocking | Testability             | Tests → note on e2e for the guard at a limit | The note offers "refresh with `FakeClock` just before the limit" as one way to get a live JWT. That works for the absolute limit only. A refresh resets `lastActivityAt`, and the JWT expires 15 minutes later, long before `lastActivityAt + 7 days`. The idle-limit guard cases of AC-4 (−1 ms and at the limit) are therefore reachable only by seeding `lastActivityAt` with `insertSession(...)` and issuing the JWT through `AccessTokenIssuer`. | State that the idle-limit guard e2e uses the seed + issue path. The planner must not pick the refresh path for it. |
| F6 | non-blocking | Testability             | AC-6                                                              | "No session is read or changed" cannot be fully observed over HTTP (a read leaves no trace). | Planner: assert "not changed" in e2e, and "use case not called" at the DTO / pipe level. Or reword AC-6 to "no session is changed". |

## Checked

- Coverage: OK. Story AC-1 → spec AC-1/AC-2; AC-2 → AC-3; AC-3 → AC-4; AC-4 → AC-5. C1–C5, A1,
  D-01-24, Q5 malformed body (AC-6) and Q8 logging (AC-7) are all present. Every clarification
  Spec-checklist item is traced, including the D-01-24 promotion.
- Testability: OK. The ACs are Given/When/Then with exact boundaries (C4: −1 ms and exactly at
  each limit, `>=`). Errors and precedence have their own AC (AC-5). The JWT-validity issue for
  guard tests at a limit is addressed. Minor: F6, F7.
- Faithfulness: OK. BR-003 and FR-003 (idle 7 d, absolute 30 d, rotation never extends, replaced
  → denied) were read in full. Nothing is added beyond story, BRD BR-003 / SES-02 / SES-AC-01/02/03/08/11,
  UI-03 or decisions. The out-of-scope list matches the clarification. Q6 mechanism: F1.
- Boundaries: OK. All changes stay in `identity`. No cross-module imports. `SessionSnapshot` is a
  plain read model, not a Prisma type. `app` schema only, no migration (Q7). No outbox (no side
  effect). The domain stays pure.
- Security: OK. Refresh has no guard, and the credential is the body token only, so no ids are
  taken from the request. The token is hashed as received. The OpenAPI response has
  `Cache-Control: no-store`. Nothing is logged on 2xx/4xx. The 500 path logs only via
  `describeError` (error class and code only, as checked in `src/common/error-description.ts`).
  `ValidationPipe` has `value: false`, so tokens are never echoed. AC-7 checks this with log
  capture. ADR-007 requires no access log, so "no log line on 2xx/4xx" does not conflict with it. Guard catch-all: F5.
- Concurrency: OK. Two concurrent refreshes: the second `UPDATE` waits on the row lock,
  re-evaluates `refresh_token_hash = currentHash` under `READ COMMITTED`, matches 0 rows and gets
  `session_invalid`. The session stays valid (C3). The int test runs two concurrent `rotate`
  calls. A sign-in racing a refresh makes the refresh match 0 rows (revoked) or leaves it
  superseded afterwards. The generation check against the user's current `sessionGeneration`
  happens in `sessionState` on the read, and is equivalent to today's `isCurrent` conditions
  together with the guard's claim checks. Reliance noted in F4.
- Lost refresh response (point 3): OK as stated. Signing after commit matches sign-in. The lost
  response is accepted by human decision C3 (no grace window). The BFF serializes refreshes
  (US-01-15-web).
- `isCurrent` replacement (point 2): OK. Its tests are rewritten against `findById` /
  `findByRefreshTokenHash` / `rotate` with the same conditions, not dropped (AGENTS.md §6).
- Contract: OK. `refreshSession` reuses `SignInResponseDto` (Q5). `400` / `401` are `ApiError`
  codes. The client is regenerated and the drift test is extended. Shared vectors: none needed,
  because no web form mirrors `refreshToken` (ADR-004).
- Conventions: OK. `session_expired` is a story-level code that ADR-008 allows (D-01-24). No new
  project-wide convention. ADR-010 wording: F2. Single read: F3.
- Size and quality: OK. One endpoint, one guard extension, and a port reshaped only as far as
  D-01-24 needs. No speculative options.
- Risk: OK. `risk: high` in both spec and story (sessions / authentication).
