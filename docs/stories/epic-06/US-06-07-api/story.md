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
version: 2
---

# US-06-07-api — Save a changed plan as a new version

**As** a signed-in user **I want** to save a changed plan of a current or future week **so
that** my Current Plan changes while the Original and every earlier version stay.

- **AC-1** Given a confirmed plan of a current or plannable future week and the version I read,
  when I save a change of its Goals or of an allocation that meets the rules of US-06-02-api, then
  version N + 1 is stored as a full snapshot with the server time and becomes Current; the
  Original and every older version stay as they were. _(WF-AC-12, 13, 14, 19, 20)_
- **AC-2** Given no change of Goals, allocations or order, when I save, then I get `200` with the
  plan as it is and nothing is written; given only a new order of the Goals and the Current
  `version`, then the plan keeps the new order, no version is stored and `version` is unchanged.
  _(WF-AC-15; BR-020 D41; D-06-16)_
- **AC-3** Given an older `version` than the Current one (another tab saved first) or a week with
  no confirmed plan, when I save, then the save is refused `409 stale_write` before any Goal is
  checked for eligibility and nothing changes. _(NFR-003; ADR-012; D-06-17)_
- **AC-4** Given a Goal of the Current version that is now Completed, archived or of an archived
  Project, when I save, then it can stay in the new version and its allocation may change; a
  newly added ineligible Goal, including one re-added from an older version, is refused as in
  US-06-04-api. _(BR-022; epic §4.3; D-03-05; D-06-17)_
- **AC-5** Given a past, a finalized (seeded, D-06-02) or a not yet plannable week, or a total
  above 100, then the save is refused and nothing changes. _(WF-AC-08, 27, 28; BR-020, BR-029)_

Notes: module `focus`, the transaction and locks of US-06-02-api. Route `PUT /focus/plans/{week}`,
`200` (D-06-18). An order-only save checks `version` without incrementing it; a later save at the
same version may overwrite that order (D-06-16, accepted risk). Risk `high` (D-06-01).
