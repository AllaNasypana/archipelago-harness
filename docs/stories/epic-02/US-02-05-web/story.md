---
id: US-02-05-web
epic: EPIC-02
layer: web
title: Archive and restore from Project Details
risk: normal
depends_on: US-02-05-api
brd_refs: [FR-015, BR-009, NFR-003, NFR-005]
epic_refs: [PRJ-AC-022, PRJ-AC-023, PRJ-AC-024, PRJ-AC-029, PRJ-AC-030, PRJ-AC-031, PRJ-AC-040]
version: 2
---

# US-02-05-web — Archive and restore from Project Details

**As** a signed-in user **I want** to archive a Project after seeing what it means, and restore it
with one click **so that** I control which areas stay active without losing anything.

- **AC-1** Given my Active Project's Details, when I choose Archive, then a confirmation dialog
  names the Project and explains that its Goals keep their statuses, that no new Goals,
  Contributions or progress updates are possible while it is archived, and that Goals in the
  current Weekly Focus stay there marked Archived; Archive is offered only for an Active Project.
  _(PRJ-AC-022, PRJ-AC-023, PRJ-BR-016, UF-04 step 2)_
- **AC-2** Given the dialog, when I cancel or close it (Cancel, Esc, outside click), then nothing
  is sent, the Project stays Active and focus returns to Archive; while the request is pending the
  dialog cannot be closed. _(PRJ-AC-024; C3, C4)_
- **AC-3** Given I confirm, then the dialog cannot be submitted twice while pending; on success the
  dialog closes, the page shows the Archived read-only state with Restore and focus moves to the
  page title; on failure the dialog shows an error and the Project is read again — if the re-read
  shows it Archived, the dialog closes and the error stays visible as a toast, with no success
  message. _(PRJ-AC-029, PRJ-AC-040, ADR-016 §6; C2, C3)_
- **AC-4** Given my Archived Project's Details, when I choose Restore, then it is restored at once
  without a dialog, the page shows it Active with Edit and Archive, focus moves to the page title
  and a "Project restored" notification appears; on failure an error toast is shown and the Project
  is read again, the page showing whichever state the re-read returns, with no success message.
  _(PRJ-AC-030, PRJ-AC-031, PRJ-BR-023, UF-06; C2, C3)_
- **AC-5** Given an archive or restore succeeded, when I go to the Projects list by a link (the
  "Projects" back link or the sidebar), then it shows the Project under its new status without a
  page reload; browser Back may show the earlier list until refresh. _(PRJ-AC-011, epic §8,
  ADR-019; C1)_

UI: `docs/design/mockups/epic-02-projects/03-project-details.html` (states 05, 06 and 07), content area
only (app shell per D17). Corrections: Restore Success is shown on `/<locale>/projects/<id>`
(epic §4), not on the list as panel 7 draws it. Strings: `en` + `uk`.

Notes: feature `projects`. The confirmation is local dialog state, not its own URL (web-patterns
§3). The notification follows the toast host of D-01-20; it stays until Close (D-02-14).
