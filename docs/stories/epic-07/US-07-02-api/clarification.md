---
artifact_type: clarification
story: US-07-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T09:41:26Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
---

# US-07-02-api — Clarification

## Questions

None. `context.md` → Questions for the human is empty: the story, D73, D74 and the spec of
US-07-01-api settle the behaviour. The repository answers R1–R9 of `context.md` were shown to the
owner for a veto; the owner confirmed them and the close ("yes, confirm").

## Decisions

- None at story level; R1–R9 of `context.md` stand.

## Assumptions

- None.

## Out of scope

- Insights (US-07-03-api).
- The Focus Goals panel, the duration format and its texts (US-07-03-web).
- The new fields on Goals outside the version (`unplannedGoals`) (R5).
- Any change to what `GET /contributions` and `GET /analytics/weeks/{week}/attention` answer.

## Needs an ADR

- None.

## Spec checklist

- `GET /analytics/dashboard`: the three new fields of a Focus Goal row in both versions — the
  Goal's own priority (`P1`…`P3`, R1), progress (integer 0–100, never absent, R2), all-time minutes
  (whole minutes, R7) — and their OpenAPI properties; no new route, parameter or error (R8).
- Priority, progress and state are the values as they are now, for every period (R3); Completed and
  archived Goals and Goals of an archived Project are included (AC-1).
- All-time minutes: every Contribution of the Goal, including dates before the first week of use and
  weeks after the selected one (R4); 0 for a Goal without Contributions; the same value in Original
  and Current.
- One grouped read for the union of both versions' Goals (up to 200), filtered by `workspace_id`;
  an index for it or the reason none is needed (left to PLANNING).
- What the `goals` and `contributions` contracts gain, with `GET /contributions` and the attention
  route unchanged in body and in number of queries.
- Authorization unchanged: the Workspace from the principal; a test with data of another Workspace
  (ADR-011).
- A week without a confirmed plan: both versions stay `null` (R6).
- AC-2 and the delivered part of AC-1 already hold after US-07-01-api: say which tests are new and
  which only keep passing.
- AC-4: after `PATCH /goals/{id}/progress` only that Goal's progress differs in the read.
- Whether the week and the all-time sums may come from two statements under `READ COMMITTED`.

## Story changes

None.
