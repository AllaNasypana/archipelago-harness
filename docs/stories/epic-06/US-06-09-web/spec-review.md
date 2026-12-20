---
artifact_type: specification_review
story: US-06-09-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-12-20T00:45:40Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
---

# US-06-09-web — Spec review

## Verdict

PASS — spec v6 applies the owner's N2 answer (names in the Equal check) with a test that can observe it; no blocking finding.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F1–F4 | resolved | Resolved in v4/v5; v6 does not touch their text (Re-read table, hold end, "Re-read hold", "Empty re-read", "AC-7 block" rows). |
| N2 (v3) | resolved | Owner chose to add names (HUMAN_SPEC_APPROVAL comment). Re-read → Equal now lists Goal `name` and `project.name`; Tests "AC-2 re-read" asserts a rename at the same version shows the new names; the Open point is removed. Both fields exist on `PlanGoal` (`lib/api/get-weekly-plan.ts`) and in the carry response (US-06-09-api AC-3: live `name`, `project { id, name }`), so no new read is needed. |

## Findings

None.

## Checked

- Coverage: OK. Story AC-1 to AC-4 map to spec AC-1 to AC-7; C1–C4 and the Spec checklist are met.
- Testability: OK. The rename case is observable in a component test (row names after a new `carry` prop).
- Tests: OK. Every Re-read cell, hold end, UI state and AC has a row; the manual NFR-005/006 row is deferred and backed by automated tests.
- Context: OK. context.md unchanged (v1); v6 adds no rule ID. Earlier rounds verified BR-021, FR-029, README → Carry Forward, D-06-32, D-06-15, WF-AC-26 and pattern 13 bullet 1 against their sources.
- Faithfulness: OK. The name comparison is the owner's decision; it fits AC-2 ("redraws it from the newer carry read, even at the same source version").
- Boundaries: OK. Unchanged; the comparison stays in the block hook, no route handler or query (ADR-019).
- Security: OK. Unchanged; tokens stay server-side.
- Contract: OK. Matches US-06-09-api v2, including the name fields.
- Design (web): OK. Unchanged; the four keys have `en` and `uk`.
- Conventions: OK. No new convention; the pattern 13 exception stays an Open point for acceptance.
- Size and quality: OK.
- Risk: OK. `normal`.
