---
artifact_type: clarification
story: US-05-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T14:04:10Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
---

# US-05-03-api — Clarification

## Questions

### Q1 [errors] — Order of the refusals of the progress route

- **Status:** answered
- **Question:** In which order does the progress route answer its refusals, and where do
  `409 week_finalized` and `422 goal_progress_unchanged` sit relative to the lifecycle codes and
  `409 stale_write`?
- **Why it matters:** fixes the step order of `UpdateGoalProgress`, which code a Goal in several
  blocking states answers, and whether the US-05-02 tests (stale before unchanged, checks before
  any lock) keep their meaning.
- **Recommended:** Option A of `context.md`: `400` → `404`/`403` → `409 week_finalized` →
  `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write` →
  `422 goal_progress_unchanged`. It follows the lock order (ADR-014) and D-04-30; a blocking
  state wins over a stale version (D-02-17, D-03-25).
- **Answer:** "A: week, lifecycle, stale (Recommended)"
- **Decision:** The route answers `400` → `404`/`403` → `409 week_finalized` →
  `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write` →
  `422 goal_progress_unchanged`; the stale and unchanged checks of US-05-02 move after the locks.

### Q2 [acceptance] — AC-4 when the update commits before Complete

- **Status:** answered
- **Question:** AC-4 says that if the update commits first "the other action follows". A racing
  update always moves progress away from 100, so Complete is then refused with
  `409 goal_progress_below_100`. Is that the expected outcome?
- **Why it matters:** the expected result of the int test "update first, then Complete".
- **Recommended:** read "follows" as "runs against the committed state": Archive Project and
  Archive Goal succeed after the update; Complete is refused with `goal_progress_below_100`;
  never both half-applied (NFR-003, PRG-AC-40).
- **Answer:** "Yes, Complete is refused (Recommended)"
- **Decision:** When the update commits first, Archive Project and Archive Goal succeed after it
  and Complete is refused with `409 goal_progress_below_100`.

## Decisions

- C1 (Q1): refusal order of `PATCH /api/v1/goals/:id/progress`: `400 validation_failed` →
  `404 goal_not_found` / `403 forbidden` → `409 week_finalized` → `409 project_archived` →
  `409 goal_archived` → `409 goal_completed` → `409 stale_write` →
  `422 goal_progress_unchanged`. A blocking state wins over a stale `version` and over an
  unchanged value.
- C2 (Q2): in the AC-4 races "follows" means "runs against the committed state": after a
  committed update Archive Project and Archive Goal succeed, Complete is refused with
  `409 goal_progress_below_100`; when the other action commits first the update is refused with
  that state's code.

## Assumptions

- A1: the answers R1–R12 of `context.md` → Answered by the repository stand (existing codes
  reused, re-read on a failed conditional write, retry with the re-read `version`, no migration);
  none was vetoed.

## Out of scope

- User-facing wording of the codes and the Restore / Reopen actions in the UI (US-05-03-web).
- Finalizing a week (EPIC-08); the finalized week is seeded by the test (D-05-03).
- New error codes, endpoints, DTO fields or migrations.

## Needs an ADR

- None.

## Spec checklist

- The step order of `UpdateGoalProgress` that yields C1, with the locks each step holds
  (week row, Project `FOR SHARE`, Goal row) in the ADR-014 order.
- Error table: status, code, condition for every refusal; no `fieldErrors`, no state copy.
- A Goal in several blocking states at once: which code answers (Project + Goal archived,
  Archived + Completed, a blocking state + stale `version`, a blocking state + unchanged value).
- The lifecycle guard of `setProgress` and the re-read in the same Unit of Work when it changes
  no row.
- `WeekFinalizedError` → `409 week_finalized`; a finalized earlier week does not refuse.
- "Nothing is written" on every refusal: no Goal change, no Event, no week row (rollback).
- AC-4 races (Archive Project, Archive Goal, Complete) with both commit orders and the expected
  result of each (C2).
- Which US-05-02 tests change expectations because stale and unchanged move after the locks.
- Swagger `409` description of the route, regenerated OpenAPI and client.

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given an Archive of the Project or of the Goal, or a Complete of the Goal,
  running at the same time as a progress update, when both finish, then they are serialized by
  the locks: either the update commits first and the other action runs against the committed
  state (Archive succeeds; Complete is refused with `409 goal_progress_below_100`), or the other
  action commits first and the update is refused with that state's code; never both
  half-applied.
- Notes: "the precedence between a lifecycle refusal and `409 stale_write` … is settled at
  SPECIFICATION" replaced by: the refusal order is `409 week_finalized` → `409 project_archived`
  → `409 goal_archived` → `409 goal_completed` → `409 stale_write` →
  `422 goal_progress_unchanged` (clarification C1).
