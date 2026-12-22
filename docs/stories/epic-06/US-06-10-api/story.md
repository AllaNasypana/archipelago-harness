---
id: US-06-10-api
epic: EPIC-06
layer: api
title: List the versions of a week's plan
risk: normal
depends_on: US-06-07-api
brd_refs: [FR-030, BR-020, BR-023, NFR-002]
epic_refs: [WF-AC-13, WF-AC-18, WF-AC-19, D-02-03]
version: 2
---

# US-06-10-api — List the versions of a week's plan

**As** a signed-in user **I want** every version of a week's plan **so that** I can see how the
plan changed.

- **AC-1** Given a week with versions 1 to N, then the list gives every version newest first with
  its number, its server time with the week's timezone, and which is the Original and which the
  Current. _(WF-AC-18; FR-030)_
- **AC-2** Given any version, then its snapshot has the Goals and allocations stored with it,
  listed in the current order of the plan, with Goal names read live; a later save never
  alters it, and no priority is returned (the priority-change proof is US-06-12-api). _(WF-AC-13, 19; BR-020 D41; D-02-03 → §13.5)_
- **AC-3** Given a week without a confirmed plan, then the list is empty, with `version` 0; only
  the caller's Workspace is read. _(NFR-002; ADR-011)_

Notes: module `focus`. Not paged (README → EPIC-06 → History): one week-keyed read with whole
snapshots (D-06-20). A version stores Goal
IDs and allocations, no priority (BR-023 reads current priorities): this answers EPIC-02 §13.5
(D-02-03).
