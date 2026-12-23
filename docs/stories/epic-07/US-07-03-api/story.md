---
id: US-07-03-api
epic: EPIC-07
layer: api
title: Derive the Dashboard insights from fixed rules
risk: normal
depends_on: US-07-02-api
brd_refs: [FR-037, BR-025, BR-027]
epic_refs:
  [
    AD-AC-35,
    AD-AC-36,
    AD-AC-37,
    AD-AC-38,
    AD-AC-39,
    AD-AC-40,
    AD-AC-41,
    AD-AC-42,
    AD-AC-45,
    AD-AC-46,
    AD-AC-48,
    AD-11,
    D55,
  ]
version: 1
---

# US-07-03-api — Derive the Dashboard insights from fixed rules

**As** a signed-in user **I want** short, rule-based insights about my week **so that** I see what
needs my attention first.

- **AC-1** Given a confirmed plan and 0 tracked minutes, then there is a Missing Activity insight
  and no Unplanned Attention or deviation insight; given any tracked time, then there is no
  Missing Activity, whatever a Goal's share is. _(AD-AC-38, 40; BR-025, BR-027)_
- **AC-2** Given a version whose Planned Attention totals less than 100%, then there is an
  Underallocated Plan insight with the unallocated share (40% + 30% + 20% → 10%); given a total of
  100%, then there is none. Given tracked time outside the version's Goals, then there is an
  Unplanned Attention insight with its share. _(AD-AC-36, 37, 48)_
- **AC-3** Given a Focus Goal whose unrounded deviation is at least 10 pp in either direction,
  then there is a deviation insight with its Planned, Actual and signed deviation; at 9.99 pp
  there is none. _(AD-AC-39; FR-037)_
- **AC-4** Given more than four valid insights, then the first four are given in the order Missing
  Activity, Underallocated Plan, Unplanned Attention, deviations by absolute value descending,
  equal ones by Goal ID ascending. _(AD-AC-45, 46; D55)_
- **AC-5** Given a plan with an Original and a different Current version, then each version has
  its own insights from its own Goals and Planned values, and the next read after a change of the
  data has new ones; given no confirmed plan, then there are none. _(AD-AC-35, 41, 42)_

Notes: module `analytics`. The rules are pure domain functions over the unrounded values of
US-07-01-api; texts are the web's (US-07-05-web), the api gives the kind and the values. The
threshold of exactly 10 pp is judged from minutes, not from a rounded or accumulated float.
