---
id: US-06-23-web
epic: EPIC-06
layer: web
title: Show that Restore Project brings back a Goal archived with it
risk: normal
depends_on: US-06-23-api
brd_refs: [BR-011, BR-009, BR-032, NFR-005]
epic_refs: [EPIC-03 GOAL-AC-34, EPIC-03 GOAL-AC-35, D-06-29]
version: 1
---

# US-06-23-web — Show that Restore Project brings back a Goal archived with it

**As** a signed-in user **I want** Goal Details to tell me that restoring the Project brings this
Goal back **so that** I do not look for a second step that is not needed.

- **AC-1** Given Goal Details of a Goal archived together with its Project, then the banner "Project
  archived" names the Project, has the link "Go to the project" and says that restoring the project
  restores the goal too; the page has no actions and no Restore Goal. _(BR-011 D43; GOAL-AC-35;
  README → EPIC-03 → Archived parent)_
- **AC-2** Given a Goal archived on its own before its Project, then the banner gives the order
  (Project first, then the Goal) and Restore Goal is visible but disabled, as delivered. _(BR-011;
  GOAL-AC-34)_
- **AC-3** Given a Goal of an archived Project in the Goals List, then it is in the Archived view
  with "Archived" next to its Project and has no Edit. _(BR-009 D43; README → EPIC-03 → A Goal of an
  archived Project)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — states 16 Project archived, 16 Goal
and Project archived; their banner texts predate D43, the README wins. Corrections: README →
EPIC-03 → Archived parent. Strings: `en` + `uk`.

Notes: feature `goals` (`goal-banner`, `goal-view-state`). The Contributions rows need no
change: a row of a Goal and Project both archived already offers Restore Project only (README →
EPIC-04 → Restricted rows).
