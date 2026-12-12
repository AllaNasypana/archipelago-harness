---
artifact_type: clarification
story: US-05-05-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T15:16:39Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
---

# US-05-05-api — Clarification

## Questions

### Q1 [acceptance] — Proving that no endpoint edits or deletes a Progress Event

- **Status:** answered
- **Question:** How does AC-4 prove "no endpoint edits or deletes a Progress Event"? An absence
  has no response to assert.
- **Why it matters:** It decides the test file and its assertions. The database refusal is
  already proven by US-05-08-api (D-05-09). PRG-AC-16 for this story is about the HTTP surface
  only.
- **Recommended:** Both checks, because each catches a different regression. Contract check: in
  the OpenAPI document every path containing `progress-events` has only `get`. HTTP probe:
  `PATCH` and `DELETE /api/v1/goals/:id/progress-events/:eventId` with a real Event ID answer
  `404 route_not_found`, and the Event rows still deep-equal their snapshot.
- **Answer:** "Both checks (Recommended)"
- **Decision:** AC-4 proves the absence twice: the OpenAPI document has only `get` on every
  path containing `progress-events`, and `PATCH` and `DELETE
  /api/v1/goals/:id/progress-events/:eventId` with a real Event ID answer `404 route_not_found`
  with the Event rows equal to their snapshot.

## Decisions

- C1 (Q1): "No endpoint edits or deletes a Progress Event" is proven by an OpenAPI check (only
  `get` on `progress-events` paths) and by HTTP probes (`PATCH`, `DELETE` on a real Event ID →
  `404 route_not_found`, rows unchanged).

## Assumptions

- A1: The repository answers R1–R13 of `context.md` stand; the human was told of them and vetoed
  none.

## Out of scope

- PRG-AC-33 through the Finalize action and the race of a Finalize with a progress update →
  EPIC-08 (D-05-03).
- Weekly Focus plans unchanged by a progress update (PRG-AC-34 rest) → EPIC-06 (D-05-04).
- The database refusal of `UPDATE`, `DELETE` and `TRUNCATE` of Events: delivered and tested by
  US-05-08-api (D-05-09, D-05-11).
- New `403` tests: ADR-011 tests exist per endpoint (R8).
- Production code: none is added only to make a test fail.

## Needs an ADR

- None.

## Spec checklist

- Test-only story: no endpoint, DTO, error, authorization or Prisma change; say so explicitly.
- The operations each AC drives over HTTP (R9), each answering 2xx, and what is compared:
  whole Goal row and whole Event rows for AC-1 (R2); Event rows and `progress = 100` for AC-2;
  Event rows only for AC-3 (R3), in open and in seeded finalized weeks.
- "Unchanged" is whole-row equality of every column of `app.goal_progress_events`; the missing
  full-row Event snapshot helper in test support.
- AC-1 second half: all of the Goal's Contributions (open and seeded finalized week) unchanged
  by `PATCH …/progress` (R4).
- AC-4: Events seeded in a week with an open row, snapshot, `finalizeWeek`, compare, then
  `GET …/progress-events` lists them with `finalized: true` (R5, R6); the OpenAPI check and the
  HTTP probes of C1.
- The bystander Workspace (Goal, Events, Contributions) compared once per AC (R8).
- Cleanup through `cleanIdentity()` only, never `TRUNCATE` (R12).
- Tests are expected to pass on their first run (R10); new file or an extension of
  `contributions-lifecycle.e2e-spec.ts` is left to PLANNING (R13).

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given a week set finalized by the test, then its Events are unchanged and
  still listed with the Finalized flag; no endpoint edits or deletes a Progress Event: the
  OpenAPI document offers only `get` on the `progress-events` paths, and `PATCH` and `DELETE` of
  one Event answer `404 route_not_found` and change no Event. _(PRG-AC-16, 30, 33 in part;
  D-05-03)_
