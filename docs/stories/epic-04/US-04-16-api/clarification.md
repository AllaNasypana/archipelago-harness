---
artifact_type: clarification
story: US-04-16-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-09T00:00:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
---

# US-04-16-api — Clarification

## Questions

### Q1 [rules] — Does a repeat pass through Create's refusals?

- **Status:** answered
- **Question:** Does a repeat pass through Create's refusals (D-04-23: `date_in_future` →
  `week_finalized` → `goal_not_found` / `forbidden` → D-04-20 codes) before the stored
  Contribution is returned, or is the stored row looked up by `(workspace_id, request_id)` first?
- **Why it matters:** order of steps in the use case; which ACs and e2e cases exist (repeat after
  a finalized week / archived Goal; repeat with a foreign or future value); whether Q2 arises.
- **Recommended:** (B) lookup first, inside the Unit of Work right after `CallerWorkspace.of`;
  found → `200` before the gate; the index-violation path stays for two concurrent first
  requests (R3); DTO validation (`400`) still first. Matches AC-2 unqualified and NFR-003 D30.
- **Answer:** "Lookup first (Recommended)"
- **Decision:** D-04-24 — the stored row is looked up by `(workspace_id, request_id)` right after
  `CallerWorkspace.of`, before the gate; found → `200`; only `400` precedes it.

### Q2 [response] — `projectId` for a repeat naming another Goal

- **Status:** answered
- **Question:** For a repeat whose `goalId` differs from the stored one, where does `projectId`
  come from (context R4)?
- **Why it matters:** a new `goals` contract method widens the story into a second module.
- **Recommended:** a non-locking read on `GoalReferences` returning `{ goalId, projectId }` after
  `assertWorkspaceResource` (like `ProjectReferences.summaryOf`), called for the stored `goalId`.
- **Answer:** "New goals read (Recommended)"
- **Decision:** C1 — `GoalReferences` (via `goals/contracts`) gets a non-locking, non-refusing
  read returning `{ goalId, projectId }` after `assertWorkspaceResource`; the repeat path calls it
  for the stored `goalId`. Because Q1 puts the lookup before the gate, this applies to every
  repeat, not only one naming another Goal.

## Decisions

- D-04-24 (Q1): a repeated create is found before Create's refusals; recorded in the epic's
  decisions.md.
- C1 (Q2): `projectId` of a repeat comes from a new non-locking `GoalReferences` read for the
  stored `goalId`; `contributions` still never reads Goal tables. The story touches
  `goals/application` + `goals/contracts` for that method only.

## Assumptions

- A1: The lookup by `(workspace_id, request_id)` is a plain read in the same Unit of Work (no
  lock): the row is immutable in `request_id`, and a concurrent first request is still caught by
  the index violation (context R2/R3); the plan picks how the violation path reloads the row.

## Out of scope

- A repeat after the row was deleted (creates a new row, ADR-016 §3 detail): not testable until
  Delete (US-04-08-api).
- Repeats of Edit/Delete; any retry by the BFF or the server (ADR-016 §6).
- A migration or a change to the `contributions` table (D-04-12 item 7).

## Needs an ADR

- None.

## Spec checklist

- `POST /api/v1/contributions`: `201` first, `200` repeat, same `ContributionResponseDto` body
  (current `version`, no `requestId`); OpenAPI gains `200` and the generated client is refreshed.
- Order in the use case: DTO `400` → lookup by `(workspaceId, requestId)` → found: `200`
  (D-04-24) → otherwise the D-04-23 gate and insert → on the index violation (concurrent first
  request): load the stored row and answer `200`; any other error rethrown.
- Repository: read by `(workspaceId, requestId)`; violation detection per context R1 (`P2010`,
  constraint name); how the row is reloaded after the aborted transaction (R2).
- `GoalReferences` new read (C1): signature, Workspace check, no lock, no refusal; unit tests.
- Tests: e2e for AC-1…AC-4; int test for two simultaneous first requests (one `201`, one `200`,
  one row); repository int test replacing "without an HTTP behaviour".

## Story changes

- AC-1 becomes: Given a create whose `requestId` already created a Contribution in my Workspace,
  when it is sent again, then the answer is `200` with that Contribution as stored now and no
  second row is added; the first request answered `201`; two simultaneous first requests with one
  `requestId` give one `201`, one `200` and one row.
- AC-4 added: Given a saved Contribution, when its create is repeated after its week was
  finalized or its Goal archived or completed, or with values that Create would refuse (a future
  date, a foreign or archived `goalId`), then the answer is `200` with the stored Contribution, not
  a refusal; only `400 validation_failed` comes first. _(D-04-24, NFR-003 D30)_
- Notes: "on a violation of the unique index … returns" → "looks the Contribution up by
  `(workspace_id, request_id)` before Create's refusals (D-04-24) and returns it with `200`; the
  index violation covers two simultaneous first requests"; add "adds a non-locking read of
  `{ goalId, projectId }` to `GoalReferences` (`goals` contract) for the stored Goal".
