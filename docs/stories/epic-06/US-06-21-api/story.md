---
id: US-06-21-api
epic: EPIC-06
layer: api
title: Name the Goals and weeks an archive or a completion affects
risk: normal
depends_on: US-06-20-api
brd_refs: [BR-009, BR-010, BR-019, FR-015, FR-019, FR-020, NFR-002]
epic_refs:
  [WF-AC-41, WF-AC-42, EPIC-02 PRJ-AC-023, EPIC-03 GOAL-AC-23, EPIC-03 GOAL-AC-28, D-06-29, D-06-31]
version: 2
---

# US-06-21-api — Name the Goals and weeks an archive or a completion affects

**As** a signed-in user **I want** to learn, before I confirm, which Goals an archive takes with it
and which weekly plans it or a completion will make need a review **so that** I confirm knowing
the consequences.

- **AC-1** Given an Active Project of mine, when I ask what archiving it affects, then the answer
  gives the number of its Goals that are not archived yet and the Mondays of the current and future
  weeks whose Current Plan contains one of them and will need a review after the archive, in week
  order. _(PRJ-AC-023; FR-015; BR-009 D43, D45; BR-019 D44)_
- **AC-2** Given a Goal of mine, when I ask what archiving it affects, then the answer names the
  current and future weeks whose Current Plan contains it and will need a review after the archive;
  the current week is not named when the Goal was completed during it; a week is named also when
  the Goal already was a cause there before the archive. _(GOAL-AC-28; FR-020; BR-010 D45;
  WF-AC-42; D-06-31)_
- **AC-3** Given an Active Goal, when I ask what completing it affects, then the answer names the
  future weeks whose Current Plan contains it, and says separately whether the plan of the current
  week contains it (it stays there as completed, without a review). _(GOAL-AC-23; FR-019; BR-010
  D45; WF-AC-42)_
- **AC-4** Given nothing applies, then the count is 0 and no week is named; past weeks are never
  named; the read changes nothing and refuses nothing for the state of the Project or Goal; an
  unknown Project or Goal is refused as not found, one of another Workspace as forbidden.
  _(BR-009 D45; WF-AC-41; NFR-002; ADR-011)_

Notes: module `focus`; "will need a review" is the rule of US-06-20-api applied to the state after
the action, never a second copy of it. The Goals of a Project come through the `goals` contract
(`focus` → `goals` → `projects`, module map), a new read on `goal-references.ts` as US-06-03-api
and US-06-05-api added at `normal` risk; the `projects` contract gains a checked read without a
lock. Information only: no lock and no `version`, a plan
changed while the dialog is open does not block the action (BRD D45). Endpoints and shape, unpaged
(ADR-013 → unpaged lists), are settled at SPECIFICATION; OpenAPI and the client are regenerated.
US-06-21-web and US-06-22-web call it.
