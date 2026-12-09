---
artifact_type: clarification
story: US-04-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-09T22:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
---

# US-04-04-web — Clarification

## Questions

### Q1 [design] — A failed save: toast or inside the dialog (blocking)

- **Status:** answered
- **Question:** A failed save that is not a field error (`5xx`, timeout, network, an unknown
  code): a toast, or a banner inside the dialog?
- **Why it matters:** BRD FR-049 AC 1 says "a toast notification states the error"; pattern 07
  says a `code` without fields is an error toast. Story AC-4, design README → Form dialog ("A
  failed save is shown inside the dialog"), Foundations → Messages (confirmations) and mockup 06
  Server error show it inside the dialog. The BRD ranks above the design README.
- **Recommended:** Inside the dialog (banner above the actions, values kept, the same
  `requestId` on the next save), as for the confirmations of EPIC-02/03; an epic decision,
  promoted to pattern 07 at acceptance.
- **Answer:** "Inside the dialog (Recommended)"
- **Decision:** D-04-27 — banner inside the dialog above the actions, values kept, same
  `requestId` on the next save; no toast. Promote to pattern 07 at acceptance.

### Q2 [bff] — Where today and the Goal choices are read

- **Status:** answered
- **Question:** (a) a server gate in the `(list)` layout reads `getToday` and the Goal choices
  once per render and passes them down; a Goal refusal re-reads with `router.refresh()`; or (b)
  the dialog reads both through BFF `GET`s each time it opens.
- **Why it matters:** Add Contribution and the no-Goal block need the answer at render (R11).
  (a) matches ADR-019 and needs `requireToday` out of `features/goals`; a page left open past
  midnight keeps yesterday until a refresh. (b) is always fresh but adds two reads per opening and
  a loading state.
- **Recommended:** (a), with `requireToday` moved to shared code by the plan.
- **Answer:** "(a) Server gate (Recommended)"
- **Decision:** A server gate in the `(list)` layout reads today (`getToday`) and the Goal choices
  once per render and passes them to the header action, the empty block and the dialog; a Goal
  refusal re-reads with `router.refresh()`. `requireToday` moves from `features/goals` to shared
  code (plan).

### Q3 [states] — Which refusals mean "Goal not available"

- **Status:** answered
- **Question:** Do `project_archived`, `goal_archived`, `goal_completed`, `goal_not_found` and
  `forbidden` all show one text under Goal and re-read the choices?
- **Why it matters:** mockup 06 names the first three; `errors.project_archived` (Goal form copy)
  cannot be reused.
- **Recommended:** Yes, all five → "This goal can no longer receive contributions. Choose another
  goal." / "До цієї цілі більше не можна додавати внески. Оберіть іншу ціль.", a Contributions
  key, choices re-read.
- **Answer:** "Yes, all five (Recommended)"
- **Decision:** `project_archived`, `goal_archived`, `goal_completed`, `goal_not_found`,
  `forbidden` → one message under Goal, "This goal can no longer receive contributions. Choose
  another goal." / "До цієї цілі більше не можна додавати внески. Оберіть іншу ціль." (new
  Contributions key), values kept, choices re-read.

### Q4 [copy] — Unsaved Changes text over a dialog

- **Status:** answered
- **Question:** Use mockup 06's "If you close this form, they will be lost." for a dialog form,
  also when leaving the page with the dialog open?
- **Why it matters:** One shared dialog and key today; a second text means the guard learns who
  armed it.
- **Recommended:** Yes: a dialog form arms the guard with the "close this form" text for every
  exit while armed.
- **Answer:** "Yes, 'close this form' (Recommended)"
- **Decision:** A dialog form arms the shared leave guard with the description "If you close this
  form, they will be lost." / "Якщо ви закриєте цю форму, їх буде втрачено.", used for every exit
  while it is armed; page forms keep the current text.

### Q5 [states] — Hours and Minutes that are not digits

- **Status:** answered
- **Question:** What do "2.5", "-1", "1a" or " 2 " in Hours / Minutes give?
- **Why it matters:** `inputmode="numeric"` does not stop letters on a desktop keyboard; the
  vectors cover only the total.
- **Recommended:** Ends trimmed, empty = 0, otherwise digits only (`maxlength` 2). Non-digits or
  Hours over 24 → Duration message "Enter a duration from 1 minute to 24 hours."; Minutes over 59
  → "Minutes must be from 0 to 59."; then the total 1–1440 on
  `contributionVectors.durationMinutes`.
