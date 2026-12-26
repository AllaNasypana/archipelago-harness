---
artifact_type: clarification
story: US-08-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T08:54:19Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
---

# US-08-04-api — Clarification

## Questions

### Q1 [response] — Order of the Goals outside the Current Plan

- **Status:** answered
- **Question:** In which order do the Goals outside the Current Plan come, and all Goals in a week
  without a plan?
- **Why it matters:** the epic orders only the planned Goals. The order also decides which eight
  Goals get a colour of their own and which fall into Other goals. The Dashboard's Unplanned
  Attention already gives its Goals most minutes first, ties by Goal ID.
- **Recommended:** the same order: most minutes in the week first, ties by Goal ID, for the Goals
  outside the plan and for all Goals without a plan.
- **Answer:** "Most minutes first (Recommended)"
- **Decision:** Goals of the Current Plan in plan order, then the Goals outside it most minutes in
  the week first, ties by Goal ID; a week without a confirmed plan orders all Goals that way
  (D-08-13).

### Q2 [response] — Fields of the new part of the review

- **Status:** answered
- **Question:** What does the new part carry for each Goal and day?
- **Why it matters:** it is the contract of US-08-04-web and US-08-05-web, and what US-08-10-api
  keeps for a finalized week.
- **Recommended:** one list `weeklyAttention` beside `attention` and `progress`. Each item has
  the live Goal fields of a `progress` item (`goalId`, `name`, `completed`, `archived`,
  `project`) and `days`: always seven `{ date, minutes }`, Monday to Sunday, `0` for a day
  without time. The list is `[]` in a week without recorded time. No totals per day or Goal.
- **Answer:** "As recommended"
- **Decision:** The review gains the list `weeklyAttention`: per Goal with time its live fields
  (`goalId`, `name`, `completed`, `archived`, `project`) and `days`, always seven
  `{ date, minutes }` Monday to Sunday with `0` for a day without time; `[]` for a week without
  recorded time; no totals.

## Decisions

- C1 (Q2): `weeklyAttention` is a list beside `attention` and `progress`; each item carries the
  live Goal fields of a `progress` item and seven `{ date, minutes }` days, zeros included; `[]`
  without recorded time; no totals per day or Goal.
- D-08-13 (Q1): the Goals outside the Current Plan, and all Goals of a week without a plan, come
  most minutes first, ties by Goal ID — recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- The chart, the grid, the filter, the colours and Other goals (US-08-04-web, US-08-05-web); the
  api applies no limit of eight Goals (context R9).
- What is kept for a finalized week: names and states are live here (US-08-10-api, D-08-02).
- The confirmation version of the review (US-08-09-api, D-08-05).
- Totals per day or per Goal, hours, rounding: the cells are whole minutes (C1, context R10).

## Needs an ADR

- None.

## Spec checklist

- The endpoint stays `GET /reflections/weeks/{week}`; its week check, errors and authorization are
  unchanged (D-08-11, D-08-12); the response gains `weeklyAttention` (C1) in OpenAPI and the
  regenerated `packages/api-client`.
- DTO of an item and of a day: fields, types, always seven days in Monday-to-Sunday order, `date`
  as `YYYY-MM-DD` (ADR-006), `minutes` a whole number, `0` allowed; `[]` for a week without time.
- The day of a Contribution is its stored `date`, no timezone conversion; the seven dates of the
  week come from the `weeks` contract, not from arithmetic in another module (ADR-014, ADR-017).
- Order: Current Plan order, then most minutes first, ties by Goal ID; all Goals that way without a
  confirmed plan; a Goal only in the Original Plan is outside the plan (D-08-13, context R4, R5).
- Only Goals with time in the week, in any state: Completed and archived included (context R7).
- One statement for the cells and the Tracked Time of the same answer: under READ COMMITTED the
  cells must add up to `attention.trackedMinutes` and name the same Goals as `attention.goals`
  (context R2); `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention` do not
  change.
- The new read in the `contributions` contract: filtered by `workspace_id` and the week's date
  range, no write, no lock, no new index (context R11, R12); a new module dependency, if any, is
  named for the module map (context R14).
- Tests: the sum of the cells equals Tracked Time; range edges (Sunday in, next Monday out);
  another Workspace and another week never appear (ADR-011); the order with and without a plan.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given Contributions in the week, then the read gives, for each Goal with time,
  its minutes on each of the seven days, Monday to Sunday, `0` for a day without time; a day is
  the date of the Contribution. _(WR-AC-55, WR-AC-56; ADR-006; D76)_
- AC-3 changed to: Given a confirmed plan, then the Goals come in the order of the Current Plan and
  then those outside it, most minutes in the week first, ties by Goal ID; without a confirmed plan
  all Goals come that way; only Goals with time in the week are given. _(epic §5.3; D-08-13)_
- Note removed: "The order of the Goals outside the plan is not given by the epic: CLARIFICATION,
  together with the order of the Dashboard's Unplanned Attention." (settled by D-08-13)
- `epic_refs` gains D-08-13.
