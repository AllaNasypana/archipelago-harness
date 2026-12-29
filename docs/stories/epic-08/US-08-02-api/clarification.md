---
artifact_type: clarification
story: US-08-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-25T20:50:22Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
---

# US-08-02-api — Clarification

## Questions

### Q1 [response] — one read of the week, or one per section

- **Status:** answered
- **Question:** US-08-03-api adds the Goals' progress and US-08-04-api the time by day. Do they
  extend the read of this story, or are they reads of their own?
- **Why it matters:** the route and shape of this answer, how many reads the page waits for, and
  where US-08-09-api puts what the user confirms (D-08-05).
- **Recommended:** one read, `GET /reflections/weeks/{week}`, that the two stories extend; the
  answers may stay a separate read (US-08-06-api).
- **Answer:** "yes"
- **Decision:** One read, `GET /reflections/weeks/{week}`; US-08-03-api and US-08-04-api extend
  it. The attention stands in a part of its own so that the later sections go beside it.

### Q2 [errors] — the code for a Monday that Reflection does not review

- **Status:** answered
- **Question:** Which code stands in `fieldErrors.week` for the current week, a future week and a
  week before the first week of use: one for all three, or one for each?
- **Why it matters:** it is part of the contract, and US-08-06-api and US-08-08-api refuse the same
  weeks.
- **Recommended:** one code, `week_not_reviewable`; `calendar_date` and `monday` stay for the
  format.
- **Answer:** "yes"
- **Decision:** One code, `week_not_reviewable`, for the current week, a future week and a week
  before the first week of use.

## Decisions

- D-08-11 (Q1): the review of a past week is one read that US-08-03-api and US-08-04-api extend —
  recorded in the epic's decisions.md.
- D-08-12 (Q2): `fieldErrors.week` = `week_not_reviewable` for a Monday that Reflection does not
  review — recorded in the epic's decisions.md.

## Assumptions

- A1: the answers R1–R18 of `context.md` stand; the owner was told of them and vetoed none.

## Out of scope

- The Goals' progress (US-08-03-api), the time by day (US-08-04-api), the answers (US-08-06-api),
  finalizing (US-08-08-api, US-08-09-api), kept names of a finalized week (US-08-10-api).
- Insights, priority, current progress and all-time minutes (context R11); rounding (the web).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /reflections/weeks/{week}`, authenticated, scoped to the caller's Workspace; no
  `403` or `404` (context R12); OpenAPI and the regenerated `packages/api-client`.
- Response: `weekStart`, `weekEnd`, `timeZone`, `status`, `finalizedAt`, and the attention in a
  part of its own (Tracked Time, Goals, `original`, `current`) so that US-08-03-api and
  US-08-04-api add parts beside it (D-08-11).
- Absent values are `null`, numbers unrounded (context R3, R4); Planned and Tracked Time always
  given.
- Deviation: how `analytics` publishes its formula through `contracts/`; no copy, no import of
  its `domain/` (context R2).
- Errors: `calendar_date`, `monday` in the DTO; `week_not_reviewable` in the use case
  (D-08-12); all `400 validation_failed` with the field `week`.
- The one home of the rule "first week of use ≤ week < current week" (context R5), reused by
  US-08-06-api and US-08-08-api.
- Order of reads: status before figures, one Unit of Work, a fixed number of queries (context R8,
  R17).
- Tests: both plan versions, no plan, no Contributions, a late Contribution, two timezone entries,
  a second Workspace, each refusal of `week`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 end changed to: "… and the Focus and Unplanned Attention, equal to those of
  `WeekAttention.of`; the deviation is the one of the Dashboard's formula, which `analytics`
  publishes." (context Drift, R2)
- AC-4 changed to: "… then the answer is `400 validation_failed` with the field `week`: the code
  `week_not_reviewable` for a Monday that is not reviewable (D-08-12), `monday` or
  `calendar_date` for the format; it is not rounded to its Monday."
- Notes, third item, first sentence changed to: "The review is one read,
  `GET /reflections/weeks/{week}`, that US-08-03-api and US-08-04-api extend (D-08-11); every part
  belongs to what the user confirms (D-08-05), …".
- `epic_refs`: D-08-11, D-08-12 added.
