---
id: US-08-02-api
epic: EPIC-08
layer: api
title: Read a past week's attention for its review
risk: high
depends_on: US-08-01-api
brd_refs: [FR-041, BR-018, BR-024, BR-025, BR-026, BR-027, BR-028, NFR-002]
epic_refs:
  [
    WR-AC-07,
    WR-AC-08,
    WR-AC-09,
    WR-AC-10,
    WR-AC-17,
    WR-AC-47,
    WR-AC-48,
    WR-02,
    WR-03,
    D60,
    D61,
    D-06-23,
    D-08-11,
    D-08-12,
  ]
version: 2
---

# US-08-02-api — Read a past week's attention for its review

**As** a signed-in user **I want** the time of a past week set against my plan **so that** I review
the week with the same numbers as on the Dashboard.

- **AC-1** Given a past week from the first week of use, then the read gives its dates, timezone,
  status with the time of finalization, Tracked Time and, for the Original and the Current Plan,
  each Goal's Planned, Actual and deviation and the Focus and Unplanned Attention, equal to those of
  `WeekAttention.of`; the deviation is the one of the Dashboard's formula, which `analytics`
  publishes. _(WR-AC-08, 09, 10; BR-024, BR-027)_
- **AC-2** Given a week without a confirmed plan, or a planned week without Contributions, then the
  values that do not exist are absent, never 0% or 100%; Tracked Time is always given. _(BR-025;
  epic §5.1)_
- **AC-3** Given a pending week, when a Contribution is added, edited or deleted in it, then the
  next read shows the new Actual Attention. _(WR-AC-17)_
- **AC-4** Given a `week` that is the current or a future week, a week before the first week of use,
  not a Monday or not a date, then the answer is `400 validation_failed` with the field `week`: the
  code `week_not_reviewable` for a Monday that is not reviewable (D-08-12), `monday` or
  `calendar_date` for the format; it is not rounded to its Monday. _(WR-AC-47, 48; D60)_
- **AC-5** Given a profile timezone history with two entries, then the week keeps the timezone and
  the dates fixed for it; the Contributions of another Workspace are never counted. _(WR-AC-07;
  BR-018; NFR-002)_

Notes:

- `risk: high`: it spans `reflections`, `analytics` and `weeks`. No second formula (epic §5.1):
  `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart` (D-07-11 item 3).
- The second timezone entry is written by the test until EPIC-09 (D-05-03).
- The review is one read, `GET /reflections/weeks/{week}`, that US-08-03-api and US-08-04-api extend
  (D-08-11); every part belongs to what the user confirms (D-08-05), and a finalized week keeps its
  Goal and Project names and states (D-08-02, US-08-10-api).
