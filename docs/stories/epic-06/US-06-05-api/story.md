---
id: US-06-05-api
epic: EPIC-06
layer: api
title: Recommend Expected Attention for chosen Goals
risk: normal
depends_on: US-06-03-api
brd_refs: [FR-031, FR-014, BR-023, NFR-002]
epic_refs: [WF-AC-33, WF-AC-35, EPIC-02 PRJ-AC-021, D-02-03, D-06-07, D-06-15]
version: 2
---

# US-06-05-api — Recommend Expected Attention for chosen Goals

**As** a signed-in user **I want** a recommended share for each Goal I chose **so that** I can
weigh my plan against my priorities.

- **AC-1** Given Goals whose (Project, Goal) priorities are (P1, P1), (P2, P3), (P3, P2) in that
  order, then Expected is 50 / 23 / 27. _(FR-031; BR-023 example)_
- **AC-2** Given 1–5 Goals in an order, then Expected uses P1 = 3, P2 = 2, P3 = 1 with 40% for the
  Project and 60% for the Goal, is whole percents that sum to exactly 100 by the largest
  remainder, and a tie goes to the Goal earlier in the order; one Goal gets 100. Every selected
  Goal counts, including one that is Completed, archived or of an archived Project. _(WF-AC-33;
  BR-023; D-06-15)_
- **AC-3** Given a Project or Goal priority changed after a plan was confirmed, then Expected uses
  the current priorities and no stored version changes. _(WF-AC-35; FR-014; PRJ-AC-021; D-02-03)_
- **AC-4** Given 0 Goals, more than 5, a repeated Goal or a malformed ID, then
  `400 validation_failed` with the confirm DTO's `fieldErrors` codes; given an unknown Goal or
  one of another Workspace, then `404 goal_not_found` / `403 forbidden`; no recommendation is
  given. _(NFR-002; ADR-011; D-06-10; D-06-15)_

Notes: module `focus`; priorities read through the `goals` and `projects` contracts. Expected is
the api's (BR-023): the web asks for the current selection and order and never computes it
(D-06-07; apps/web AGENTS → Web code principles). Read: `GET /focus/expected-attention?goalId=…`
(ordered, 1–5) → `{ items: [{ goalId, expectedAttention }] }` in request order (D-06-15).
