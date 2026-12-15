---
id: US-05-02-web
epic: EPIC-05
layer: web
title: Update a Goal's progress from Goal Details
risk: normal
depends_on: US-05-02-api
brd_refs: [FR-026, FR-049, FR-050, FR-051, BR-010, BR-011, BR-016, NFR-005]
epic_refs:
  [
    PRG-AC-03,
    PRG-AC-04,
    PRG-AC-05,
    PRG-AC-06,
    PRG-AC-07,
    PRG-AC-10,
    PRG-AC-11,
    PRG-AC-22,
    PRG-AC-23,
    PRG-AC-24,
    PRG-AC-26,
    PRG-AC-27,
    PRG-AC-28,
    PRG-AC-38,
    D-02-22,
  ]
version: 2
---

# US-05-02-web — Update a Goal's progress from Goal Details

**As** a signed-in user **I want** to set my Goal's progress in a dialog on its page **so that** I
record the outcome without leaving it.

- **AC-1** Given an Active Goal that is not archived and whose Project is not archived, then the
  Progress section has an `outline` **Update Progress** button (full width below 360 px); at 100%
  it stays and **Mark as Completed** remains the separate primary action; with no Event the empty
  history also offers a primary Update Progress. A Completed or archived Goal, or one of an
  archived Project, has none, and it appears after Reopen or the needed Restores.
  _(PRG-AC-03, 22, 23, 24, 26, 27, 28; §3.1; §6 rows 01, 07, 09–11, 13)_
- **AC-2** Given the button, then a dialog opens on the page without a URL change and shows the
  Goal with its Project and the current percentage, New progress as a slider and a numeric field
  that follow each other for valid values, and an optional Note with a "/ 500" counter; the first
  focus follows Foundations → Dialogs (the form dialog's first field that needs input). _(PRG-AC-04, 05; §3.2; §6 rows 02, 05)_
- **AC-3** Given a different valid value, higher or lower, when Save Progress is pressed, then it
  saves with no confirmation, the dialog closes, the Progress value and bar and the history update
  without a page reload, no success notification appears, and the focus returns to the button
  that opened the dialog, or to the page title when the save removed that button (the empty
  history's).
  _(PRG-AC-06, 07, 10, 11, 22; FR-049; D-02-22; §6 row 15)_
- **AC-4** Given the save fails (a server error, a timeout, a network error, or any refusal of the
  api — `400`, `422`, `409` — until US-05-06-web and US-05-03-web give those their own states),
  then the dialog stays open with the percentage and Note kept, the error shows inside the dialog,
  and Save Progress can be pressed again; nothing repeats on its own. _(PRG-AC-38; PF-10; §6 row 14; ADR-016 §6;
  D-04-27)_
- **AC-5** Given values that differ from the ones the dialog opened with (the percentage, or a
  Note that is not empty), when the dialog is closed by Esc, a click outside or the close control,
  or the page is left, then Unsaved Changes asks Stay on Page / Discard Changes; Cancel
  closes it with no question; Enter moves between the fields and does not save, Ctrl/Cmd+Enter
  saves. _(FR-050 D35, FR-051; §3.2; NFR-005)_

UI: `docs/design/mockups/epic-05-progress/01-goal-details.html` — states Active, Active at 100%,
Completed, Archived goal, Project archived, Goal and Project archived, Empty history, After a
save; `02-update-progress.html` — Default, Changed, Decrease, Saving, Server error, Unsaved
changes. Corrections: design README → EPIC-05 → Goal Details, Update Progress dialog (native range
slider, no new dependency); Foundations → Dialogs, Forms. Strings: `en` + `uk`.

Notes: feature `goals`. A local-state dialog, not an intercepted route (epic §10; web pattern 03).
Reuses the form dialog and the dialog leave guard of US-04-04-web and the inline save error of
D-04-27. After a save the Goal (read in the server gate) refreshes as `use-goal-state` does after
Reopen, and the history query of US-05-04-web is invalidated (ADR-019); built after US-05-03-api,
so the button's states match the api's refusals. Validation messages and Save disabled:
US-05-06-web; stale and refused saves: US-05-03-web. Save sends what the form holds; an empty
Note is sent as `null`, other text as typed. Justified size exception: one dialog with its
trigger.
