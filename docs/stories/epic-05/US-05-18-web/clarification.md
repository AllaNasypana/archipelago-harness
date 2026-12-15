---
artifact_type: clarification
story: US-05-18-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-12-14T21:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
---

# US-05-18-web — Clarification

## Questions

### Q1 [design] — Mockup first, or waive

- **Status:** answered
- **Question:** The owner's design update (D-05-21) has not been made: README → EPIC-04 → From
  Goal Details still says "with no row actions" and no Goal Details mockup draws an Actions
  column. Will the owner update the mockups first, or waive "mockup first" for this story?
- **Why it matters:** The spec needs a drawn or agreed layout for the new column; at 320 px the
  section table gains a fourth cell and must not scroll sideways (NFR-006, README → Mobile).
- **Recommended:** Waive and follow the list's conventions: Actions column last, cell
  `px-2 py-1.5 sm:px-4` with `data-table-actions`, always visible; below `sm` the row shows Date
  (Note under it), Duration, Actions. This story's Promote carries the README → From Goal Details
  line and the EPIC-04 line (D-05-17); the owner updates the mockups later.
- **Answer:** "Waive, list conventions (Recommended)"
- **Decision:** Mockup first is waived; the Actions column follows the list (last column, list Actions cell, always visible). Promote at HUMAN_ACCEPTANCE: README → EPIC-04 → From Goal Details and the EPIC-04 line (D-05-17); the owner updates mockups later.

### Q2 [design] — What a read-only row shows

- **Status:** answered
- **Question:** On the list, a row of an archived Goal or Project has the badge and a Restore
  Goal / Restore Project button. EPIC-05 §3.1 and the §6 correction say Goal Details has no
  Restore Project button. What does a read-only row in the section show? (a) badge only, no
  Restore; (b) badge and the list's Restore; (c) nothing for Goal-level reasons, Finalized badge
  only.
- **Why it matters:** Restore needs the `RestoreContribution` owner; §3.1 forbids Restore Project
  on Goal Details.
- **Recommended:** (a), the same single badge as the list in the D-05-25 order, no Restore.
- **Answer:** "Badge only (Recommended)"
- **Decision:** D-05-29: one badge in the D-05-25 order, no Restore, no other action; no `RestoreContribution` owner on Goal Details.

### Q3 [states] — Stale row missing from the five newest

- **Status:** answered
- **Question:** After `409 stale_write` the list's dialog looks the row up in the re-read data;
  missing → `gone` (closes as deleted). Goal Details reads only the five newest, so a row changed
  elsewhere (moved to an older date) can be missing and still exist. What does the dialog show?
- **Why it matters:** Treating it as `gone` reports an existing entry as deleted (AC-4).
- **Recommended:** Missing from the five → `unchanged`: the `failed` banner, Delete stays to try
  again. Found among the five → as the list: `locked` or `fresh`.
- **Answer:** "Treat as unchanged (Recommended)"
- **Decision:** After `409 stale_write`, a row missing from the five newest is `unchanged` (failed banner, Delete stays); a row among them follows the list (`locked` / `fresh`).

### Q4 [acceptance] — "The section keeps its rows"

- **Status:** answered
- **Question:** Is AC-4's "the section keeps its rows" about no optimistic removal, with D-05-22
  still deciding a failed re-read after the tab's own mutation (inline Error)?
- **Why it matters:** Decides whether a test expects the rows or the inline Error after a refused
  delete whose re-read fails.
- **Recommended:** Yes: nothing is removed before the api answers; a failed re-read shows the
  inline Error with Try again (D-05-22, R10).
- **Answer:** "Yes (Recommended)"
- **Decision:** AC-4 means no optimistic removal; a failed re-read after the delete shows the inline Error with Try again (D-05-22).

## Decisions

- C1 (Q1): No mockup-first; the Actions column mirrors the list's Actions cell; below `sm` a row
  shows Date (Note under it), Duration, Actions, with no horizontal scroll at 320 px.
  **Amended by the human** (re-entry 2026-12-14T20:50:03Z, recorded at HUMAN_ACCEPTANCE): below
  `sm` a row shows Date (Duration and Note under it), Actions; Duration is `hidden sm:table-cell`.
- D-05-29 (Q2): A read-only row shows the list's one badge (D-05-25 order) with no Restore and no
  action — recorded in the epic's decisions.md.
- C2 (Q3): The stale path's row source on Goal Details is the latest query; a row missing from it
  is `unchanged`, not `gone`.
- C3 (Q4): No optimistic removal; D-05-22 governs a failed re-read after the delete.

## Assumptions

## Out of scope

- Edit in the section's Actions column (US-05-19-web).

## Needs an ADR

- None.

## Spec checklist

- Route `/goals/[id]`, feature `contributions`: where the `DeleteContribution` owner mounts (the
  section slot, so the dialog outlives its row) and how its stale path gets its row source as a
  parameter (list: infinite list query; Goal Details: latest query), with the C2 rule for a
  missing row.
- BFF `contributions/latest`: the widened `LatestContribution` (`version`, `weekFinalized`, `goal`,
  `project`) and `toLatestContributions`; no new route, no api change.
- `GoalContributionTable`: Actions column (header `list.columns.actions`), the Delete action for an
  editable row, the D-05-29 badge for a read-only row (no Restore), layout at 320 / 640 px
  (NFR-006), table semantics (NFR-005).
- UI states: Confirmation, Deleting, Delete error, Deleted (mockup 13); refused (`locked`,
  `goal_completed`), stale (`fresh`, `unchanged`), session ended; refresh of total, count and rows;
  failed re-read → inline Error (D-05-22); focus to the page title after a delete, to the button on
  Cancel; no success toast (FR-049).
- Strings: existing `contributions.delete.*`, `list.columns.actions`, `list.restriction.*` in `en`
  and `uk`; a new key only if a state needs one.
- Promote at HUMAN_ACCEPTANCE: README → EPIC-04 → From Goal Details and the EPIC-04 line for
  D-05-17.

## Story changes

- AC-2 changed to: Given a row of a finalized week, of an archived Goal or Project, or of a
  Completed Goal, then it has no Delete and shows the one restriction badge of the Contributions
  List in the D-05-25 order, with no Restore button (D-05-29). _(D-05-16; D-05-17; D-05-25;
  D-05-29; EPIC-04 CON-AC-18, CON-AC-26)_
- AC-4 changed to: Given the entry changed or was deleted elsewhere, or the delete is refused, then
  the dialog shows the state the list's Delete dialog shows for it, an entry missing from the five
  newest counting as unchanged; no row is removed before the api answers, and a failed re-read
  shows the section's error (D-05-22). _(EPIC-04 CON-AC-32; D-05-16; D-05-22)_
- UI line: the design update is waived (Q1); the Actions column follows the Contributions List;
  this story promotes the README → EPIC-04 → From Goal Details line and the EPIC-04 line for
  D-05-17.
