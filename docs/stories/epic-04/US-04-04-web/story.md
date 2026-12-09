---
id: US-04-04-web
epic: EPIC-04
layer: web
title: Add a Contribution from the Contributions List
risk: normal
depends_on: US-04-16-api
brd_refs: [FR-022, FR-049, FR-050, FR-051, BR-012, BR-013, NFR-003, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    CON-AC-01,
    CON-AC-02,
    CON-AC-03,
    CON-AC-04,
    CON-AC-05,
    CON-AC-06,
    CON-AC-07,
    CON-AC-10,
    CON-AC-11,
    CON-AC-12,
    CON-AC-13,
    CON-AC-14,
    CON-AC-17,
    CF-01,
    CF-06,
    D-04-05,
    D-04-09,
    D-04-27,
  ]
version: 5
---

# US-04-04-web — Add a Contribution from the Contributions List

**As** a signed-in user **I want** to add a Contribution in a dialog on the list **so that** I log
time in a few seconds without leaving the page.

- **AC-1** Given an eligible Goal exists, when I choose Add Contribution, then a form dialog opens
  with Goal (the shared Select of the Goals that can receive a Contribution, each with its
  Project), Date (DatePicker, today by default, no day after today), Hours and Minutes (numeric
  keyboard, empty counts as 0) and Note with a "/ 500" counter; with no such Goal the page says so
  and offers no Add Contribution. _(CF-01, CON-AC-01, 03, 06, 07, D-04-05)_
- **AC-2** Given I submit with a missing Goal, Hours over 24, Minutes over 59, a total of 0 or over
  24 h 00 min, or a note over 500, then the errors appear under their fields (one under Duration
  names the allowed total), the button stays enabled and nothing is sent; the rules use the shared
  vectors. _(CON-AC-02…05, ADR-004)_
- **AC-3** Given a valid submit, then the dialog closes, the Contributions queries are re-read (the
  list refreshes; the total line is US-04-06-web's) and no notification is shown; a repeat after
  an unclear failure sends the same `requestId`, a new dialog a new one. _(FR-049, CON-AC-11 →
  D-04-09, NFR-003, ADR-016 §3, §6)_
- **AC-4** Given the api refuses the date ("Week finalized", "Goal was not active on this date",
  "Future dates are not allowed"), then the message is shown under Date; given it refuses the Goal
  (archived Project or Goal, completed, not found, forbidden), then "This goal can no longer
  receive contributions. Choose another goal." is shown under Goal and the choices are re-read;
  any other failure is a banner inside the dialog (D-04-27); the values are kept in every case.
  _(CON-AC-07, 10, 12…14, 17, CF-06, D-04-27)_
- **AC-5** Given changed values, when I close by Esc, an outside click or the close control, or
  start to leave the page, then Stay on Page / Discard Changes is asked (over a dialog the Unsaved
  Changes text is "If you close this form, they will be lost."), Cancel closes without a
  question; Enter moves to the
  next field and never submits; the focus starts on the first field that needs input and returns
  to Add Contribution on close; at 320 px the dialog fills the width with a 16 px margin and
  scrolls inside. _(FR-050 D35, FR-051, NFR-005, NFR-006)_

UI: `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — states Default, Date
calendar, Filled, Validation, Duration 24 h 01 min, Future date refused, Earlier week, Week
finalized, Goal not active on the date, Goal not available, Saving, Server error, Unsaved changes;
`01-contributions-list.html` — Empty · no active goal, Empty · this week with Add Contribution.
Corrections: design README → EPIC-04 → Form dialog, Refused dates (no explanation box for an
earlier open week); Foundations → Dialogs (form dialog). Strings: `en` + `uk`.

Notes: feature `contributions`; calls Create (US-04-04-api) with its `requestId`, whose repeat is
US-04-16-api (`depends_on`, D-04-12); the form is reused by US-04-12-web (Goal fixed) and its fields by
US-04-07-web. First form dialog and first unsaved-changes guard on a dialog (FR-050 D35; D-02-23
covered pages only): extend the delivered leave guard rather than add a second one. Today and the
DatePicker's last day from US-04-02-api; the Goal choices from the delivered Goals list (Active,
not archived) without Goals of an archived Project — if that read cannot give them, it is a
contract gap (amend). The status line for an added entry outside the list is US-04-19-web
(D-04-09). Justified size exception: one dialog with its states. Promote at
HUMAN_ACCEPTANCE: the form dialog and the dialog leave guard to web patterns 03 / 10a.
