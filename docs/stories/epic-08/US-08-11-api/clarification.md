---
artifact_type: clarification
story: US-08-11-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T21:07:21Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
---

# US-08-11-api — Clarification

## Questions

### Q1 [acceptance] — What "the same attention as before" compares on the Dashboard

- **Status:** answered
- **Question:** For AC-4, what is "the same attention as before", given that parts of the Dashboard
  are live by decision?
- **Why it matters:** a Goal's `progress`, `allTimeMinutes`, name and state follow the present also
  for a finalized week (D73, AD-AC-54, D-08-02). A comparison of the whole body after a change in
  the current week would fail, although nothing is wrong.
- **Recommended:** two comparisons. (1) The body before and right after Finalize is equal except
  `finalization`, which goes from `not_finalized` to `finalized`; it stays equal after the refused
  requests. (2) After a new Contribution and a progress update in the current week, only
  `allTimeMinutes` and `progress` of that Goal differ.
- **Answer:** "yes, two comparisons as recommended"
- **Decision:** AC-4 is proven by two comparisons of `GET /analytics/dashboard?period=previous`: the
  body before and after Finalize, and after every refused request, is equal except `finalization`
  (`not_finalized` → `finalized`); after a new Contribution and a progress update in the current
  week only `allTimeMinutes` and `progress` of that Goal differ.

### Q2 [scope] — What "other request" covers for the finalized Reflection

- **Status:** answered
- **Question:** For AC-5, what does "other request" cover?
- **Why it matters:** no Reopen, edit or delete route exists, so without a list the AC cannot be
  tested.
- **Recommended:** (1) a save of the answers, with the current `version`, is refused; (2) Finalize
  again, with the first confirmation and with an outdated one, gives the first time; (3) the
  OpenAPI document offers under `/reflections` only the three `GET`, the `PUT` of the answers and
  the `POST` of Finalize, and `DELETE` of the week, of its answers and of `finalize` answers
  `404 route_not_found`, as US-06-12-api AC-5 did for plan versions; (4) after the requests of AC-1
  to AC-3 the review, the answers and the time are equal. Goal and Project operations stay with
  US-08-10-api.
- **Answer:** "yes, the four checks as recommended"
- **Decision:** AC-5 is proven by four checks: a save of the answers with the current `version` is
  refused; Finalize repeated with the first and with an outdated confirmation gives the first
  `finalizedAt`; OpenAPI offers under `/reflections` only the three `GET`, the `PUT` of the answers
  and the `POST` of Finalize, and `DELETE` of the week, of its answers and of `finalize` answers
  `404 route_not_found`; after the requests of AC-1 to AC-3 the review, the answers and the time
  are equal. Goal and Project operations stay with US-08-10-api.

### Q3 [data] — How the week is built and what "nothing changes" compares

- **Status:** answered
- **Question:** How is the week built, and what does "nothing changes" compare?
- **Why it matters:** the story asks for a week finalized through the application; data written by
  SQL would weaken the proof, and a narrow comparison would miss a side effect.
- **Recommended:** Projects and Goals come from fixtures, as in US-06-12-api. The plan and its
  second version, the Contributions, the progress updates, the answers and Finalize go over HTTP,
  with the clock in the week and then in the next one. After each refused request every row of the
  account (`accountRowsOf`, the Workspace `revision` included) equals its snapshot. The accepted
  progress update of AC-2 compares the Events of the finalized week only.
- **Answer:** "yes, setup and comparison as recommended"
- **Decision:** Projects and Goals come from fixtures; the plan and its second version, the
  Contributions, the progress updates, the answers and Finalize go over HTTP, with the clock in the
  week and then in the next one. After each refused request every row of the account
  (`accountRowsOf`, the Workspace `revision` included) equals its snapshot; the accepted progress
  update of AC-2 compares the Events of the finalized week only.

## Decisions

- C1 (Q1): AC-4 compares the Previous Week Dashboard twice: equal except `finalization` across
  Finalize and after every refused request; after a new Contribution and a progress update in the
  current week only `allTimeMinutes` and `progress` of that Goal differ (D73, AD-AC-54).
- C2 (Q2): "other request" of AC-5 is: a refused save of the answers with the current `version`;
  Finalize repeated with the first and with an outdated confirmation; the OpenAPI probe of
  `/reflections` and `404 route_not_found` on `DELETE` of the week, its answers and `finalize`;
  the review, the answers and the time equal after the requests of AC-1 to AC-3.
- C3 (Q3): the week is built over HTTP on fixture Projects and Goals and finalized through the
  endpoint; "nothing changes" is every row of the account equal to its snapshot, except the
  accepted progress update of AC-2, which compares the Events of the finalized week only.

## Assumptions

- A1 (R9 of context.md, shown to the owner and not vetoed): the plan writes of AC-3 are refused
  with `422 week_in_past` (D-06-14); `409 week_finalized` for plans stays proven by the existing
  tests on a seeded week inside the range.

## Out of scope

- Production code, a new endpoint or a new rule; a refusal found missing is `BLOCKED`, not fixed
  here.
- The race tests of US-08-09-api and the existing tests on weeks with `finalized_at` set by SQL:
  neither repeated nor changed.
- Goal and Project operations against the finalized review (US-08-10-api).
- A repeated create with the `requestId` of a stored Contribution: `200`, not a refusal (D-04-24).

## Needs an ADR

- None.

## Spec checklist

- One e2e file over HTTP; setup of C3 with the clock in the week, then in the next one; Finalize
  through the endpoint, never `finalized_at` by SQL.
- AC-1: the operation table of Contribution requests (create, edit inside, delete, move in, move
  out) with `409 week_finalized` and the account snapshot after each.
- AC-2: the Events of the finalized week equal by rows and by read, marked `finalized`; a progress
  update in the current week `200` with an Event not marked finalized.
- AC-3: `POST` and `PUT` of the plan on the week, and `POST` on a finalized week without a plan,
  `422 week_in_past` (A1); the plan and its versions read as before.
- AC-4: the two comparisons of C1 with the exact fields allowed to differ.
- AC-5: the four checks of C2.
- `tests.md`: green on entry, no red run (R1 of context.md).

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given the same week as the Previous Week, when the Dashboard is read before and
  after Finalize and after every refused request, then it differs only in `finalization`
  (`not_finalized` → `finalized`); and when a Contribution and a progress update are added in the
  current week, then only `allTimeMinutes` and `progress` of that Goal differ. _(AD-AC-32, 34, 54;
  D73; D-07-02)_
- AC-5 changed to: Given the finalized Reflection, when its answers are saved, Finalize is repeated
  with the first or an outdated confirmation, or `DELETE` is sent to the week, its answers or
  `finalize`, then the save is refused, Finalize returns the first `finalizedAt`, the `DELETE`s
  answer `404 route_not_found`, and the review, the answers and the time are unchanged, also after
  the requests of AC-1 to AC-3. _(WR-AC-34, 35)_
