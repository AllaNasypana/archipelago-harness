---
id: US-04-14-web
epic: EPIC-04
layer: web
title: Restore a Goal or Project from a Contribution row
risk: normal
depends_on: US-04-05-api
brd_refs: [FR-015, FR-020, FR-049, BR-011, NFR-005]
epic_refs: [CON-AC-26, CON-AC-27, CON-AC-28, epic §3 Restoring archived entities, D-02-22]
version: 2
---

# US-04-14-web — Restore a Goal or Project from a Contribution row

**As** a signed-in user **I want** to restore the archived Goal or Project of an entry from its
row **so that** I can edit or delete the entry again.

- **AC-1** Given a row in an open week whose Goal is archived and Project Active, then it has the
  Archived badge and a **Restore Goal** button and no Edit or Delete; the button's accessible
  name names the Goal. _(CON-AC-26, epic §3, NFR-005)_
- **AC-2** Given a row whose Project is archived (with or without the Goal), then it shows
  **Restore Project** first, its accessible name naming the Project; after it, a still archived
  Goal shows Restore Goal. _(CON-AC-27, BR-011, NFR-005)_
- **AC-3** Given Restore, then it runs at once with no confirmation and no success notification;
  the button stays pending until the rows, Goals, Projects and the page's server data are re-read,
  then the restored entries get their actions back; a failure shows the error toast — for a Goal
  whose Project was archived meanwhile, the "project was archived" warning.
  _(FR-049, D-02-22, ADR-016 §6)_
- **AC-4** Given a row of a finalized week whose Goal or Project is archived, then it keeps the
  Finalized badge and no action; restoring never makes it editable. _(CON-AC-28)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states Archived Goal
/ Project (+ restoring), Error notification. Corrections: design README → EPIC-04 → Restricted
rows. Strings: `en` + `uk`.

Notes: feature `contributions`; calls the delivered Restore Goal and Restore Project BFF routes
(EPIC-02, EPIC-03); `depends_on` names the list item that carries the archived states.
