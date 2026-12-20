---
id: US-06-10-web
epic: EPIC-06
layer: web
title: Show the Version History of a week
risk: normal
depends_on: US-06-10-api
brd_refs: [FR-030, BR-020, NFR-005, NFR-006]
epic_refs: [WF-AC-13, WF-AC-18, WF-AC-19]
version: 2
---

# US-06-10-web — Show the Version History of a week

**As** a signed-in user **I want** the History tab to list every version of the week's plan
**so that** I can look at any of them as it was confirmed.

- **AC-1** Given a week with a plan, then the History tab lists every version newest first, not
  paged, with its number, the Original and Current labels and its confirmation time in the week's
  timezone. _(WF-AC-18; FR-030; README → EPIC-06 → History; ADR-020)_
- **AC-2** Given View on a version, then its read-only snapshot opens under it (a disclosure) with
  its stored allocations and its Goals in the current order of the plan, the names read live.
  _(WF-AC-13, 19; BR-020 D41)_
- **AC-3** Given a week without a confirmed plan, when the History tab opens, then it shows an
  empty block: for a current or future week, also one beyond the planning range, the text that
  versions appear after a plan is confirmed, with a Go to Plan link; for a past or finalized week
  "No confirmed plan" with no link. _(README → Tabs, Past weeks; clarification C2)_

UI: `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — states Version
History, Read-only snapshot (v1, v2), Comparison and History without a plan. Corrections: README →
EPIC-06 → History, Tabs; Foundations → Tables. Strings: `en` + `uk`.

Out of scope: highlighted Needs Review rows and the reason line in History (US-06-20-web); a
no-plan block shared with Comparison (US-06-11-web).

Notes: feature `focus`.
