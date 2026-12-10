---
artifact_type: clarification
story: US-04-12-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T16:09:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
---

# US-04-12-web — Clarification

## Questions

### Q1 [states] — The fixed Goal is refused while the dialog is open

- **Status:** answered
- **Question:** When the save answers `goal_completed`, `goal_archived`, `project_archived`,
  `goal_not_found` or `forbidden` (the Goal changed in another tab), what does the fixed-Goal
  dialog show? On the List the text goes under the Goal `Select` and the Goal list re-reads; here
  there is no Select to reset, and mockup 07 does not draw this state.
- **Why it matters:** the error's place, whether Save stays usable, what the page behind shows,
  and where the focus goes on close (Add may be gone, NFR-005 → page title).
- **Recommended:** the same `goalUnavailable` text under the Goal text, values kept, focus on it;
  the page re-reads behind the dialog (`router.refresh()`), so on close the section shows its new
  state (Completed line or nothing) and the focus goes to the page title. Save stays enabled; a
  repeat gets the same refusal.
- **Answer:** "Error under Goal (Recommended)"
- **Decision:** C1 — the recommended behavior, as written above.

### Q2 [states] — A saved entry outside the five shown

- **Status:** answered
- **Question:** CON-AC-11's inline status (entry not in the list as shown) is worded generally;
  D-04-09 places it on the Contributions List only. On Goal Details an entry dated earlier than
  the five newest is saved but not shown. Any line there?
- **Why it matters:** whether Goal Details needs `SavedContributionContext` and a status region.
- **Recommended:** no line. D-04-09 limits it to the List; the section's total and count change,
  which FR-049 counts as the confirmation. The Goal Details owner gives the form no reporting (or
  a no-op context).
- **Answer:** "No line (Recommended)"
- **Decision:** C2 — no saved-status line on Goal Details; the form must work there without the
  List's `SavedContributionContext` reporting.

### Q3 [states] — Add Contribution while the section is loading or failed

- **Status:** answered
- **Question:** Is the button shown in the section's skeleton, when today is unreadable
  (`requireToday` → `null`) and when only the section's browser reads failed?
- **Why it matters:** the dialog needs today for its default Date and DatePicker `max` (BR-013,
  ADR-014); the skeleton frame has the heading row.
- **Recommended:** shown whenever the Goal can take a Contribution and today was read — also in the
  skeleton and in the section's read Error; hidden when today is `null`, as `ContributionAddAction`
  hides Add on the List when its form data is unreadable.
- **Answer:** "Whenever today was read (Recommended)"
- **Decision:** C3 — the recommended behavior, as written above.

## Decisions

- C1 (Q1): A Goal refusal (`goal_completed`, `goal_archived`, `project_archived`,
  `goal_not_found`, `forbidden`) shows `contributions.form.goalUnavailable` under the fixed Goal
  text, keeps the values, Save stays enabled; the page re-reads behind the dialog
  (`router.refresh()`); after close the section shows its new state and the focus goes to the
  page title when Add Contribution is gone.
- C2 (Q2): No inline "saved" status line on Goal Details (D-04-09 is List-only); the refreshed
  total, count and entries are the confirmation (FR-049).
- C3 (Q3): Add Contribution is shown when the Goal and its Project are Active and today was read —
  in the section's skeleton, Empty, populated and read-Error states alike; hidden when today is
  unreadable.

## Assumptions

- None.

## Out of scope

- An inline saved-status line on Goal Details (C2).
- Changes to the dialog's shared behavior (validation, refused dates, warning, banner) beyond the
  fixed Goal.

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/goals/[id]`; the Add button and dialog live in the Contributions slot
  (D-04-29); `requireGoal` exported from `@/features/goals` and read in the section gate (R1).
- Button visibility by Goal/Project state and today (AC-1, AC-3, C3); `outline`, plus icon,
  `w-full xs:w-auto` (R12); shown in Empty too (R13).
- `FormDialog` owner placement (R2); no route/URL change (R3).
- Fixed-Goal field: label, muted box with target icon, Goal and Project name (R9); not in the
  `hasChanges` baseline (R6); focus on Hours on open (R5); no Goal list read (R7).
- Save: `requestId` per opening, `200`/`201` alike, invalidation of `['contributions']` (R4, R14);
  no notification, no saved line (C2); focus back to Add (R15).
- Goal refusal state (C1), including focus to the page title when Add is gone.
- Completed line copy en/uk with lock icon (R10); archived Goal/Project — neither (R11).
- Inherited dialog states (validation, refused dates, server-error banner, warning, Unsaved
  Changes, Enter) and 320 px (AC-4); manual checks for 320 px and keyboard (R16).
- New `en` + `uk` keys: the Completed line, the fixed-Goal field label if new.
- Tests: component tests by role/name for every state above; owner/form hook test for the fixed
  Goal baseline and the refusal.

## Story changes

- AC-1 changed to: Given an Active Goal of an Active Project and today read from the api, then
  the Contributions section heading has an `outline` Add Contribution button — also while the
  section loads, is empty or failed its reads — that opens the Add dialog with this Goal as text
  that cannot be changed; when today cannot be read there is no button. _(CF-02, CON-AC-01, C3)_
- AC-2 changed to: Given a valid save, then the dialog closes, Goal Details stays, the section's
  total, count and entries refresh, the focus returns to Add Contribution, and no notification
  or saved-status line is shown. _(CF-02, FR-049, D-04-09, C2)_
- AC-4 changed to: Given the rest of the dialog (validation, refused dates, server error, unsaved
  changes, Enter, the daily-total warning), then it behaves as on the Contributions List, at
  320 px too; given the Goal is refused on save (completed, archived, Project archived, not found),
  then the refusal shows under the fixed Goal with the values kept, the page re-reads behind the
  dialog, and on close the focus goes to the page title if Add Contribution is gone.
  _(FR-050, NFR-006, CON-AC-11, D-04-20, C1)_
