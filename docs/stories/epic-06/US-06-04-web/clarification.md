---
artifact_type: clarification
story: US-06-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T17:04:12Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
---

# US-06-04-web — Clarification

## Questions

### Q1 [states] — Message under an empty field

- **Status:** answered
- **Question:** Does an empty Planned field show the field message? AC-1 lists "empty"; the mockup
  `field-error` note calls an empty field "missing", not "invalid"; README → Validation lists
  "missing value" as a status line.
- **Why it matters:** Which fields get `aria-invalid`, the test for `''`, and whether a just-added
  row opens in error.
- **Recommended:** No field message for an empty field; the status line names it and Confirm is
  blocked. The message shows for non-empty text that is not 1–100.
- **Answer:** "No field message (Recommended)"
- **Decision:** An empty field shows no field message; the status line names the missing value and Confirm is blocked. The message shows for non-empty text that is not a whole number 1–100.

### Q2 [states] — Pressing a blocked Confirm

- **Status:** answered
- **Question:** Does pressing a blocked Confirm do nothing, or does it also mark the empty fields
  and focus the first problem?
- **Why it matters:** A mouse click on an `aria-disabled` button fires nothing
  (`pointer-events: none`), so the second option would work for the keyboard only.
- **Recommended:** Nothing; the status line already names what blocks.
- **Answer:** "Nothing (Recommended)"
- **Decision:** A blocked Confirm does nothing for mouse, keyboard or Ctrl/Cmd+Enter: no request, no focus move, no extra marks.

### Q3 [states, bff] — How the api refusals are shown

- **Status:** answered
- **Question:** How are the Goal refusals and the week refusals of D-06-14 shown, given FR-049 (a
  failed action is a toast, field errors stay under their fields) and AC-4 ("on the Goal's row or
  above the form")?
- **Why it matters:** Outcome kinds, BFF mapping, copy, and whether the draft survives.
- **Recommended:** Goals: badge and message on each refused row, Confirm blocked until they are
  removed, focus on the first, eligible Goals re-read, no toast. Weeks: an error toast naming the
  reason, values kept, no refresh.
- **Answer:** Goals: "On the rows (Recommended)". Weeks: "Toast, keep values (Recommended)".
- **Decision:** Refused Goals are shown on their rows without a toast and block Confirm until removed; a refused week is an error toast, with the values kept and no refresh.

### Q4 [navigation] — Enter in the last Planned field

- **Status:** answered
- **Question:** Does Enter in the last Planned field go to the Add a goal Select when it is shown
  (FR-051, D37), or straight to Confirm (AC-5)?
- **Why it matters:** The AC-5 test and possibly `handleFormEnterKeyDown`.
- **Recommended:** Keep FR-051 as wired: the Select when shown, otherwise Confirm.
- **Answer:** "Select, else Confirm (Recommended)"
- **Decision:** FR-051 as wired: the Add a goal Select when shown, otherwise Confirm.

### Q5 [copy] — Total with empty or invalid values

- **Status:** answered
- **Question:** What does the Total count for an empty or invalid field?
- **Why it matters:** The mockup would add 0.5 for `0.5`.
- **Recommended:** Only valid values (1–100) count; empty and invalid count 0.
- **Answer:** "Only valid values (Recommended)"
- **Decision:** The Total sums only whole numbers 1–100; empty and invalid fields count 0.

### Q6 [copy] — Toast copy for the week refusals

- **Status:** answered
- **Question:** One shared text or one per code (only if Q3 keeps the toast)?
- **Why it matters:** The `en` and `uk` keys.
- **Recommended:** One per code.
- **Answer:** "One text per reason (Recommended)"
- **Decision:** One toast text per week code.

## Decisions

- C1 (Q1): An empty Planned field has no field message and no `aria-invalid`; the status line says
  "Enter the planned attention of every goal." and Confirm is blocked.
- C2 (Q2): Pressing a blocked Confirm, by any input, does nothing.
- C3 (Q3): `409 project_archived` / `goal_archived` / `goal_completed`: each refused row shows its
  state badge and "No longer active. Remove it or replace it to confirm the plan."; the status line
  counts them; focus goes to the first refused row; the eligible Goals are re-read; Confirm stays
  blocked until the refused rows are removed; no toast.
- C4 (Q3): `422 week_in_past` / `422 week_beyond_planning_range` / `409 week_finalized`: an error
  toast names the reason; the form keeps its values; no refresh.
- C5 (Q4): Enter in the last Planned field moves to the Add a goal Select when it is shown,
  otherwise to Confirm (FR-051, D37).
- C6 (Q5): The Total sums only valid values (whole numbers 1–100).
- C7 (Q6): One toast text per code: "This week is in the past and can no longer be planned.",
  "This week cannot be planned yet. You can plan up to 4 weeks ahead.", "This week is finalized. Its
  plan cannot be changed."

## Assumptions

- A1 (R1–R10): The repository answers in `context.md` stand; the human was offered a veto and used
  none.

## Out of scope

- The items of `context.md` R10. The row warning and status line for Goals the api refused belong
  to this story (C3); those for ineligible Goals carried from an earlier plan stay in US-06-09-web.

## Needs an ADR

- None.

## Spec checklist

- Field rule: Zod mirror of BR-019 tested with `weeklyPlanVectors`; states of a field (empty,
  invalid, valid) with `aria-invalid` and the description link.
- Total and status line: order, roles, copy (R2, R4, R5), the sum of C6, `formatPercent`.
- Confirm: the full list of blocking states, `aria-disabled`, and the submit guard for Enter, Space
  and Ctrl/Cmd+Enter.
- Refusals: outcome kinds per D-06-14 code, `fieldErrors` of a `409` rebuilt in the adapter, the
  mapping from `goals.<i>.goalId` to rows, badge, focus target, re-read that keeps the draft.
- Unchanged failures: R8, R9.
- Enter order with and without the Select (C5).
- `en` and `uk` keys for every string; the existing tests this story reverses.

## Story changes

- AC-1 changed to: Given a Planned field with text that is not a whole number from 1 to 100, then
  one message, "Enter a whole number from 1 to 100.", shows under it while typing; an empty field
  shows no message and counts as a missing value (AC-2); the field accepts and rejects the values of
  the shared vectors of US-06-02-api.
- AC-2 changed to: Given the values, then the Total is a live status that sums only the valid ones,
  and one line under the table says what blocks or qualifies the plan: no Goal, over 100%, Goals the
  api refused, a missing or invalid value, Needs Review with the unallocated share, or fully
  allocated.
- AC-3 changed to: Given a blocking state, then Confirm is `aria-disabled` and pressing it, or
  Ctrl/Cmd+Enter, does nothing.
- AC-4 changed to: Given the api refuses the plan, then the form keeps its values; Goals no longer
  eligible are marked on their rows and block Confirm until removed, without a toast; a week that is
  past, beyond the planning range or finalized shows an error toast that names the reason.
- AC-5 changed to: Given Enter in a Planned field, then the focus moves to the next field, from the
  last one to the Add a goal Select when it is shown, otherwise to Confirm, and nothing is
  submitted; Ctrl/Cmd+Enter confirms a plan that is not blocked.
