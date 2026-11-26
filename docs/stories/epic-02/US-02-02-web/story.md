---
id: US-02-02-web
epic: EPIC-02
layer: web
title: Projects List page with filters
risk: normal
depends_on: US-02-02-api
brd_refs: [FR-013, NFR-005, NFR-006]
epic_refs: [PRJ-AC-009, PRJ-AC-010, PRJ-AC-011, PRJ-AC-015]
version: 1
---

# US-02-02-web — Projects List page with filters

**As** a signed-in user **I want** a table of my Projects that I can filter by status **so that**
I find any Project, archived ones included, and open it.

- **AC-1** Given my Projects, when I open `/<locale>/projects`, then a table shows Name, Priority
  and Actions in the order the API returns (P1 → P3, then Name); each row opens the Project's
  Details, and Create Project opens the create page. _(PRJ-AC-009, PRJ-AC-010, PRJ-BR-002,
  UF-02)_
- **AC-2** Given no filter in the URL, then Active is selected; choosing Archived or All updates
  the URL and the table, survives reload and Back/Forward, and an unknown filter value shows
  Active. _(PRJ-AC-011, PRJ-BR-004, D14; web-patterns §4)_
- **AC-3** Given the Archived or All view, then Archived Projects are visibly marked Archived,
  not by color alone. _(PRJ-AC-011, NFR-005)_
- **AC-4** Given no Project in the selected view, then an empty state with Create Project is
  shown; while loading a loading state; on a server failure a recoverable error state.
  _(PRJ-AC-015)_
- **AC-5** Given a 360 px wide viewport, then the page has no horizontal page scroll, and every
  string exists in `en` and `uk`. _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-02-projects/projects-management.png` panel 1, content area only
(app shell per D17). Corrections: no counts on the filter chips, no "N projects" footer, no sort
dropdown (the order is fixed, PRJ-BR-003); the Goals column follows D-02-01. Strings: `en` +
`uk`.

Notes: feature `projects`. The list follows `nextCursor` until it is `null` and keeps the cursor
out of the URL (ADR-013); web-patterns §4 ("pagination lives in URL search params") is changed in
this story as ADR-013 requires. The Edit row action for Active Projects arrives with
US-02-04-web; any other row action is settled at CLARIFICATION. Blocked at CLARIFICATION by
D-02-01 until it is decided.
