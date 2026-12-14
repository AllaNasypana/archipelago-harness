---
id: US-05-14-api
epic: EPIC-05
layer: api
title: Keep the Contributions of a Completed Goal read-only
risk: high
depends_on: null
brd_refs: [BR-010, BR-014, BR-015, FR-024, FR-025, NFR-002, NFR-003]
epic_refs:
  [
    EPIC-04 CON-AC-15,
    EPIC-04 CON-AC-26,
    EPIC-04 CON-AC-33,
    EPIC-04 CON-AC-40,
    EPIC-04 CON-AC-41,
    D-05-16,
    D-05-26,
    D-05-27,
  ]
version: 2
---

# US-05-14-api — Keep the Contributions of a Completed Goal read-only

**As** a signed-in user **I want** the Contributions of a Completed Goal to be neither edited nor
deleted, and every Contribution row to say whether its Goal is Completed **so that** a completed
Goal's recorded time stays as it was until I reopen the Goal.

- **AC-1** Given a Contribution of a Completed, non-archived Goal in an unfinalized week, when I
  edit it, then the edit is refused with `409 goal_completed` and the Contribution is
  unchanged. _(D-05-16; BR-010)_
- **AC-2** Given the same Contribution, when I delete it, then the delete is refused with
  `409 goal_completed` and the Contribution stays. _(D-05-16; FR-025)_
- **AC-3** Given a Contribution whose Goal is Completed and whose week is finalized, or whose Goal
  or Project is archived as well, when I edit or delete it, then exactly one refusal is answered,
  in the order of D-05-26 (`week_finalized` → `project_archived` → `goal_archived` →
  `goal_completed`), and a Goal Completed by a request that commits first is seen under the
  existing `goals` lock. _(BR-014, BR-015; EPIC-04 CON-AC-40, CON-AC-41; NFR-003; D-05-26)_
- **AC-4** Given a Goal that is reopened, when I edit or delete its Contribution, then the
  Completed refusal no longer applies; creating a Contribution keeps its own Completed refusal
  unchanged. _(BR-010; EPIC-04 CON-AC-15)_
- **AC-5** Given the Contributions list, then each row's Goal carries a required
  `completed: boolean` next to `archived`, the Project's `archived` and `weekFinalized` it already
  has, and the regenerated client carries the field. _(EPIC-04 CON-AC-33; D-05-16, D-05-27)_

Notes: modules `goals` (`GoalReferences.lockForExisting`, whose comment says a Completed Goal is
accepted, and `summariesOf`) and `contributions` (the refusal mapping and the list DTO). The
refusal code is `goal_completed`, the one Create already answers (clarification Q1, D-05-26). A lifecycle refusal is not a validation rule, so it has no shared validation
vectors (ADR-004); the web maps the code (US-05-17-web). AC-5 is the contract the web stories
need (the list row has no Completed state today); it joins this story because it is the same
rule. Risk high: two backend modules (`story_rules.risk`). D-05-16 contradicts BRD BR-014 (cont.,
D24) and EPIC-04 Q-04-2 as they stand: this story owns their amendment (D-05-16), promoted at its
HUMAN_ACCEPTANCE with the full set of clarification C1. It builds on no story of this backlog
(`depends_on: null`); after US-05-13-api its writes bump the revision like any other.
