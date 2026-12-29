---
artifact_type: specification_review
story: US-08-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-28T17:02:01Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-14-api — Specification review

## Verdict

PASS — both blocking findings of version 1 are resolved in `spec.md` v2, the fixes broke nothing next to
them, and no new finding was raised.

## Findings

None open. The findings of version 1:

| # | Severity | Area | Spec location | Finding | State |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Tests | Tests, row "AC-6" | No case completed an outside Event-only Goal or the dropped Goal, though a new state refuses Finalize (D-08-17) | resolved: the row has a completed case for each of the two |
| F2 | blocking | Tests | Tests, rows of AC-5 | No row observed the tie by Goal ID among Goals with time (C1) | resolved: a new row cites two tests of `week-attention.spec.ts`. Both exist under those titles and assert the tie, one without and one with a plan; the unit row of `reviewedGoalIdsOf` asserts that the order is kept |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4 are spec AC-1 to AC-4; C1 is AC-5; the refusal in the
  clarification's checklist is AC-6. Every other checklist item has its place (kept Goals, description,
  weeks finalized before, existing tests).
- **Testability:** OK. The terms Outside, Dropped and Event-only are defined and used consistently.
- **Tests:** OK, F1 and F2 resolved. The mixed week tells the new order from the old one and a dropped
  Goal from an active Original-only one. The existing tests named exist under those titles and assert
  what their rows say. The two race tests seed a week without a plan; they still serve AC-6, because the
  week lock does not depend on the plan.
- **Context:** OK. BR-029, BR-030, FR-041, D77, EPIC-08 §5.2, D16, D29, WR-AC-15, 16, 41, 53, D-08-02,
  D-08-13, D-08-17, D-08-18 and D-08-22 were compared with their sources: the quotes are true and nothing
  next to them binds the story and is missing.
- **Faithfulness:** OK. AC-6 follows from BR-029, D32 and D-08-17. Epic §8 WR-04 ("union of plan Goals")
  is drift, recorded in the packet; the BRD wins.
- **Boundaries:** OK. The rule is in `reflections/domain`; `goals`, `weeks` and `analytics` are used
  through contracts and not changed.
- **Claims about the code:** OK. The two replaced functions have no other caller; `attention.goals` is
  sorted by minutes, then ID; `goalIdsWithProgressIn` states no order; the three lists of `confirm` hold
  every Goal that `withKept` and `progress` look up; `UpdateGoalProgress` takes the week lock before it
  writes, whatever the plan; the index on `goal_progress_events` exists.
- **Performance:** OK. A fixed number of queries; the added read under the week lock must agree with
  the mark.
- **Security:** OK. Workspace scope is stated for the read now used with a plan; no log call.
- **Contract:** OK. Only a description changes, with the client regenerated; no input, so no vectors.
- **Conventions:** OK. None is invented.
- **Size and quality:** OK. One rule replaces two; no option or layer is added.
- **Risk:** OK. `high`: a cross-module transaction changes what it keeps.

## For the human

- A week with a plan that was finalized before this story and has an outside Goal with only a Progress
  Event will answer `500` afterwards. This is D-08-18 applied, and such weeks exist in local data only.
