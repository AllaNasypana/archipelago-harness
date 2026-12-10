---
id: US-04-12-web
epic: EPIC-04
layer: web
title: Add a Contribution from Goal Details
risk: normal
depends_on: US-04-16-api
brd_refs: [FR-022, FR-049, FR-050, BR-010, BR-011, BR-014, NFR-006]
epic_refs: [CON-AC-01, CON-AC-11, CON-AC-15, CON-AC-16, CF-02, D-04-09]
version: 4
---

# US-04-12-web — Add a Contribution from Goal Details

**As** a signed-in user **I want** to add time to a Goal from its page **so that** I do not have
to pick the Goal again.

- **AC-1** Given an Active Goal of an Active Project and today read from the api, then the
  Contributions section heading has an `outline` Add Contribution button — also while the section
  loads, is empty or failed its reads — that opens the Add dialog with this Goal as text that
  cannot be changed; when today cannot be read there is no button. _(CF-02, CON-AC-01, C3)_
- **AC-2** Given a valid save, then the dialog closes, Goal Details stays, the section's total,
  count and entries refresh, the focus returns to Add Contribution, and no notification or
  saved-status line is shown. _(CF-02, FR-049, D-04-09, C2)_
- **AC-3** Given a Completed Goal, then there is no Add Contribution and one muted line says that
  Reopen unlocks it; given an archived Goal or Project, there is neither. _(CON-AC-15,
  CON-AC-16, BR-011)_
- **AC-4** Given the rest of the dialog (validation, refused dates, server error, unsaved changes,
  Enter, the daily-total warning), then it behaves as on the Contributions List, at 320 px too;
  given the Goal is refused on save (completed, archived, Project archived, not found), then the
  refusal shows under the fixed Goal with the values kept, the page re-reads behind the dialog,
  and on close the focus goes to the page title if Add Contribution is gone.
  _(FR-050, NFR-006, CON-AC-11, D-04-20, C1)_

UI: `docs/design/mockups/epic-04-contributions/07-goal-details.html` — states Add Contribution
(goal preselected), Completed goal. Corrections: design README → EPIC-04 → From Goal Details.
Strings: `en` + `uk`.

Notes: features `goals` and `contributions`; the dialog of US-04-04-web (and the warning of
US-04-10-web) with a fixed Goal; it sends Create (US-04-04-api) with its `requestId`, whose
repeat is US-04-16-api (`depends_on`, D-04-12). The Goal's state comes from the Goal Details read. Justified
size exception: the button sits on the Goal Details page (`goals`), the dialog is `contributions`.
