---
id: US-03-12-api
epic: EPIC-03
layer: api
title: Report a Goal as Overdue
risk: normal
depends_on: null
brd_refs: [FR-021]
epic_refs: [GOAL-AC-38, D-03-03, D-03-34]
version: 2
---

# US-03-12-api — Report a Goal as Overdue

**As** a signed-in user **I want** a Goal past its Deadline to be marked Overdue **so that** I
notice it without the Goal changing on its own.

- **AC-1** Given my Active, non-archived Goal whose Deadline is before today in my Workspace's
  timezone, when I read it by ID, then the response has `overdue: true`, also when its Project is
  archived. _(FR-021, D13, D-03-34)_
- **AC-2** Given a Goal whose Deadline is today, in the future or absent, or a Completed or an
  archived Goal, when I read it by ID, then the response has `overdue: false`. _(FR-021, D13)_
- **AC-3** Given an Overdue Goal, then its status, archive flag and `version` never change because
  of it. _(GOAL-AC-38)_
- **AC-4** Given a fake `Clock` just before and just after midnight in a non-UTC timezone, then the
  answer follows "today" of the `weeks` contract. _(ADR-014, ADR-006)_

Notes: module `goals`, reading "today" through the `weeks` contract of US-03-11-api (module map:
`goals` depends on `weeks`). Only the Goal by ID read gains `overdue: boolean`; the list items
and the single-Goal mutation responses do not carry it (D-03-34; design README → EPIC-03
"Overdue": Goal Details only). The parent Project's archive state does not affect Overdue: the
Goal's own state decides (D13, confirmed at CLARIFICATION).
