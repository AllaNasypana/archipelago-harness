---
artifact_type: specification_review
story: US-07-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T08:57:14Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-01-api — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in the Tests table of spec v2, and the
whole of v2, read again, raises no new one.

## Previous findings

| # | Was | Status | Evidence in spec v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | Tests, "Persistence: the finalized state is read before the minutes": a unit test in which the read of the minutes starts only after `finalizedOf` has resolved, so swapped and parallel reads both fail |
| F2 | blocking | resolved | Tests, "AC-2: name and state of a Goal": values of `name`, `completed`, `archived` and `project` on a Focus row and on an outside row; the two flags differ on both rows, in opposite directions, so a swapped mapping fails |
| F3 | blocking | resolved | Tests, "one history read and one `Clock` read per Dashboard request": both are counted for each period, over the real `WeekCalendar` and `WeekAttention` |

## Findings

None.

## Checked

- **Coverage:** OK. AC-1…AC-5, C1–C3 and every design item of the Spec checklist are in the spec.
- **Testability:** OK. Each AC is observable; the first week equal to the previous week, a repeated
  or empty `period` and the precedence of the finalization values are stated.
- **Tests:** OK. Every AC, Errors row and precedence has a row whose level can observe it. The read
  order and the read counts are asserted as the contract the spec states (AGENTS.md §5.2). The
  existing tests the spec names exist with those names: `analytics-week-attention.e2e-spec.ts`, the
  four groups of `domain/week-attention.spec.ts`, `session-guard.e2e-spec.ts`.
- **Context:** OK, no `context_gap`. All 196 quoted lines were compared with their files by script,
  whitespace aside: none differs. Opened at the source again: BR-018, BR-024…BR-028, FR-038, D61,
  D-07-02. Nothing beside the quotes binds this story and is missing.
- **Faithfulness:** OK. Nothing is added without a source; the epic §11 "data version" is left out
  with a reason, and §11 is a recommendation.
- **Boundaries:** OK. `weeks` publishes data it owns, `analytics` decides the Dashboard value, only
  `contracts/` are crossed, and the dependency direction is the module map's.
- **Code claims:** OK. `WeekAttention.of` calls `weekOf`, and `GetWeekAttention` is its only caller
  in `src`; `GetWeekPlanningState` spreads the position into its answer; row orders match
  `weekAttentionOf`; `weekCaller` accepts a later first entry, as AC-4 needs.
- **Security:** OK. `SessionGuard`, Workspace from the principal, no ID accepted, a second-user
  test, `no-store`.
- **Contract:** OK. No web form mirrors a rule of this story, so no shared vectors; OpenAPI and its
  drift check are covered.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. No new project-wide convention; error format, dates and enum query follow
  ADR-008, ADR-006 and `ListGoalsQueryDto.view`.
- **Size and quality:** OK. One endpoint, no table, no speculative layer.
- **Risk:** OK. `high`: spans `analytics` and `weeks` (D-07-01).
