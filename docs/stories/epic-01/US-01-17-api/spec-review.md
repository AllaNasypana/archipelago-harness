---
artifact_type: specification_review
story: US-01-17-api
layer: api
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T20:55:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-17-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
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
  - { path: apps/api/docs/api-patterns.md, commit: a6b033101dbc }
---

# US-01-17-api — Spec review

## Verdict

PASS: spec v2 fully applies the HUMAN_SPEC_APPROVAL comment. Race tests now assert only the
refusal and the row counts, never the reason, and the US-01-16-api concurrency test is listed
under "Existing tests that change". F3 and F4 are recorded as accepted, and v1's F2 is applied.
The rest of the spec is unchanged from v1, and no new blocking issue was found.

## Findings

Previous version (v1) had no blocking findings. Its non-blocking findings, rechecked:

| #   | Severity     | Area        | Spec location                                                         | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Fix                                                                                                                         |
| --- | ------------ | ----------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-5; Concurrency; Errors table; "Existing tests that change"; AC-5 test level | **Resolved** per the human's choice. AC-5 drops the reason from the AC, and the Concurrency paragraph explains why: a same-`sub` loser violates both unique indexes, and which one is reported is not guaranteed. The AC-5 test level asserts only `GoogleSignInFailedError`, one identity row and no `500`. The US-01-16-api test (`continue-with-google.int-spec.ts`, "leaves one of each row, never a 500…", line 430 `toMatchObject({ reason: 'account_exists' })`) is listed and drops only that assertion. I checked its other assertions against the new flow: one `isNewAccount: true` result, the same `userId`, and one workspace, membership, identity and `user_registered` event each. They still hold, because a loser either signs in by `sub` (`200`, `false`), fails `insertUser` on the email (`account_exists`), or fails the identity `INSERT` in `link`. The transaction is READ COMMITTED (`prisma-unit-of-work.ts`), so `FOR UPDATE` waits instead of raising a serialization error. Sequential AC-4 refusals still assert their deterministic reasons (`already_linked`, `email_unverified`). That is consistent: only one index is violated there. | None.                                                                                                                       |
| F2  | non-blocking | Coverage    | "Existing tests that change", test doubles                            | **Resolved.** The `GoogleSignIn` fake gains `link`, which returns `null` by default, and the call log gains `link`. `identity-fakes.ts` gains `lockLinkTarget`, `applyGoogleLink`, `invalidateUnused` and the `already_linked` rejection.                                                                                                                                                                                                                                                                                                                                 | None.                                                                                                                       |
| F3  | non-blocking | Faithfulness | Errors table; Open points                                            | **Closed.** The human accepted `already_linked`, and the spec records it with its source.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | None.                                                                                                                       |
| F4  | non-blocking | Security    | Out of scope; Open points                                             | **Closed.** The human accepted both residuals: valid pending reset tokens, and the verification-handler race. The spec records them as one Open point.                                                                                                                                                                                                                                                                                                                                                                                                                   | None.                                                                                                                       |
| F5  | non-blocking | Process     | Front matter `inputs`                                                 | **Still applies, unchanged.** The spec lists `US-01-16-api/spec.md` (v4) as an input, but it is not a SPECIFICATION stage input in `stage-map.yaml`. It has no effect on content.                                                                                                                                                                                                                                                                                                                                                                                    | None for this story. Consider adding same-layer predecessor specs to the stage map.                                       |

## Checked

- Coverage: OK. Story AC-1…AC-5 map to spec AC-1…AC-7, with C1 and Q2 and every Spec-checklist item covered (unchanged from v1). The human comment is fully covered (F1, F3, F4 above).
- Testability: OK. AC-5 now asserts only outcomes that can be observed deterministically (F1).
- Faithfulness: OK. It matches BR-033, GOOG-04/05, GOOG-AC-05/06/07/11/12, FR-047, ADR-002 §3/§4 and PRD §15. `already_linked` was approved by the human.
- Boundaries: OK. Changes stay in `identity` plus `workflows/registration`, with one Unit of Work, no Prisma types in DTOs and the `app` schema only.
- Security: OK. The endpoint is public, the subject comes only from the verified ID token, and the account takeover is closed by password removal and a generation bump under the `users` lock. Logs carry only `userId`/`reason`. The residuals were accepted (F4).
- Contract: OK. There is no DTO, OpenAPI or client change. No Shared vectors are needed (ADR-004).
- Design (web): n/a (api story).
- Conventions: OK. It follows api-patterns §1 (READ COMMITTED, no retry), §3 (all-or-nothing int tests), §8 and §9 (lock order). No new project-wide convention.
- Size and quality: OK. The v2 edits are confined to AC-5, Concurrency, the Errors table, "Existing tests that change", the test levels, Open points and Feedback addressed.
- Risk: OK. `risk: high` matches `story_rules.risk` (authentication and sessions).
- Process: see F5.
- Freshness: OK. Story v2, clarification v1 and decisions v29 match the spec's inputs. The project-document pins (12-char) equal the last commits of the epic, the BRD, the PRD, the ADRs, `AGENTS.md`, `apps/api/AGENTS.md` and `api-patterns.md`, and none of those files has uncommitted changes.
