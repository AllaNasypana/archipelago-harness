---
id: US-04-17-api
epic: EPIC-04
layer: api
title: Keep Goal and Project lifecycle apart from Contributions
risk: normal
depends_on: null
brd_refs: [BR-009, BR-011, BR-016, NFR-002]
epic_refs:
  [
    CON-AC-31,
    EPIC-02 PRJ-AC-028,
    PRJ-AC-034,
    PRJ-AC-041,
    CON-AC-28,
    EPIC-03 GOAL-AC-36,
    D-02-04,
    D-03-05,
    D-04-10,
    D-04-12,
  ]
version: 2
---

# US-04-17-api — Keep Goal and Project lifecycle apart from Contributions

**As** a user **I want** my time entries and my Goals' progress and lifecycle to never change
each other **so that** neither history is rewritten by the other.

- **AC-1** Given a Contribution created, edited or deleted, then its Goal's progress, `version`
  and lifecycle history are unchanged. _(CON-AC-31 in part, D-03-05, D-04-10)_
- **AC-2** Given Archive, Restore, Complete, Reopen or Edit of a Goal, then its Contributions — in
  open and finalized weeks — are unchanged. _(EPIC-03 GOAL-AC-36, D-03-05)_
- **AC-3** Given Archive, Restore or Edit of a Project, then the Contributions of its Goals — in
  open and finalized weeks — are unchanged, and after Restore a finalized one still cannot be
  edited or deleted. _(EPIC-02 PRJ-AC-028, PRJ-AC-034, PRJ-AC-041, CON-AC-28, D-02-04)_

Notes: module `contributions`; moved out of Delete (US-04-08-api) by the owner (D-04-12) and runs
after it, as it needs Create, Edit and Delete. One e2e file,
`apps/api/test/contributions-lifecycle.e2e-spec.ts`, drives every operation over HTTP;
"unchanged" is whole-row equality, and a bystander Workspace is checked too. The behavior likely holds
already, so its tests may pass on their first run: TEST_FIRST records that as expected for this
story, and no code is added only to make a test fail. Progress Events do not exist before EPIC-05;
CON-AC-31 is finished there (D-04-10).
