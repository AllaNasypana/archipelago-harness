---
artifact_type: clarification
story: US-06-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T19:12:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
---

# US-06-04-api — Clarification

## Questions

### Q1 [rules] — Order of the refusals

- **Status:** answered
- **Question:** In which order are the new refusals checked against each other and against the
  existing ones (`400` → `401` → `404`/`403` → … → `409 stale_write`)?
- **Why it matters:** A Finalized Week is always a past week (Glossary), so if the range check
  runs first, a real finalized week answers the range code and `week_finalized` is reachable only
  on a seeded current/future week (D-06-02). It also decides what wins when the week already has a
  plan and a Goal is ineligible (pattern 01: a blocking state wins over a stale version).
- **Recommended:** `404`/`403` (unlocked `refOf`) → range (past or beyond D40, from `Clock`) →
  `assertOpen` → `409 week_finalized` → `lockForPlan` → per Goal in request order: Project
  archived → Goal archived → Completed → insert, `null` → `409 stale_write`. AC-4 is tested on a
  seeded finalized week inside the range, plus a race test; a finalized past week answers the
  range code; a refused week writes no week row.
- **Answer:** "Range first (Recommended)"
- **Decision:** C1, D-06-14: `404`/`403` → range → `409 week_finalized` → per-Goal eligibility →
  `409 stale_write`; a refused week writes no week row.

### Q2 [errors] — Statuses and codes

- **Status:** answered
- **Question:** (a) Past week and beyond-range week: one code or two? (b) Ineligible Goal: `409`
  with the existing `project_archived` / `goal_archived` / `goal_completed`, or one `422` code as
  the story Notes suggest (ADR-008 "`422` for a business rule")?
- **Why it matters:** The web maps each code to a message; the codes become the contract
  US-06-07-api reuses.
- **Recommended:** (a) two `422` codes, `week_in_past` and `week_beyond_planning_range`. (b) The
  existing `409` codes with `fieldErrors` `goals.<i>.goalId` naming the Goal — one vocabulary
  across modules.
- **Answer:** Q2a: "Two 422 codes (Recommended)"; Q2b: "Existing 409 codes (Recommended)"
- **Decision:** D-06-14: `422 week_in_past`, `422 week_beyond_planning_range`;
  `409 project_archived` / `goal_archived` / `goal_completed` with `fieldErrors`
  `goals.<i>.goalId`.

### Q3 [errors] — Several ineligible Goals

- **Status:** answered
- **Question:** When more than one Goal is ineligible, does the refusal name all of them or only
  the first in request order?
- **Why it matters:** The response shape and the tests; the web may highlight every bad row.
- **Recommended:** All of them, each under `goals.<i>.goalId` with its own code; status and
  top-level `code` follow the first in request order.
- **Answer:** "Name all (Recommended)"
- **Decision:** D-06-14: every ineligible Goal under `goals.<i>.goalId` with its own code; status
  and top-level `code` from the first in request order.

### Q4 [concurrency] — Race tests in scope

- **Status:** answered
- **Question:** Do AC-1 and AC-4 need integration race tests, or are lock-order unit tests enough?
- **Why it matters:** AC-4 says "cannot slip between the check and the write"; NFR-003 says
  "finalized history cannot be modified by a race".
- **Recommended:** One `*.race.int-spec.ts` per side (finalize vs confirm; archive Goal vs
  confirm), on the existing race-test precedents.
- **Answer:** "Race int-specs (Recommended)"
- **Decision:** D-06-14: one race integration test for finalize vs confirm, one for a Goal
  archive/completion vs confirm.

## Decisions

- C1 (Q1): The range check runs before `assertOpen`, so a refused week takes no lock and writes no
  week row; a really finalized (past) week answers `422 week_in_past`.
- D-06-14 (Q1–Q4): order and codes of the plan-write refusals, the all-Goals `fieldErrors`, the
  two race tests — recorded in the epic's decisions.md.

## Assumptions

- None beyond the repository answers R1–R11 of `context.md`, which the owner did not veto.

## Out of scope

- The retained-Goal exemption of BR-022 and the refusals on a new version (US-06-07-api).
- Finalizing a week (EPIC-08); finalized weeks are seeded (D-06-02).
- Web messages for the new codes (web stories).

## Needs an ADR

- None.

## Spec checklist

- `POST /focus/plans/{week}`: the full refusal order of D-06-14, with the existing `400`, `401`,
  `404`/`403`, `409 stale_write` kept.
- `422 week_in_past`, `422 week_beyond_planning_range` (range from `Clock` via `positionOf` →
  `PlanningRange` → `isPlannable`, no second D40 rule).
- `409 week_finalized` mapped from `WeekFinalizedError` (today `500`).
- `409 project_archived` / `goal_archived` / `goal_completed` decided on the rows `lockForPlan`
  locks; `fieldErrors` `goals.<i>.goalId` for every ineligible Goal; top-level code from the
  first; per-Goal order Project archived → Goal archived → Completed.
- Carried Goals at a first confirm are newly selected (no exemption).
- Nothing stored on any refusal (no plan rows, no week row).
- OpenAPI descriptions of the new responses; the changed meaning of the `goal-references.spec.ts`
  "does not refuse" test.
- Tests: e2e per code, unit for order, two race integration tests (finalize vs confirm; Goal
  archive/completion vs confirm).

## Story changes

- Notes: replace "Refusal codes and their order are settled at SPECIFICATION (ADR-008: `422` for a
  business rule)." with "Refusal order and codes: D-06-14 (`422 week_in_past`,
  `422 week_beyond_planning_range`, `409 week_finalized`, `409 project_archived` /
  `goal_archived` / `goal_completed` naming every ineligible Goal)."
- AC-2 add: "with `422 week_in_past`; a finalized past week answers the same".
- AC-3 add: "with `422 week_beyond_planning_range`".
- AC-4 add: "with `409 week_finalized`".
- AC-1 add: "with `409` `project_archived` / `goal_archived` / `goal_completed`, every ineligible
  Goal named in `fieldErrors`".
