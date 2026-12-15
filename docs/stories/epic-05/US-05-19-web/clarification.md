---
artifact_type: clarification
story: US-05-19-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T21:47:58Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
---

# US-05-19-web — Clarification

## Questions

### Q1 [states] — Stale write when the entry has left the five newest rows

- **Status:** answered
- **Question:** On Goal Details, after `409 stale_write`, the section re-reads only the five
  newest entries. If the entry was edited elsewhere to an older date (or newer entries were
  added), it is no longer among them, so the dialog cannot learn its new `version` and every
  retry gets `409` again. What does the dialog do: (A) close with an error toast "This
  contribution was changed somewhere else"; (B) lock the dialog with a new warning text; (C) keep
  the Delete precedent (save-failed banner, the user cancels)?
- **Why it matters:** AC-4 promises "the same state as on the Contributions List" and a reload
  from the section's own data; that data cannot always supply the row, and (C) loops on retry
  because Edit sends `version`. It changes the row-source contract, its tests and possibly the
  strings.
- **Recommended:** (A) — no new string, no loop, a failure as a toast (FR-049), focus per NFR-005
  Dialogs; `contribution_not_found` is not reused because "deleted" would be untrue.
- **Answer:** "A: close + toast (Recommended)"
- **Decision:** On Goal Details, when the re-read after `409 stale_write` does not contain the
  entry, the Edit dialog closes, the focus goes to the page title and an error toast shows the
  existing `contributions.edit.stale.title`; nothing is retried. When the entry is among the five,
  the dialog behaves as on the list (reloaded values, "changed somewhere else" banner).

### Q2 [design] — README and module map lines for Edit on Goal Details

- **Status:** answered
- **Question:** Add Edit to design README → EPIC-04 → From Goal Details ("the list's Delete") and
  to the module map `contributions` row at this story's HUMAN_ACCEPTANCE, with the mockup 07
  redraw left to the owner (D-05-21 item 4)?
- **Why it matters:** the design source must match the code; no stage writes `docs/design/`.
- **Recommended:** yes — REVIEW lists both lines under Promote; mockup-first is waived as for
  US-05-18-web.
- **Answer:** "Yes (Recommended)"
- **Decision:** REVIEW lists under Promote the README → EPIC-04 → From Goal Details line and the
  module map `contributions` line, each with Edit added; applied at HUMAN_ACCEPTANCE. Mockup 07 is
  the owner's.

## Decisions

- C1 (Q1): a stale write whose entry is missing from the section's re-read closes the Edit dialog
  with the error toast `contributions.edit.stale.title` and the focus on the page title; no new
  string, no retry.
- C2 (Q2): the README From Goal Details line and the module map `contributions` line get Edit at
  HUMAN_ACCEPTANCE through REVIEW's Promote; mockup-first is waived as for US-05-18-web.

## Assumptions

- A1 (Q1): a finalized source week found through the section's data locks the dialog as on the
  list; when the row is missing from the section's data in that path, the api's answer is shown
  as the list shows it for an unknown row (the spec states which), since only the stale path was
  asked.

## Out of scope

- Redrawing mockup 07 (owner, D-05-21 item 4).
- Any BFF, api-client, validation-vector or string change; Restore from the section (D-05-29).
- The 320 px check of two icon actions in a real browser: deferred to US-05-20-ops (R10).

## Needs an ADR

- None.

## Spec checklist

- Route `/goals/[id]`, Contributions section: Edit before Delete in Actions, only on rows where
  `isEditableContribution` holds; read-only rows keep their one badge (R1, R2).
- Owner composition in `goal-contributions-gate.tsx`: `EditContribution` mounted with the
  section's row source (`{ goalId, to }`), nesting relative to Delete and the section Add owner;
  the shared Edit action moved to its own folder (pattern 08).
- The row source as a parameter of `use-edit-contribution-reload.ts`, feeding both the stale
  re-read and the week-finalized classification; the list path unchanged.
- UI states: default prefilled, cross-week line, refused date/week under Date, locked (finalized,
  archived, Completed), stale with the row present (reload + banner), stale with the row missing
  (C1), deleted elsewhere (R7), saving, server error, Unsaved Changes, Enter (FR-050, FR-051).
- After a save: dialog closes, `['contributions']` invalidated (total, count, latest), no toast;
  focus return, including the page-title fallback when the row left the five (R6).
- `en`/`uk`: no new keys (R11); the toast reuses `contributions.edit.stale.title`.
- Tests per AC, including C1 and the unchanged list behaviour; the deferred browser check (R10).
- Promote: the two lines of C2.

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given `409 stale_write`, an entry deleted elsewhere, a refused date or week,
  or the Completed or archived refusal, then the dialog shows the same state as on the
  Contributions List, and the reload after a conflict reads the row from the section's own data;
  given that re-read no longer contains the entry (it left the five newest), then the dialog
  closes with the error toast "This contribution was changed somewhere else" and the focus on the
  page title. _(EPIC-04 CON-AC-19, CON-AC-20, CON-AC-32; ADR-012; D-05-16; clarification C1)_
