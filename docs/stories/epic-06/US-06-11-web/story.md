---
id: US-06-11-web
epic: EPIC-06
layer: web
title: Compare the plan with Actual Attention
risk: normal
depends_on: US-06-11-api
brd_refs: [FR-033, BR-024, BR-025, BR-026, NFR-005, NFR-006]
epic_refs: [WF-AC-36, WF-AC-37, WF-AC-38, WF-AC-40]
version: 2
---

# US-06-11-web — Compare the plan with Actual Attention

**As** a signed-in user **I want** the Comparison tab to set my plan beside my recorded time
**so that** I see where my attention went, inside and outside my focus.

- **AC-1** Given a confirmed plan and Contributions, then the Comparison tab shows one table for
  the compared version — Current by default, Original by a pill, the pills being toggle buttons
  (`aria-pressed`) in a group named "Plan version to compare" — with each Focus Goal's Planned and
  Actual, Unplanned Attention always as a row that lists the outside Goals with their share and
  time, and a Total whose Planned is the sum of the version's stored Planned percents and whose
  Actual is 100.0%. _(WF-AC-38, 40; FR-033; README → EPIC-06 → Comparison)_
- **AC-2** Given Actual, then each share is shown with one decimal from exact minutes, no row is
  adjusted to reach 100.0%, a share that is not zero and rounds to 0.0% reads "<0.1%", Planned
  stays a whole percent, and an info button beside the Total opens the shared Tooltip with the
  rounding explanation on hover, keyboard focus and tap. _(WF-AC-37; BR-026; epic §12; README → Actual percentages)_
- **AC-3** Given no Contributions in the week (current or future), then No Actual Data is shown,
  never 0%; a planned Goal shows 0.0% only when time was tracked. _(WF-AC-36; BR-025)_
- **AC-4** Given no confirmed plan, then the tab shows an empty block, never "100% Unplanned".
  _(BR-025; README → Tabs)_
- **AC-5** Given a width below `sm`, then Planned is a line under the Goal and the page has no
  horizontal scroll at 320 px. _(NFR-006; README → Comparison)_

UI: `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — states Current vs
Actual, Original vs Actual, Unplanned Attention (+ none), No Actual Data (current, future),
Comparison and History without a plan, Past week (not finalized: Comparison). Corrections: README
→ EPIC-06 → Comparison, Actual percentages; Foundations → Tables, Mobile. Strings: `en` + `uk`.

Notes: feature `focus`. The one-decimal percentage is a named style of `features/i18n`
(ADR-020), added here if missing. Pill choice is page state (README → Comparison).
