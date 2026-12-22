---
id: US-06-22-web
epic: EPIC-06
layer: web
title: Name the Goals and weeks in the Archive Project dialog
risk: normal
depends_on: US-06-22-api
brd_refs: [BR-009, FR-015, FR-049, BR-032, NFR-005]
epic_refs: [EPIC-02 PRJ-AC-023, EPIC-02 PRJ-AC-024, EPIC-02 PRJ-AC-025, EPIC-02 PRJ-AC-032, D-06-29, D-06-33]
version: 2
---

# US-06-22-web — Name the Goals and weeks in the Archive Project dialog

**As** a signed-in user **I want** the Archive Project confirmation to say how many Goals go with
the Project and which plans will need a review **so that** archiving an area holds no surprise.

- **AC-1** Given Archive on Active Project Details, then the dialog's list says how many Goals are
  archived with the Project and restored with it, and names the weeks whose plans will need a
  review; a line that does not apply is absent. _(PRJ-AC-023; FR-015; BR-009 D45)_
- **AC-2** Given the button, then the dialog opens at once; while the data load, Archive Project is
  `aria-disabled`; when they cannot be read, the dialog shows an error with Try again and the button
  stays `aria-disabled`. _(PRJ-AC-023; FR-015; README → EPIC-02 → Archive dialog)_
- **AC-3** Given Cancel, then nothing changes; given the confirm, then Project Details shows the
  Project and its Goals archived; a failure stays inside the dialog as delivered. _(PRJ-AC-024,
  025; BRD D45)_
- **AC-4** Given Restore, then it runs at once with no success notification, and Project Details
  shows the Goals archived with the Project back in their status, while a Goal archived before stays
  archived. _(PRJ-AC-032; FR-015; FR-049)_

UI: `docs/design/mockups/epic-02-projects/03-project-details.html` — states 05 Archive
confirmation, 05 Archiving, 05 Archive error, 07 Restoring. Corrections: README → EPIC-02 →
Archive dialog. Weeks as date ranges (ADR-020); the count as a plural message. Strings: `en` +
`uk`.

Notes: feature `projects`. The count and the weeks come from US-06-21-api (earlier in the order)
through a BFF read; Archive and Restore keep their BFF routes. The impact is read when the dialog
opens and on Try again only; the page re-read leaves an open confirmation as it is, also in the
Archive Goal and Mark as Completed dialogs (D-06-33).
