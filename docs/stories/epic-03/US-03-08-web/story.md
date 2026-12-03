---
id: US-03-08-web
epic: EPIC-03
layer: web
title: Complete and reopen on Goal Details
risk: normal
depends_on: US-03-08-api
brd_refs: [FR-019, FR-049, BR-010, NFR-003, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-23, GOAL-AC-24, GOAL-AC-25, GOAL-AC-26, GOAL-AC-42, GOAL-AC-43]
version: 2
---

# US-03-08-web — Complete and reopen on Goal Details

**As** a signed-in user **I want** to confirm a Goal's completion when it reaches 100% and reopen
it if I was wrong **so that** completion is always my decision.

- **AC-1** Given an Active, non-archived Goal at 100% of an Active Project, then Goal Details
  offers Mark as Completed (primary) next to Edit and Archive; below 100% it is not shown.
  _(GOAL-AC-23, FR-019)_
- **AC-2** Given Mark as Completed, then a confirmation dialog lists the consequences with the
  focus on Cancel; Cancel, Escape or a click outside leave the Goal Active at 100% and return the
  focus; confirm shows the Completed state with the focus on the page title and no notification;
  a failure is shown inside the dialog; a refusal because the Project was archived or the Goal
  changed elsewhere closes the dialog, re-reads the page and shows a `warning` toast with no "try
  again". _(GOAL-AC-24, GOAL-AC-43, FR-049, NFR-005, D-03-28, D-03-30)_
- **AC-3** Given a Completed, non-archived Goal of an Active Project, then the actions are Reopen
  Goal, Edit and Archive, all `outline`, and the Progress section says progress is locked.
  _(GOAL-AC-25; design README → EPIC-03 "Details")_
- **AC-4** Given Reopen Goal, then it runs at once with no confirmation and no notification and
  the Goal shows Active with the same progress (also 100%); a failure shows an error toast; a
  refusal because the Project was archived or the Goal changed elsewhere re-reads the page and
  shows a `warning` toast. _(GOAL-AC-26, FR-049, D-03-28, D-03-30)_
- **AC-5** Given a pending Complete or Reopen, then it cannot be pressed twice; after a failure the
  page shows the current state; no horizontal scroll at 320 px; `en` + `uk`. _(NFR-003,
  ADR-016 §6, NFR-006, GOAL-AC-42)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — states Active at 100%, Completion
dialog (+ pending, error), Completed, Reopen (pending, reopened, error). Corrections: §6.1 4;
design README → EPIC-03 "Dialogs". Strings: `en` + `uk`.

Notes: feature `goals`. No progress can be set before EPIC-05, so AC-1, AC-2 and AC-4 at 100% are
tested with mocked reads and accepted on a Goal set to 100% by one SQL statement for the local dev
database, recorded in `implementation.md` (clarification C2).
