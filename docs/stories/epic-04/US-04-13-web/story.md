---
id: US-04-13-web
epic: EPIC-04
layer: web
title: Show cross-week and conflict states in Edit Contribution
risk: normal
depends_on: US-04-07-api
brd_refs: [FR-024, NFR-003, NFR-005, BR-032]
epic_refs: [CON-AC-19, CON-AC-32, CF-07, epic §6, D-04-03, D-04-08]
version: 2
---

# US-04-13-web — Show cross-week and conflict states in Edit Contribution

**As** a signed-in user **I want** the Edit dialog to tell me when a change moves the entry to
another week or when the entry changed meanwhile **so that** I never overwrite or lose data
unknowingly.

- **AC-1** Given I choose a Date in another week, then a status line names both weeks (from the
  server's weeks, not computed in the browser); choosing a date in the original week removes it.
  _(CON-AC-19, CF-07, epic §6, D-04-08)_
- **AC-2** Given the save answers `409 stale_write`, then the dialog stays open, refetches the
  list, resets the form to the saved row and shows the "changed somewhere else" banner of Edit
  Goal; nothing is retried and a new save uses the new version. If the re-read row is gone it acts
  as AC-4; if it is no longer editable, as AC-3. _(NFR-003, ADR-012, D-04-03)_
- **AC-3** Given a save is refused because the entry stopped being editable (its own week
  finalized — `409 week_finalized` with the re-read row `weekFinalized` — or `409 goal_archived` /
  `409 project_archived`), then one warning is shown, the fields are disabled, Close is the only
  action and has the focus, and closing asks no Unsaved Changes question. _(CON-AC-32, design
  README → Edit)_
- **AC-4** Given the save answers `404 contribution_not_found` (deleted in another tab), then the
  dialog closes, the list refreshes, the focus goes to the page title and the error toast says
  "This contribution was deleted somewhere else." (uk: "Цей внесок видалили в іншому місці.").
  _(CON-AC-32, FR-049, D-04-30)_

UI: `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — states Cross-week
change, Changed elsewhere, No longer editable. Corrections: design README → EPIC-04 → Edit.
Strings: `en` + `uk`.

Notes: feature `contributions`; the week of the chosen date from US-04-02-api; the `stale_write`
handling follows web pattern 07 and the delivered `use-stale-edit` hook.
