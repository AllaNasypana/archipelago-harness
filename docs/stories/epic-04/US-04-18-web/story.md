---
id: US-04-18-web
epic: EPIC-04
layer: web
title: Warn when an edit makes a day's total exceed 24 hours
risk: normal
depends_on: US-04-06-api
brd_refs: [FR-022, FR-024, BR-012, BR-032]
epic_refs: [CON-AC-09, epic §2, epic §6, D-04-13]
version: 2
---

# US-04-18-web — Warn when an edit makes a day's total exceed 24 hours

**As** a signed-in user **I want** the Edit dialog to tell me when my corrected entry makes its
day add up to more than 24 hours **so that** I notice a typo, while still being able to save.

- **AC-1** Given the Edit Contribution dialog, when the Date and the Duration, with the day's other
  entries and without the entry's stored values, give more than 24 hours, then the warning of Add
  Contribution appears above the actions as soon as the dialog opens with, or the user enters,
  such values, without a submit. _(CON-AC-09, BR-012, D-04-13; clarification C1)_
- **AC-2** Given the warning is shown, then Save still saves and nothing else is blocked; changing
  the Date or Duration so that the day is 24 hours or less removes it; the entry's stored values
  are never counted on top of the entered ones. _(CON-AC-09, D-04-13; clarification C1)_
- **AC-3** Given the day's total cannot be read, then no warning is shown and saving is not
  affected. _(epic §2 "do not block saving")_
- **AC-4** Given the dialog is locked (the entry is no longer editable), then no warning is shown;
  after a `stale_write` reload the warning follows the reloaded Date and Duration.
  _(design README → EPIC-04 → Edit; clarification C3)_

UI: `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — state Default (its
description: "the daily total warning … are those of Add Contribution");
`06-add-contribution.html` — state Daily total over 24 h for the warning itself. Corrections:
design README → EPIC-04 → Daily total over 24 h, Edit. Strings: `en` + `uk` (reused from
US-04-10-web where the text is the same).

Notes: feature `contributions`; extends the Edit dialog of US-04-07-web and reuses the warning of
US-04-10-web; the day's total leaving out the edited entry from US-04-06-api (AC-2 there).
Separate from US-04-13-web to keep each story small. `excludeId` travels as an optional key of
the BFF `GET /api/contributions/total`, its server adapter and browser request; it is not a list
page filter (clarification C2).
