---
id: US-02-03-web
epic: EPIC-02
layer: web
title: Project Details page
risk: normal
depends_on: US-02-03-api
brd_refs: [FR-012, FR-013, NFR-002, NFR-005, NFR-006]
epic_refs: [PRJ-AC-013, PRJ-AC-014, PRJ-AC-015, PRJ-AC-029, PRJ-AC-039]
version: 2
---

# US-02-03-web — Project Details page

**As** a signed-in user **I want** to open a Project's own page **so that** I see its information
and whether it is Active or Archived.

- **AC-1** Given my Active Project, when I open `/<locale>/projects/<id>`, then I see its Name,
  Priority (P1/P2/P3), Description ("No description" when empty), Active state and a Goals
  section with "No goals yet", with no Activity tab, no aggregate progress, no dates and no Delete
  action. _(PRJ-AC-013, PRJ-AC-039, PRJ-BR-005, D-02-01, epic §10 corrections)_
- **AC-2** Given my Archived Project, then the page shows an Archived badge and a notice that the
  Project is read-only, and offers no edit or create action. _(PRJ-AC-014, PRJ-AC-029,
  PRJ-BR-015)_
- **AC-3** Given an ID with no Project, a Project of another Workspace or a malformed ID, then the
  page shows the same localized "Project not found" page inside the app shell, with a link to
  Projects and no Project data. _(PRJ-AC-036, NFR-002)_
- **AC-4** Given the Project is loading or the server fails, then a loading state and then a
  recoverable error state are shown, never invented data. _(PRJ-AC-015)_
- **AC-5** Given a 360 px wide viewport, then the page has no horizontal page scroll, and every
  string exists in `en` and `uk`; the page title is "Project · Archipelago" / «Проєкт ·
  Archipelago». _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-02-projects/03-project-details.html` (states `active`, `archived`, `loading`, `error`), content area
only (app shell per D17, `general/`). Corrections: no Activity tab, no aggregate progress, no
"Create Goal" button (EPIC-03), no "Last updated" column; the Goals section follows D-02-01.
Strings: `en` + `uk` (navigation terms D-01-18).

Notes: feature `projects`. Page follows web-patterns §6 as rewritten by US-00-07-web and imports
the auth server entry of US-00-06-web. Edit and Archive/Restore actions arrive with US-02-04-web
and US-02-05-web. Unknown, foreign and malformed IDs share one localized not-found page (C1). The back
link goes to `/<locale>/projects` (C4). The Create → Details landing is checked manually at
acceptance (D-02-13).
