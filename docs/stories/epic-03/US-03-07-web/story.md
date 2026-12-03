---
id: US-03-07-web
epic: EPIC-03
layer: web
title: Archive and restore on Goal Details
risk: normal
depends_on: US-03-07-api
brd_refs: [FR-020, FR-049, BR-011, NFR-003, NFR-005, NFR-006, BR-032]
epic_refs: [GOAL-AC-27, GOAL-AC-28, GOAL-AC-33, GOAL-AC-34, GOAL-AC-37, GOAL-AC-42, GOAL-AC-43]
version: 2
---

# US-03-07-web — Archive and restore on Goal Details

**As** a signed-in user **I want** to archive a Goal after seeing what it means, and restore it
with one click **so that** I keep my views clean without losing anything.

- **AC-1** Given an Active or Completed Goal of an Active Project, then Goal Details offers
  Archive (`outline`, never looking like Delete); it opens a confirmation dialog that lists the
  consequences — read-only, no new Contributions or progress, stays in the current Weekly Focus
  with a warning, history kept — with the focus on Cancel. _(GOAL-AC-27, GOAL-AC-28,
  GOAL-AC-37; §6.1 corrections 7, 9)_
- **AC-2** Given the dialog, when I cancel (Cancel, Escape, a click outside), then nothing changes
  and the focus returns to Archive; when I confirm, then the Archived state is shown with the
  focus on the page title and no notification; a failure is shown inside the dialog, except
  `409 project_archived` (AC-5). _(GOAL-AC-43, FR-049, NFR-005)_
- **AC-3** Given an archived Goal of an Active Project, then Restore Goal (primary) is the only
  action; it runs at once with no confirmation and no notification, and the Goal shows its
  earlier status and progress; a failure shows an error toast, except `409 project_archived`
  (AC-5). _(GOAL-AC-33, FR-049)_
- **AC-4** Given an archived Goal of an archived Project, then Restore Goal is visible but
  disabled and the banner says to restore the Project first; a Goal of an archived Project that
  is not archived has no actions. _(GOAL-AC-34, BR-011)_
- **AC-5** Given a pending Archive or Restore, then its button shows it is pending and cannot be
  pressed twice; after a failure the page shows the current state; when Archive or Restore
  answers `409 project_archived` because the Project was archived meanwhile, then a warning toast
  says the goal wasn't archived / restored, the Archive dialog closes with the focus on the page
  title, and Restore keeps the focus on the disabled Restore Goal; no horizontal scroll at 320
  px; `en` + `uk`. _(NFR-003, ADR-016 §6, NFR-006, GOAL-AC-42, D-03-28)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — states Archive dialog (+ pending,
error), Archived, Restore (pending, restored, error), Goal and Project archived. Corrections:
§6.1 6, 7, 9; design README → EPIC-03 "Dialogs", "Archived parent". Strings: `en` + `uk`.

Notes: feature `goals`; a confirmation stays local state (web-patterns §3); dialog focus as
US-00-15-web. What the api answers for a Goal of an archived Project follows D-03-07.
