---
id: US-02-05-web
epic: EPIC-02
layer: web
title: Archive and restore from Project Details
risk: normal
depends_on: US-02-05-api
brd_refs: [FR-015, BR-009, NFR-003, NFR-005]
epic_refs: [PRJ-AC-022, PRJ-AC-023, PRJ-AC-024, PRJ-AC-029, PRJ-AC-030, PRJ-AC-031, PRJ-AC-040]
version: 1
---

# US-02-05-web — Archive and restore from Project Details

**As** a signed-in user **I want** to archive a Project after seeing what it means, and restore it
with one click **so that** I control which areas stay active without losing anything.

- **AC-1** Given my Active Project's Details, when I choose Archive, then a confirmation dialog
  names the Project and explains that its Goals keep their statuses, that no new Goals,
  Contributions or progress updates are possible while it is archived, and that Goals in the
  current Weekly Focus stay there marked Archived; Archive is offered only for an Active Project.
  _(PRJ-AC-022, PRJ-AC-023, PRJ-BR-016, UF-04 step 2)_
- **AC-2** Given the dialog, when I cancel or close it, then nothing is sent and the Project stays
  Active. _(PRJ-AC-024)_
- **AC-3** Given I confirm, then the dialog cannot be submitted twice while pending; on success the
  page shows the Archived read-only state with Restore; on failure the dialog shows an error and
  the Project's current state is read again. _(PRJ-AC-029, PRJ-AC-040, ADR-016 §6)_
- **AC-4** Given my Archived Project's Details, when I choose Restore, then it is restored at once
  without a dialog, the page shows it Active with Edit and Archive, and a "Project restored"
  notification appears; on failure an error is shown and the state is read again.
  _(PRJ-AC-030, PRJ-AC-031, PRJ-BR-023, UF-06)_
- **AC-5** Given an archive or restore succeeded, then the Projects list shows the Project under
  its new status without a page reload. _(PRJ-AC-011, epic §8 query invalidation)_

UI: `docs/design/mockups/epic-02-projects/03-project-details.html` (states 05, 06 and 07), content area
only (app shell per D17). Corrections: Restore Success is shown on `/<locale>/projects/<id>`
(epic §4), not on the list as panel 7 draws it. Strings: `en` + `uk`.

Notes: feature `projects`. The confirmation is local dialog state, not its own URL (web-patterns
§3). The notification follows the toast host of D-01-20; whether it dismisses itself is settled at
CLARIFICATION.
