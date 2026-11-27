---
artifact_type: specification_review
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T10:51:29Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-04-api — Specification review

## Verdict

PASS — every story AC, clarification decision (D-02-17, C1–C4) and Spec-checklist item is in the
spec, each AC is testable, and the design keeps the `projects` module boundaries; two
non-blocking precision points remain for PLANNING / TEST_FIRST.

## Findings

| #   | Severity     | Area        | Spec location                     | Finding                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                             |
| --- | ------------ | ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-3, Request DTO `version`       | The codes `is_int`, `min`, `max` are listed together, not per input. With `stopAtFirstError: false` an absent or non-number `version` yields all three (`@Min`/`@Max` fail on a non-number), `0` yields only `min`, `2147483648` only `max`, `1.5` only `is_int`. A test author must guess. | Plan's AC → test matrix names the expected `fieldErrors.version` per vector (absent, `"1"`, `1.5`, `0`, `1`, `2147483647`, `2147483648`), or states "contains". |
| F2  | non-blocking | Testability | Persistence, adapter verification | "Two concurrent edits to one free Name → exactly one succeeds" does not say they are edits of two different Projects (one Project's two edits would race on `version` instead, the next bullet).                                                                                            | Plan states the race is two Projects of one Workspace renamed to the same free key; the loser gets `ProjectNameTakenError` and its row is unchanged.            |

## Checked

- Coverage: OK — story AC-1…AC-5 → spec AC-1…AC-5; D-02-17 (AC-4, use case step 3), C1 (DTO
  required fields), C2 (Endpoints), C3 (AC-1, Open points), C4 (AC-3, DTO); every Spec-checklist
  item (endpoint, DTO, order of checks, conditional `UPDATE`, response, OpenAPI + client, tests,
  promotion) is present.
- Testability: F1, F2. Error and edge cases have their own AC (stale, archived precedence, name
  taken incl. Archived and race, own-key rename, `:id`, `401/403/404`).
- Context: OK — every Sources quote is met or Out of scope (PRJ-BR-019 / PRJ-AC-021 / FR-014
  recommendations → EPIC-06, D-02-03). Verified against source: ADR-012 Decision (Write, Refusal,
  State transitions, Uniqueness, Consequences), ADR-015 Database, FR-014, PRJ-AC-016…021 and
  D-02-17 in `decisions.md`; quotes match. PRJ-AC-019 (navigate + success message) is web-only and
  not binding here. No gap.
- Faithfulness: OK — additions are each backed: malformed `:id` `400` (ADR-005), `whitelist_validation`
  (pattern 07), unchanged save +1 (C3), `version` bound (C4); `409` over ADR-008's `422` follows
  ADR-012 / ADR-016 §4 and story AC-4.
- Boundaries: OK — use case, port and adapter stay in `projects`; ADR-011 helper from
  `workspaces/contracts` (D-02-16); domain errors without HTTP types, mapped in `presentation/`;
  `app.projects` only; no Prisma type in DTOs; module map lists `projects` (ADR-011/012/015) with
  no workflow for Edit; name write follows pattern 06 (no pre-check, P2002 → `…NameTakenError`).
- Security: OK — `SessionGuard` (`401 session_invalid` / `session_expired`, both existing, pattern 08) and the pattern-08 load-then-check inside the write's Unit of Work before any change;
  Workspace never taken from the request; only the helper's `403` warn (`resourceType`,
  `resourceId` allowlisted, pattern 06), no name/description logged.
- Test levels: OK — DTO vectors in DB-free unit tests, conditional write / stale / archived / races
  in `*.int-spec.ts`, HTTP codes and the ADR-011 foreign mutation in e2e (pattern 03).
- Contract: OK — name and description rules reuse `storedNameVectors` / `descriptionVectors`
  (ADR-004, D-02-09) by extending `CreateProjectRequestDto` (shared, not forked); Priority is a
  closed enum; `version` is not a user-entered field.
- Design (web): n/a. Ops: n/a.
- Conventions: OK — implements ADR-012 as its first story; no new convention. The `stale_write`
  error's home for later modules is left open explicitly (Open points), not decided here.
- Size and quality: OK — one endpoint, no migration, no speculative layer.
- Risk: OK — `normal` in story and spec.
