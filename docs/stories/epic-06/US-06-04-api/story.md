---
id: US-06-04-api
epic: EPIC-06
layer: api
title: Refuse a plan for an ineligible Goal or a closed week
risk: normal
depends_on: US-06-02-api
brd_refs: [BR-020, BR-021, BR-022, BR-029, NFR-003]
epic_refs: [WF-AC-02, WF-AC-03, WF-AC-05, WF-AC-25, WF-AC-27, WF-AC-28, D-06-02]
version: 2
---

# US-06-04-api — Refuse a plan for an ineligible Goal or a closed week

**As** a signed-in user **I want** the server to refuse a plan that breaks the eligibility and
week rules **so that** no plan holds a Goal I could not choose or a week I cannot plan.

- **AC-1** Given a newly selected Goal that is Completed, archived, or of an archived Project —
  also a Goal carried from the previous week at a first confirmation — when I confirm, then the
  plan is refused with `409` `project_archived` / `goal_archived` / `goal_completed`, every
  ineligible Goal named in `fieldErrors`, and nothing is stored. _(WF-AC-05, 25; BR-021, BR-022;
  D-06-14)_
- **AC-2** Given a past week, finalized or not, then a plan is refused with `422 week_in_past`
  and no backdated Original is created. _(WF-AC-03, 27; BR-020; D-06-14)_
- **AC-3** Given a week more than 4 weeks after the current week, then a plan is refused with
  `422 week_beyond_planning_range`; the same
  week is accepted once it is within the range. _(WF-AC-02; BR-020 D40)_
- **AC-4** Given a finalized week (seeded, D-06-02), then a plan is refused with
  `409 week_finalized`, and a finalization
  cannot slip between the check and the write. _(WF-AC-28; BR-029; ADR-014 → Finalized state and
  the lock)_

Notes: module `focus`, on the transaction and locks of US-06-02-api (the `goals` lock orders an
archive or a completion racing the confirm). Refusal order and codes: D-06-14
(`422 week_in_past`, `422 week_beyond_planning_range`, `409 week_finalized`,
`409 project_archived` / `goal_archived` / `goal_completed` naming every ineligible Goal). The same refusals apply to a new version
(US-06-07-api).
