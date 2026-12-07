---
id: US-03-06-web
epic: EPIC-03
layer: web
title: Edit Goal page
risk: normal
depends_on: US-03-06-api
brd_refs: [FR-018, FR-049, FR-050, FR-051, BR-008, BR-011, NFR-003, NFR-006, BR-032]
epic_refs: [GOAL-AC-11, GOAL-AC-20, GOAL-AC-21, GOAL-AC-29, GOAL-AC-42, D-02-20]
version: 2
---

# US-03-06-web — Edit Goal page

**As** a signed-in user **I want** to edit a Goal's Name, Description, Priority and Deadline
**so that** I can correct it, also after completing it.

- **AC-1** Given an Active or Completed Goal of an Active Project, then Goal Details and its row
  in the Goals List offer Edit, which opens `/goals/[id]/edit` with the four fields filled, the
  Project as text that cannot be changed and no Progress control. _(GOAL-AC-20, GOAL-AC-21; §6.1
  corrections 3, 4)_
- **AC-2** Given a valid change, when I save, then I return to where Edit was opened (Goal Details
  or the Goals List in its filters) with no notification; invalid fields show their errors
  (shared vectors); a taken Name shows its error under Name. _(GOAL-AC-11, D-02-20, D-03-26, FR-049)_
- **AC-3** Given `409 stale_write`, then the "changed elsewhere" banner of Edit Project is shown
  and the form reloads; `409 goal_archived` or `project_archived` show a warning toast naming the
  cause and open Goal Details, and the edit URL of an archived Goal or of a Goal of an archived
  Project opens Goal Details. _(GOAL-AC-29, NFR-003, BR-011)_
- **AC-4** Given changed values, when I leave by anything but Cancel, then the Unsaved Changes
  dialog asks first; Cancel and the back link return to where Edit was opened; Enter moves
  through the fields and Ctrl/Cmd+Enter submits. _(FR-050, FR-051, D-02-23…25)_
- **AC-5** Given the page, then Loading, Error, Not Found and Access Denied states are shown as on
  Goal Details; no horizontal scroll at 320 px; `en` + `uk`. _(GOAL-AC-42, NFR-006, D-02-18)_

UI: `docs/design/mockups/epic-03-goals/13-edit-goal.html` — states Default, Completed goal,
Validation, Duplicate name, Loading, Error, Changed elsewhere, Unsaved changes. Corrections: §6.1
3, 4; design README → EPIC-03 "Edit". Strings: `en` + `uk`.

Notes: feature `goals`, sharing the fields of US-03-01-web. D-02-26 applies here too: Back during
the `stale_write` re-read leaves without asking (accepted gap, no fix). The Description rule
follows D-03-06.
