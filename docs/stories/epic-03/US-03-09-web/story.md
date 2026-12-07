---
id: US-03-09-web
epic: EPIC-03
layer: web
title: Show the real Goals count in the Projects List
risk: normal
depends_on: US-03-09-api
brd_refs: [FR-013, NFR-005, NFR-006, BR-032]
epic_refs: [EPIC-02 PRJ-AC-009, EPIC-02 PRJ-AC-012, EPIC-02 PRJ-AC-015, D-02-01, D-03-04, D-03-31]
version: 2
---

# US-03-09-web — Show the real Goals count in the Projects List

**As** a signed-in user **I want** the Projects List to show how many Goals each Project has
**so that** I see where my outcomes are.

- **AC-1** Given the Projects List, then the Goals column shows each Project's real count,
  archived Goals included, in every filter. _(EPIC-02 PRJ-AC-012, D-02-01)_
- **AC-2** Given a viewport below `sm`, then the line under the Name is a plural message — `en` "1
  goal", "3 goals"; `uk` "1 ціль", "3 цілі", "5 цілей" — instead of "Goals: {count}". _(BR-032,
  ADR-020 Plurals; design README → EPIC-03 "Projects")_
- **AC-3** Given the Projects List has Projects and the Goals counts cannot be read, then the list
  shows its Error state with Try again rather than wrong counts; with no Projects it shows its
  Empty state. _(EPIC-02 PRJ-AC-015, C1)_
- **AC-4** Given the table, then its order, filters, semantics (US-00-15-web) and 320 px layout
  stay as they are. _(NFR-005, NFR-006)_

UI: `docs/design/mockups/epic-03-goals/17-projects-list.html` — states Active, All. Strings:
`en` + `uk` (plural categories: `en` one/other, `uk` one/few/many/other).

Notes: feature `projects`; joins the Goals counts with the delivered Projects read on the server
(D-03-04). First plural message: adds `formatPlural(locale, messages, count)` (D-03-31) to `features/i18n` and the parity check of
plural categories (ADR-020).
