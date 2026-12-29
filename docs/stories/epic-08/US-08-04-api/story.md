---
id: US-08-04-api
epic: EPIC-08
layer: api
title: Read a past week's recorded time by Goal and day
risk: high
depends_on: US-08-02-api
brd_refs: [FR-041, BR-013, BR-024, NFR-002]
epic_refs: [WR-AC-54, WR-AC-55, WR-AC-56, EPIC-08 §5.3, D76, D-08-13]
version: 2
---

# US-08-04-api — Read a past week's recorded time by Goal and day

**As** a signed-in user **I want** the time of each day of the week by Goal **so that** I see how
the week was spent, day by day.

- **AC-1** Given Contributions in the week, then the read gives, for each Goal with time, its
  minutes on each of the seven days, Monday to Sunday, `0` for a day without time; a day is the
  date of the Contribution. _(WR-AC-55, WR-AC-56; ADR-006; D76)_
- **AC-2** Given the same week, then the minutes of all Goals and days add up to its Tracked Time.
  _(WR-AC-55)_
- **AC-3** Given a confirmed plan, then the Goals come in the order of the Current Plan and then
  those outside it, most minutes in the week first, ties by Goal ID; without a confirmed plan all
  Goals come that way; only Goals with time in the week are given. _(epic §5.3; D-08-13)_
- **AC-4** Given a week without recorded time, then the read gives no Goal; the Contributions of
  another Workspace or week never appear. _(WR-AC-54; NFR-002)_

Notes:

- `risk: high`: it adds a read to the `contributions` contract and joins it with `focus` and `goals`
  (as US-07-02-api, D-07-01).
