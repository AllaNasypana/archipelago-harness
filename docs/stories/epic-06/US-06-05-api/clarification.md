---
artifact_type: clarification
story: US-06-05-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T19:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
---

# US-06-05-api — Clarification

## Questions

### Q1 [rules] — Expected for a selected Goal that is no longer eligible

- **Status:** answered
- **Question:** Does Expected include a selected Goal that is now Completed, archived, or of an
  archived Project?
- **Why it matters:** BR-023 normalizes "over the currently selected Focus Goals"; a carried draft
  keeps ineligible Goals until they are removed (BR-021), and Edit may retain one (BR-022). If
  they count, the read must not refuse them, and the contract must read their priority whatever
  their state (not `eligibleForPlan`).
- **Recommended:** Include every selected Goal of the caller's Workspace whatever its state, with
  its current priorities; no lifecycle refusal on this read.
- **Answer:** "Include them (Recommended)"
- **Decision:** Every selected Goal of the caller's Workspace counts, whatever its state, with its
  current Goal and Project priorities; the read refuses no Goal for its lifecycle (D-06-15).

### Q2 [validation] — How "no recommendation" is answered

- **Status:** answered
- **Question:** How is "no recommendation" for no Goal, more than 5, or a repeated Goal answered?
- **Why it matters:** AC-4 says only "no recommendation is given". D-06-10 makes the same shape
  rules `400 validation_failed` for plan writes but does not name this read; the story does not
  mention a repeated Goal, while epic §4.1 selects "unique Goals".
- **Recommended:** `400 validation_failed` with `fieldErrors` on the ID list: the count (`0`,
  `6+`) and a repeat (IDs compared lower-cased), each ID `is_uuid` — the codes of the confirm
  DTO. A foreign or unknown Goal: context R4 (`403` / `404`).
- **Answer:** "400 with confirm's codes (Recommended)"
- **Decision:** 0 Goals, more than 5, a repeated Goal (lower-cased) or a malformed ID →
  `400 validation_failed` with the confirm DTO's `fieldErrors` codes; unknown → `404
  goal_not_found`, foreign → `403 forbidden` (D-06-15).

### Q3 [response] — Request shape

- **Status:** answered
- **Question:** `GET /focus/expected-attention?goalId=<a>&goalId=<b>…` (ordered repeated query
  parameter), or a `POST` with `{ goalIds: [...] }`?
- **Why it matters:** D-06-07 leaves the exact read to this spec; the order is the tie-break, so
  the shape must keep it. No array-in-query DTO exists in the repo yet; a `POST` for a read reads
  as a write in OpenAPI.
- **Recommended:** `GET` with the repeated `goalId` parameter (at most 5 UUIDs, order kept),
  answering `200` `{ items: [{ goalId, expectedAttention }] }` in request order,
  `Cache-Control: no-store`.
- **Answer:** "GET, repeated goalId (Recommended)"
- **Decision:** `GET /focus/expected-attention?goalId=…` repeated, 1–5 in order; `200 { items:
  [{ goalId, expectedAttention }] }` in request order; `Cache-Control: no-store` (D-06-15).

## Decisions

- D-06-15 (Q1–Q3): the Expected read — every selected Goal whatever its state, `GET` with the
  ordered repeated `goalId`, `400` with the confirm DTO's codes, `404`/`403` per ADR-011 —
  recorded in the epic's decisions.md.

## Assumptions

- A1 (context R10): the spec states exact integer arithmetic for the weights (e.g. ×10:
  4·Project + 6·Goal) so the largest remainder never mis-rounds; not a product question.

## Out of scope

- Showing Expected in the web form (a web story); Expected on the confirmed view (README: no
  Expected column).
- Any eligibility refusal on this read (that belongs to the plan writes, D-06-14).
- Proving that no stored version changes after Project/Goal operations across modules
  (US-06-12-api, D-06-03); this story only shows the read uses current priorities.

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/focus/expected-attention`, authenticated (pattern 08), `no-store`,
  OpenAPI with the repeated `goalId` query parameter and the `{ items }` response.
- Query DTO: 1–5 UUIDs, order kept, lower-cased, no repeat; a single `goalId` arrives as an
  array; `fieldErrors` codes equal to the confirm DTO's.
- Workspace resolution (ADR-011) and per-Goal `404`/`403` through `GoalReferences.refOf`, before
  any computation; `403` logged once at `warn`.
- New `goals` contract method (or `priority` on the summaries) returning each Goal's priority and
  its Project's priority whatever their state; dependency `focus` → `goals` → `projects` one way.
- Pure `focus/domain` function: BR-023 weights, exact arithmetic, largest remainder, tie to the
  earlier Goal, one Goal = 100; unit vectors incl. the BR-023 example and ties.
- Integration: a Completed / archived Goal and a Goal of an archived Project are counted; a
  priority change after a confirmed plan changes Expected and leaves the stored version intact.
- e2e: 200, 400 (0, 6, repeat, bad UUID), 401, 403, 404.

## Story changes

- AC-2: add "every selected Goal counts, including one that is Completed, archived or of an
  archived Project (D-06-15)".
- AC-4 changed to: Given 0 Goals, more than 5, a repeated Goal or a malformed ID, then
  `400 validation_failed` with the confirm DTO's codes; given an unknown Goal or one of another
  Workspace, then `404 goal_not_found` / `403 forbidden`; no recommendation is given.
  _(NFR-002; ADR-011; D-06-10; D-06-15)_
- Notes: add "Read: `GET /focus/expected-attention?goalId=…` (ordered, 1–5) → `{ items: [{ goalId,
  expectedAttention }] }` in request order (D-06-15)"; epic_refs add D-06-15.
