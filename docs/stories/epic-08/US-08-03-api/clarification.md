---
artifact_type: clarification
story: US-08-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T06:39:45Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
---

# US-08-03-api — Clarification

## Questions

### Q1 [response] — Order of the Goals in the progress part

- **Status:** answered
- **Question:** In which order does the review list the Goals of the progress part?
- **Why it matters:** no rule, flow or correction names an order. The web shows the rows as the api
  gives them, and the tests assert it.
- **Recommended:** with a plan, the Goals of the Current Plan in plan order, then those only in the
  Original Plan in its order. Without a plan, the Goals with time, most minutes first, then the Goals
  with only an Event, ties by Goal ID. It follows the order of `attention` and that of Weekly
  Attention (epic §5.3), and does not change with the comparison toggle.
- **Answer:** "yes"
- **Decision:** The progress list is ordered as recommended: with a plan, Current Plan Goals in plan
  order, then Goals only in the Original Plan in its order; without a plan, Goals with time by most
  minutes first, then Goals with only an Event, ties by Goal ID.

### Q2 [response] — Fields of the progress part

- **Status:** answered
- **Question:** What does the progress part carry for each Goal?
- **Why it matters:** it is the contract of US-08-03-web, and what US-08-10-api later keeps for a
  finalized week.
- **Recommended:** one list `progress` beside `attention`. Each item has the live Goal fields of the
  `attention` Goals (`goalId`, `name`, `completed`, `archived`, `project`) and the whole numbers
  `start`, `end` and `change`, so the web computes nothing. The Goal fields are repeated because a
  Goal with only an Event is not in `attention`. The list is `[]` in a week without a plan and
  activity. The current progress is not sent.
- **Answer:** "yes"
- **Decision:** The response gets one list `progress` beside `attention`; each item has `goalId`,
  `name`, `completed`, `archived`, `project` (live) and the whole numbers `start`, `end`, `change`;
  `[]` without a plan and activity; no current progress.

## Decisions

- C1 (Q1): the order of `progress` — with a plan, the Current Plan's Goals in plan order, then those
  only in the Original Plan in its order; without a plan, Goals with time (most minutes first), then
  Goals with only an Event, ties by Goal ID. The comparison toggle never changes it.
- C2 (Q2): `progress` is a list beside `attention`; each item carries the live Goal fields of the
  `attention` Goals and the whole numbers `start`, `end`, `change`; `[]` when the week has no plan
  and no activity; the Goal's current progress is not in the response.

## Assumptions

- None. The answers R1–R16 of `context.md` → Answered by the repository were shown to the human and
  none was vetoed.

## Out of scope

- Storing names, states or progress of a finalized week (US-08-10-api, D-08-02).
- The confirmation version of the response (US-08-09-api, D-08-05).
- Writing a timezone entry (EPIC-09); the test writes the second entry.
- A new endpoint: the story only extends `GET /reflections/weeks/{week}` (D-08-11).

## Needs an ADR

- None.

## Spec checklist

- The response: `progress` beside `attention`, its item fields and types (C2), the order (C1), `[]`
  for a week without a plan and activity; errors, authorization and the week check unchanged
  (US-08-02-api).
- Start, End, Change (BR-030): strictly before the week start / end, 0 without an earlier Event, End
  carries Start forward, negative Change; the value read is the Event's new value (R6); two Events
  with one timestamp ordered by ID (R5).
- The Goal set: with a plan the deduplicated union of Original and Current (R8), Completed and
  archived included; without a plan Goals with a Contribution (by date) or an Event (by instant) in
  the week, in any state (R9, R10).
- The week's bounds as instants: the boundary operation of the `weeks` contract that ADR-014 names
  (R2), not `dayBounds` (R3), satisfying R4; cases east and west of a timezone change (WR-AC-52).
- The `goals` contract read of Progress Events (D-05-02): Workspace-scoped, a fixed number of
  queries whatever the number of Goals; reuse of the sets `WeekAttention.of` already read (R11).
- The index question for "Goals with an Event in the week" is left to the plan (R16).
- Read-only: no write, no lock (WR-AC-18); the new `reflections` → `goals` dependency and the
  `weeks` boundary operation go into the module map at acceptance (R12, Drift).

## Story changes

Edits to story.md, applied after confirmation:

- No AC is changed.
- Note added: "The progress part is one list `progress` beside `attention`: each item has the live
  Goal fields of the `attention` Goals and the whole numbers `start`, `end` and `change`; it is
  `[]` without a plan and activity, and the current progress is not sent (C2)."
- Note added: "Order of `progress`: with a plan, the Current Plan's Goals in plan order, then those
  only in the Original Plan in its order; without a plan, the Goals with time, most minutes first,
  then those with only an Event, ties by Goal ID (C1)."
