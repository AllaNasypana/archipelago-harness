---
artifact_type: clarification
story: US-07-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T11:02:50Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
---

# US-07-03-api — Clarification

## Questions

### Q1 [response] — Shape of an insight in the answer

- **Status:** answered
- **Question:** The four kinds carry different values: Missing Activity none, Underallocated Plan
  the unallocated share, Unplanned Attention its share, a deviation the Goal, Planned, Actual and
  the signed deviation. Is an insight (a) one of four shapes told apart by its kind, each with only
  its own values, or (b) one shape with the kind and every value nullable?
- **Why it matters:** it is the contract US-07-05-web reads. With (b) the types allow combinations
  that cannot occur, such as a deviation without a Goal. With (a) the api describes a union in
  OpenAPI for the first time, and the generated client must keep it.
- **Recommended:** (a). It follows the choice made in Q1 of US-07-01-api, where one field was taken
  over flags that allow an impossible combination, and the web can choose the text by kind without
  null checks. Names are chosen in the spec.
- **Answer:** "Four shapes by kind (Recommended)"
- **Decision:** An insight is one of four shapes told apart by its kind, each with only its own
  values; no nullable catch-all shape. Names are chosen in the spec.

## Decisions

- C1 (Q1): an insight in the answer is a union of four shapes by kind — Missing Activity without
  values, Underallocated Plan with the unallocated share, Unplanned Attention with its share, a
  deviation with the Goal, Planned, Actual and the signed deviation.

## Assumptions

- None.

## Out of scope

- Texts, rounding, "<0.1%", links and the Insights section itself (US-07-05-web).
- Any change to `GET /analytics/weeks/{week}/attention`, `WeekAttention.of` or the `focus` module.

## Needs an ADR

- None.

## Spec checklist

- The new field on the Dashboard-only version of `GET /analytics/dashboard`: one list of insights
  per version, empty when a plan has nothing to say, absent with the version when there is no plan
  (R1, R2); no new route, parameter, error or authorization rule (R11).
- The four insight shapes and their kind values (C1), described in OpenAPI as a union the generated
  client keeps; the drift check and `openapi:generate`.
- Each rule as a pure domain function of `analytics`: Missing Activity, Underallocated Plan (the
  share formed inside `analytics` as 100 minus the version's Planned total), Unplanned Attention,
  deviations; what each suppresses (R3–R8).
- The 10 pp threshold and the order of deviations judged in integer minutes
  (`|100 · minutes − plannedAttention · trackedMinutes|` against `10 · trackedMinutes`), never from
  the float deviation; ties by Goal ID ascending (D55); the cap of four after ordering.
- Which values an insight carries unrounded, and that a deviation's values equal those of the same
  Goal in the version.
- The two exact-body e2e cases of `analytics-dashboard.e2e-spec.ts` that change, and the module map
  row of `analytics` at acceptance.

## Story changes

- None.
