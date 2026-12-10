---
id: US-04-08-web
epic: EPIC-04
layer: web
title: Delete a Contribution from the list
risk: normal
depends_on: US-04-08-api
brd_refs: [FR-025, FR-049, NFR-005, NFR-006, BR-032]
epic_refs: [CON-AC-18, CON-AC-26, CON-AC-29, CON-AC-30, CON-AC-32, CF-05, D-04-05, D-04-20, D-04-31]
version: 2
---

# US-04-08-web — Delete a Contribution from the list

**As** a signed-in user **I want** to delete an entry after a clear confirmation **so that** I
remove a mistake knowing what changes.

- **AC-1** Given a row in an open week whose Goal and Project are not archived, then it has a
  Delete action (icon button with an accessible name naming duration, date and Goal), also while
  the api's today cannot be read; other rows have none.
  _(CON-AC-18, CON-AC-26)_
- **AC-2** Given Delete, then a confirmation dialog names the entry (duration, date, Goal) and
  lists the consequences — totals recalculated, Progress and its history unchanged, cannot be
  undone — and opens with the focus on Cancel. _(CON-AC-29, NFR-005)_
- **AC-3** Given the confirm button, then it is the new filled `destructive` variant with the
  trash icon; while deleting it is pending; on success the dialog closes, the row and the total
  disappear or refresh with no notification, and the focus moves to the page title.
  _(D-04-05, CON-AC-30, FR-049)_
- **AC-4** Given a failure, then the dialog stays open: a `404` is treated as deleted; a
  `409 week_finalized` / `project_archived` / `goal_archived` shows a "can no longer be deleted"
  warning, removes Delete, focuses Cancel and re-reads the list; a `409 stale_write` re-reads the
  list, names the entry as it is now and warns it changed somewhere else, keeping Delete; any
  other failure shows the error inside the dialog. _(CON-AC-32, ADR-016 §5–6, D-04-20, D-04-31)_
- **AC-5** Given 320 px, then the dialog fits without horizontal page scroll in `en` and `uk`.
  _(NFR-006, BR-032)_

UI: `docs/design/mockups/epic-04-contributions/13-delete-contribution.html` — states
Confirmation, Deleting, Delete error, Deleted. Corrections: design README → EPIC-04 → Delete (the
mockup copy "cannot be undone" alone is insufficient, epic §6); Foundations → Actions. Strings:
`en` + `uk`.

Notes: feature `contributions`; the `destructive` variant goes into the shared
`button-variants.ts` (first use, D-04-05). Promote at HUMAN_ACCEPTANCE: the variant's line in web
pattern 9a; `mockups/_shared/mockup.js` is synced when the next epic's mockups are prepared.
