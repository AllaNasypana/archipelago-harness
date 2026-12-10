---
artifact_type: clarification
story: US-04-07-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T17:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
---

# US-04-07-api — Clarification

## Questions

### Q1 [errors] — Order of Edit's refusals

- **Status:** answered
- **Question:** In which order are Edit's refusals answered? D-04-23 fixed Create's order, but its
  reason ("the week is the caller's own, so `409` before `403` reveals nothing") does not hold
  for Edit: the source week comes from the stored row of a Contribution that may belong to
  another Workspace, and Edit adds `404 contribution_not_found` and `409 stale_write`, which
  D-04-23 does not place.
- **Why it matters:** e2e tests assert one code per case when several refusals hold at once; the
  web maps each code to its message; the use case's call order follows it.
- **Recommended:** `400 validation_failed` → `404 contribution_not_found` / `403 forbidden`
  (ADR-011, nothing locked yet) → `422 date_in_future` (D-04-23) → `409 week_finalized` (either
  week) → D-04-20 (`409 project_archived` → `409 goal_archived` → `422 goal_not_active_on_date`)
  → `409 stale_write` last (a blocking state wins over a stale version, pattern 01, `UpdateGoal`).
- **Answer:** "Recommended order (Recommended)"
- **Decision:** D-04-30 — the recommended order.

### Q2 [concurrency] — Edit racing a delete

- **Status:** answered
- **Question:** The conditional write matches no row and the re-read in the same transaction finds
  the Contribution gone (deleted concurrently). `404 contribution_not_found` or `409 stale_write`?
- **Why it matters:** the Edit dialog (US-04-07-web, US-04-13-web) reloads on `stale_write`; a
  reload of a deleted row would fail anyway.
- **Recommended:** `404 contribution_not_found`, the same answer as loading a deleted ID and as a
  repeated delete (ADR-016 §5); otherwise `409 stale_write`.
- **Answer:** "404 contribution_not_found (Recommended)"
- **Decision:** D-04-30 — re-read finds no row → `404 contribution_not_found`; a row → `409 stale_write`.

## Decisions

- D-04-30 (Q1, Q2): precedence of Edit's refusals and the answer for an edit racing a delete —
  recorded in the epic's decisions.md (version 25).

## Assumptions

- None beyond the repository answers R1–R15 in `context.md`, which the human did not veto.

## Out of scope

- Changing a Contribution's Goal (epic §1); `goalId` in the body is `400` (R2).
- The daily-total warning (web, US-04-18-web); Progress untouched is proven by US-04-17-api.
- Idempotency key for Edit (`version` covers repeats, ADR-016 §1).

## Needs an ADR

- None.

## Spec checklist

- `PATCH /api/v1/contributions/:id` (`:id` UUID), session required (`401`), body
  `{ date, durationMinutes, note?, version }` with the Create field rules and `version` 1–2147483647;
  unknown keys (`goalId`, `requestId`) → `400`.
- `200` body = `ContributionResponseDto` with `version` + 1; unchanged values still written (R10).
- Error table in the D-04-30 order: `400 validation_failed`, `404 contribution_not_found`,
  `403 forbidden` (warn log, ADR-011), `422 date_in_future`, `409 week_finalized` (source or
  destination), `409 project_archived`, `409 goal_archived`, `422 goal_not_active_on_date`
  (pre-creation waiver), `409 stale_write`; Completed Goal accepted (BR-014 D24).
- Use case through `ContributionGate.run` with `goalState: 'existing'`, `weekDates` = [stored date,
  new date]; Contribution load-and-check before the gate; conditional write
  `WHERE id AND version`; on 0 rows re-read → `404` or `409` (D-04-30).
- `WorkspaceResourceType` gains `'contribution'`; `toApiError` branches on resource type.
- Repository: load by ID, conditional update. No migration.
- Tests: unit for the use case order; integration for the conditional write, both-week locks and
  the CON-AC-41 race with a concurrent finalize; e2e per code incl. cross-week finalized source and
  destination, restore-does-not-unlock (CON-AC-28), foreign Workspace `403`.

## Story changes

Edits to story.md, applied after confirmation:

- `epic_refs` add `D-04-30`.
- AC-5: "an unknown ID `404`" → "an unknown or concurrently deleted ID `404 contribution_not_found`";
  append "Refusals apply in the D-04-30 order."
- Notes: "Exact codes and the precedence of refusals are SPECIFICATION's." → "The precedence of
  refusals is D-04-30."
