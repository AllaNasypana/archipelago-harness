---
artifact_type: clarification
story: US-08-12-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T21:45:16Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
---

# US-08-12-api — Clarification

## Questions

### Q1 [response] — Form of the fact in the planning state

- **Status:** answered
- **Question:** In what form does the planning state carry the fact that Reflection reviews the week?
- **Why it matters:** it is the contract US-08-12-web reads. The Dashboard has one value of three
  (`not_finalized`, `finalized`, `outside_reflection`); the planning state has `kind` and a boolean
  `finalized`, which the web already uses.
- **Recommended:** one more required boolean beside `finalized`, named `reviewable`, the word the api
  already uses for this rule (`week_not_reviewable`, D-08-12): `true` for a past week from the first
  week of use, finalized or not, else `false`. A value of three would repeat `kind` and `finalized`,
  and replacing `finalized` would break the web that reads it now.
- **Answer:** "Boolean `reviewable` (Recommended)"
- **Decision:** `GET /focus/planning-state` gets one more required boolean, `reviewable`, beside
  `finalized`: `true` for a past week from the first week of use, finalized or not, else `false`.

## Decisions

- C1 (Q1): the fact is a required boolean `reviewable` in the planning state; `kind` and `finalized`
  stay as they are.

## Assumptions

- None.

## Out of scope

- The link in the past-week banner and its texts (US-08-12-web).
- Any Reflection endpoint and the Dashboard's `finalization`.
- The first week of use itself in the response (context R5).
- Refusing a week before the first week of use: Weekly Focus keeps answering `200` (context R6).

## Needs an ADR

- None.

## Spec checklist

- `reviewable` in `WeekPlanningStateResponseDto`: required boolean, OpenAPI `required` list, the
  regenerated `packages/api-client`.
- Its value for each kind of week: past from the first week of use (pending and finalized), the first
  week of use itself once past, a past week before it, the current week, a future week.
- `reviewable` and `kind` come from one history read and one `Clock` read (context R3), through the
  `weeks` contract, not `ReviewableWeek` (R4); it agrees with what the Reflection endpoints accept.
- Nothing else leaks into the body (R5); `finalized`, errors, guard, `no-store` unchanged (R7, R10).
- The existing tests that pin the field list and the single history read.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a past week from the first week of use, finalized or not, then the planning
  state of Weekly Focus says that Reflection reviews it (`reviewable: true`). _(BR-028; epic §11)_
- AC-2 changed to: Given the current or a future week, or a past week before the first week of use,
  then it says that Reflection does not (`reviewable: false`) and still answers `200`. _(WR-AC-48; D61)_
