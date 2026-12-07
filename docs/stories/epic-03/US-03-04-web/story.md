---
id: US-03-04-web
epic: EPIC-03
layer: web
title: Goals List page
risk: normal
depends_on: US-03-04-api
brd_refs: [FR-017, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-12, GOAL-AC-13, GOAL-AC-19, GOAL-AC-42]
version: 2
---

# US-03-04-web — Goals List page

**As** a signed-in user **I want** a table of my Goals **so that** I see them by priority and can
open any of them.

- **AC-1** Given `/goals`, then a table shows Name, Project, Priority, Status, Progress and
  Actions in the API's order (P1 → P3, then Name), every row, with a Create Goal action; the Name
  links to Goal Details and View is the row action. _(GOAL-AC-12, GOAL-AC-13, ADR-019)_
- **AC-2** Given the table, then it has a name, column headers and the Goal's Name as the row
  header; links and actions are reached with Tab, a row is not clickable as a whole. _(NFR-005;
  US-00-15-web rule)_
- **AC-3** Given a narrow viewport, then below `sm` the table has Name, Priority and Actions with a
  muted line "Project · Status · Progress" under the Name, Progress appears from `sm`, Status and
  the progress bar from `lg`, Project from `xl`; the Actions column stays at every width (its
  cells are empty below `sm` until US-03-06-web); no horizontal scroll at 320 px. _(NFR-006;
  design README → EPIC-03 "List"; C1)_
- **AC-4** Given a Goal of an archived Project, then "Archived" is shown next to its Project; given
  an empty default (Active) read — no Goal in the Workspace, or only archived ones — then "No goals
  yet" with Create Goal replaces the table and the header Create Goal is hidden. _(GOAL-AC-42,
  D-03-23)_
- **AC-5** Given the page loading, then skeleton rows are shown; a failed read shows the Error
  state with Try again; the list is read on the server on every request. _(GOAL-AC-42,
  GOAL-AC-19, ADR-019)_

UI: `docs/design/mockups/epic-03-goals/01-goals-list.html` — states Default, Empty · no goals,
Loading, Error. Corrections: no sort control, no filter counts, no "N goals" line (design README
→ EPIC-03). Strings: `en` + `uk`; percentages per ADR-020.

Notes: feature `goals`; server gate like the Projects List (ADR-019, web-patterns §4, §6), no BFF
route. The filters and their empty states are US-03-05-web; the Edit row action comes with
US-03-06-web.
