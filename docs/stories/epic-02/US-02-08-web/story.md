---
id: US-02-08-web
epic: EPIC-02
layer: web
title: Ask before leaving a changed Edit Project form
risk: normal
depends_on: null
brd_refs: [FR-050, FR-014, NFR-005, BR-032]
epic_refs: [PRJ-AC-043, PRJ-AC-044, PRJ-AC-045, PRJ-BR-025, D-02-20, D-02-23, D-02-24, D-02-25]
version: 2
---

# US-02-08-web — Ask before leaving a changed Edit Project form

**As** a signed-in user editing a Project **I want** the same question before the page is left
with my changes **so that** an edit is never lost by accident.

- **AC-1** Given Edit Project whose values differ from the Project as the form opened with it,
  when I start to leave by any exit US-02-07-web guards (a link incl. the back link, the
  sidebar, browser Back, the language toggle, Log out), then the Unsaved Changes dialog opens, and
  Stay on Page and Discard Changes behave as on Create. _(FR-050 bullet 1; PRJ-AC-043,
  PRJ-BR-025; US-02-07-web AC-1…3)_
- **AC-2** Given the same changed form, when I close or reload the tab or leave the application
  (a typed URL, an external link), then the browser's own confirmation is shown. _(FR-050
  bullet 2; PRJ-AC-044; CLARIFICATION C3)_ Checked manually at acceptance in a real browser.
- **AC-3** Given Cancel, or values equal to the ones the form opened with (also when changed back),
  or a successful Save, then the page goes to its return target (D-02-20) with no dialog and no
  browser confirmation, and the guard leaves no extra history entry: Back on the page reached goes
  to the page before Edit, and a form changed back to its opening values leaves with one Back.
  _(FR-050 bullets 3, 4; PRJ-AC-045, D-02-20; CLARIFICATION C3)_ Unit tests on the history calls
  plus a manual check at acceptance.
- **AC-4** Given a save the application answers by leaving the page (the Project was archived
  meanwhile, D-02-17, or the archived gate), then the page goes to Details as delivered, with no
  dialog; and when the Unsaved Changes dialog is open while a save in flight answers (success,
  `project_archived`, the `stale_write` reload), the dialog closes and its held exit is dropped.
  _(FR-050 "the user starts to leave"; D-02-17, D-02-20, D-02-24, D-02-25; confirmed at
  CLARIFICATION C1)_
- **AC-5** Given a `409 stale_write` that reloads the form with the current Project, then the
  reloaded values become the ones the form opened with: no question until I change a value again.
  _(FR-050 bullet 4; D-02-17; confirmed at CLARIFICATION C2)_

UI: no mockup (design README → EPIC-02 "Unsaved changes": "No mockup yet"); the dialog and its
strings are the ones US-02-07-web adds. Strings: none new unless CLARIFICATION asks for an
Edit-specific text.

Notes: feature `projects`, reusing the guard of US-02-07-web (D-02-23); delivered after it (order
note, no api call, `depends_on: null`). The Edit page's exits are wider than Create's: return
target by origin (D-02-20), `409 project_archived` and the archived gate (D-02-17), the
`stale_write` remount (US-02-04-web). One guard change: D-02-25 (an application exit closes an
open dialog), covered by the guard's spec.
