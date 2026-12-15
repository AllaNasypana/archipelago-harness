---
id: US-05-19-web
epic: EPIC-05
layer: web
title: Edit a Contribution from Goal Details
risk: normal
depends_on: US-05-14-api
brd_refs: [FR-024, FR-049, FR-050, FR-051, BR-012, BR-013, BR-014, BR-015, NFR-003, NFR-005]
epic_refs:
  [EPIC-04 CON-AC-19, EPIC-04 CON-AC-20, EPIC-04 CON-AC-23…26, EPIC-04 CON-AC-32, D-05-16, D-05-17]
version: 2
---

# US-05-19-web — Edit a Contribution from Goal Details

**As** a signed-in user **I want** to edit one of the newest Contributions straight from the
Contributions section of Goal Details **so that** I can correct an entry where I see it.

- **AC-1** Given a row that can be edited, then it has an Edit action next to Delete in the
  Actions column; a row that cannot be edited (finalized week, archived Goal or Project,
  Completed Goal) has neither. _(D-05-16; D-05-17; EPIC-04 CON-AC-18, CON-AC-26)_
- **AC-2** When I open Edit, then the Edit dialog of the list opens prefilled with the stored
  values, the Goal and Project as text, and its Unsaved Changes and Enter follow FR-050 and
  FR-051. _(EPIC-04 CON-AC-23…25; FR-050, FR-051)_
- **AC-3** When I save a valid change, then the dialog closes and the section's total, count and
  newest entries are read again, with no success notification. _(FR-024; FR-049)_
- **AC-4** Given `409 stale_write`, an entry deleted elsewhere, a refused date or week, or the
  Completed or archived refusal, then the dialog shows the same state as on the Contributions
  List, and the reload after a conflict reads the row from the section's own data; given that
  re-read no longer contains the entry (it left the five newest), then the dialog closes with the
  error toast "This contribution was changed somewhere else" and the focus on the page title.
  _(EPIC-04 CON-AC-19, CON-AC-20, CON-AC-32; ADR-012; D-05-16; clarification C1)_

UI: the Goal Details Contributions section as the owner's design update draws it (D-05-21);
`docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — Default, Cross-week change,
Finalized target week, Changed elsewhere, No longer editable, Saving, Server error, Unsaved
changes. Corrections: design README → EPIC-04 → Form dialog, Edit, From Goal Details, as updated
for D-05-17; D-04-32, D-04-33, D-04-41 (the Project field). Strings: `en` + `uk`.

Notes: feature `contributions`. `depends_on` US-05-14-api (the Completed field and refusal it
consumes); it builds on US-05-18-web, earlier in the order (the Actions column, the widened
`LatestContribution` and the row restriction). From the code: the conflict reload of
`use-edit-contribution-reload.ts` reads the row from the list query key built from the URL
filters, the same row-source issue as Delete: it becomes a parameter. The Edit dialog's own
day-total warning and week read (D-04-28) are reused as they are.
