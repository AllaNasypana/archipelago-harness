---
id: US-05-18-web
epic: EPIC-05
layer: web
title: Delete a Contribution from Goal Details
risk: normal
depends_on: US-05-14-api
brd_refs: [FR-025, FR-049, BR-009, BR-011, BR-015, NFR-005]
epic_refs:
  [
    EPIC-04 CON-AC-18,
    EPIC-04 CON-AC-26,
    EPIC-04 CON-AC-29,
    EPIC-04 CON-AC-30,
    EPIC-04 CON-AC-31,
    EPIC-04 CON-AC-32,
    D-05-16,
    D-05-17,
    D-05-29,
  ]
version: 2
---

# US-05-18-web — Delete a Contribution from Goal Details

**As** a signed-in user **I want** to delete one of the newest Contributions straight from the
Contributions section of Goal Details **so that** I do not have to open the Contributions List
to remove a wrong entry.

- **AC-1** Given the Contributions section with an entry that can be deleted, then its row has a
  Delete action, a `ghost` `icon` button with an accessible name, in an Actions column. _(D-05-17;
  NFR-005 tables; design README → Foundations → Actions)_
- **AC-2** Given a row of a finalized week, of an archived Goal or Project, or of a Completed Goal,
  then it has no Delete and shows the one restriction badge of the Contributions List in the
  D-05-25 order, with no Restore button (D-05-29). _(D-05-16; D-05-17; D-05-25; D-05-29; EPIC-04
  CON-AC-18, CON-AC-26)_
- **AC-3** When I confirm Delete in the dialog of the list (names the entry, lists the
  consequences), then the entry is removed and the section's total, count and newest entries
  are read again; no success notification; the focus moves to the page title as after a delete on the list.
  _(EPIC-04 CON-AC-29…31; FR-049; design README → EPIC-04 → Delete)_
- **AC-4** Given the entry changed or was deleted elsewhere, or the delete is refused, then the
  dialog shows the state the list's Delete dialog shows for it, an entry missing from the five
  newest counting as unchanged; no row is removed before the api answers, and a failed re-read
  shows the section's error (D-05-22). _(EPIC-04 CON-AC-32; D-05-16; D-05-22)_

UI: the design update is waived (clarification Q1): the Goal Details Contributions section
(`docs/design/mockups/epic-04-contributions/07-goal-details.html`) gains an Actions column that
follows the Contributions List (`01-contributions-list.html`); `13-delete-contribution.html` —
Confirmation, Deleting, Delete error, Deleted. Corrections: design README → EPIC-04 → Delete; this
story promotes the README → EPIC-04 → From Goal Details line and the EPIC-04 line for D-05-17.
Strings: `en` + `uk`.

Notes: feature `contributions` (the section is its slot in Goal Details, D-04-29). From the code:
the BFF route `contributions/latest` already reads the api list and trims each row — widen
`LatestContribution` with `version`, the Goal and Project (archived, Completed) and
`weekFinalized` from the row US-05-14-api delivers; no new api endpoint. The `DeleteContribution`
owner is reusable, but its stale path re-reads the row from the list query key built from the URL
filters (`use-delete-contribution-state.ts`): the row source becomes a parameter. After the
delete the `CONTRIBUTIONS_QUERY_KEY` invalidation already refreshes total and latest. Before this
story starts the owner updates the design (D-05-21); this story owns the README → EPIC-04 →
From Goal Details line and the EPIC-04 line for D-05-17 if they are still unchanged.