- **Answer:** "As recommended"
- **Decision:** Typed text is accepted and checked on submit (no keystroke filter): trimmed,
  empty = 0, digits only, `maxlength` 2; non-digits or Hours over 24 → the Duration message
  "Enter a duration from 1 minute to 24 hours."; Minutes over 59 → "Minutes must be from 0 to
  59."; then the total 1–1440 on `contributionVectors.durationMinutes`.

### Q6 [acceptance] — "the list and its total refresh" (AC-3)

- **Status:** answered
- **Question:** The total line is US-04-06-web (not built). What does AC-3 prove?
- **Why it matters:** An AC about a component that does not exist yet cannot be tested here.
- **Recommended:** Invalidate the `['contributions']` prefix; AC-3 tests the list re-read; the
  total's refresh is US-04-06-web's.
- **Answer:** "List only (Recommended)"
- **Decision:** A save invalidates the `['contributions']` prefix; AC-3 tests the list re-read;
  the total's refresh is tested by US-04-06-web.

## Decisions

- D-04-27 (Q1): a failed save that is not a field error is a banner inside the dialog above the
  actions, values kept, same `requestId` on the next save; no toast. Promote to pattern 07.
- C1 (Q2): today and the Goal choices are read by a server gate in the `(list)` layout and passed
  down; a Goal refusal re-reads with `router.refresh()`; `requireToday` moves to shared code.
- C2 (Q3): the five Goal refusals share one message under Goal, with the choices re-read.
- C3 (Q4): a dialog form arms the leave guard with the "If you close this form, they will be
  lost." text for every exit while armed.
- C4 (Q5): Hours / Minutes text rules and messages as in Q5.
- C5 (Q6): a save invalidates the `['contributions']` prefix; AC-3 covers the list only.

## Assumptions

- None. R1–R15 of `context.md` were offered for veto; none was vetoed.

## Out of scope

- Daily-total warning (US-04-10-web, CON-AC-09); status line for an entry outside the list
  (US-04-19-web, D-04-09); Goal fixed from Goal Details (US-04-12-web); the refresh of the total
  line (US-04-06-web).

## Needs an ADR

- None.

## Spec checklist

- Route and placement: Add Contribution in the page header and the "No contributions this week"
  block; the no-eligible-Goal block ("No active goal to add time to", Go to Goals) and no Add (R11).
- Server gate in `(list)/layout.tsx`: today + Goal choices (R1, C1); `requireToday` moved to shared
  code.
- Form dialog primitive (`max-w-lg`, close control, 16 px below 360 px, 320 px full width with
  margin, inside scroll; D-04-05), focus on open / close (R9), busy state (R7).
- Fields: Goal Select ("Goal — Project", API order), DatePicker (`max` = today, no `min`, no
  Clear), Hours / Minutes (C4), Note with "/ 500" counter (R13); Zod schema on the shared vectors
  (`durationMinutes`, `note`).
- BFF `POST /api/contributions`: `withSameOrigin`, body rebuilt, `requestId` per dialog (R2),
  `201` / `200` alike (R3), error mapping: `fieldErrors` (R5), date codes under Date (R4), Goal
  codes under Goal (C2), `session_*` (R6), anything else → banner in the dialog (D-04-27).
- Success: dialog closes, `['contributions']` invalidated (C5), no notification.
- Leave guard extended for a dialog with the "close this form" text (C3); Cancel asks nothing;
  Enter rules (R8).
- `en` + `uk` keys for every new string.

## Story changes

- AC-3 changed to: Given a valid submit, then the dialog closes, the Contributions queries are
  re-read (the list refreshes; the total line is US-04-06-web's) and no notification is shown; a
  repeat after an unclear failure sends the same `requestId`, a new dialog a new one. _(FR-049,
  CON-AC-11 → D-04-09, NFR-003, ADR-016 §3, §6)_
- AC-4 changed to: Given the api refuses the date ("Week finalized", "Goal was not active on this
  date", "Future dates are not allowed"), then the message is shown under Date; given it refuses
  the Goal (archived Project or Goal, completed, not found, forbidden), then "This goal can no
  longer receive contributions. Choose another goal." is shown under Goal and the choices are
  re-read; any other failure is a banner inside the dialog (D-04-27); the values are kept in every
  case. _(CON-AC-07, 10, 12…14, 17, CF-06, D-04-27)_
- AC-5: add "over a dialog the Unsaved Changes text is 'If you close this form, they will be
  lost.'".
- `epic_refs`: add `D-04-27`.
