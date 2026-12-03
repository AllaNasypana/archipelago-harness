---
artifact_type: specification_review
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T18:28:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-06-api — Specification review

## Verdict

PASS — every story AC, clarification decision (D-03-25, C1) and Spec-checklist item is in the
spec as a testable AC with its design; no blocking finding, three small inconsistencies for the
plan to settle.

## Findings

| #   | Severity     | Area             | Spec location                      | Finding                                                                                                                                                                                                                                                                             | Fix                                                                                                                                                                         |
| --- | ------------ | ---------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Size and quality | Design → Persistence; Tests → Unit | Persistence says the adapter sets `name_key` "from `nameKey(name)`", the unit test says the use case passes `nameKey` to the port. Precedent (`create-goal.ts`, `update-project.ts`) computes the key in the use case and passes it in the port command.                            | Plan: the use case computes `nameKey`; the port takes it as a field (as `NewGoal.nameKey`).                                                                                 |
| F2  | non-blocking | Size and quality | Design → Persistence; Open points  | Persistence fixes "AND the Goal is not archived" in the `UPDATE`, while Open points leaves it to the plan. Pattern 01 (edit of a versioned resource) puts the archive guard in the conditional write (`archivedAt: null`).                                                          | Plan follows pattern 01 (guard in the write, re-read decides `goal_archived` vs `stale_write`); drop the open point.                                                        |
| F3  | non-blocking | Boundaries       | Use case step 2                    | `lockForNewChild` answers a missing Project with `404 project_not_found` and a foreign one with `403`. For an existing Goal's Project both are an invariant breach, which `summaryOf` treats as `500` (module-map, D-03-17). The spec does not say which the generalized lock does. | Plan names the behaviour of the lock for an existing child's Project (missing → plain `Error`, `500`, as `summaryOf`); the observable codes of AC-6 stay those of the Goal. |

## Checked

- **Coverage:** OK. Story AC-1–AC-5 → spec AC-1–AC-6 (story AC-4 split into AC-4 refusal order and
  AC-5 lock). Clarification Q1/D-03-25, Q2/C1, A1 (R1–R13) and every Spec-checklist line are in
  the ACs, Design or Tests.
- **Testability:** OK. Each refusal and each D-03-25 combination has its own observable code;
  unit, DTO, integration (incl. race) and e2e rows are named.
- **Context:** OK. Every Sources quote is met or named Out of scope (§1.2 move, §2.4 saved plans,
  GOAL-AC-21 web route → US-03-06-web, lifecycle history → US-03-07/08). Opened and confirmed:
  BRD BR-010, BR-011, FR-018; epic GF-04, GOAL-AC-09/20/21/29/40/41; decisions D-03-14, D-03-17,
  D-03-25. Quotes match; GF-04 steps 2, 4, 5 are web-only. D-03-25 is not in `context.md` (decided
  at this CLARIFICATION) but is quoted in `clarification.md` and matches `decisions.md`. No
  context gap.
- **Faithfulness:** OK. AC-6 non-UUID `:id` (ADR-005) and AC-7 repeated edit (ADR-016 §1) are
  rule-backed; nothing contradicts BR-010/BR-011.
- **Boundaries:** OK, F3. `goals` owns the use case; Project state only through `ProjectReferences`
  (`projects/contracts`); no Prisma types in DTOs; `app` schema only; no side effects.
- **Security:** OK. `SessionGuard`, load-then-check via `assertWorkspaceResource` before any state
  check or write (ADR-011, pattern 08); no Workspace ID from the client; ADR-008 body without
  `message`.
- **Contract:** OK. Mirrored rules reuse `storedNameVectors`, `descriptionVectors`,
  `deadlineVectors` (ADR-004, D-03-06, D-03-16); OpenAPI drift check listed (pattern 07).
- **Design (web) / Ops:** n/a.
- **Conventions:** OK. ADR-008, -011, -012, -015, -016 and pattern 01 (D-02-17) applied; no new
  convention.
- **Size and quality:** OK, F1, F2. Small single-endpoint story; no copied rule text or code.
- **Risk:** OK. `normal` in story, spec and invocation.
