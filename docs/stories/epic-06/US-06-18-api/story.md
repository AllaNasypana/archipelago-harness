---
id: US-06-18-api
epic: EPIC-06
layer: api
title: Name the neighbouring weeks in the planning state
risk: normal
depends_on: US-06-01-api
brd_refs: [FR-032, BR-018, BR-020, NFR-002]
epic_refs: [WF-AC-02, WF-AC-27, D-06-06, D-06-08, D-06-24]
version: 2
---

# US-06-18-api — Name the neighbouring weeks in the planning state

**As** a signed-in user **I want** the planning state of a week to name the weeks around it and
the end of the plannable range **so that** Weekly Focus moves between weeks and limits its
calendar without computing a week boundary itself.

- **AC-1** Given a Monday, when I ask for its planning state, then the answer also names the
  Monday of the week before it and the Monday of the week after it, or `null` in place of a
  neighbour that the read itself would refuse (before `0001-01-01`, after `9999-12-20`).
  _(FR-032; epic §7 Navigation; D-06-24)_
- **AC-2** Given a Monday, when I ask for its planning state, then the answer also names the
  Sunday of the last plannable week, and that Sunday moves with the current week as the last
  plannable Monday does. _(WF-AC-02; BR-020 D40; D-06-08, D-06-24)_
- **AC-3** Given the planning-state read of US-06-01-api, then everything it already answers and
  refuses is unchanged (`400 validation_failed` for a non-date or a non-Monday, the week's kind,
  finalized state, current and last plannable Monday), no week is created, and only the caller's
  Workspace is read. _(WF-AC-27; D-06-06; NFR-002)_

Notes: module `focus`, which owns the read and the plannable range (D-06-08); the new dates come
from the `weeks` contract's calendar operations (ADR-014, ADR-017), never from date arithmetic in
`focus`. The owner named the fields `previousWeekStart`, `nextWeekStart` and
`lastPlannableWeekEnd` of `GET /focus/planning-state` (D-06-24); the shape is settled at
SPECIFICATION. OpenAPI and the generated client are regenerated. Found as a contract gap at
US-06-01-web CLARIFICATION (Q1, C1); US-06-19-web consumes it.
