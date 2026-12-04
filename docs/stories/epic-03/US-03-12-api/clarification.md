---
artifact_type: clarification
story: US-03-12-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T11:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
---

# US-03-12-api — Clarification

## Questions

### Q1 [response] — Where the Overdue flag appears

- **Status:** answered
- **Question:** Where does the Overdue flag appear? D-03-17 makes `GET /goals/:id` and the five
  single-Goal mutations return one details shape, and D-03-22 makes each list item "the same DTO
  as `GET /goals/:id`"; the story says only the by-ID read gains the flag. (a) only
  `GET /goals/:id`, a DTO extending the details shape with `overdue`; (b) `overdue` on the shared
  details shape everywhere.
- **Why it matters:** (b) adds `WeekCalendar` to six more use cases, their tests and the OpenAPI
  of the list and mutations; (a) keeps the story to one read.
- **Recommended:** (a). No screen reads the flag from a list or a mutation (context R9, R10).
- **Answer:** "Only GET /goals/:id (Recommended)"
- **Decision:** `overdue` only on `GET /goals/:id`, through a response DTO extending the details
  shape; list items and mutation responses unchanged (D-03-34).

### Q2 [response] — The field

- **Status:** answered
- **Question:** `overdue: boolean`, always present (`false` when not Overdue), in the OpenAPI of
  `getGoal`?
- **Why it matters:** fixes the DTO, the generated client and the web story's input.
- **Recommended:** yes — a required boolean, named like `archived`.
- **Answer:** "overdue: boolean (Recommended)"
- **Decision:** `overdue: boolean`, required, never null, `false` when not Overdue; in the
  OpenAPI of `getGoal` only.

### Q3 [rules] — Goal of an archived Project

- **Status:** answered
- **Question:** Can an Active, non-archived Goal of an archived Project be Overdue?
- **Why it matters:** one rule branch and its test; what Goal Details of a parent-archived Goal
  shows.
- **Recommended:** yes — the Goal's own state alone decides (D13 literally; BR-009, epic §2.4,
  D-03-21).
- **Answer:** "Yes, Goal's own state (Recommended)"
- **Decision:** The parent Project's archive state plays no part; an Active, non-archived Goal of
  an archived Project with a past Deadline is Overdue.

## Decisions

- D-03-34 (Q1): Overdue only on `GET /goals/:id`; amends D-03-17 and D-03-22 for this field —
  recorded in the epic's decisions.md.
- C1 (Q2): The field is `overdue: boolean`, required, `false` when not Overdue.
- C2 (Q3): Overdue reads the Goal's own status, archive flag and Deadline only; the parent
  Project's archive state does not matter.

## Assumptions

- None.

## Out of scope

- `overdue` on the Goals list items and on the single-Goal mutation responses (D-03-34).
- Showing Overdue in the web (US-03-12-web).
- Any write, event or job triggered by a Goal becoming Overdue (GOAL-AC-38).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/goals/:id`: unchanged auth, scoping and error order (404/403, ADR-011);
  response DTO = details shape (D-03-17) + `overdue: boolean`, a separate DTO class used only by
  this endpoint; OpenAPI of `getGoal` updated, list and mutation schemas unchanged.
- Domain rule: a pure function `isOverdue(goal, today)` in `goals/domain` — `status === 'active'`
  and not archived and `deadline !== null` and `deadline < today` (`YYYY-MM-DD` comparison);
  parent Project archive state ignored (C2).
- `GetGoal` reads "today" via `WeekCalendar.today(workspaceId, tx)` inside its Unit of Work;
  `GoalsModule` imports `WeeksModule`; no `Temporal` or `new Date()` in `goals`; missing
  timezone entry → `500 internal_error` (context R5).
- Read-only: no write of status, `archived_at` or `version` (AC-3).
- Tests: unit tests of the rule (each AC-1/AC-2 case, Deadline = today boundary, parent-archived
  Goal); unit test of `GetGoal` with a fake `Clock` just before/after midnight in a non-UTC zone
  (AC-4); integration/e2e: Overdue Goal read returns `overdue: true` and the stored row is
  unchanged; list and a mutation response carry no `overdue`.
- Module map: `goals` → `weeks` dependency line widened beyond progress (promote at acceptance).

## Story changes

- AC-1 changed to: Given my Active, non-archived Goal whose Deadline is before today in my
  Workspace's timezone, when I read it by ID, then the response has `overdue: true`, also when
  its Project is archived. _(FR-021, D13, D-03-34)_
- AC-2 changed to: Given a Goal whose Deadline is today, in the future or absent, or a Completed
  or an archived Goal, when I read it by ID, then the response has `overdue: false`. _(FR-021,
  D13)_
- Notes: the list items and the single-Goal mutation responses do not carry `overdue`
  (D-03-34); the parent Project's archive state does not affect Overdue (Q3, confirmed).
