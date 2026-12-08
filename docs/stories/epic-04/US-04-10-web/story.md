---
id: US-04-10-web
epic: EPIC-04
layer: web
title: Warn when a day's total exceeds 24 hours
risk: normal
depends_on: US-04-06-api
brd_refs: [FR-022, BR-012, BR-032]
epic_refs: [CON-AC-09, epic §2, epic §6]
version: 2
---

# US-04-10-web — Warn when a day's total exceeds 24 hours

**As** a signed-in user **I want** to be told when my entries for one day add up to more than 24
hours **so that** I notice a typo, while still being able to save.

- **AC-1** Given the Add Contribution dialog, when the Date and the Duration with the day's other
  entries give more than 24 hours, then a warning appears above the actions as soon as the values
  are entered, without a submit. _(CON-AC-09, BR-012)_
- **AC-2** Given the warning is shown, then Save still saves and nothing else is blocked; changing
  the Date or Duration to 24 hours or less removes it. _(CON-AC-09)_
- **AC-3** Given the day's total cannot be read, then no warning is shown and saving is not
  affected. _(epic §2 "do not block saving")_

UI: `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — state Daily total
over 24 h. Corrections: design README → EPIC-04 → Daily total over 24 h. Strings: `en` + `uk`.

Notes: feature `contributions`, the dialog of US-04-04-web; the day's total from US-04-06-api
(AC-2 there). The same dialog opened from Goal Details (US-04-12-web) gets it too. The same
warning in the Edit dialog is US-04-18-web (D-04-13).
