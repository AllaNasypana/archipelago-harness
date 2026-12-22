---
artifact_type: clarification
story: US-06-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T15:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
---

# US-06-02-api — Clarification

## Questions

### Q1 [concurrency] — How the first confirm detects an existing plan (blocking)

- **Status:** answered
- **Question:** (a) The body carries `version: 0` (ADR-012 One name: `0` when none exists) and an
  existing plan is stale; or (b) the create takes no `version`; the unique
  `(workspace_id, week_start)` decides and its violation, or an existing plan found first, is
  `409 stale_write`.
- **Why it matters:** ADR-012 Write says integer ≥ 1, One name says `0` for no plan; the choice
  fixes the request DTO that US-06-07-api extends and the web mirrors.
- **Recommended:** (a): one request shape for confirm and save; `version` `@IsInt @Min(0)` here
  (`0` only); the unique index still decides a race (R9) → `409 stale_write`.
- **Answer:** "Body sends version: 0 (Recommended)"
- **Decision:** The confirm body carries `version`, accepting only `0`; an existing plan or a lost
  unique-index race is `409 stale_write` (D-06-09).

### Q3 [validation] — Duplicate Goal and total above 100: 400 or 422 (blocking)

- **Status:** answered
- **Question:** Are a duplicate Goal and a total above 100 `400 validation_failed` with
  `fieldErrors`, or `422`?
- **Why it matters:** ADR-008 keeps `422` for a business rule refusing a valid request; AC-2 says
  "naming what is wrong"; the web mirrors these rules through the vectors.
- **Recommended:** `400 validation_failed` from the DTO: `goals` `array_min_size` /
  `array_max_size` / `array_unique` (by `goalId`) / a custom total code;
  `goals.<i>.plannedAttention` `is_int`, `min`, `max`; `goals.<i>.goalId` `is_uuid`. Exact codes
  set by the spec.
- **Answer:** "400 validation_failed (Recommended)"
- **Decision:** All BR-019 shape rules, including a repeated Goal and a total above 100, are
  `400 validation_failed` with `fieldErrors` (D-06-10).

### Q2 [scope] — Range and lifecycle refusals here or in US-06-04-api

- **Status:** answered
- **Question:** Does this story already call `PlanningRange` and refuse outside it, or only take the
  `assertOpen` lock and let US-06-04-api add every refusal and its code?
- **Why it matters:** Between the two stories a past-week plan could be stored and
  `WeekFinalizedError` or a Goal error would be an unmapped `500`; D-06-08 says every plan write
  checks the range in `focus`.
- **Recommended:** Keep the D-06-01 split: lock and contract here, no lifecycle refusal;
  US-06-04-api adds range, finalized and eligibility refusals. The epic merges only as a whole.
- **Answer:** "Keep split; 04 adds all (Recommended)"
- **Decision:** This story takes the week lock and resolves the Goals (404/403) with no range,
  finalized or eligibility refusal; US-06-04-api adds all of them and their codes (D-06-01).

### Q4 [authz] — Several unknown or foreign Goals: which answer wins

- **Status:** answered
- **Question:** With several unknown or foreign Goals in one request, which answer wins?
- **Why it matters:** ADR-011 defines `404`/`403` for one reference; a list needs a deterministic
  order.
- **Recommended:** Resolve in request order before any lock; the first unknown →
  `404 goal_not_found`, the first foreign → `403 forbidden`, whichever comes first.
- **Answer:** "First in request order (Recommended)"
- **Decision:** Goals are resolved in request order before any lock; the first unknown or foreign
  one decides: `404 goal_not_found` or `403 forbidden`.

### Q5 [concurrency] — Lock order of N Projects and Goals

- **Status:** answered
- **Question:** In what order are N Projects and Goals locked?
- **Why it matters:** A plan and an Archive over the same Goals must not deadlock (ADR-014, pattern
  08).
- **Recommended:** After the week lock, distinct Projects in ascending ID, then Goals in ascending
  ID, all `FOR SHARE`.
- **Answer:** "Week, Projects, Goals by ID (Recommended)"
- **Decision:** `WeekLock.assertOpen` first, then distinct Projects ascending by ID, then Goals
  ascending by ID, all `FOR SHARE`, then the `focus` rows.

### Q6 [response] — What the confirm returns

- **Status:** answered
- **Question:** What does the confirm return?
- **Why it matters:** US-06-03-api owns the plan read; the web needs the new `version` (ADR-012
  Read).
