---
id: US-08-14-api
epic: EPIC-08
layer: api
title: Review the progress of the Current Plan and the active Goals
risk: high
depends_on: US-08-10-api
brd_refs: [FR-041, BR-029, BR-030]
epic_refs: [WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-53, EPIC-08 §5.2, D77, D-08-02, D-08-18, D-08-22]
version: 2
---

# US-08-14-api — Review the progress of the Current Plan and the active Goals

**As** a signed-in user **I want** the progress of the week for the Goals I planned last and those I
worked on **so that** a Goal I dropped from the plan and did not touch no longer stands in my review.

- **AC-1** Given a confirmed plan, then the progress review gives the Goals of the Current Plan and
  every other Goal with a Contribution or a Progress Event in the week, each once, also when now
  Completed or archived. _(WR-AC-15, 41; BR-030)_
- **AC-2** Given a Goal that is only in the Original Plan, then it is in the progress review when it
  has a Contribution or a Progress Event in the week and is not when it has neither; the attention of
  the Original Plan still names it with its figures. _(WR-AC-15; epic §5.2; D77)_
- **AC-3** Given no confirmed plan, then the Goals are those with a Contribution or a Progress Event
  in the week, as before; Start, End and Change of a Goal are calculated as before.
  _(WR-AC-16; BR-030)_
- **AC-4** Given a week finalized with a Goal that is only in the Original Plan and had no activity,
  and with a Goal outside the plan that had only a Progress Event, when either is later renamed or
  archived, then the review of the week reads in full and exactly as it was confirmed, the attention
  of both plan versions included. _(WR-AC-53; BR-029; D-08-02, D-08-18)_

Notes:

- Module `reflections`. `risk: high` as US-08-03-api: it joins `reflections`, `goals`, `focus` and
  `contributions`, and it changes what the finalization transaction keeps. No new endpoint and no new
  field: the list `progress` of `GET /reflections/weeks/{week}` gets another set of Goals (D-08-11).
- AC-4 guards a dependency of the delivered code: the names and states kept at finalization are those
  of the Goals with time and of the Goals of `progress` (`week-confirmation.ts`). A Goal only in the
  Original Plan without time is kept today only because `progress` has it; without kept values the
  finalized week answers `500` (D-08-18).
- A week with a plan finalized before this story has no kept values of a Goal outside the plan with
  only a Progress Event. Such weeks exist in local data only, the case D-08-18 describes.
- Order of `progress` (clarification C1): the Goals of the Current Plan in plan order; then the other
  Goals with time, most minutes first, ties by Goal ID; then those with only a Progress Event, by Goal
  ID. Without a plan the order is as delivered (US-08-03-api).
