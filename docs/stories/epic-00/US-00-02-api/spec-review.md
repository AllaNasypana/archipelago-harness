---
artifact_type: specification_review
story: US-00-02-api
layer: api
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-12T16:55:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 6 }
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
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
---

# US-00-02-api — Specification review

## Verdict

PASS — all three blocking findings of v1 are resolved (one consistent lease model, a defined
outcome for an expired claim at the limit, processor-level failures covered by AC-7); the
remaining findings are non-blocking precision points PLANNING can settle.

## Findings

### Previous findings (v1)

| #   | v1 severity  | Status   | Where resolved in spec v2                                                                                                                                                                                                                                           |
| --- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | Row-lock variant removed; lease fixed in "Claim (lease)", "Due to handle", "Fenced outcome", "Claim expiry"; `locked_until` set whenever `PROCESSING`; `attempts` incremented at claim and committed, so AC-4's "counted attempt" now holds after a crash.          |
| F2  | blocking     | resolved | AC-4 and rule "Due to fail": expired claim at the limit → `FAILED`, `OUTBOX_CLAIM_EXPIRED`, handler not called; `error` log in the AC-7 table; AC-4 test row. Handler call count bounded by max attempts (AC-3), matching C5.                                        |
| F3  | blocking     | resolved | AC-7 table row "processor failure": `warn`, poller keeps running, event recovers via claim expiry (C4); Errors table and AC-7 test row (outcome write made to throw, next tick still runs).                                                                          |
| F4  | non-blocking | resolved | Patterns for ID keys and `type` in AC-2 and "Payload by shape", with reject vectors in the AC-2 test row; the residual limit (alphanumeric token in a code constant) is stated.                                                                                      |
| F5  | non-blocking | resolved | `SMTP_URL` / `EMAIL_FROM` checks listed in AC-5 and unit-tested; kept inside AC-5 with a stated reason.                                                                                                                                                              |
| F6  | non-blocking | resolved | `errorClass`, `errorCode` named; listed for promotion to the ADR-007 allowlist in api-patterns.                                                                                                                                                                     |
| F7  | non-blocking | resolved | Port location kept and added to the promotion list.                                                                                                                                                                                                                 |
| F8  | non-blocking | resolved | Prisma model renamed `OutboxRecord`; 7 spec ACs kept, each traced to one of the story's 5 ACs (accepted: the split adds no scope).                                                                                                                                   |
| F9  | non-blocking | resolved | Exact codes kept with the reason; `UK`, ` uk` → `en` in AC-6 and its test row.                                                                                                                                                                                      |

### New findings (v2)

| #   | Severity     | Area        | Spec location                                            | Finding                                                                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                                                       |
| --- | ------------ | ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F10 | non-blocking | Testability | AC-4; Domain rules "Due to fail", "Sanitized error"; AC-7 | Stored last error is `<errorClass>:<errorCode>`, yet AC-4 says last error `OUTBOX_CLAIM_EXPIRED`. For outbox-generated failures (`OUTBOX_NO_HANDLER`, `OUTBOX_CLAIM_EXPIRED`) the `errorClass` value is not named, and whether a reclaim below the limit writes `last_error` is not stated. A test cannot assert an exact stored value. | State the exact stored `last_error` and log `errorClass` for the two outbox-generated codes, and whether a reclaim below the limit records `last_error`. PLANNING may fix this in the plan. |
| F11 | non-blocking | Testability | AC-2; Persistence `ids`                                  | Bounds of the `ids` map are not stated: whether an empty map is accepted and whether the number of keys is limited. Not a security gap (values are UUIDs, keys bounded), but an untested edge.                                                                                                                                      | Say whether `{}` is accepted and add it to the AC-2 vectors; do not invent a key-count limit without a source.                                                                           |
| F12 | non-blocking | Coverage    | AC-7 "processor failure"; Out of scope                   | If the `DELIVERED` write fails after a successful send at the last attempt, the event is later marked `FAILED` / `OUTBOX_CLAIM_EXPIRED` although the email was sent (and below the limit it is re-sent). This follows from C4, but only the re-send case is named in Out of scope.                                                   | Add one line to Out of scope / Open points noting the false `FAILED` at the limit as an accepted consequence of C4.                                                                      |

## Checked

- Coverage: OK (F12 non-blocking) — story AC-1–AC-5, C1–C5, D-01-04, D-01-12, A1, A2 and every Spec-checklist item present; v1 F3 resolved.
- Testability: OK (F10, F11 non-blocking) — lease, fencing, attempt counting and expiry paths are consistent and each has a test row; v1 F1, F2 resolved.
- Faithfulness: OK — nothing beyond story ACs, C1–C5, D-01-04, D-01-12; `Clock` (ADR-006) and `ConsoleLogger` JSON (ADR-007) are ADR-mandated; no conflict with BRD → epic → PRD.
- Boundaries: OK — `app` schema only, writes via `prismaClientOf(tx)`, ports in `src/common/` without NestJS/Prisma (UnitOfWork precedent), adapters in `src/infrastructure/`, side effects only after commit (AGENTS.md §3.10), Prisma model never used as the contract.
- Security: OK — no caller-facing surface, so no authorization needed; payload excludes token, link, recipient, body (D-01-12, epic §7.3); logs and `last_error` exclude raw messages (ADR-007, NFR-004); config errors never echo values (api-patterns §2).
- Contract: OK — no rule mirrored by a web form, no OpenAPI change, no shared vectors needed (ADR-004).
- Design (web): not applicable (api).
- Conventions: OK — IDs per ADR-005, instants/durations/Clock per ADR-006, log format/fields/levels per ADR-007 with new field names flagged for promotion; API error format not needed (no HTTP surface).
- Size and quality: OK — one cohesive technical capability; 7 spec ACs trace 1:1 or 1:2 to the story's 5 ACs; no speculative layers.
- Risk: OK — `high` matches story_rules.risk (first Prisma migration; adds the outbox); spec flags the AGENTS.md §7 migration review.
