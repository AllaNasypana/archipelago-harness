---
id: US-04-07-web
epic: EPIC-04
layer: web
title: Edit a Contribution from the list
risk: normal
depends_on: US-04-07-api
brd_refs: [FR-024, FR-049, FR-050, FR-051, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    CON-AC-18,
    CON-AC-20,
    CON-AC-23,
    CON-AC-24,
    CON-AC-25,
    CON-AC-26,
    CON-AC-32,
    CF-04,
    D-04-03,
    D-04-05,
  ]
version: 2
---

# US-04-07-web — Edit a Contribution from the list

**As** a signed-in user **I want** to open a Contribution in a prefilled dialog and correct it
**so that** I can fix a mistake in place.

- **AC-1** Given a row in an open week whose Goal and Project are not archived, then it has an Edit
  action (an icon button with an accessible name); rows of a finalized week or an archived Goal or
  Project have none. _(CON-AC-18, CON-AC-26)_
- **AC-2** Given Edit, then the form dialog opens with the Goal as text that cannot be changed and
  Date, Hours, Minutes and Note prefilled from the stored values; a Completed Goal's entry is
  editable. _(CON-AC-23, CON-AC-24, BR-014 D24)_
- **AC-3** Given a valid save, then the dialog closes, the row and the total refresh and no
  notification is shown. _(CON-AC-25, FR-049)_
- **AC-4** Given the api refuses the new date (`week_finalized` — for the source or the target
  week, "Week finalized"; `goal_not_active_on_date`, "Goal was not active on this date";
  `date_in_future`, "Future dates are not allowed"), then the message is under Date with the values
  kept and the stored entry unchanged; any other failure (`stale_write`, `contribution_not_found`,
  `goal_archived`, `project_archived`, `forbidden`, `5xx`, timeout, network) is the D-04-27 banner
  inside the dialog with the values kept. _(CON-AC-20, CON-AC-32, D-04-27)_
- **AC-5** Given changed values, then the unsaved-changes and Enter rules of the Add dialog apply,
  and the focus returns to the row's Edit action on close, or to the page title when that action
  no longer exists; 320 px has no horizontal page scroll.
  _(FR-050 D35, FR-051, NFR-005, NFR-006)_

UI: `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — states Default,
Completed goal, Finalized target week, Goal not active on the date, Saving, Server error, Unsaved
changes. Corrections: design README → EPIC-04 → Edit, Form dialog. Strings: `en` + `uk`.

Notes: feature `contributions`; reuses the fields of US-04-04-web and sends the `version` it read
(D-04-03). The cross-week status line and the conflict states are US-04-13-web.
