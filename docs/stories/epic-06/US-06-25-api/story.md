---
id: US-06-25-api
epic: EPIC-06
layer: api
title: Check the plan limits once in the focus domain
risk: normal
depends_on: US-06-17-api
brd_refs: [BR-019]
epic_refs: [WF-AC-04, WF-AC-07, WF-AC-08, D-06-10, D-06-34]
version: 2
---

# US-06-25-api — Check the plan limits once in the focus domain

**As** the owner of the `focus` rules **I want** the plan limits of BR-019 checked by one domain
function that the confirm and the save both call **so that** a plan breaking them is refused
whoever calls the use case, not only a request that passed the DTO.

- **AC-1** Given the Goals of a plan, when the one `focus/domain` function checks them, then 0 or
  6 Goals, or a total Planned Attention of 101 or more, is refused, and 1 to 5 Goals with a total
  up to 100 is accepted (boundaries 1, 5, 100 and 101 included). _(BR-019; WF-AC-04, 07; D-06-34)_
- **AC-2** Given `ConfirmFirstPlan` is called without the request DTO, when its Goals break a
  limit of AC-1, then the confirm is refused by that function and nothing is stored.
  _(BR-019; WF-AC-04, 07, 08; D-06-34)_
- **AC-3** Given `SavePlanChanges` is called without the request DTO, when its Goals break a
  limit of AC-1, then the save is refused by the same function and the plan is unchanged: no new
  version, no new order. _(BR-019; WF-AC-08; D-06-34)_
- **AC-4** Given any request to confirm (`POST /focus/plans/{week}`) or save
  (`PUT /focus/plans/{week}`), then the answer is unchanged: the DTO checks stay the first line,
  status, `code`, `fieldErrors` and texts are the same, the existing DTO, integration and e2e
  tests of both pass with their expectations unchanged, and OpenAPI and the generated client do
  not change. _(D-06-10, D-06-22, D-06-34)_

Notes: module `focus`. Asked by the owner on 2026-12-20 (D-06-34) after `apps/api/AGENTS.md` →
Data access and concurrency gained "An invariant has one home in `domain/`" (commit `cb8c055`).
Today the limits live only in the DTO (`WeeklyPlanGoalsRequestDto`: `ArrayMinSize`,
`ArrayMaxSize`, `MaxPlannedAttentionTotal`); `domain/weekly-plan.ts` holds the constants and
`planTotalsOf`, and neither use case checks them. The domain function reuses those constants,
so the DTO and the domain read one source. The refusal the function raises, and what it maps to
if it ever reaches HTTP, are set at SPECIFICATION: over HTTP the DTO always answers first, so no
answer changes. US-06-02-api and US-06-07-api (DONE) are not edited; this story adds to their
unit tests. Out of scope (clarification Q1): the other BR-019 rules (distinct Goals, each Planned
Attention an integer 1–100) stay with the DTO and the database constraints; the function checks
the count and the total only. Risk `normal`: one module, no migration, no new transaction or
authorization change. No story waits on it.
