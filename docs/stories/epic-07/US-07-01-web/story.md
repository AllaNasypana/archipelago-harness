---
id: US-07-01-web
epic: EPIC-07
layer: web
title: Show the chosen week and its Summary Cards
risk: normal
depends_on: US-07-01-api
brd_refs: [FR-005, FR-034, FR-035, BR-024, BR-025, BR-026, BR-032, NFR-005, NFR-006, NFR-010]
epic_refs:
  [
    AD-AC-01,
    AD-AC-02,
    AD-AC-03,
    AD-AC-04,
    AD-AC-05,
    AD-AC-10,
    AD-AC-14,
    AD-AC-16,
    AD-AC-26,
    AD-AC-30,
    EPIC-01 EV-05,
    EPIC-01 UI-12,
    D-01-02,
    D70,
    D71,
  ]
version: 2
---

# US-07-01-web — Show the chosen week and its Summary Cards

**As** a signed-in user **I want** the Dashboard to open on my current week with its key figures
**so that** I see at once where my attention went.

- **AC-1** Given a signed-in user, when `/dashboard` opens (as it does after sign in), then the
  placeholder is gone and Current Week is shown under the title "Alignment Dashboard" (page and
  browser tab), with a "Current week" badge beside it on the Current Week only, the week's date
  range under the title and two pill links, Current Week and Previous Week; choosing one changes
  `?period=`, and refresh, Back and Forward keep it. An invalid `period` shows Current Week and is
  dropped from the URL. _(AD-AC-01…03; FR-034; D71; D-07-07)_
- **AC-2** Given a confirmed plan and tracked time, then the Summary Cards show Tracked Time as a
  duration ("20 h 30 min" / "20 год 30 хв"; zero "0 min") and Focus and Unplanned Attention of the
  Current Plan with one decimal and the time behind each; a share that is not zero and rounds to
  0.0% reads "<0.1%". The Tracked Time line says "this week" on the Current Week and "that week"
  on the Previous Week. There is no score. _(AD-AC-05, 10, 14, 16; BR-026; D70)_
- **AC-3** Given no confirmed plan, then the Focus and Unplanned cards show "—"; given a plan and
  no Contributions, then they show No Actual Data; never 0%. _(AD-AC-26, 30; BR-025)_
- **AC-4** Given an Unverified account, then the Unverified-email banner of EPIC-01 is still on
  the page, above the page header, and is dismissed as before. _(EV-05, UI-12; FR-005; D-01-02)_
- **AC-5** Given the read is running, then a skeleton line stands for the date range and skeletons
  for the three Summary Cards (later sections add their own, D-07-06); given it fails, then the Load
  error with Try again is shown, with no date range, no value and no "No Actual Data". _(epic §5,
  §11; README → EPIC-07)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Default, Unverified
email, Loading, Load error; the cards of `05-dashboard-empty.html` (No Weekly Plan, Plan + No
Actual Data). Corrections: README → EPIC-07 (pill links, no arrows), Foundations → Page header,
Messages, Mobile. Strings: `en` + `uk`.

Notes: feature `analytics` (its first code). A server gate read (ADR-019), sections below added by
the next stories in the order Summary → Comparison → Focus Goals → Insights (AD-AC-04). The web
sends the period only and takes the week from the answer (ADR-014). Reuses `formatDuration`,
`formatShare`, `UnverifiedBannerGate`, `PillLink`. The return re-read of D-05-18 already covers
the page.
