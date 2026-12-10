---
id: US-04-07-api
epic: EPIC-04
layer: api
title: Edit a Contribution
risk: normal
depends_on: null
brd_refs: [FR-024, BR-012, BR-013, BR-014, BR-015, NFR-002, NFR-003]
epic_refs:
  [
    CON-AC-04,
    CON-AC-05,
    CON-AC-07,
    CON-AC-18,
    CON-AC-19,
    CON-AC-20,
    CON-AC-24,
    CON-AC-25,
    CON-AC-26,
    CON-AC-28,
    CON-AC-40,
    CON-AC-41,
    D-04-03,
    D-04-12,
    D-04-30,
  ]
version: 3
---

# US-04-07-api — Edit a Contribution

**As** a signed-in user **I want** to correct the date, duration or note of a Contribution in an
open week **so that** my record matches what I did.

- **AC-1** Given my Contribution in an open week, its Goal and Project not archived, and the
  `version` I read, when I change date, duration or note with valid values, then the answer is
  `200` with the new values and `version` + 1; a Completed Goal does not block it. The Goal
  cannot be changed. _(FR-024, CON-AC-24, CON-AC-25, BR-014 D24, D-04-03)_
- **AC-2** Given a new date in another week, then both the source and the destination week must be
  open; if either is finalized the whole edit is refused with "Week finalized" and the stored
  Contribution is unchanged. _(BR-015, CON-AC-19, CON-AC-20)_
- **AC-3** Given a new date after today, a date the Goal was not active on (after its creation
  day; the pre-creation exception applies), invalid duration or note, then the edit is refused as
  in Create and nothing changes. _(BR-013, BR-014, CON-AC-04, 05, 07)_
- **AC-4** Given a stale `version`, then the answer is `409 stale_write` with no change; given its
  current week is finalized, or its Goal or Project is archived, then the edit is refused and
  restoring the Goal or Project never unlocks a Contribution of a finalized week.
  _(NFR-003, ADR-012, CON-AC-18, CON-AC-26, CON-AC-28)_
- **AC-5** Given a Contribution of another Workspace the answer is `403 forbidden`, an unknown or
  concurrently deleted ID `404 contribution_not_found`, no valid session `401`; the week locks (in
  ascending order) and the Goal check run in the edit's transaction. Refusals apply in the D-04-30
  order. _(NFR-002, ADR-011, CON-AC-40, CON-AC-41)_

Notes: module `contributions`; runs through the internal function of Create (US-04-04-api,
D-04-12) with one or two weeks to lock (US-04-01-api) and the eligibility contract (US-04-03-api,
edit mode). Risk `normal` (owner, D-04-12): the cross-module transaction is built and reviewed in
Create; this story adds the stale check and the second week. The precedence of refusals is
D-04-30. Finalized weeks are seeded (D-04-10).
