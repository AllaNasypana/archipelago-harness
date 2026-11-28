---
artifact_type: clarification
story: US-02-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-28T17:05:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
---

# US-02-08-web — Clarification

## Questions

### Q1 [acceptance] — Silent exit after a refused save (story C1)

- **Status:** answered
- **Question:** Confirm AC-4: when a save is answered by leaving the page — `409 project_archived`
  (warning toast, then Details) or the archived gate after a re-read — the page goes to Details
  with no dialog and no browser confirmation.
- **Why it matters:** these are exits the application makes; the form must `leave()` before them,
  not `request()`.
- **Recommended:** yes. D-02-24 makes every exit the application starts itself silent.
- **Answer:** "Yes, silent (Recommended)"
- **Decision:** `409 project_archived` and the archived gate go to Details with no dialog and no browser confirmation; the form calls `leave()` before the exit.

### Q2 [states] — The stale_write reload is the new starting point (story C2)

- **Status:** answered
- **Question:** Confirm AC-5: after `409 stale_write` the reloaded Project is the new starting
  point; no question until a value is changed again.
- **Why it matters:** decides whether the guard disarms on the remount.
- **Recommended:** yes (context R9; ADR-012 Web).
- **Answer:** "Yes, new start (Recommended)"
- **Decision:** After `409 stale_write` the remounted form with the reloaded Project is clean; the guard asks again only after a value changes.

### Q3 [acceptance] — Leaving the application; no extra history entry

- **Status:** answered
- **Question:** Add (a) "leaves the application" (typed URL, external link) shows the browser's
  confirmation; (b) after Cancel, Save or Discard, Back goes to the page before Edit, and a form
  changed back to the opening values leaves with one Back and no dialog.
- **Why it matters:** (a) is in FR-050 bullet 2 but not in AC-2; (b) `leaveFor` replaces without
  `leave()`, so a stale sentinel could bring Back to Edit.
- **Recommended:** add both; (a) manual with AC-2, (b) unit tests on history calls plus a manual
  check at acceptance.
- **Answer:** "Add both (Recommended)"
- **Decision:** AC-2 adds "or leaves the application" (manual); AC-3 adds "the guard leaves no extra history entry" (Back after Cancel/Save/Discard goes to the page before Edit; a changed-back form leaves with one Back) — unit tests on the history calls plus a manual browser check.

### Q4 [states] — Open dialog when the save in flight leaves the page

- **Status:** answered
- **Question:** The dialog is open (an exit held) and the save in flight answers by leaving
  (`updated`, `project_archived`) or by the `stale_write` reload. What happens to the dialog?
- **Why it matters:** `leave()` does not clear the held exit today; the dialog could stay over
  Details or the list. A fix changes the shared guard (`use-leave-guard-state.ts`) used by Create.
- **Recommended:** an application exit closes the dialog and drops the held exit; the
  `stale_write` reload closes it too. One change in the shared guard, covered by its spec.
- **Answer:** "Close it, drop exit (Recommended)"
- **Decision:** An application exit (save `updated`, `project_archived`) or the `stale_write` reload closes an open dialog and drops the held exit; one change in the shared guard, covered by its spec (D-02-25).

## Decisions

- C1 (Q1): exits after a refused save (`project_archived`, archived gate) are silent.
- C2 (Q2): the `stale_write` reload is the new starting point.
- C3 (Q3): "leaves the application" joins AC-2; "no extra history entry" joins AC-3.
- D-02-25 (Q4): an application exit or the `stale_write` reload closes an open dialog and drops the held exit (shared guard).

## Assumptions

- A1: none taken; R1–R9 of `context.md` stand (not vetoed).

## Out of scope

- Forms in dialogs (BRD FR-050 "Not covered", §14).
- Cancelling a save in flight on Discard (R8: the outcome is dropped once the page is hidden).
- New strings: the dialog and its `unsavedChanges.*` keys are reused (R1).

## Needs an ADR

- None.

## Spec checklist

- Route and components touched: `useEditProjectForm`, `EditProjectForm` (Cancel), `EditProject`
  (stale_write remount); the shared guard (`use-leave-guard-state.ts`) for D-02-25.
- Dirty rule: raw values against the opening ones, all three fields watched (R2).
- Every exit the form makes itself (`updated`, `project_archived`, Cancel) calls `leave()` before
  the router exit; a modified click on Cancel stays a plain link (R3).
- UI states: clean, changed, dialog open, save in flight with the dialog open (D-02-25),
  stale_write reload (clean), archived redirect.
- History: no extra entry after Cancel, Save, Discard or a changed-back form (AC-3).
- Guard spec cases for D-02-25: `leave()`/`disarm()` with a held exit closes the dialog and drops
  the exit; Create unchanged otherwise.
- en/uk: no new keys. Accessibility: focus rules of D-02-24 unchanged.
- Manual checks at acceptance: AC-2 (close, reload, leaving the application) and AC-3 history.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given the same changed form, when I close or reload the tab or leave the
  application (a typed URL, an external link), then the browser's own confirmation is shown.
  _(FR-050 bullet 2; PRJ-AC-044; C3)_ Checked manually at acceptance in a real browser.
- AC-3 extended: … with no dialog and no browser confirmation, and the guard leaves no extra
  history entry: Back on the page reached goes to the page before Edit, and a form changed back
  to its opening values leaves with one Back. _(+ C3)_ Unit tests on the history calls plus a
  manual check at acceptance.
- AC-4 extended: … and when the Unsaved Changes dialog is open while a save in flight answers
  (success, `project_archived`, the `stale_write` reload), the dialog closes and its held exit is
  dropped. _(+ D-02-25)_
- AC-4, AC-5 tags: "confirmed at CLARIFICATION C1/C2" stay.
- Notes: "No guard change beyond what Edit needs" → "One guard change: D-02-25 (an application
  exit closes an open dialog), covered by the guard's spec."
- Candidate questions C1, C2 removed (answered); `epic_refs` add D-02-24, D-02-25.
