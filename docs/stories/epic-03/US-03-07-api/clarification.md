---
artifact_type: clarification
story: US-03-07-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T20:15:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
---

# US-03-07-api — Clarification

## Questions

### Q1 [rules] — Archiving a Goal whose Project is archived (D-03-07)

- **Status:** answered
- **Answer:** "No — 409 (Recommended)"
- **Decision:** Archive Goal under an archived Project → `409 project_archived`, read through
  `lockOfChild` (`FOR SHARE`) in the transition's Unit of Work; D-03-07 DECIDED.
- **Question:** May the api archive a Goal whose Project is archived? (a) No: `409
project_archived`; (b) Yes: archive is allowed, only the UI offers no action.
- **Why it matters:** Decides whether Archive calls `lockOfChild` and refuses, the AC-3 tests and
  the US-03-07-web dialog states; closes D-03-07.
- **Recommended:** (a) — BR-011 and epic §2.4 make an archived Project's Goals read-only for every
  other change, the mockup shows no action there, and Archive gets the same refusal order as
  Restore (D-03-25).

### Q2 [errors] — Target-state repeat under an archived Project

- **Status:** answered
- **Answer:** "200, no effect (Recommended)"
- **Decision:** A target-state repeat answers `200` with the current Goal and no effect even when
  the Project is archived; `project_archived` refuses only a transition that would change the Goal
  (D-03-27).
- **Question:** A repeat on a Goal already in the target state while its Project is archived
  (Restore of a non-archived Goal; Archive of an archived Goal if Q1 = (a)) — `200` with the
  current Goal and no effect, or `409 project_archived`?
- **Why it matters:** NFR-003 D30 and ADR-016 §4 say a repeat on an item already in that state
  succeeds; D-03-25 puts `project_archived` first for Restore. Changes the order of checks in both
  use cases and the AC-3 / AC-4 tests.
- **Recommended:** `200`, no change, no `version` increase, no history entry — BRD wins over an
  epic decision, and D-03-25 orders refusals of a change that would happen.

## Decisions

- D-03-07 (Q1): Archive Goal under an archived Project → `409 project_archived` — recorded in the
  epic's decisions.md (OPEN → DECIDED).
- D-03-27 (Q2): A target-state repeat under an archived Project → `200`, no effect; the D-03-25
  order applies only to a transition that would change the Goal — recorded in decisions.md.
- C1 (Q1, Q2): Order of checks in both use cases: load Goal → 404 / 403 → target state already
  reached → `200` current Goal → Project archived (`lockOfChild`, `FOR SHARE`) → `409
project_archived` → conditional write (0 rows → re-read, decide again).

## Assumptions

- None beyond the repository answers R1–R16 of context.md (none vetoed).

## Out of scope

- Effects on Contributions, Progress Events, Weekly Focus, plans, Reflections (EPIC-04, 05, 06,
  08; D-03-05).
- A `goals/contracts` method or endpoint reading the lifecycle history (EPIC-04; D-03-05).
- Delete Goal (GOAL-AC-37).
- Complete and Reopen (US-03-08-api).

## Needs an ADR

- None.

## Spec checklist

- Routes `POST /goals/:id/archive`, `POST /goals/:id/restore`, `@HttpCode(200)`, no body, session
  auth; response the D-03-17 details shape (also for a repeat).
- Use cases `ArchiveGoal`, `RestoreGoal` in one Unit of Work each, with the C1 order of checks;
  `Clock` provided in `GoalsModule`; one instant for `archived_at` and the history entry.
- Conditional write (`archived_at IS NULL` / `IS NOT NULL`), `version + 1`, 0 rows → re-read.
- Lifecycle history storage: table, columns (goal, workspace, transition kind, instant), ADR-005
  id, ADR-011 `workspace_id` + composite FK (unique `(id, workspace_id)` on `goals`), migration;
  written only when the row changed; no backfill.
- Errors: `400 validation_failed` (bad UUID), `401`, `403 forbidden`, `404 goal_not_found`,
  `409 project_archived`; OpenAPI for both routes.
- Tests: e2e per AC; integration: concurrent Archive Project vs Restore / Archive Goal ordering,
  concurrent Archive vs Restore of one Goal, cross-Workspace `403`, history written once per real
  transition; regression that Archive/Restore Project changes no Goal.

## Story changes

- AC-2: "`version` - 1" → "`version` + 1" (line-wrap artifact, R15).
- AC-3 changed to: Given my Goal whose Project is archived, when I archive it (not archived) or
  restore it (archived), then the answer is `409 project_archived` and nothing changes; archiving
  or restoring a Project changes no Goal's status or archive flag, so a restored Project keeps an
  archived Goal archived. _(GOAL-AC-34, GOAL-AC-35, GOAL-AC-40, BR-011, D-03-07, EPIC-02
  PRJ-AC-025, PRJ-AC-032)_
- AC-4 changed to: Given a Goal already in the target state, whether its Project is Active or
  archived, when archive or restore is repeated, then the answer is `200` with the current Goal,
  no change, no `version` increase and nothing added to the history. _(GOAL-AC-41, NFR-003 D30,
  ADR-016 §4, D-03-27)_
- Notes: "D-03-07 (OPEN, asked at this story's CLARIFICATION)" → "D-03-07 DECIDED: `409
project_archived`; D-03-27: target-state repeats are `200`".
