---
id: US-06-12-api
epic: EPIC-06
layer: api
title: Keep saved plans untouched by Project, Goal, progress and Contribution changes
risk: normal
depends_on: US-06-11-api
brd_refs: [BR-009, BR-010, BR-011, BR-015, BR-016, BR-020, BR-029]
epic_refs:
  [
    WF-AC-13,
    WF-AC-19,
    WF-AC-28,
    WF-AC-35,
    WF-AC-39,
    EPIC-02 PRJ-AC-021,
    EPIC-02 PRJ-AC-027,
    EPIC-02 PRJ-AC-028,
    EPIC-02 PRJ-AC-032,
    EPIC-02 PRJ-AC-034,
    EPIC-02 PRJ-AC-041,
    EPIC-03 GOAL-AC-31,
    EPIC-03 GOAL-AC-32,
    EPIC-03 GOAL-AC-36,
    EPIC-05 PRG-AC-34,
    D-02-03,
    D-02-04,
    D-03-05,
    D-05-04,
    D-06-03,
  ]
version: 2
---

# US-06-12-api — Keep saved plans untouched by Project, Goal, progress and Contribution changes

**As** a signed-in user **I want** my saved plans to stay as I confirmed them **so that** later
changes elsewhere never rewrite my history.

- **AC-1** Given a confirmed plan, when a Project of a Focus Goal is archived, restored or gets a
  new priority, then every stored version is unchanged, its Goals stay in the plan (read as
  archived while the Project is), and Restore adds or removes nothing; a new priority moves
  Expected only. _(PRJ-AC-021, 027, 028, 032, 034, 041; WF-AC-35; D-02-03, D-02-04)_
- **AC-2** Given a confirmed plan, when a Focus Goal is archived, restored, completed, reopened or
  edited, then the stored versions are unchanged and the Goal stays in the plan with its state; a
  new Goal priority moves Expected only. _(GOAL-AC-31, 32, 36; WF-AC-35; D-03-05)_
- **AC-3** Given a confirmed plan, when a Focus Goal's progress is updated, then the plan, its
  Goals, Expected and every version are unchanged. _(PRG-AC-34; D-05-04; BR-016)_
- **AC-4** Given a Contribution added, edited or deleted in the week, then no version is created
  or changed; given a finalized week (seeded, D-06-02), no operation of AC-1…AC-4 changes its
  versions, and a Contribution write in that week is refused. _(WF-AC-28, 39; BR-015, BR-029)_
- **AC-5** Given a plan with an earlier version, when a client tries to edit or delete a stored
  version, then no endpoint offers it and the versions are unchanged. _(WF-AC-13, 19)_

Notes: tests across modules, no new endpoint (as US-05-05-api), in one e2e file over HTTP. The
data of these checks is made through the application's own use cases. Covers the carry-overs D-02-03, D-02-04, D-03-05 and
D-05-04 (D-06-03).
