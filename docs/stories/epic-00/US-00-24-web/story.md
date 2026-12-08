---
id: US-00-24-web
epic: EPIC-00
layer: web
title: Move the focus to the first filter after Clear filters
risk: normal
depends_on: null
brd_refs: [NFR-005, FR-017]
epic_refs: [D-04-01, D-03-48, GOAL-AC-17]
version: 1
---

# US-00-24-web — Move the focus to the first filter after Clear filters

**As** a keyboard or screen-reader user **I want** the focus to land on the first filter after I
clear the filters **so that** I do not lose my place when Clear filters disappears.

- **AC-1** Given the Goals List with a filter in the URL, when I activate Clear filters with the
  keyboard or the pointer, then the filters are removed as today and the focus moves to the first
  filter control of the bar (the Status select). _(D-03-48, NFR-005, GOAL-AC-17)_
- **AC-2** Given the focus is on that control after clearing, then Tab continues through the
  filter bar in its visual order and nothing else on the page moves or is announced twice.
  _(NFR-005)_
- **AC-3** Given Back after clearing, then the earlier filters return as today and the focus is
  not forced anywhere by this rule. _(GOAL-AC-17)_

UI: no new state; `docs/design/mockups/epic-03-goals/01-goals-list.html` (Filtered → Default).
Corrections: none. Strings: none expected.

Notes: Goals List filter bar (`features/goals`); the rule is for every list with Clear filters
(D-03-48), so the mechanism should be reusable by the Contributions filters (US-04-09-web).
Runbook GL-6 changes its expectation in US-04-15-ops (web stories do not write `docs/runbooks/`).
Promote at HUMAN_ACCEPTANCE: the rule to web pattern 04 (filters) and design README → Foundations
→ Filters (stories never write `docs/design/`).
