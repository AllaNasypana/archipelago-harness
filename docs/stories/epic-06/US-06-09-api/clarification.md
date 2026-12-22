---
artifact_type: clarification
story: US-06-09-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T21:46:53Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
---

# US-06-09-api — Clarification

## Questions

### Q1 [response] — Own read or part of the plan read

- **Status:** answered
- **Question:** Is Carry Forward its own read, and what does it answer? (story Notes)
- **Why it matters:** Endpoint, `operationId`, DTO, OpenAPI e2e and the BFF route of
  US-06-09-web. D-06-13 makes `WeeklyPlanResponseDto` the shape of the plan read and of every plan
  write, so a carry field added to it would appear in confirm/save answers too.
- **Recommended:** Own read `GET /focus/plans/{week}/carry-forward` (`getCarryForward`), `200` with
  `WeeklyPlanResponseDto` of the preceding week (`weekStart` = that Monday, its `timeZone`, `plan` =
  its Current version or `null`). No change to the D-06-13 shape; the api names the source week
  (ADR-014 Web); `weekStart` + `plan.version` are the source-week/version label (epic §4.2, FR-029).
- **Answer:** "Separate read (Recommended)"
- **Decision:** `GET /focus/plans/{week}/carry-forward` (`getCarryForward`) → `200`
  `WeeklyPlanResponseDto` of the immediately preceding week; the DTO is reused unchanged (D-06-19).

### Q2 [rules] — Answer for a planned or unplannable week

- **Status:** answered
- **Question:** What does the read answer when the asked week already has a confirmed plan, or
  cannot be planned (past, or beyond the 4-week range)? (story Notes)
- **Why it matters:** BR-021 and FR-029 scope Carry Forward to an "unplanned current/future week";
  the api owns business rules (AGENTS §3.2). Changes ACs, unit tests and whether `positionOf` +
  `PlanningRange` are read.
- **Recommended:** `plan: null` unless the asked week has no plan and is plannable (current …
  current + 4, D40); no refusal. Keeps BR-021 in the api and the D-06-13 habit of `200` for every
  valid Monday; the web needs no extra error mapping.
- **Answer:** "Nothing to carry (Recommended)"
- **Decision:** `200` with `plan: null` when the asked week already has a confirmed plan or is not
  plannable (past, or beyond current + 4); never `409`/`422` for a valid Monday (D-06-19).

## Decisions

- D-06-19 (Q1, Q2): Carry Forward is `GET /focus/plans/{week}/carry-forward`, the plan DTO of the
  preceding week, `plan: null` unless the asked week is unplanned and plannable — recorded in the
  epic's decisions.md.
- C1 (Q2): With `plan: null` the response still names the preceding Monday in `weekStart` and its
  `timeZone`, so the shape does not depend on why nothing is carried.

## Assumptions

- A1 (Q2): The response does not say why nothing is carried ("no previous plan" vs "not
  applicable"); the web calls the read only for an unplanned, plannable week (context Q2).

## Out of scope

- The client-only Carry Forward Draft, its banner and the disabled Confirm for ineligible Goals
  (US-06-09-web; the refusal itself is US-06-04-api).
- Searching weeks older than the preceding one (BR-021).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /focus/plans/{week}/carry-forward`, `operationId` `getCarryForward`, `SessionGuard`,
  `Cache-Control: no-store`, OpenAPI decorators like the other `focus` reads.
- Path validation reusing `WeeklyPlanParamsDto`: `400 validation_failed` (`calendar_date`,
  `monday`); `401`; no `403`/`404` (ADR-011).
- Response `WeeklyPlanResponseDto` reused unchanged; `weekStart` = preceding Monday via
  `WeekCalendar.weekAfter(week, -1)`; `timeZone` of that week.
- Domain rule: carry only when the asked week has no confirmed plan and is plannable
  (`positionOf` + `PlanningRange`, D40); otherwise `plan: null`. Unit tests for each case and the
  boundaries (current week, current + 4, current + 5, past week).
- Current version only, Goals in source position order, stored allocations, live Goal/Project
  state (assembler); no older-week search.
- Read-only: one `UnitOfWork`, no writes, no `assertOpen` (int test that nothing is stored).
- e2e: OpenAPI operation and generated client regenerated; Workspace isolation.

## Story changes

Edits to story.md, applied after confirmation:

- AC-5 added: Given the asked week already has a confirmed plan, or is past or beyond the current
  week + 4, then the read answers with no plan to carry, not a refusal. _(BR-021, FR-029, BR-020
  D40; D-06-19)_
- Notes replaced: module `focus`; its own read `GET /focus/plans/{week}/carry-forward` answering
  with the plan DTO of the preceding week (D-06-19).
