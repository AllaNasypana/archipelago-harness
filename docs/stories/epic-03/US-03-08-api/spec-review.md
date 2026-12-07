---
artifact_type: specification_review
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:13:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-08-api — Spec review

## Verdict

PASS — every story AC, clarification decision (D-03-29, C1) and Spec-checklist item is in the
spec with testable ACs, the check order and write guards match pattern 01 and ADR-016 §4, and no
binding rule is missing; two non-blocking points for PLANNING.

## Findings

| #   | Severity     | Area        | Spec location        | Finding                                                                                                                                                                                                                                                                                                                                                                                      | Fix                                                                                                                                                                                                                                       |
| --- | ------------ | ----------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Domain rules, step 6 | After a `null` write the re-read is said to be "either in the target state or the checks 4/5 throw". A third outcome exists under READ COMMITTED: the Goal was moved away and back by concurrent opposite transitions (e.g. Complete then Reopen commit between the load and the write), so it is again in the start state and no check throws. The spec does not say what is answered then. | Plan states the fallback explicitly: answer `200` with the re-read Goal, no retry (pattern 01: "one that a concurrent opposite transition moved gets `200` with the re-read resource"), as `ArchiveGoal` does with `changed ?? findById`. |
| F2  | non-blocking | Contract    | Errors; Endpoints    | `goal_archived` is not mapped on any transition handler today (only Edit). The spec says the mapping "gets added", but the OpenAPI `409` description for each new operation should list its codes (`completeGoal`: `project_archived`, `goal_archived`, `goal_progress_below_100`; `reopenGoal`: the first two) so the web story can read them from the contract.                            | Plan names the `409` description text per operation and the `openapi.e2e-spec.ts` drift check.                                                                                                                                            |

## Checked

- Coverage: OK — story AC-1..AC-5 → spec AC-1..AC-7 (story AC-4 split into spec AC-4 and AC-5; races as AC-6 from NFR-003, D-03-14); D-03-29, C1 and every Spec-checklist line present.
- Testability: OK — each AC observable via status, body, `version`, `goalTransitionsOf`, `snapshotOf`; refusal combinations and archived target-state repeats are separate cases; F1.
- Context: OK — every quoted source met or Out of scope (GOAL-AC-22/25, Progress Event, BR-014 contract method → EPIC-04/05 per D-03-05; confirmation → web per R9). Verified at source: BR-010, BR-011, NFR-003 (cont., D30), ADR-016 §4, D-03-29 in `decisions.md`; quotes match and nothing adjacent binds the story further.
- Faithfulness: OK — no added field or limit; `409` over `422` follows ADR-012 / ADR-016 §4; new code name is the story-Notes-sanctioned choice.
- Boundaries: OK — `goals` module only; Project via `ProjectReferences` contract (`lockOfChild`, `summaryOf`); Workspace via `workspaces` contracts; no Prisma types in DTOs; `app` schema; history row in the same `tx`.
- Security: OK — `SessionGuard` on both routes, ADR-011 load-then-check before any lock or write, one `warn` on `403`; no new log fields.
- Contract: OK — no input to mirror, so no Shared vectors; OpenAPI and client regeneration named; F2.
- Design (web): n/a.
- Ops (ops): n/a.
- Conventions: OK — no new project-wide convention; reuses pattern 01 transition rule and D-03-25/27.
- Size and quality: OK — two small use cases, no migration, no speculative layers.
- Risk: OK — `normal`, matching the story.
