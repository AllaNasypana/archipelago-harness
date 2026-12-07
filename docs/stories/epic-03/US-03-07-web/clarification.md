---
artifact_type: clarification
story: US-03-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T20:40:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
---

# US-03-07-web — Clarification

## Questions

### Q1 [states] — `409 project_archived` after the Project was archived elsewhere

- **Status:** open
- **Question:** What does the page do when Archive or Restore Goal answers `409 project_archived`
  because the Project was archived in another tab after the page loaded (D-03-07, D-03-25)?
- **Why it matters:** The re-read removes the Archive trigger (R1) and disables Restore. The
  precedent keeps the Archive error inside the open dialog, which only works if the actions island
  stays mounted. If the web tells this case apart, the adapter lists `[409, 'project_archived']`
  as expected (pattern 07).
- **Recommended:** (a) Archive: close the dialog, focus the page title, show a `warning` toast.
  Restore: keep focus on the now-disabled Restore, show the same kind of toast. Wording as Edit's
  `projectArchivedNotSaved`. The re-read page's banner explains what to do next.
- **Answer:** "Specific warning toast (Recommended)"
- **Decision:** `409 project_archived` is an expected failure: re-read the page, show a `warning`
  toast (Archive: "This goal's project was archived, so the goal wasn't archived." / "Проєкт цієї
  цілі заархівували, тому ціль не архівовано."; Restore: "…so the goal wasn't restored." /
  "…тому ціль не відновлено."). Archive closes its dialog and focuses the page title; Restore
  keeps the focus on the now-disabled Restore Goal. Recorded as D-03-28.

## Decisions

- D-03-28 (Q1): a Goal transition refused with `409 project_archived` shows a specific `warning`
  toast, no "try again"; the dialog closes (focus → page title), an immediate action keeps focus
  on its disabled control; the adapter lists `[409, 'project_archived']` as expected.
- C1 (Q1): the Goal actions island stays mounted even when the re-read page shows no actions, so
  an in-flight call and its outcome are not lost.

## Assumptions

- A1: R1–R14 of `context.md` stand as written (the human did not veto any).

## Out of scope

- The Archived warning inside Weekly Focus (EPIC-06; R14).
- Archive / Restore as Goals List row actions (R13).
- Reopen and Mark as Completed (US-03-08-web).
- Delete Goal (GOAL-AC-37).

## Needs an ADR

- None.

## Spec checklist

- Route `/goals/[id]`: which actions show per state (R1), the client actions island after Edit,
  always mounted (C1); disabled Restore with `aria-describedby` on the both-archived banner
  (`banner.tsx` needs an `id`).
- Archive confirmation dialog (`ConfirmDialog`, local state): copy en/uk (R3), confirm variant and
  icon (R5), focus rules (R7), pending (R8), error inside the dialog.
- Restore Goal: immediate, pending + `keepFocus`, failure toast `errors.unexpected` (R6).
- `409 project_archived` for both actions (D-03-28): toast wording en/uk, focus targets.
- Re-read via `router.refresh()` in a transition, outcome judged when it ends; target-state
  repeat = success (R9, R10); `403`/`404`/`400` → unexpected (R11).
- BFF routes `POST /api/goals/[id]/archive` and `/restore` and their `lib/api` adapters (R12):
  same-origin, body not read, `200 { id }`, session failures, `isGoalBody` check, expected
  `[409, 'project_archived']`.
- Whether the project transition request/utils move to shared code (plan decides; pattern 08).
- New message keys under `goals.details` in `en.json` and `uk.json`.
- 320 px, no horizontal scroll; tests per ADR-001 (components by role, BFF route handlers).

## Story changes

- AC-2: "a failure is shown inside the dialog" → "a failure is shown inside the dialog, except
  `409 project_archived` (AC-5)".
- AC-3: "a failure shows an error toast" → "a failure shows an error toast, except
  `409 project_archived` (AC-5)".
- AC-5: add "when Archive or Restore answers `409 project_archived` because the Project was
  archived meanwhile, then the page shows the current state and a warning toast says the goal
  wasn't archived / restored; the Archive dialog closes with the focus on the page title, and
  Restore keeps the focus on the disabled Restore Goal _(D-03-28)_".
