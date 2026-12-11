---
id: US-04-24-web
epic: EPIC-04
layer: web
title: Show the Project read-only in Edit and in Add from Goal Details
risk: normal
depends_on: US-04-23-web
brd_refs: [FR-022, FR-024, BR-032, NFR-005, NFR-006]
epic_refs: [CON-AC-23, CON-AC-24, CF-02, CF-04, D-04-32]
version: 2
---

# US-04-24-web — Show the Project read-only in Edit and in Add from Goal Details

**As** a user **I want** the Project shown as its own field next to the fixed Goal **so that** the
dialog reads the same way wherever it is opened.

- **AC-1** Given Edit Contribution, then the dialog shows a Project field with the Contribution's
  Project, read-only like the Goal and in the same place as the Project select of Add; it cannot
  be changed and is not sent, and the Goal field shows the Goal name only. _(D-04-32 item 4,
  CON-AC-23, CON-AC-24)_
- **AC-2** Given Add Contribution opened from Goal Details, then the dialog shows a Project field
  with that Goal's Project, fixed like the Goal there, and the Goal field shows the Goal name
  only. _(D-04-32 item 5, CF-02)_
- **AC-3** Given a read-only Project field, then it has a visible label in `en` and `uk` that names
  it to assistive technology as the Goal field is named, and both dialogs fit at 320 px without
  horizontal page scroll. _(BR-032, NFR-005, NFR-006)_

UI: `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — state Default;
`07-goal-details.html` — state Add Contribution (goal preselected) (the Project field is not
drawn: backlog → Open questions). Corrections: D-04-32. Strings: `en` + `uk` (the Project label,
reused from US-04-23-web).

Notes: feature `features/contributions` (the form view's fixed Goal, the Edit form, the Goal
Details dialog). The fixed Goal today shows its Project as a muted line under the Goal name; the
Edit row and the Goal Details form already carry the Project. Clarified: the fixed Goal
shows the Goal name only (the muted Project line is removed); the Project field is the read-only
box with a `Layers` icon and no hint.
