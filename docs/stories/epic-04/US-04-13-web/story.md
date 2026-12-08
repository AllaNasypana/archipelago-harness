---
id: US-04-13-web
epic: EPIC-04
layer: web
title: Show cross-week and conflict states in Edit Contribution
risk: normal
depends_on: US-04-07-api
brd_refs: [FR-024, NFR-003, NFR-005, BR-032]
epic_refs: [CON-AC-19, CON-AC-32, CF-07, epic §6, D-04-03, D-04-08]
version: 1
---

# US-04-13-web — Show cross-week and conflict states in Edit Contribution

**As** a signed-in user **I want** the Edit dialog to tell me when a change moves the entry to
another week or when the entry changed meanwhile **so that** I never overwrite or lose data
unknowingly.

- **AC-1** Given I choose a Date in another week, then a status line names both weeks (from the
  server's weeks, not computed in the browser); choosing a date in the original week removes it.
  _(CON-AC-19, CF-07, epic §6, D-04-08)_
- **AC-2** Given the save answers `409 stale_write`, then the dialog stays open, reloads the saved
  values and shows the "changed somewhere else" banner of Edit Goal; nothing is retried and a new
  save uses the new version. _(NFR-003, ADR-012, D-04-03)_
- **AC-3** Given the entry stopped being editable while the dialog was open (week finalized, Goal
  or Project archived), then one warning is shown, the fields are disabled and Close is the only
  action. _(CON-AC-32, design README → Edit)_
- **AC-4** Given the entry was deleted in another tab, then the dialog closes, the list refreshes
  and the error toast says so. _(CON-AC-32, FR-049)_

UI: `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — states Cross-week
change, Changed elsewhere, No longer editable. Corrections: design README → EPIC-04 → Edit.
Strings: `en` + `uk`.

Notes: feature `contributions`; the week of the chosen date from US-04-02-api; the `stale_write`
handling follows web pattern 07 and the delivered `use-stale-edit` hook.
