---
artifact_type: clarification
story: US-04-06-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-09T20:05:53Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
---

# US-04-06-api — Clarification

## Questions

### Q1 [acceptance] — Proving AC-3 before Edit and Delete exist

- **Status:** answered
- **Question:** AC-3 says the next total reflects a Contribution that was created, edited or
  deleted, but Edit (US-04-07-api) and Delete (US-04-08-api) are not delivered. How is AC-3
  proven here?
- **Why it matters:** decides the test rows for AC-3 and whether this story waits for two later
  stories.
- **Recommended:** create through `POST /contributions`, then change and delete the row directly
  in an integration/e2e test and read the total again; this proves computed-on-read (context R6).
  US-04-07-api and US-04-08-api each assert the total after their own mutation (CON-AC-30).
- **Answer:** "Change rows in the test (Recommended)"
- **Decision:** AC-3 is proven here by creating through `POST /contributions`, then updating and
  deleting the row directly in the test and reading the total again. The story does not wait for
  US-04-07-api and US-04-08-api; each of them asserts the total after its own mutation.

### Q2 [validation] — The Contribution to leave out

- **Status:** answered
- **Question:** The "one Contribution to leave out" of AC-2 (D-04-13): name, format and what an
  unknown, foreign or out-of-range ID does; does it require `from = to`?
- **Why it matters:** defines the query DTO, its `400` cases and the authorization rows of the
  tests (ADR-011 has two answers: lists never `403`, a resource by ID is `404`/`403`).
- **Recommended:** an optional `excludeId` (UUID, `@IsUUID`, malformed → `400 validation_failed`
  with `fieldErrors.excludeId`, as D-04-25). A plain AND filter ("and not this ID"): an unknown
  or foreign ID, or one outside the range, excludes nothing and is never `403`/`404` (ADR-011
  lists and searches). No `from = to` requirement.
- **Answer:** "Optional excludeId, plain filter (Recommended)"
- **Decision:** The parameter is an optional UUID `excludeId`; malformed is
  `400 validation_failed` with `fieldErrors.excludeId`. It is a plain AND filter: an unknown ID,
  another Workspace's ID or one outside the range excludes nothing and is never `403`/`404`. It
  is accepted with any range.

### Q3 [response] — Own endpoint or part of the list, and the shape

- **Status:** answered
- **Question:** Its own endpoint or part of the list response, and the response shape?
- **Why it matters:** ADR-013 lets a list envelope add only `totalCount`; a minutes total inside
  `Page<T>` would go beyond it and be recomputed on every Load More page.
- **Recommended:** its own read, `GET /contributions/total`, same filters plus `excludeId`, no
  `limit`/`cursor`; `200` `{ from: string | null, to: string | null, totalMinutes: integer,
count: integer }` where `from`/`to` are the applied range. Not a list endpoint under ADR-013,
  like `GET /goals/counts` (pattern 10).
- **Answer:** "Own endpoint (Recommended)"
- **Decision:** The total is its own read, `GET /contributions/total`, with the list's filters
  plus `excludeId` and no `limit`/`cursor`. It answers `200`
  `{ from, to, totalMinutes, count }`; `from`/`to` are the range applied (`null` for an open
  bound, the current week's Monday and Sunday when no date was given).

### Q4 [scope] — The range Goal Details sends

- **Status:** answered
- **Question:** Goal Details shows the total of every Contribution of the Goal, but with no date
  the total is the current week. Which range does Goal Details send?
- **Why it matters:** if the section needs "all dates", the api needs a mode with no range; that
  is a new rule no source has.
- **Recommended:** `goalId` with `to=<today>` and no `from`, the same range as its link
  (D-04-04), so the section and the list it links to agree; no "all dates" mode in the api.
- **Answer:** "goalId + to=<today> (Recommended)"
- **Decision:** Goal Details asks for the total with `goalId` and `to=<today>`, no `from`
  (D-04-26). The api has no "all dates" mode.

## Decisions

- C1 (Q1): AC-3 is proven by create through the endpoint, then a direct update and delete of the
  row in the test, each followed by a read of the total.
- C2 (Q2): optional UUID `excludeId`, a plain AND filter, valid with any range; malformed is
  `400 validation_failed` (`fieldErrors.excludeId`); never `403`/`404`.
- C3 (Q3): `GET /contributions/total` → `200 { from, to, totalMinutes, count }`; not a list
  endpoint under ADR-013; no `limit`/`cursor`.
- D-04-26 (Q4): Goal Details totals with `goalId` and `to=<today>`, no `from`; no "all dates"
  mode — recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- An "all dates" mode of the total (Q4).
- Asserting the total after the real Edit and Delete endpoints: US-04-07-api and US-04-08-api
  (Q1).
- A stored aggregate: the total is computed on read (context R6).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /contributions/total`, `SessionGuard`, operationId, its place in the controller
  before any future `/:id` route.
- Query DTO: `from`, `to` (calendar dates, `date_range_order`), `projectId`, `goalId`,
  `excludeId` (UUIDs); `limit`/`cursor` and unknown keys refused; `dateRangeVectors` reused.
- Response DTO: `from`, `to` (applied range, nullable), `totalMinutes`, `count` (integers); the
  empty result is 0 and 0.
- Range resolution: current week from the `weeks` contract when no date is given; `to` alone,
  `from` alone, both; shared with `ListContributions` without duplicating it.
- Filters: `projectId`/`goalId` plain AND (D-04-06); `excludeId` plain AND; Workspace scoping
  (ADR-011), no `403`/`404`.
- Repository: one sum/count query on the list's terms; `SUM` `bigint`/`NULL` → `number`/0.
- Errors: `400 validation_failed` with `fieldErrors` per field; `401` without a session.
- Tests: AC-3 by create, then direct update and delete (C1); another Workspace's rows; the day
  total with and without `excludeId`; the current week with a `FakeClock`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2, its second half changed to: "given also `excludeId`, the ID of one Contribution to leave
  out, that Contribution is not counted, so Edit counts the entry with its new values and not its
  stored ones; an unknown ID, another Workspace's ID or one outside the range leaves nothing
  out."
- Notes, last sentence changed to: "Its own read, `GET /contributions/total`, answering the
  applied range, the total minutes and the count (clarification C3). AC-3 is proven with rows
  changed and deleted directly in the test, since Edit and Delete come later (C1)."
