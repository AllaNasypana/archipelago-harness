---
id: US-04-08-api
epic: EPIC-04
layer: api
title: Delete a Contribution
risk: normal
depends_on: null
brd_refs: [FR-025, BR-009, BR-011, BR-015, NFR-002, NFR-003]
epic_refs: [CON-AC-18, CON-AC-26, CON-AC-30, CON-AC-40, CON-AC-41, D-03-05, D-04-03, D-04-12]
version: 2
---

# US-04-08-api — Delete a Contribution

**As** a signed-in user **I want** to delete a Contribution I entered by mistake **so that** my
time totals are right.

- **AC-1** Given my Contribution in an open week whose Goal and Project are not archived, when I
  delete it (no `version` is sent), then it is removed and the list and totals no longer include
  it; a Completed Goal does not block it. _(FR-025, CON-AC-30, BR-014 D24, D-04-03)_
- **AC-2** Given its week is finalized, or its Goal or Project is archived, then the delete is
  refused with the reason and the Contribution stays. _(BR-015, CON-AC-18, CON-AC-26)_
- **AC-3** Given the Contribution is already gone, then the answer is `404` and nothing else
  changes. _(ADR-016 §5)_
- **AC-4** Given a Contribution of another Workspace the answer is `403 forbidden`, no valid
  session `401`; the week lock and the Goal check run in the delete's transaction.
  _(NFR-002, ADR-011, CON-AC-40, CON-AC-41)_

Notes: module `contributions`; runs through the internal function of Create (US-04-04-api,
D-04-12) with the Contribution's week. Risk `normal` (owner, D-04-12): the cross-module transaction
is built and reviewed in Create. That Goal and Project transitions and Contributions leave each
other unchanged is US-04-17-api.
