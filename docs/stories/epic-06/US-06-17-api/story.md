---
id: US-06-17-api
epic: EPIC-06
layer: api
title: Refuse nested arrays among the Goals of a plan write
risk: normal
depends_on: US-06-07-api
brd_refs: [BR-019]
epic_refs: [WF-AC-04, WF-AC-06, D-06-10, D-06-18, D-06-22]
version: 2
---

# US-06-17-api — Refuse nested arrays among the Goals of a plan write

**As** a signed-in user **I want** a plan write whose Goals list holds a malformed item to be
refused as invalid **so that** I get a clear validation error instead of a misleading "Goal not
found" or a server error.

- **AC-1** Given the confirm of a first plan (`POST /focus/plans/{week}`), when an item of `goals`
  is itself an array (`[[{ goalId, plannedAttention }]]` or `[[]]`), then the plan is refused with
  `400 validation_failed` and `fieldErrors` exactly `goals.<i>: ['nested_validation']` for that
  item, whatever the array holds, and nothing is stored.
  _(BR-019; WF-AC-04, 06; D-06-10, D-06-22)_
- **AC-2** Given the save of a later version (`PUT /focus/plans/{week}`), when an item of `goals`
  is itself an array, then the save is refused the same way and the plan is unchanged.
  _(BR-019; D-06-10, D-06-18, D-06-22)_
- **AC-3** Given a request whose `goals` items are not arrays, valid today or refused today for
  another rule, then the answer is unchanged: the existing DTO, integration and e2e tests of the confirm and the save
  pass with their expectations unchanged, and OpenAPI and the generated client do not change.
  _(D-06-22)_

Notes: module `focus`. Found by a code review on 2026-12-16: `WeeklyPlanGoalsRequestDto`
(`apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts:61`), shared by
`ConfirmWeeklyPlanRequestDto` and the save DTO, lets an array item through, so its `goalId` is
`undefined`. Verified only at the DTO: both DTOs run through `createValidationPipe()` accepted
`[[{goal}]]` and `[[]]` and refused `["x"]`. No HTTP request was sent; the `404 goal_not_found`
or `500` a client would get is read from the code, not observed. The code came from US-06-02-api
and US-06-07-api (both DONE; their stories are not changed). The cases are added to the tests of
both DTOs (owner, D-06-22). Settled at
CLARIFICATION: one e2e case per endpoint joins the DTO cases; the cases do not join the shared
`weeklyPlanVectors` (ADR-004); other non-object items (`null`, a number) are already refused and
stay as they are. Risk `normal`: one
module, no migration, no transaction or authorization change. No web story waits on it.
