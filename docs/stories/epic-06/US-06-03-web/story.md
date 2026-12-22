---
id: US-06-03-web
epic: EPIC-06
layer: web
title: Show the plan of a week
risk: normal
depends_on: US-06-03-api
brd_refs: [FR-028, FR-032, BR-019, BR-020, BR-022, NFR-005]
epic_refs:
  [
    WF-AC-03,
    WF-AC-09,
    WF-AC-10,
    WF-AC-14,
    WF-AC-27,
    WF-AC-29,
    EPIC-03 GOAL-AC-31,
    EPIC-03 GOAL-AC-32,
    EPIC-02 PRJ-AC-027,
    D-02-03,
    D-03-05,
  ]
version: 2
---

# US-06-03-web — Show the plan of a week

**As** a signed-in user **I want** the Plan tab to show the confirmed plan of the week **so
that** I see my focus, its version and what needs attention.

- **AC-1** Given a confirmed plan, then the Plan tab shows its Goals as read-only rows in the
  plan's order with their Planned Attention and the total, the version badge (Original · Current
  v1, or Current vN) beside the "Weekly Plan" heading, not inside it, and the confirmation time in
  the week's timezone, and no Expected column.
  _(WF-AC-14; README → EPIC-06 → Confirmed view; ADR-020)_
- **AC-2** Given a total below 100, then Needs Review stands beside the version badge and the
  unallocated share is shown. _(WF-AC-09, 10; BR-019)_
- **AC-3** Given a Focus Goal that is now Completed, archived, or of an archived Project, then its
  row shows that state with a warning and its allocation is unchanged. _(GOAL-AC-31, 32;
  PRJ-AC-027; BR-022; D-02-03; D-03-05)_
- **AC-4** Given a current or plannable future week without a plan, then the Empty state offers
  Create Weekly Plan, an enabled button without an action in this story (its action comes with
  US-06-02-web); given a past week without a plan, then "No
  confirmed plan" is shown and nothing can be created. _(WF-AC-27, 29; README → Past weeks)_
- **AC-5** Given a current or future week with a plan, then Edit Plan is an enabled `outline`
  button in the heading row, without an action in this story (its action comes with
  US-06-07-web); a past week has none. _(WF-AC-27; README →
  Confirmed view)_

UI: `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — states Original Plan
Confirmed, Needs Review after confirmation, Goal later completed, Future week confirmed;
`01-plan-draft.html` — Empty; `11-history-comparison.html` — Past week (not finalized: Plan;
finalized; no confirmed plan). Corrections: README → EPIC-06 → Confirmed view, Past weeks;
Foundations → Tables, Badges. Strings: `en` + `uk`.

Notes: feature `focus`. Read in the page's server gate (ADR-019 → Server gate); the page re-read
on return (D-05-18) applies.
