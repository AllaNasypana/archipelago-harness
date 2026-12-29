---
artifact_type: specification_review
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T09:00:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-04-api — Specification review

## Verdict

PASS — the spec covers every story AC and decision, and its claims about the code hold.

## Findings

None.

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1, D-08-13 and every Spec-checklist item are in the spec.
- **Testability:** OK. Each AC is observable alone; the week without time and isolation have AC-4, the
  unchanged answers AC-5.
- **Tests:** OK. Every stated case has a row whose level can observe it. "AC-2: one source" fails if a
  second minutes read is added or a figure stops following the rows, so an unstaged commit
  between statements is no gap. The eight existing tests named by title exist and assert what is said
  of them; those that mock `byGoal` change with the contract, which Open points gives to PLANNING.
- **Context:** OK. Compared with their sources: BR-018, BR-024, FR-041, D76, EPIC-08 §5.3, WR-AC-54 to
  57, ADR-014, ADR-017, D-08-11; the quotes are faithful. Text beside them that the packet lacks does
  not bind this story: BR-018 D22 and D48 (how a week's timezone is fixed; this read uses stored
  dates) and the §5.3 line on the URL (web). D-08-13 is later than the packet; the clarification
  carries it, as `decisions.md` has it.
- **Faithfulness:** OK. Nothing added without a source, no quoted rule contradicted.
- **Order, read against `weekAttentionOf`:** OK. `current.goals` with minutes, then
  `current.unplannedGoals`, or `attention.goals` without a plan, is the order of D-08-13; a Goal only in
  the Original Plan is in `current.unplannedGoals`.
- **Boundaries:** OK. `WeekAttention.of` is the only caller of `byGoal` under `src`; modules meet only
  through `contracts/`, with no new dependency; `weekDaysOf` belongs to `weeks` (ADR-014, ADR-017).
  `WeekAttentionResponseDto.from` and `GetDashboard.execute` name their fields, so `dayMinutes`
  reaches neither answer.
- **Data access:** OK. One statement in place of one, at most seven rows per Goal, the existing index
  `contributions_workspace_id_date_id_idx`, no lock or write, status before minutes.
- **Security:** OK. Session guard and Workspace from the principal unchanged, the new read filters by
  `workspace_id`, isolation tested, nothing logged.
- **Contract:** OK. No web form mirrors a rule, so no shared vectors; both new DTO class names are
  free; OpenAPI and the client are regenerated.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. ADR-006, 011, 014 and 017 followed; none invented.
- **Size and quality:** OK. One field on an existing read; the old contract method is replaced, not
  kept beside the new one.
- **Risk:** OK. `high`: the story spans several backend modules (D-08-01 item 3).
