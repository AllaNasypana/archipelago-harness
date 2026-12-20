---
id: US-06-21-web
epic: EPIC-06
layer: web
title: Name the affected weeks in Archive Goal and Mark as Completed
risk: normal
depends_on: US-06-21-api
brd_refs: [BR-010, FR-019, FR-020, FR-049, BR-032, NFR-005]
epic_refs: [EPIC-03 GOAL-AC-23, EPIC-03 GOAL-AC-24, EPIC-03 GOAL-AC-28, WF-AC-42, D-06-29]
version: 2
---

# US-06-21-web — Name the affected weeks in Archive Goal and Mark as Completed

**As** a signed-in user **I want** the Archive and Mark as Completed confirmations to name the
weeks whose plans will need a review **so that** I confirm knowing what changes in my plans.

- **AC-1** Given Archive on Goal Details, when the weeks are read, then one line of the
  confirmation's list names the weeks whose plans will need a review, as date ranges with the year;
  with none, that line is absent and the list has no Weekly Focus line. _(GOAL-AC-28; FR-020;
  BR-010 D45)_
- **AC-2** Given Mark as Completed, when the weeks are read, then one line names the weeks whose
  plans will need a review, and a separate line, without a warning, says that the Goal stays in this
  week's plan as completed when it is in it; a line that does not apply is absent and the list has
  no other Weekly Focus line. _(GOAL-AC-23; FR-019; BR-010 D45; WF-AC-42)_
- **AC-3** Given either button, then the dialog opens at once with the focus on Cancel; while the
  weeks load, it says so and its confirm button is `aria-disabled`; when they cannot be read, the
  dialog shows an error with Try again and the button stays `aria-disabled`; Cancel changes nothing.
  _(FR-019, FR-020; GOAL-AC-24; NFR-005; README → EPIC-03 → Dialogs, EPIC-02 → Archive dialog)_
- **AC-4** Given the confirm, then archive and completion run as delivered (a failure inside the
  dialog, no success notification), whatever changed in a plan while the dialog was open.
  _(BRD D45; FR-049)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — states 10 Completion confirmation,
14 Archive confirmation; the list wording as README → EPIC-03 → Dialogs, not the merged bullet of
state 10; loading and the failed read as README → EPIC-02 → Archive dialog.
Corrections: README → EPIC-03 → Dialogs. Weeks as date ranges (ADR-020). Strings: `en` + `uk`.

Notes: feature `goals` (Goal Details dialogs). The weeks come from US-06-21-api through a BFF
read; the web derives none of them.
