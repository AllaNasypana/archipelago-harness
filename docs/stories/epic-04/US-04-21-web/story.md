---
id: US-04-21-web
epic: EPIC-04
layer: web
title: Limit the Goal Deadline to today or later
risk: normal
depends_on: US-04-21-api
brd_refs: [BR-008, BR-018, BR-032, FR-016, FR-018, FR-050, NFR-005, NFR-006]
epic_refs: [EPIC-03 GOAL-AC-06, EPIC-03 GOAL-AC-11, D-04-18, D-04-16, D-03-50]
version: 3
---

# US-04-21-web — Limit the Goal Deadline to today or later

**As** a user **I want** the Deadline calendar of the Goal forms to start at today **so that** I
cannot pick a day that has already passed, and I see why if the server refuses one.

- **AC-1** Given Create Goal or Edit Goal, when I open the Deadline calendar, then its first day
  that can be chosen is today as the api reports it, read on the server (D-04-16); earlier days are
  dimmed and cannot be chosen by mouse or keyboard. _(BR-008, EPIC-03 GOAL-AC-06, D-03-50, D-04-16)_
- **AC-2** Given Edit Goal with a stored Deadline before today, then the field shows that date,
  the form is not "unsaved", and saving other changes without touching the Deadline succeeds;
  when I open the calendar it shows today's month with the focus on today, and Previous or the
  month/year Selects reach back to the stored day's month (no further), where the stored day shows
  chosen and dimmed and cannot be chosen again. _(BR-008, EPIC-03 GOAL-AC-06, FR-050, NFR-005)_
- **AC-3** Given an optional Deadline, when I choose Clear, then the Deadline is removed and the
  Goal saves with none, in Create and in Edit. _(EPIC-03 GOAL-AC-06, D-03-50)_
- **AC-4** Given the api refuses the Deadline as before today (US-04-21-api AC-5), then the form
  stays open with my values, the message shows under the Deadline field in the page language
  (`en` + `uk`) and the field is marked; no toast. The message is `en` "The deadline can't be
  earlier than today." / `uk` "Дедлайн не може бути раніше за сьогодні."; the page does not re-read
  today. _(FR-050, BR-032, D-02-22, EPIC-03 GOAL-AC-11)_
- **AC-5** Given 320 px width, then the field, the open calendar with dimmed days and the error
  fit without horizontal page scroll, in `en` and `uk`. _(NFR-006, BR-032)_

UI: design README → Foundations → Dates ("a day outside the allowed range is dimmed");
`docs/design/mockups/foundations/index.html` → Date picker;
`docs/design/mockups/epic-03-goals/06-create-goal.html`, state Deadline calendar;
`13-edit-goal.html` draws the field closed only. Corrections: the Goal mockups draw no earliest
day; BR-008 (owner, 2026-12-08, D-04-18) wins. Strings: `en` + `uk` (the error message).

Notes: feature `features/goals` (Create and Edit Goal pages and forms) over the delivered shared
`DatePicker` (US-00-25-web), which already takes a first and a last day and gets today from the
server; the shared `DatePicker` (`components/ui/date-picker*`, `hooks/use-date-picker.ts`)
changes for a value before its first day (clarification C1); pickers whose value is in range
behave as before. Create and Edit Goal already read the api's
today on the server (`requireToday` over US-04-20-web, D-04-16; module map → `goals`). The web side of the rule is the DatePicker's first day plus the api's error, as the
owner scoped it (D-04-18): no Zod mirror and no vector set; the format vectors (D-03-16) stay. Supersedes "no limits for Deadline" of US-00-25-web AC-3 (D-04-18). The
keyboard pass (US-04-15-ops) re-runs the Deadline rows after this story.
