---
id: US-06-04-web
epic: EPIC-06
layer: web
title: Check Planned Attention before Confirm
risk: normal
depends_on: US-06-04-api
brd_refs: [FR-028, FR-051, BR-019, BR-020, BR-022, NFR-005]
epic_refs: [WF-AC-05, WF-AC-06, WF-AC-07, WF-AC-08, WF-AC-09, WF-AC-10, WF-AC-27, WF-AC-28]
version: 1
---

# US-06-04-web — Check Planned Attention before Confirm

**As** a signed-in user **I want** to see at once what is wrong with my allocation **so that** I
confirm only a plan the server accepts.

- **AC-1** Given a Planned field that is empty, not a whole number, 0 or above 100, then one
  message, "Enter a whole number from 1 to 100.", shows under it while typing; the field accepts
  and rejects the values of the shared vectors of US-06-02-api. _(WF-AC-06; BR-019; ADR-004)_
- **AC-2** Given the values, then the Total is a live status and one line under the table says
  what blocks or qualifies the plan: a missing value, over 100%, Needs Review with the unallocated
  share, or fully allocated. _(WF-AC-07, 09, 10; README → EPIC-06 → Validation)_
- **AC-3** Given a blocking state, then Confirm is `aria-disabled` and pressing it saves nothing.
  _(WF-AC-08)_
- **AC-4** Given the api refuses the plan (a Goal no longer eligible, a week no longer plannable or
  finalized), then the form keeps its values and shows the refusal on the Goal's row or above the
  form. _(WF-AC-05, 27, 28; BR-022)_
- **AC-5** Given Enter in a Planned field, then the focus moves to the next field, from the last
  one to Confirm, and nothing is submitted; Ctrl/Cmd+Enter confirms. _(FR-051; Foundations →
  Forms)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Allocation 100%, Needs
Review, Overallocation, Invalid value. Corrections: README → EPIC-06 → Validation; Foundations →
Forms. Strings: `en` + `uk`.

Notes: feature `focus`; mirrors BR-019 with Zod for feedback only, the api stays authoritative
(root AGENTS.md §5). The refusal codes come from US-06-04-api's specification.
