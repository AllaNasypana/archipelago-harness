---
artifact_type: clarification
story: US-03-08-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T21:14:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
---

# US-03-08-api — Clarification

## Questions

### Q1 [rules] — Archived Goal already in the target state

- **Status:** answered
- **Question:** What does the api answer when an archived Goal is already in the target state:
  Complete on an archived Completed Goal, or Reopen on an archived Active Goal? Story AC-2 and AC-4
  say "an archived Goal → `409`"; NFR-003 (D30) and ADR-016 §4 say a repeat on an item already in
  that state succeeds without effect; D-03-27 does not name the Goal's own archive flag.
- **Why it matters:** Order of the use case's checks (target state first or archived first), the
  AC-2/AC-4 test rows, and what the web shows on a repeat after an unclear failure.
- **Recommended:** `200` with the current Goal and no effect, as D-03-27; AC-2/AC-4 read "an
  archived Goal not already in the target state → `409 goal_archived`"; recorded as an extension
  of D-03-27.
- **Answer:** "200, no effect (Recommended)"
- **Decision:** A target-state repeat is `200` with the current Goal and no effect even when the
  Goal and/or its Project is archived; `409 goal_archived` only for a transition that would change
  the Goal (D-03-29).

### Q2 [errors] — Refusal order for Complete

- **Status:** answered
- **Question:** When several own-state refusals apply to Complete (e.g. an archived Active Goal
  below 100%), which code wins? D-03-25 fixes only `project_archived` first and `stale_write` last.
- **Why it matters:** Which code the spec and tests expect for the combined case.
- **Recommended:** `project_archived` → `goal_archived` → the below-100 code (named at
  SPECIFICATION).
- **Answer:** "project → archived → <100 (Recommended)"
- **Decision:** Complete refusals in order: `409 project_archived` → `409 goal_archived` → the
  below-100 `409` code.

## Decisions

- D-03-29 (Q1): a Complete or Reopen whose target state is already reached answers `200` with the
  current Goal and no effect, whatever the Goal's or the Project's archive flag — recorded in the
  epic's decisions.md.
- C1 (Q2): Complete answers, when several refusals apply, `409 project_archived` →
  `409 goal_archived` → the below-100 code. Reopen has only the first two. The check order in the
  use case: load → workspace check → target state reached (`200`, no lock, no write) → lock the
  Project (`project_archived`) → `goal_archived` → below 100 → conditional write.

## Assumptions

- None beyond the repository answers R1–R14 in context.md, which the human did not veto.

## Out of scope

- Blocking progress updates and Contributions for a Completed Goal (GOAL-AC-25), 100% never
  completing on a progress update (GOAL-AC-22), Reopen creating no Progress Event → EPIC-04/05
  (D-03-05).
- The eligibility contract method over the lifecycle history → EPIC-04 (epic §7, D-03-05).
- A confirmation flag in the api: confirmation is the web dialog (R9).

## Needs an ADR

- None.

## Spec checklist

- `POST /goals/:id/complete`, `POST /goals/:id/reopen`: `@HttpCode(200)`, no body, `SessionGuard`,
  `GoalIdParamDto`; OpenAPI decorators for 200/401/403/404/409 and the regenerated client.
- Response: D-03-17 Goal details shape (`GoalDetailsResponseDto`), project via `summaryOf`.
- Use cases `CompleteGoal`, `ReopenGoal` in one Unit of Work: the check order of C1; target-state
  repeat (D-03-27, D-03-29) as a plain read with no lock, no write, no history row.
- Conditional write guards: Complete `status = 'active' AND archived_at IS NULL AND progress =
  100`; Reopen `status = 'completed' AND archived_at IS NULL`; `version + 1`; progress unchanged;
  0 rows → re-read in the same `tx` decides `200` or the own `409` (ADR-016 §4).
- History: one `app.goal_transitions` row (`completed` / `reopened`, `occurred_at` from `Clock`)
  per real change only.
- Errors: `404 goal_not_found`, `403 forbidden` (one `warn`), `401`, `409 project_archived`,
  `409 goal_archived`, the new below-100 `409` code (named in the spec, with its domain error).
- Tests: unit (use-case matrix incl. the combined refusal cases and archived target-state
  repeats), e2e per endpoint (contract, `snapshotOf` "nothing changes", cross-Workspace `403`),
  int race tests (vs concurrent Archive Project; two concurrent transitions apply once).

## Story changes

- AC-2 changed to: Given a Goal below 100%, a Goal of an Archived Project, or an archived Goal that
  is not already Completed, when I complete it, then the answer is a `409` with its own code in
  the order `project_archived` → `goal_archived` → the below-100 code, and nothing changes.
  _(GOAL-AC-23, GOAL-AC-40, BR-010, BR-011, D-03-25)_
- AC-4 changed to: Given a Goal of an Archived Project or an archived Goal that is not already
  Active, when I reopen it, then the answer is a `409` (`project_archived` before `goal_archived`)
  and nothing changes; given a Goal already in the target state (Complete of a Completed, Reopen of
  an Active Goal), whether or not it or its Project is archived, then the answer is `200` with the
  current Goal, no `version` increment and no history entry. _(GOAL-AC-40, BR-011, GOAL-AC-41,
  NFR-003 D30, ADR-016 §4, D-03-27, D-03-29)_
