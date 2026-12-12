---
artifact_type: clarification
story: US-05-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T16:51:02Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
---

# US-05-02-web — Clarification

## Questions

### Q1 [scope] — Save before US-05-06-web and US-05-03-web exist

- **Status:** answered
- **Question:** Messages and Save disabled belong to US-05-06-web, and stale/refused states to
  US-05-03-web. Until then, what does this story do when Save is pressed with the unchanged value
  (the dialog opens with it), with a typed value that is not a whole number 0–100, or when the api
  answers `400`, `422 goal_progress_unchanged` or a `409` (`stale_write`, `goal_completed`,
  `goal_archived`, `project_archived`, `week_finalized`)?
- **Why it matters:** sets the BFF error mapping, the hook outcomes and the tests of AC-3/AC-4.
- **Recommended:** send what the form holds (an invalid text is refused by the BFF with `400`);
  every non-2xx answer except a session end is the D-04-27 banner with values kept, as "an unknown
  code". US-05-06-web and US-05-03-web replace those cases with their own states.
- **Answer:** "Send, show banner (Recommended)"
- **Decision:** Save always sends what the form holds; the BFF refuses a non-integer or
  out-of-range value with `400`; every non-2xx answer except a session end shows the D-04-27
  in-dialog banner with the values kept.

### Q2 [a11y] — Focus after a save opened from the empty history

- **Status:** answered
- **Question:** After a save started from the empty history's primary button, that button is gone
  (the history now has a row). Story AC-3 says the focus "returns to the button";
  Foundations → Dialogs says the page title when the action removed the opener.
- **Why it matters:** the focus assertion of AC-3. The dialog closes when the save succeeds, but
  the history refetch lands later, so `restoreFocus` finds the empty-state button still there,
  focuses it, and it then disappears (focus on `body`). The spec must order the close after the
  refetch or move the focus explicitly.
- **Recommended:** the page title, as Foundations → Dialogs says for a removed opener.
  Alternative: the Progress section's Update Progress button (no source states it).
- **Answer:** "Page title (Recommended)"
- **Decision:** A save opened from the empty history's button ends with the focus on the page
  title; one opened from the Progress section's button returns the focus to that button.

### Q3 [states] — What counts as changed for Unsaved Changes

- **Status:** answered
- **Question:** When are the values "changed" for Unsaved Changes (FR-050)?
- **Why it matters:** `useUnsavedChangesGuard` input; the mockup counts any typed value or Note.
- **Recommended:** the numeric text differs from the opening percentage, or the Note is not empty
  (as Add Contribution counts a typed Note); a slider moved back to the start is not a change.
- **Answer:** "Differs from opening (Recommended)"
- **Decision:** Changed = the numeric text differs from the opening percentage, or the Note is
  not empty; a value moved away and back is not a change.

### Q4 [bff] — How the Note is sent

- **Status:** answered
- **Question:** Is the Note sent as typed or trimmed, and is an empty Note `null`?
- **Why it matters:** body mapping and its tests; the api trims and stores blank as `NULL`
  (D-05-05).
- **Recommended:** send `null` for an empty field and the text as typed otherwise; the api
  normalizes. The mirrored Zod rule with `progressVectors` is US-05-06-web's.
- **Answer:** "As typed, empty = null (Recommended)"
- **Decision:** An empty Note is sent as `null`; any other text is sent as typed, the api
  normalizes it.

## Decisions

- C1 (Q1): Until US-05-06-web and US-05-03-web, Save sends what the form holds; an unchanged or
  invalid value and every `400`, `422` and `409` answer end in the D-04-27 in-dialog banner with
  the values kept. Only a session end is handled differently (the session-ended redirect).
- C2 (Q2): Focus after a successful save goes to the opener when it still exists (the Progress
  section's button) and to the page title when the save removed it (the empty history's button).
- C3 (Q3): Unsaved Changes compares with the opening values: the numeric text differs from the
  opening percentage, or the Note is not empty.
- C4 (Q4): Note: empty → `null`, otherwise as typed; no trimming in the web.

## Assumptions

- None.

## Out of scope

- Validation messages, the "current value" line and Save disabled (US-05-06-web).
- The states of a stale save and of a refused save — `409` and `422` answers shown as anything
  but the generic banner (US-05-03-web).
- The mirrored Zod rule with `progressVectors` (US-05-06-web).

## Needs an ADR

- None.

## Spec checklist

- Eligibility read (Active, Goal and Project not archived) and where the two triggers sit: the
  `outline` button in the Progress heading row (full width below 360 px) and the primary one in
  the empty history; one `FormDialog` owner above both.
- Dialog content: Goal with Project, current percentage, slider and numeric field following each
  other for valid values (invalid text leaves the slider at the last valid value), Note with the
  "/ 500" counter; first focus on the slider.
- BFF `PATCH /api/goals/[id]/progress`: same-origin wrapper, body parsing (`progress` integer
  0–100, else `400`; `note` `null` or as typed; `version` from the opening), mapping to
  `updateGoalProgress`, error mapping.
- Save outcomes: success closes the dialog, refreshes the Goal and invalidates the history and
  goal-list queries, no toast; every non-2xx except a session end → the D-04-27 banner, values
  kept, Save enabled, no automatic retry (C1); Saving state blocks every close.
- Focus after a save: opener, or the page title when the opener was the empty history's button,
  with the ordering against the history refetch stated (C2).
- Unsaved Changes input (C3), Cancel without a question, Enter / Ctrl+Enter behaviour.
- `en` and `uk` keys; 320 px and keyboard checks named as manual at acceptance.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3, last clause changed to: "… and the focus returns to the button that opened the dialog, or
  to the page title when the save removed that button (the empty history's)."
- AC-4 changed to: "Given the save fails (a server error, a timeout, a network error, or any
  refusal of the api — `400`, `422`, `409` — until US-05-06-web and US-05-03-web give those their
  own states), then the dialog stays open with the percentage and Note kept, the error shows
  inside the dialog, and Save Progress can be pressed again; nothing repeats on its own."
- AC-5, first clause changed to: "Given values that differ from the ones the dialog opened with
  (the percentage, or a Note that is not empty), when the dialog is closed …".
- Notes added: "Save sends what the form holds; an empty Note is sent as `null`, other text as
  typed."
