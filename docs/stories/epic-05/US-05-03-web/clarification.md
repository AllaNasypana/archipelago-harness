---
artifact_type: clarification
story: US-05-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T18:45:28Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
---

# US-05-03-web — Clarification

## Questions

### Q1 [bff] — How does the dialog read the Goal again?

- **Status:** answered
- **Question:** (A) the server-gate re-read: `router.refresh()` (already run by `onSettled`)
  re-renders Goal Details and hands the dialog a fresh `goal` prop; or (B) a new BFF
  `GET /api/goals/[id]` + a TanStack query read by the dialog.
- **Why it matters:** B adds a route handler, an adapter use, a query key and its tests; A adds
  none and keeps the page behind in step. Unanswered, SPECIFICATION decides (story Notes).
- **Recommended:** A — pattern 13, `useStaleEdit` with a `reread` that awaits the refresh and
  compares `version`. Known edge: a failed gate read replaces Goal Details by `GoalLoadError` and
  unmounts the dialog.
- **Answer:** "router.refresh() (Recommended)"
- **Decision:** The re-read is the server-gate read: `router.refresh()` re-renders Goal Details and the dialog takes the fresh `goal` prop; `useStaleEdit` with a `reread` that awaits the refresh and compares `version`. No BFF `GET` of one Goal, no new query.

### Q2 [states] — Does Reload Current Progress read again?

- **Status:** answered
- **Question:** Reload re-reads (the mockup draws a "Reloading" pending state) or only applies the
  value the post-409 re-read brought?
- **Why it matters:** a change landing between the two would be missed; tests and pending state.
- **Recommended:** a second read, pending with label kept (mockup "Reloading"), then adopt it.
- **Answer:** "Read again (Recommended)"
- **Decision:** Reload Current Progress reads the Goal a second time, shows the pending Reloading state with its label kept, then adopts that value and `version`.

### Q3 [states] — A re-read that finds the Goal no longer updatable

- **Status:** answered
- **Question:** If the re-read after `stale_write` (or on Reload) shows the Goal Completed,
  archived or in an archived Project, does the dialog switch to the locked state?
- **Why it matters:** otherwise Reload leads to a save that is refused anyway (BR-010, BR-011).
- **Recommended:** yes, the locked state (R7), decided by `canUpdateGoalProgress` on the re-read.
- **Answer:** "Yes, lock it (Recommended)"
- **Decision:** A re-read (after `stale_write` or on Reload) that finds the Goal not updatable (`canUpdateGoalProgress` false) puts the dialog in the locked state.

### Q4 [a11y] — Focus in the locked state and after Reload

- **Status:** answered
- **Question:** Focus to Close when locked (story AC-4 proposal; Edit Contribution precedent) and
  to the slider after Reload (mockup "Conflict · reloaded" note, not marked Approved)?
- **Why it matters:** AC-4 and its tests; Close is the only action, the slider the next input.
- **Recommended:** both, as drawn and as the precedent does.
- **Answer:** "Both (Recommended)"
- **Decision:** Focus: locked → Close; after a completed Reload → the slider. (Stale → Reload Current Progress is R1.)

### Q5 [states] — Unsaved Changes while stale and locked

- **Status:** answered
- **Question:** Does Esc / outside click / close control ask Stay on Page / Discard Changes?
- **Why it matters:** FR-050 (dialog bullet) vs a dialog where nothing can be saved.
- **Recommended:** locked — no question (Edit Contribution `hasChanges && !isLocked`); stale — ask
  when the values differ from the opening; after Reload, the reloaded value is the new baseline
  (the kept Note still counts as a change).
- **Answer:** "Locked: no; stale: ask (Recommended)"
- **Decision:** Unsaved Changes: locked never asks; stale asks when the values differ from the opening ones; after Reload the reloaded value is the new baseline and a kept Note still counts as a change.

## Decisions

- C1 (Q1): the dialog re-reads the Goal through `router.refresh()` and the fresh `goal` prop
  (pattern 13, `useStaleEdit`); no BFF `GET /api/goals/[id]`.
- C2 (Q2): Reload Current Progress is a second read with a pending Reloading state; its result is
  what the dialog adopts.
- C3 (Q3): any re-read that finds the Goal Completed, archived or under an archived Project
  switches the dialog to the locked state.
- C4 (Q4): focus goes to Close when locked and to the slider after Reload.
- C5 (Q5): Unsaved Changes is not asked when locked; when stale it follows FR-050 against the
  opening values; Reload sets a new baseline for the value, the Note still counts.

## Assumptions

- None.

## Out of scope

- A BFF `GET` of one Goal and a Goal query (C1).
- A state of its own for `409 week_finalized`: the dialog's `saveFailed` error (R5, C14).
- Keyboard and 320 px browser rows: deferred to US-05-07-ops (R11, D-05-06).

## Needs an ADR

- None.

## Spec checklist

- BFF adapter `lib/api/update-goal-progress.ts`: the four `409` codes (`stale_write`,
  `goal_completed`, `goal_archived`, `project_archived`) as expected; `week_finalized` stays
  unexpected; outcome mapper by `code`.
- Hook states: stale, reloading, reloaded, locked; the `reread` that awaits `router.refresh()` and
  compares `version` (C1); same `version` after the re-read → `errors.unexpected` (R9); a failed
  gate read unmounts the dialog (`GoalLoadError`) — state what the user sees.
- Stale state markup per R3; Reload as a second read with pending (C2); after Reload per R4.
- Locked state from a lifecycle `409` and from a re-read (C3); Close only; Goal Details after
  Close and where the focus returns (R8).
- Focus per R1 and C4; Unsaved Changes per C5; no retry (ADR-012, ADR-016 §6); timeout / `5xx`
  per R10.
- `en` + `uk` keys with the R2 copy, `formatPercent` (ADR-020); sr-only status after Reload.
- Deferred browser checks for US-05-07-ops (R11).

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given **Reload Current Progress**, then the dialog reads the Goal again, shows
  Reloading meanwhile, takes the current value and `version` from that read, keeps the Note, and
  Save Progress waits for a value other than the current one; a new save uses the new `version`.
- AC-3 changed to: Given the save is refused because the Goal was completed or archived, or its
  Project archived, meanwhile, or a re-read after a stale save or on Reload finds it so, then the
  dialog shows one warning, the fields are disabled and Close is the only action; after Close,
  Goal Details shows the Goal's new state with no Update Progress.
- AC-4 changed to: Given each of these states, then the focus lands on Reload Current Progress
  when stale, on Close when locked and on the slider after a reload, and the texts are in `en`
  and `uk`.
- AC-5 added: Given the dialog is closed by Esc, an outside click or its close control, then
  locked it closes without a question; stale it asks Stay on Page / Discard Changes when the
  values differ from the ones it opened with; after a reload the reloaded value is the baseline
  and a kept Note still counts as a change. _(FR-050)_
- Notes: "how the dialog reads it is settled at SPECIFICATION" → the re-read is `router.refresh()`
  and the fresh `goal` prop, no BFF `GET` (C1); the last sentence on the proposed focus rule is
  removed (confirmed, C4).
