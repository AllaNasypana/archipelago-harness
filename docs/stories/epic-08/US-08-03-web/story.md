---
id: US-08-03-web
epic: EPIC-08
layer: web
title: Show how the Goals progressed in a past week
risk: normal
depends_on: US-08-03-api
brd_refs: [FR-041, BR-030, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-11,
    WR-AC-12,
    WR-AC-13,
    WR-AC-14,
    WR-AC-15,
    WR-AC-16,
    WR-AC-41,
    WR-AC-42,
    WR-AC-52,
    WR-04,
    Screen 04,
  ]
version: 1
---

# US-08-03-web — Show how the Goals progressed in a past week

**As** a signed-in user **I want** my Goals' start, end and change of the week **so that** I see
progress apart from time.

- **AC-1** Given the week page, then Goal Progress stands under the comparison with Goal, Start, End
  and Change in whole percentage points with a sign; the Change is coloured by its sign as the Δ of
  the comparison (a rise `text-info`, a fall `text-warning-text`) and 0 pp is muted.
  _(WR-AC-11…14, 42; Screen 04)_
- **AC-2** Given the version pills, when the other plan is chosen, then the Goals and values of this
  section do not change. _(WR-AC-15, 41)_
- **AC-3** Given no confirmed plan, then the Goals with activity in the week are shown; without any,
  one line says that no Goal had activity. _(WR-AC-16)_
- **AC-4** Given a 320 px viewport, then Start and End stand under the Goal, long names wrap and the
  page has no horizontal scroll. _(NFR-006)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Historical Goal
Progress, No Weekly Plan, No Confirmed Plan / No Actual Data. Corrections: README → EPIC-08 (Goal
Progress), Foundations → Tables, Mobile. Strings: `en` + `uk`.

Notes:

- Builds on the week page of US-08-02-web. The values are calculated by the api, also around a
  timezone change (WR-AC-52).
