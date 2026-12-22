---
artifact_type: clarification
story: US-06-18-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T12:25:32Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
---

# US-06-18-api — Clarification

## Questions

### Q1 [response] — Neighbouring Mondays at the two bounds of the read

- **Status:** answered
- **Question:** For `week=0001-01-01` the previous Monday is `0000-12-25`, and for
  `week=9999-12-20` the next Monday is `9999-12-27`; the read itself refuses both. What do
  `previousWeekStart` and `nextWeekStart` say there?
- **Why it matters:** Whether the two fields are nullable, the edge tests, and whether
  US-06-19-web must handle `null`.
- **Recommended:** `null` at those two bounds: the values are navigation links, so the read should
  only name a week it can open.
- **Answer:** "null at the edges (Recommended)"
- **Decision:** `previousWeekStart` is `null` for `0001-01-01` and `nextWeekStart` is `null` for
  `9999-12-20`; every other accepted Monday gets both dates.

## Decisions

- C1 (Q1): `previousWeekStart` and `nextWeekStart` are `string | null`: `null` only where the
  neighbouring Monday is outside the weeks the read accepts (`0001-01-01` … `9999-12-20`).
  US-06-19-web reads this from the spec of this story and offers no link on `null`.

## Assumptions

- None.

## Out of scope

- Any change to the accepted `week` range, to the other fields or to the refusals of the read.
- The web's week control and calendar (US-06-19-web).

## Needs an ADR

- None.

## Spec checklist

- Response of `GET /focus/planning-state`: `previousWeekStart`, `nextWeekStart` (nullable, C1) and
  `lastPlannableWeekEnd` (never null), all `YYYY-MM-DD`, given for past, current, future and
  beyond-range weeks (context R4).
- Where the dates come from: `weekAfter` of the `weeks` contract, and one new calendar operation
  there for the Sunday of a week (R2); no date arithmetic in `focus`.
- Both edge weeks, and the Monday just inside each.
- `lastPlannableWeekEnd` moves with the current week (R5, `FakeClock`).
- Unchanged: existing fields, refusals, no week row, Workspace only from the session (R3, R7);
  exact-key tests extended, not loosened.
- OpenAPI (nullable fields) and the regenerated client.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a Monday, when I ask for its planning state, then the answer also names
  the Monday of the week before it and the Monday of the week after it, or `null` in place of a
  neighbour that the read itself would refuse (before `0001-01-01`, after `9999-12-20`).
