---
artifact_type: clarification
story: US-06-11-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T10:24:20Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
---

# US-06-11-api — Clarification

## Questions

### Q1 [scope] — Owning module of the attention calculation

- **Status:** answered
- **Question:** Which module owns the calculation and its contract: (a) a new module `analytics`,
  approved by the owner here and recorded as an EPIC-06 decision; (b) an ADR first, the story
  waits; (c) inside `focus`?
- **Why it matters:** Fixes the folder, the `contracts/`, the dependency direction and the module
  map row; a new module needs an ADR or the owner's approval.
- **Recommended:** (a): the module map and ADR-014 already name `analytics`, its skeleton exists,
  and EPIC-07 and EPIC-08 reuse the contract without depending on planning.
- **Answer:** "New analytics module (Recommended)"
- **Decision:** `analytics` owns the calculation and its contract; no ADR (D-06-23).

### Q3 [response] — Route and response of the read

- **Status:** answered
- **Question:** What does the HTTP read return, and where is it routed?
- **Why it matters:** The contract of US-06-11-web; the route must sit in the owning module, or
  `focus` and the owner form a cycle.
- **Recommended:** One read for both versions, `GET /analytics/weeks/{week}/attention`, with
  integer minutes and unrounded shares (full shape: context.md Q3).
- **Answer:** "Один запит на обидві версії (Recommended)"
- **Decision:** `GET /analytics/weeks/{week}/attention` answers for both versions, with the
  shape in C1.

### Q2 [rules] — Minutes without a confirmed plan

- **Status:** answered
- **Question:** Without a confirmed plan, are tracked minutes and each Goal's minutes still given?
- **Why it matters:** The response of a week with No Confirmed Plan; the tests of AC-1 and AC-3.
- **Recommended:** Yes, the minutes always; Actual shares, Focus and Unplanned only with a
  confirmed version and tracked > 0 (BR-024, BR-025).
- **Answer:** "Хвилини так, частки ні (Recommended)"
- **Decision:** Tracked minutes and each Goal's minutes are always given; Actual, Focus and
  Unplanned only with a confirmed version, and their shares only when tracked > 0.

### Q4 [response] — Order of the outside Goals

- **Status:** answered
- **Question:** In which order are the outside Goals of Unplanned Attention listed?
- **Why it matters:** No source sets it; a stable order keeps the tests deterministic.
- **Recommended:** Minutes descending, then `goalId`.
- **Answer:** "За часом, від більшого (Recommended)"
- **Decision:** Outside Goals by minutes descending, then `goalId`.

### Q5 [nfr] — Weeks per contract call

- **Status:** answered
- **Question:** One week per contract call, or several at once?
- **Why it matters:** The Dashboard compares the current and the previous week (DoD 6).
- **Recommended:** One week per call; no batch until a story needs it.
- **Answer:** "Один тиждень (Recommended)"
- **Decision:** The contract takes one week per call.

## Decisions

- D-06-23 (Q1): the `analytics` module owns the calculation — recorded in the epic's decisions.md.
- C1 (Q3): one read, `GET /analytics/weeks/{week}/attention`, routed in `analytics`: `200` for any
  valid Monday, `400` otherwise, `401`, `Cache-Control: no-store`, no `403`/`404`. Body:
  `weekStart`, `timeZone`, `trackedMinutes`; `goals` (every Goal with minutes > 0: `goalId`, live
  name and state, `minutes`); `original` and `current`, both `null` without a plan, else `version`,
  `focusMinutes`, `unplannedMinutes`, `focus`, `unplanned`, `goals` (the version's Goals in plan
  order with `plannedAttention`, `minutes`, `actual`) and `unplannedGoals` (`minutes`, `actual`).
  Minutes are integers; shares are unrounded `100 · minutes / tracked`, `null` when tracked is 0.
  With one version both are present with the same content.
- C2 (Q2): without a confirmed plan the read gives `trackedMinutes` and the minutes in `goals`, and
  no share at all, Actual included (BR-024, BR-025).
- C3 (Q4): `unplannedGoals` are ordered by minutes descending, then `goalId`.
- C4 (Q5): the application contract takes one week per call; a caller that needs two weeks calls
  it twice in its own transaction.

## Assumptions

- A1 (Q4): the top-level `goals` list uses the same order as C3, so the response has one rule.

## Out of scope

- Display rounding, "<0.1%" and the rounding tooltip (US-06-11-web).
- Deviation in pp (EPIC-07, BR-027), Dashboard summaries and insights.
- A read or contract call for several weeks at once.

## Needs an ADR

- None (Q1: the owner approved the module, D-06-23).

## Spec checklist

- The `analytics` module: its contract, dependency direction, registration and module map row.
- The contracts `contributions` and `focus` must publish for it (neither publishes one yet).
- Endpoint, session rule, `{week}` validation, response DTOs with nullability, OpenAPI and the
  regenerated client.
- The calculation as a pure domain function: exact minutes, shares, membership per version.
- Cases: no plan with and without time; plan with 0 tracked; planned Goal with 0 minutes; one
  version; a Goal in the Original only; Archived and Completed Goals; Sunday/Monday boundary;
  Contribution added, edited, deleted with no new plan version; another Workspace's data.
- One transaction per read, no lock, nothing written.

## Story changes

- AC-2, added at the end: the other Goals are listed by minutes, largest first.
- AC-3 changed to: Given 0 tracked minutes, then no share is given (No Actual Data), never 0%;
  given no confirmed plan, then the tracked minutes and each Goal's minutes are still given, but
  no Actual share, Focus or Unplanned. _(WF-AC-36; BR-024, BR-025)_
- AC-5 changed to: Given the calculation, then it is one application contract of the `analytics`
  module, for one week per call, that the read `GET /analytics/weeks/{week}/attention` uses and
  that EPIC-07 and EPIC-08 reuse; it reads only the caller's Workspace.
- Notes: the open question about the owning module is replaced by D-06-23.
