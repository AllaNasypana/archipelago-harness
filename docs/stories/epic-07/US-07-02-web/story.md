---
id: US-07-02-web
epic: EPIC-07
layer: web
title: Compare Planned and Actual Attention on the Dashboard
risk: normal
depends_on: US-07-01-api
brd_refs: [FR-035, BR-019, BR-024, BR-025, BR-026, BR-027, NFR-005, NFR-006]
epic_refs:
  [
    AD-AC-08,
    AD-AC-12,
    AD-AC-14,
    AD-AC-15,
    AD-AC-17,
    AD-AC-19,
    AD-AC-20,
    AD-AC-21,
    AD-AC-22,
    AD-AC-23,
    AD-AC-24,
    AD-AC-30,
    AD-AC-43,
    AD-AC-44,
    AD-AC-48,
    AD-13,
  ]
version: 2
---

# US-07-02-web — Compare Planned and Actual Attention on the Dashboard

**As** a signed-in user **I want** my plan beside my recorded time, for the Current and for the
Original Plan **so that** I see how far my week is from what I chose.

- **AC-1** Given a confirmed plan and tracked time, then the Attention Comparison table has a row
  per Focus Goal of the version, with one state badge as on Weekly Focus (the first of Project
  archived, Archived, Completed), Planned, Actual with its time, and Δ as a signed value in
  percentage points with one decimal ("+15.0 pp", "−10.0 pp", "0.0 pp"), its sign readable without
  the colour. _(AD-AC-14, 15, 17, 22, 23; BR-027; README → EPIC-07, Δ)_
- **AC-2** Given the table, then Unplanned Attention is a row that lists the Goals outside the
  version and has "—" as Δ, the Total carries Needs Review only while the Planned total of the
  chosen version is below 100% (an inactive Goal does not mark it, D-07-08), no row is adjusted to
  reach 100.0%, and an info button explains the rounding on hover, focus and tap. _(AD-AC-12, 44,
  48; BR-019, BR-025, BR-026; D-07-08)_
- **AC-3** Given more than one version, then two pills choose Current Plan (the default) or
  Original Plan; Original changes the rows, Planned, and the Focus and Unplanned cards, and
  Tracked Time stays; changing the period returns to Current. With one version there are no pills.
  _(AD-AC-19…21, 43; epic §11)_
- **AC-4** Given a plan and no Contributions, then Planned is shown and Actual and Δ say No Actual
  Data; given no confirmed plan, then the pills are native disabled buttons and a block with a
  title and a text, without a button or a link, says that the week has no plan: "No weekly plan"
  on the Current Week, with its own text when no time is tracked, and "No confirmed plan" on the
  Previous Week, whose lines say "that week". _(AD-AC-24, 30; decision 24)_
- **AC-5** Given a plan, then Edit Plan opens `/weekly-focus?week=<the week's Monday>`; for a past
  week the link reads View Plan. _(AD-AC-08; AD-13)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Default, Original vs
Actual, Unplanned Attention, Negative and Positive Deviation, Underallocated Plan, Rounding
tooltip; `05-dashboard-empty.html` — Plan + No Actual Data; `09-dashboard-previous.html` for View
Plan. Corrections: README → EPIC-07 (baseline pills, plan link, Δ colours), EPIC-06 → Comparison,
Foundations → Tables, Mobile. Strings: `en` + `uk`.

Notes: feature `analytics`; builds on the page of US-07-01-web. The version choice is page state
and drives the cards too, so later sections read the same choice. The Comparison tab of `focus`
has the same cells (Actual with time, rounding info, Needs Review badge): they are shared by
moving them, never copied (web-patterns §8). The signed percentage-point format is new and is a
named style of `features/i18n` (ADR-020). For Needs Review see D-07-08: the Dashboard marks the
total only.
