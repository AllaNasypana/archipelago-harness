---
id: US-06-11-api
epic: EPIC-06
layer: api
title: Calculate Actual, Focus and Unplanned Attention for a week
risk: high
depends_on: US-06-10-api
brd_refs: [FR-033, BR-024, BR-025, BR-026, NFR-002]
epic_refs: [WF-AC-01, WF-AC-36, WF-AC-37, WF-AC-38, WF-AC-39, WF-AC-40, D-06-01]
version: 2
---

# US-06-11-api — Calculate Actual, Focus and Unplanned Attention for a week

**As** a signed-in user **I want** my recorded time of a week compared with its plan **so that**
I see where my attention actually went.

- **AC-1** Given Contributions in a week, then the calculation gives the tracked minutes of the
  week and each Goal's minutes, from exact integer minutes, so that Actual(G) = 100 ·
  minutes(G) / tracked; the Contributions of every Goal count, whatever its state, and a week is
  the one of its fixed timezone. _(WF-AC-01, 36, 37; BR-024, BR-026)_
- **AC-2** Given the Original or the Current version, then Focus is the share of the minutes of
  its Goals and Unplanned the share of every other Goal, each listed with its minutes; both
  versions use the same tracked minutes, so a Goal in the Original but not in the Current counts as
  Focus for the first and Unplanned for the second. The other Goals are listed by minutes, largest
  first. _(WF-AC-38, 40; BR-024)_
- **AC-3** Given 0 tracked minutes, then no share is given (No Actual Data), never 0%; given no
  confirmed plan, then the tracked minutes and each Goal's minutes are still given, but no Actual
  share, Focus or Unplanned. _(WF-AC-36; BR-024, BR-025)_
- **AC-4** Given a Contribution added, edited or deleted in an open week, then the next read
  reflects it and no plan version is created. _(WF-AC-39; EPIC-04 §7 EPIC-06)_
- **AC-5** Given the calculation, then it is one application contract of the `analytics` module,
  for one week per call, that the read `GET /analytics/weeks/{week}/attention` uses and that
  EPIC-07 and EPIC-08 reuse; it reads only the caller's Workspace. _(epic §8 One owner of the
  attention calculation, DoD 6; NFR-002)_

Notes: the `analytics` module owns the calculation (D-06-23). Reads through the `contributions`,
`focus`, `goals` and `weeks` contracts (module map → Expected). Display rounding (one decimal,
"<0.1%") is the web's (US-06-11-web); the api never adjusts a value to reach 100 (BR-026). Risk
`high`: spans four modules (D-06-01).
