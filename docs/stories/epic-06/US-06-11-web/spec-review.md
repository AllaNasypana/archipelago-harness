---
artifact_type: specification_review
story: US-06-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T10:41:28Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
---

# US-06-11-web — Spec review

## Verdict

PASS — spec v2 closes F1–F4 of the first review and the fixes break nothing next to them.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Tests | Tests → "AC-4 Tooltip" | resolved — the row opens by focus and, separately, by click, then Tabs away and asserts no `role="tooltip"` and no `aria-describedby` to it; this observes the controlled `open` honouring Radix's blur close. | — |
| F2 | blocking | Tests | Tests → "AC-2 pills" | resolved — after each press the mocked `next/navigation` `push`/`replace` are not called and `window.location.href` is unchanged. | — |
| F3 | blocking | Design / Tests | AC-7; Components → `comparison-table.tsx`; Tests → "AC-7 classes" | resolved — `wrap-anywhere` is named on the Unplanned label and each outside-Goal link; the Goal link and Project line keep it through `PlanGoalCell` (extracted from `plan-table.tsx` lines 48, 54, which carry it today); the class row asserts all four. | — |
| F4 | blocking | Coverage | AC-1; Tests → "AC-1 / R11 past and finalized" | resolved — AC-1 states past and finalized weeks show the same table with the banner unchanged (R11); a gate row renders a `past` and a `past` + `finalized` view and finds the table. | — |

## Checked

- Coverage: OK — story AC-1…AC-5, C1…C3 and every Spec-checklist item (R1, R4–R11, R13) are in AC-1…AC-7, Design and Out of scope.
- Testability: OK — unchanged from v1; each AC observable alone, edge cases have their own AC.
- Tests: OK — F1–F3 rows added; the new R11 row sits at component level on the gate, which can observe it. Named existing tests unchanged and present.
- Context: OK — v1 check stands (BR-024, BR-025, BR-026, README → Comparison, Actual percentages, epic §12 verified against source); R11 now met.
- Faithfulness: OK — v2 adds only test assertions, class names and the R11 statement, all from the packet.
- Boundaries: OK — unchanged; no new file or role.
- Security: OK — unchanged.
- Contract: OK — unchanged; every field and code exists in US-06-11-api spec v2.
- Design (web): OK — `wrap-anywhere` on the outside-Goal links is a pattern 9 addition over the mockup, consistent with the other overrides.
- Conventions: OK.
- Size and quality: OK.
- Risk: OK — `normal`.