- **Recommended:** `201` with the plan as US-06-03-api will read it: `weekStart`, `version` (1),
  `originalVersion` 1, `confirmedAt`, Goals in plan order (`goalId`, `plannedAttention`),
  `totalPlannedAttention`, `unallocated`, `needsReview`; US-06-03-api reuses the DTO.
- **Answer:** "201 with the full plan (Recommended)"
- **Decision:** `201` with the full plan DTO that US-06-03-api reuses (D-06-12).

### Q7 [data] — Where the plan's order lives

- **Status:** answered
- **Question:** Where does the plan's order live (D41), given it is not part of a version?
- **Why it matters:** US-06-07-api saves an order alone; History lists every snapshot in the
  current order, including Goals a later version dropped.
- **Recommended:** A plan-level row per Goal ever in the plan with `position`, separate from the
  version rows `(version_id, goal_id, planned_attention)`; a dropped Goal keeps its position after
  the current members. US-06-10-api settles how History shows it.
- **Answer:** "Plan-level position rows (Recommended)"
- **Decision:** Plan-level position rows per Goal, apart from the version rows (D-06-11).

## Decisions

- D-06-09 (Q1): The confirm body carries `version`, only `0` accepted; an existing plan or a lost
  unique-index race is `409 stale_write`.
- D-06-10 (Q3): Every BR-019 shape rule, including a repeated Goal and a total above 100, is
  `400 validation_failed` with `fieldErrors`.
- C1 (Q2): No range, finalized-week or eligibility refusal here; US-06-04-api adds them all.
- C2 (Q4): Goals resolve in request order before any lock; the first unknown or foreign one gives
  `404 goal_not_found` or `403 forbidden`.
- C3 (Q5): Lock order: week (`assertOpen`), distinct Projects by ascending ID, Goals by ascending
  ID, all `FOR SHARE`, then the `focus` rows.
- D-06-12 (Q6): `201` with the full plan DTO that US-06-03-api reuses.
- D-06-11 (Q7): The order lives in plan-level position rows, apart from the version rows.

## Assumptions

- A1 (Q2): Until US-06-04-api lands, a `WeekFinalizedError` or an ineligible Goal is not mapped by
  this story; the epic merges into `dev` only as a whole, so the gap never ships.

## Out of scope

- Refusals for a past, finalized or out-of-range week, and for a Goal not Active in an Active
  Project (US-06-04-api).
- Reading the plan (US-06-03-api); saving a later version or an order alone (US-06-07-api);
  History (US-06-10-api).
- Any draft storage (WF-AC-16).

## Needs an ADR

- None.

## Spec checklist

- Endpoint (route under `focus`, method), `SessionGuard`, Workspace from the session (ADR-011);
  the week as a Monday validated by `IsCalendarDate` + `IsMonday`.
- Request DTO: `version` (integer, only `0`), `goals` (1–5, unique by `goalId`, ordered), each
  `goalId` (uuid) and `plannedAttention` (integer 1–100), total ≤ 100; `fieldErrors` codes for
  each rule (D-06-10).
- Shared vector set in `packages/shared/src/validation-vectors/` with the BR-019 rule IDs
  (ADR-004); transport cases tested beside the DTO.
- Response DTO (D-06-12): fields, `needsReview` = total < 100, `unallocated` = 100 − total.
- Errors: `400 validation_failed`, `401`, `404 goal_not_found` / `403 forbidden` in request order,
  `409 stale_write` (existing plan, `version` ≠ current, unique-index race `P2010`).
- One transaction and lock order (C3); the new `goals` contract method for N Goals (context R4).
- Prisma schema and migration: plan (`workspace_id`, `week_start`, `version`, unique
  `(workspace_id, week_start)`), version (number, `confirmed_at` from `Clock`), version Goal rows,
  plan position rows (D-06-11); composite FKs, revision triggers (context R7, R8).
- Tests: unit for the rules, int for the transaction, the race and the cross-Workspace `403`
  (ADR-011 Tests), e2e for the HTTP flow.

## Story changes

Applied after confirmation (story.md v1 → v2):

- AC-1: add "with `version` 0" to the request, and "then `201` returns the plan with `version` 1,
  `confirmedAt`, the Goals in order, the total, the unallocated share and Needs Review (D-06-12)".
- AC-2: "refused naming what is wrong" → "refused with `400 validation_failed` and `fieldErrors`
  naming each rule broken (D-06-10)".
- AC-4: "refused as a stale write" → "refused with `409 stale_write` (D-06-09), also when two
  first confirms race".
- AC-5: add "with several such Goals, the first in request order decides (C2)".
- Notes: lock order per C3; the order is kept in plan-level position rows (D-06-11).
