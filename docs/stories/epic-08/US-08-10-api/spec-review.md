---
artifact_type: specification_review
story: US-08-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T20:01:49Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
verdict: PASS
---

# US-08-10-api — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in spec v2, and the revision broke nothing
next to them.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Tests | Tests → "planned week"; "AC-1, AC-2: every place"; "AC-5: same review" | No Goal was held by the Original alone, so a keep that missed it would pass | Done: the dropped Goal, without time, is observed in `original.goals` and `progress` by both rows |
| F2 | blocking, **resolved** | Tests | Tests → "AC-7, E8" | The Goal without kept values was not named, so a live fallback for the Event-only Goals could pass | Done: four cases, among them the Goal with time, the dropped one and the Event-only one, each `500` |
| F3 | blocking, **resolved** | Faithfulness | Design → Use cases | One query was stated for the live read that is thrown away | Done: two bounded queries, as `GoalReferences.summariesOf` makes them |
| F4 | non-blocking, open | Tests | Open points, first item | The existing test of two simultaneous calls uses a week without Goals, so it does not show that the second call keeps nothing. "AC-6: a repeat" covers the same branch | Optional for PLANNING: give that test's week a Goal |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK: story AC-1 to AC-4, Q1, Q2 and every Spec-checklist item are in the spec; AC-5 to AC-7 come from D-08-17, WR-AC-32, ADR-016 §4 and D-08-18 |
| Testability | OK |
| Tests | F1 and F2 resolved, F4 open as optional. The planned week and the week without a plan now reach every branch that builds a Goal of the review, and the AC-7 cases leave each kind of Goal without its values. The existing tests the spec names exist and assert what their rows say. The list of tests the story breaks matches a search for finalization by SQL followed by a review read |
| Context | OK. In this round BR-029, BR-030, WR-AC-32, 34, 53, D-08-17 and D-08-18 were opened again and match the packet. In version 1 compared with their sources: BR-029, BR-030, FR-041, WR-AC-18, 29, 32, 53, EPIC-08 §7.2, PRJ-BR-020, PRJ-AC-028, 034, 041, GOAL-AC-36, PRG-AC-33, D-08-02, D-08-16 to D-08-18, ADR-011 (ownership column), ADR-014 (lock, finalization), ADR-016 §4. No binding rule is missing. §7.2 "present refreshed review data" is the web's and was placed by US-08-09-api |
| Faithfulness | OK, F3 resolved. Nothing is added without a source |
| Boundaries | OK: the table and its port are private to `reflections`; the workflow calls only `WeekConfirmation`; the state of the week stays in `weeks` |
| Security | OK: the Workspace comes from `CallerWorkspace`, reads and writes carry `workspace_id`, the composite foreign key refuses a foreign Goal, E8 names an ID only |
| Contract | OK: no input or response field changes, so no shared vectors and no new client |
| Conventions | OK: ADR-005, 006, 011, 014, 016 and pattern 06 (trigger, Monday CHECK, raw date, move-back list) are followed; no new convention |
| Concurrency | OK, checked in the code: `cascade` locks Goals `FOR UPDATE` by ID; a new name changes `name_key`, which is in a unique index, so it conflicts with `FOR KEY SHARE`; a foreign key on `project_id` would deadlock with Archive as the spec says; the Workspace row is updated only at commit |
| Size and quality | OK: one table, one port, no option or extra layer |
| Risk | OK: `high`, a cross-module transaction |
| Design (web), Ops | Not applicable |
