---
id: US-06-07-api
epic: EPIC-06
layer: api
title: Save a changed plan as a new version
risk: high
depends_on: US-06-04-api
brd_refs: [FR-030, BR-019, BR-020, BR-022, BR-029, NFR-003]
epic_refs:
  [
    WF-AC-08,
    WF-AC-12,
    WF-AC-13,
    WF-AC-14,
    WF-AC-15,
    WF-AC-19,
    WF-AC-20,
    WF-AC-27,
    WF-AC-28,
    D-03-05,
    D-06-01,
  ]
version: 1
---

# US-06-07-api — Save a changed plan as a new version

**As** a signed-in user **I want** to save a changed plan of a current or future week **so
that** my Current Plan changes while the Original and every earlier version stay.

- **AC-1** Given a confirmed plan of a current or plannable future week and the version I read,
  when I save a change of its Goals or of an allocation that meets the rules of US-06-02-api, then
  version N + 1 is stored as a full snapshot with the server time and becomes Current; the
  Original and every older version stay as they were. _(WF-AC-12, 13, 14, 19, 20)_
- **AC-2** Given no change of Goals or allocations, then no version is stored; given only a new
  order of the Goals, the plan keeps the new order and no version is stored. _(WF-AC-15; BR-020
  D41)_
- **AC-3** Given an older version than the Current one (another tab saved first), then the save is
  refused as a stale write and nothing changes. _(NFR-003; ADR-012)_
- **AC-4** Given a Goal of the Current version that is now Completed, archived or of an archived
  Project, then it can stay in the new version with its allocation; a newly added ineligible Goal
  is refused as in US-06-04-api. _(BR-022; epic §4.3; D-03-05)_
- **AC-5** Given a past, a finalized (seeded, D-06-02) or a not yet plannable week, a total above
  100, or a week with no confirmed plan, then the save is refused and nothing changes.
  _(WF-AC-08, 27, 28; BR-020, BR-029)_

Notes: module `focus`, the transaction and locks of US-06-02-api. How an order-only save is
protected against a stale write while it creates no version is an Open question of the backlog
(BR-020 D41 vs ADR-012 → One name), settled at SPECIFICATION. Risk `high` (D-06-01).
