---
id: US-00-25-web
epic: EPIC-00
layer: web
title: Choose a date in the shared DatePicker
risk: normal
depends_on: US-04-20-web
brd_refs: [FR-016, FR-018, FR-051, NFR-005, NFR-006, BR-018, BR-032]
epic_refs: [D-04-01, D-04-08, D-04-16, D-03-50, GOAL-AC-06]
version: 2
---

# US-00-25-web — Choose a date in the shared DatePicker

**As** a user **I want** every date field to open the same calendar in my language **so that**
dates look and work the same in every browser.

- **AC-1** Given the Deadline of Create Goal or Edit Goal, then it is a button with the field
  surface that shows the chosen date in the page language ("Nov 28, 2026" / "28 лист. 2026 р.")
  or its placeholder, and opens a calendar whose week starts on Monday in both languages; today
  has a ring, the chosen day is filled; the caption has a month and a year select. "Today" is the
  date the api returns, read on the server through `getToday()`; an empty Deadline opens on
  today's month; the year select spans the chosen or today's year ± 100; if today cannot be read,
  the page shows its existing load error.
  _(D-03-50, D-04-08, D-04-16, ADR-020, BR-018, GOAL-AC-06)_
- **AC-2** Given the open calendar, when I use the keyboard, then arrows move by day and week,
  Page Up / Page Down by month, Home / End to the start / end of the week, Enter or Space chooses
  and closes, Esc closes with no change, and
  the focus returns to the field; Enter, Space or Arrow Down on the closed field opens the
  calendar and never submits the form or moves on. _(FR-051, D-03-37, NFR-005)_
- **AC-3** Given an optional date, when I choose Clear, then the date is removed; the component
  takes a first and a last day that can be chosen and dims the days outside them (no limits for
  Deadline: a past date is allowed, BR-008). _(D-03-50)_
- **AC-4** Given Create or Edit Goal, then the saved Deadline is the chosen `YYYY-MM-DD`, an
  unchanged Edit is not "unsaved", and the native date input, its typed-date error and its
  `validity.badInput` check are gone; a bad Deadline from the api shows "Choose a valid date." /
  "Оберіть коректну дату." (`errors.calendar_date`). _(D-03-50 supersedes D-03-19; FR-050)_
- **AC-5** Given 320 px width, then the field and the open calendar fit without horizontal page
  scroll, in `en` and `uk`. _(NFR-006, BR-032)_

UI: design README → Foundations → Dates; `docs/design/mockups/foundations/index.html` → Date
picker; `docs/design/mockups/epic-03-goals/06-create-goal.html`, state Deadline calendar;
`13-edit-goal.html` draws the field closed only. Corrections: none. Strings: `en` + `uk` (Clear, month and year labels, field
name for assistive technology).

Notes: shared primitive in `components/ui/` plus the Goal forms (`features/goals`); new
dependencies `react-day-picker` and `@radix-ui/react-popover` approved by the owner (D-03-50),
pinned exactly in the plan. "Today" is a prop that comes from the server, never the browser
clock: the Goal pages read it on the server through US-04-20-web's `getToday()`, which the
Contributions stories reuse; the Goal forms need no limit.
Justified size exception: one primitive and its two callers, as US-00-13-web. Goal-form runbook
rows with the Deadline are re-run by US-04-15-ops. Promote at HUMAN_ACCEPTANCE: pattern 10a
(DatePicker line) and remove "Not built yet" from design README → Foundations → Dates.
