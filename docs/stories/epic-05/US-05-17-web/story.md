---
id: US-05-17-web
epic: EPIC-05
layer: web
title: Show the Contributions of a Completed Goal read-only
risk: normal
depends_on: US-05-14-api
brd_refs: [BR-010, FR-023, FR-024, FR-025, FR-049, NFR-005]
epic_refs:
  [EPIC-04 CON-AC-18, EPIC-04 CON-AC-26, EPIC-04 CON-AC-32, EPIC-04 CON-AC-33, D-05-16, D-05-25]
version: 1
---

# US-05-17-web — Show the Contributions of a Completed Goal read-only

**As** a signed-in user **I want** a Contribution of a Completed Goal to look read-only on the
Contributions List and to be told why **so that** I do not try a change the server refuses.

- **AC-1** Given a row whose Goal is Completed, then it has no Edit and no Delete and shows the
  restriction reason D-05-25 decides, as a finalized row shows "Finalized" and an archived row
  its badge; a row whose Goal is reopened has Edit and Delete again. _(D-05-16; D-05-25; EPIC-04
  CON-AC-18, CON-AC-26, CON-AC-33)_
- **AC-2** Given the Edit dialog open on an entry whose Goal was completed meanwhile, when Save
  is refused with the Completed-Goal code of US-05-14-api, then the dialog shows the "No longer
  editable" state (one warning, fields disabled, Close only) with a Completed reason. _(D-05-16;
  EPIC-04 CON-AC-32; design README → EPIC-04 → Edit)_
- **AC-3** Given the Delete dialog on such an entry, when Delete is refused with that code, then
  the dialog shows the refusal inside it and the row stays. _(D-05-16; EPIC-04 CON-AC-32; FR-049)_
- **AC-4** Given a row that is both Completed and finalized or archived, then it shows one set of
  reasons in a fixed order and, for an archived Goal or Project, keeps its Restore action as today.
  _(EPIC-04 CON-AC-26, CON-AC-27)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — state Finalized rows,
Archived Goal / Project, and the Completed-Goal row the owner's design update adds (D-05-21);
`10-edit-contribution.html` — No longer editable; `13-delete-contribution.html` — Delete error.
Corrections: design README → EPIC-04 → Restricted rows, Edit, Delete, as updated for D-05-16.
Strings: `en` + `uk`.

Notes: feature `contributions` (the row restriction and `GOAL_REFUSAL_CODES` / the refusal
mapping of the Edit and Delete dialogs). The restriction is written once so US-05-18-web and
US-05-19-web reuse it on Goal Details. Before this story starts the owner updates the design
(D-05-21) and the product documents (D-05-16). Ask at CLARIFICATION: D-05-25 unless the design
update answers it.
