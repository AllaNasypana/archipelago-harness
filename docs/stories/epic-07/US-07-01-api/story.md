---
id: US-07-01-api
epic: EPIC-07
layer: api
title: Read the Dashboard week with both plan versions compared
risk: high
depends_on: null
brd_refs: [FR-034, FR-035, FR-038, BR-018, BR-024, BR-025, BR-026, BR-027, NFR-002]
epic_refs:
  [
    AD-AC-02,
    AD-AC-05,
    AD-AC-10,
    AD-AC-11,
    AD-AC-12,
    AD-AC-13,
    AD-AC-15,
    AD-AC-17,
    AD-AC-23,
    AD-AC-24,
    AD-AC-26,
    AD-AC-30,
    AD-AC-32,
    AD-AC-33,
    AD-AC-43,
    AD-AC-49,
    AD-AC-50,
    AD-AC-53,
    D69,
    D-06-23,
  ]
version: 2
---

# US-07-01-api — Read the Dashboard week with both plan versions compared

**As** a signed-in user **I want** the week I choose, current or previous, compared with its plan
**so that** the Dashboard shows where my attention went from my own data.

- **AC-1** Given the period `current` or `previous`, or no period (read as `current`), when the
  Dashboard is read, then the answer names that week (its Monday and Sunday in the timezone fixed
  for the week) and its kind, and for the previous week whether it is finalized; another period
  value is refused with `400 validation_failed`. _(AD-AC-02, 32; FR-034; BR-018; D-03-20)_
- **AC-2** Given a confirmed plan and tracked time, then the answer gives the Tracked Time in
  minutes and, for the Original and for the Current version, its number, Focus and Unplanned
  Attention with their minutes, each Focus Goal (name, state, minutes, Planned, Actual, deviation
  = Actual − Planned) and each Goal outside it with its minutes and share, all from exact minutes
  and unrounded; a Goal only in the Original is Focus for the one and Unplanned for the other,
  with the same Tracked Time. _(AD-AC-10…13, 15, 17, 23, 43; BR-024, BR-026, BR-027)_
- **AC-3** Given no confirmed plan, then Tracked Time is given and no share, Focus, Unplanned,
  deviation or minutes per Goal is, also when a carry-forward draft would exist; given a plan and
  no Contributions, then Planned is given and every Actual, share and deviation is absent, never 0. _(AD-AC-24, 26,
  30, 49, 50; BR-025)_
- **AC-4** Given a previous week that lies before the first week of use, then the answer has its
  Tracked Time and says that the week is outside Reflection, with no finalization status.
  _(AD-AC-53; D69, A2)_
- **AC-5** Given a permitted change of a Contribution in the previous, not finalized week, then
  the next read has the new values; given another user's Workspace, then nothing of it is read or
  counted. _(AD-AC-05, 33; NFR-002; ADR-011)_

Notes: module `analytics`. One Dashboard read model on top of `WeekAttention.of`, which is not
computed a second time (D-06-23; epic §11); US-07-02-api and US-07-03-api extend the same model.
The api answers by period, because the web never computes a week (ADR-014). "First week of use"
(A2) is not in the `weeks` contract yet: the earliest timezone-history entry is written for the
registration week (ADR-014 → Timezone per week; the backfill of D-03-32 did the same), so `weeks`
gains one read. Finalized weeks are seeded in tests (D-07-02). Risk `high`: spans `analytics` and
`weeks`, and every other story and EPIC-08 rest on it (D-07-01). ADR-014 lists the operations of
the `weeks` contract; the first week of use is one more read of data `weeks` already owns, not new
ownership (backlog → Open questions).
