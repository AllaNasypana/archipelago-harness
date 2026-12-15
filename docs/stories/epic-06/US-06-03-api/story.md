---
id: US-06-03-api
epic: EPIC-06
layer: api
title: Read the plan of a week
risk: normal
depends_on: US-06-02-api
brd_refs: [FR-028, FR-030, BR-019, BR-020, BR-022, NFR-002]
epic_refs:
  [
    WF-AC-05,
    WF-AC-10,
    WF-AC-14,
    WF-AC-29,
    WF-AC-30,
    EPIC-03 GOAL-AC-31,
    EPIC-03 GOAL-AC-32,
    EPIC-02 PRJ-AC-027,
    D-02-03,
    D-03-05,
    D-06-03,
    D-06-12,
    D-06-13,
  ]
version: 2
---

# US-06-03-api — Read the plan of a week

**As** a signed-in user **I want** to read the confirmed plan of a week and the Goals I can add
to a plan **so that** Weekly Focus shows the week as it is.

- **AC-1** Given a week without a confirmed plan — past, current or future — when I read it, then
  the answer is `200` with the week, its timezone and no plan (No Confirmed Plan); no Original
  Plan exists and the read creates nothing; the end of a week never creates one. _(WF-AC-29, 30;
  BR-020; D-06-13)_
- **AC-2** Given a confirmed plan, then the read gives the Current version: its number, its
  server time with the week's timezone, whether it is also the Original, its Goals in the order of
  the plan with their stored allocations, the total, Needs Review and the unallocated share; the
  first confirm answers with this same shape. _(WF-AC-10, 14; epic §4.3; BR-020 D41; D-06-13)_
- **AC-3** Given a Focus Goal that is now Completed, archived, or of an archived Project, then its
  row says which, read live, while its allocation stays the stored one. _(GOAL-AC-31, 32;
  PRJ-AC-027; BR-022; D-02-03; D-03-05)_
- **AC-4** Given my Goals, when I read the eligible Goals, then only Active, non-archived Goals of
  Active Projects are listed, each with its Project and both priorities, ordered by Goal
  priority, name, id. _(WF-AC-05; BR-022; ADR-018)_
- **AC-5** Given a week, then only the caller's Workspace is read; nothing of another Workspace's
  plan or Goals is returned. _(NFR-002; ADR-011)_

Notes: module `focus`; Goal names and states come through the `goals` contract (module map:
`summariesOf`), never from a copy in the plan (epic §8: names may be read live). The eligible
Goals are a new `focus` read; the Goals List is unchanged (clarification C3).
