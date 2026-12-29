---
id: US-08-02-web
epic: EPIC-08
layer: web
title: Review the attention of a past week
risk: normal
depends_on: US-08-02-api
brd_refs: [FR-040, FR-041, BR-024, BR-025, BR-026, BR-027, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-02,
    WR-AC-04,
    WR-AC-07,
    WR-AC-08,
    WR-AC-09,
    WR-AC-10,
    WR-AC-17,
    WR-AC-47,
    WR-AC-48,
    WR-AC-51,
    WR-02,
    WR-03,
    Screen 02,
    Screen 03,
    Screen 08,
    Screen 15,
    D60,
  ]
version: 2
---

# US-08-02-web — Review the attention of a past week

**As** a signed-in user **I want** a page of the past week with its time beside my plan **so that**
I see how the week went before I write about it.

- **AC-1** Given `/reflection?week=<Monday>` of a past week, then the title is the week with its
  status badge, a back link to the overview and the subtitle of its status, and the cards show
  Tracked Time, Focus and Unplanned Attention from the server. _(WR-AC-02, 04, 07, 17; Screen 02)_
- **AC-2** Given a plan with more than one version, then the pills choose Current Plan or Original
  Plan and change Planned, Δ, Focus and Unplanned, and Tracked Time stays; the Unplanned Attention
  row has "—" as Δ. _(WR-AC-08, 10; Screen 03)_
- **AC-3** Given the shares, then they read as on the Dashboard: one decimal, "<0.1%" for a share
  that is not zero and rounds to 0.0%, and the rounding info. _(WR-AC-09, 51; BR-026)_
- **AC-4** Given no confirmed plan, then Focus and Unplanned read "—" and the comparison says No
  confirmed plan with no Create action; given a plan and no Contributions, then Actual and Δ say No
  actual data; both can stand together. _(BR-025; Screens 08, 15)_
- **AC-5** Given an invalid `week`, then the parameter is dropped from the URL and the overview is
  shown; while a valid week is read there are skeletons, also for the back link and the title, without
  a status; a failed read, the first or a re-read of a shown week, shows the back link, the title
  "Past week", no status and the error block with Try again. _(WR-AC-47, 48; D60)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Review, Original vs
Actual, No Confirmed Plan / No Actual Data, Plan + No Actual Data, No Weekly Plan, Loading, Load
error. Corrections: README → EPIC-08 (one page without tabs, title), EPIC-07 (pills, Δ colours),
EPIC-06 → Actual percentages. Strings: `en` + `uk`.

Notes:

- Builds on the page of US-08-01-web. The cards and the comparison are those of the Dashboard
  (feature `analytics`): shared by moving them, never copied (web-patterns §8). Moving them is the
  one change outside the feature `reflections`.
