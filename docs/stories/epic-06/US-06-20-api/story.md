---
id: US-06-20-api
epic: EPIC-06
layer: api
title: Mark a plan Needs Review for an inactive Goal
risk: normal
depends_on: US-06-10-api
brd_refs: [BR-019, BR-022, FR-028, BR-018, NFR-002]
epic_refs: [WF-AC-09, WF-AC-41, WF-AC-42, WF-AC-43, EPIC-02 PRJ-AC-027, EPIC-03 GOAL-AC-31, D-06-29]
version: 2
---

# US-06-20-api — Mark a plan Needs Review for an inactive Goal

**As** a signed-in user **I want** a current or future plan that still holds a Goal I archived or
completed to be marked Needs Review with that reason **so that** I notice the plan no longer
matches my Goals.

- **AC-1** Given the Current Plan of the current or a future week that contains an archived Goal,
  a Goal of an archived Project or a Completed Goal, when I read the plan, then it is marked Needs
  Review with the reason "inactive Goals" and each such Goal is marked as a cause; the total below
  100% stays a second reason, and a plan can have both. _(WF-AC-41; BR-019 D44; FR-028;
  PRJ-AC-027; GOAL-AC-31)_
- **AC-2** Given a Goal whose latest completion falls in the plan's own week, in the timezone of
  that week, and that was not reopened since, then it does not mark that week's plan, also after it
  is archived; a Goal completed before that week began, a Completed Goal with no recorded
  completion, and a Goal reopened and then archived do. _(WF-AC-42; BR-019 D44; BR-018; D-06-30)_
- **AC-3** Given a plan of a past week, or an earlier version in Version History, then Needs Review
  follows the total only; the Current version listed in Version History of a current or future week
  is marked as in AC-1. _(WF-AC-41; BR-019 D44)_
- **AC-4** Given the Goal is removed by a new version, restored or reopened, then the next read no
  longer marks the plan for it; reading never writes or changes a version, and nothing about the
  mark is stored. _(WF-AC-43; BR-019 D44; BR-022)_
- **AC-5** Given every answer that carries a Current version (the plan read, the first confirm, a
  save, Carry Forward), then it carries the same mark and reasons; only the caller's Workspace is
  read. _(WF-AC-09; D-06-13, D-06-19; NFR-002)_

Notes: module `focus`; today `planTotalsOf` (`focus/domain/weekly-plan.ts`) derives Needs Review
from the total only. One domain rule decides whether an inactive Goal marks a plan; US-06-21-api
reuses it, so a confirmation dialog and the badge never disagree. The latest completion time comes
through the `goals` contract (`goal_transitions` stores every completion; a new read on that
contract, not a copy in `focus`); the week's timezone and boundaries come from `weeks` (ADR-014,
ADR-017). The DTO shape (reasons, the per-Goal cause) is settled at SPECIFICATION; OpenAPI and the
client are regenerated. `risk: normal`: reads only; the new `goals` contract read is the kind
US-06-03-api and US-06-05-api added to `goal-references.ts` at `normal` risk.
