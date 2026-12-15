---
id: US-06-08-web
epic: EPIC-06
layer: web
title: Ask before unsaved plan changes are lost
risk: normal
depends_on: US-06-07-web
brd_refs: [FR-030, FR-050, NFR-005]
epic_refs: [WF-AC-16, WF-AC-17, D-02-23]
version: 1
---

# US-06-08-web — Ask before unsaved plan changes are lost

**As** a signed-in user **I want** to be asked before I leave a changed plan **so that** I never
lose my edits by accident.

- **AC-1** Given a changed draft or an edited plan, when I leave inside the app — a link, the
  sidebar, another week, another tab of the page, the language toggle, Log out, browser Back —
  then Unsaved Changes asks Stay on Page / Discard Changes; Stay keeps everything, Discard leaves
  and drops the changes. _(WF-AC-17; FR-030; FR-050; README → EPIC-06 → Tabs)_
- **AC-2** Given the same, when I close or reload the browser tab, then the browser's own
  confirmation is shown. _(FR-050)_
- **AC-3** Given Cancel, an untouched draft (an untouched carried draft too) or a plan just saved,
  then nothing is asked. _(WF-AC-16; FR-050; README → Carry Forward)_
- **AC-4** Given the dialog, then the focus follows Foundations → Dialogs and returns to the form
  on Stay. _(NFR-005)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — state Unsaved Changes.
Corrections: Foundations → Forms, Dialogs. Strings: `en` + `uk` (the dialog's existing keys).

Notes: feature `focus`; reuses the shared leave guard (module map; D-02-23). A week switch and a
tab change are navigations.
