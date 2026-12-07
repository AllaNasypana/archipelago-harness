---
id: US-03-01-web
epic: EPIC-03
layer: web
title: Create Goal page
risk: normal
depends_on: US-03-01-api
brd_refs: [FR-016, FR-049, FR-050, FR-051, BR-008, NFR-003, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    GOAL-AC-02,
    GOAL-AC-03,
    GOAL-AC-04,
    GOAL-AC-05,
    GOAL-AC-06,
    GOAL-AC-07,
    GOAL-AC-08,
    GOAL-AC-10,
    GOAL-AC-11,
    GOAL-AC-41,
    GOAL-AC-42,
    D-01-09,
    D-03-19,
  ]
version: 2
---

# US-03-01-web — Create Goal page

**As** a signed-in user **I want** a form to create a Goal in one of my Projects **so that** I
can add an outcome and land on its page.

- **AC-1** Given `/goals/create` opened from the Goals List, then the form shows Name, Project (a
  native select of my Active Projects with none selected), Priority (the Project form's cards,
  none selected), Description with its counter, Deadline (a native date input) and a read-only
  Progress 0%; a back link and Cancel return to Goals. _(GOAL-AC-05…07, GOAL-AC-10; §6.1
  correction 2)_
- **AC-2** Given an invalid form, when I submit, then each field shows its error under it (the
  same rules as the server, through the shared vectors), my values are kept and the button is not
  disabled; a missing Project or Priority is an error; an empty Deadline is no deadline and a
  partly typed one shows "Enter a complete date." under Deadline. _(GOAL-AC-02, GOAL-AC-04,
  GOAL-AC-11, D-03-19)_
- **AC-3** Given a valid form, when the create succeeds, then `/goals/[id]` of the new Goal opens
  with no notification; a taken Name shows its error under Name; a server or network failure
  shows an error toast, keeps the values and is never retried by itself. _(GOAL-AC-08,
  GOAL-AC-03, GOAL-AC-41, FR-049, ADR-016 §6)_
- **AC-4** Given changed values, when I leave by anything but Cancel, then the Unsaved Changes
  dialog asks first; Enter moves through the fields and Ctrl/Cmd+Enter submits (US-00-14-web).
  _(FR-050, FR-051, D-02-23…25)_
- **AC-5** Given the form, then it hands the created Goal to its caller so the onboarding step can
  continue instead of navigating; loading the Projects shows a skeleton and a failed load the
  Error state, both as in Edit Project; no horizontal scroll at 320 px; `en` + `uk`. _(D-01-09, GOAL-AC-42, NFR-006)_

UI: `docs/design/mockups/epic-03-goals/06-create-goal.html` — states Default, Validation,
Duplicate name, Loading, Error, Unsaved changes. Corrections: §6.1 1, 2; design README → EPIC-03
"Create and Edit". Strings: `en` + `uk`.

Notes: feature `goals`. Reads the delivered Projects list (status `active`) for the select.
Imports `storedNameVectors`, `descriptionVectors` (D-03-06) and `deadlineVectors` (D-03-16)
(ADR-004). The `projectId`
preselection, an unusable `projectId`, "No active project" and a Project archived meanwhile are
US-03-03-web.
