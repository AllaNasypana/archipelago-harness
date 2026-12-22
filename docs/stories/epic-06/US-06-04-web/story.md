---
id: US-06-04-web
epic: EPIC-06
layer: web
title: Check Planned Attention before Confirm
risk: normal
depends_on: US-06-04-api
brd_refs: [FR-028, FR-051, BR-019, BR-020, BR-022, NFR-005]
epic_refs: [WF-AC-05, WF-AC-06, WF-AC-07, WF-AC-08, WF-AC-09, WF-AC-10, WF-AC-27, WF-AC-28]
version: 2
---

# US-06-04-web — Check Planned Attention before Confirm

**As** a signed-in user **I want** to see at once what is wrong with my allocation **so that** I
confirm only a plan the server accepts.

- **AC-1** Given a Planned field with text that is not a whole number from 1 to 100, then one
  message, "Enter a whole number from 1 to 100.", shows under it while typing; an empty field shows
  no message and counts as a missing value (AC-2); the field accepts and rejects the values of the
  shared vectors of US-06-02-api. _(WF-AC-06; BR-019; ADR-004)_
- **AC-2** Given the values, then the Total is a live status that sums only the valid ones, and one
  line under the table says what blocks or qualifies the plan: no Goal, over 100%, Goals the api
  refused, a missing or invalid value, Needs Review with the unallocated share, or fully allocated.
  _(WF-AC-07, 09, 10; README → EPIC-06 → Validation)_
- **AC-3** Given a blocking state, then Confirm is `aria-disabled` and pressing it, or
  Ctrl/Cmd+Enter, does nothing. _(WF-AC-08)_
- **AC-4** Given the api refuses the plan, then the form keeps its values; Goals no longer eligible
  are marked on their rows and block Confirm until removed, without a toast; a week that is past,
  beyond the planning range or finalized shows an error toast that names the reason. _(WF-AC-05, 27,
  28; BR-020, BR-022; FR-049)_
- **AC-5** Given Enter in a Planned field, then the focus moves to the next field, from the last one
  to the Add a goal Select when it is shown, otherwise to Confirm, and nothing is submitted;
  Ctrl/Cmd+Enter confirms a plan that is not blocked. _(FR-051; Foundations → Forms)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Allocation 100%, Needs
Review, Overallocation, Invalid value. Corrections: README → EPIC-06 → Validation; Foundations →
Forms. Strings: `en` + `uk`.

Notes: feature `focus`; mirrors BR-019 with Zod for feedback only, the api stays authoritative
(root AGENTS.md §5). The refusal codes come from US-06-04-api's specification.
