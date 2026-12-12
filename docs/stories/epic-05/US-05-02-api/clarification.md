---
artifact_type: clarification
story: US-05-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T11:48:51Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
---

# US-05-02-api — Clarification

## Questions

### Q1 [validation] — How the Progress Note is stored (D-05-05)

- **Status:** answered
- **Question:** BR-017 and PRG-AC-05 say only "optional, ≤500". Store as typed, or as the
  Contribution Note (D-04-22, as coded: trimmed at the ends, inner text and line breaks kept, no
  NFC, empty after trim = no Note, 500 UTF-16 units after trim, any `\p{Cc}` except tab/LF/CR
  refused with `control_characters`)? Vectors: a new set or a reuse of `contributionVectors.note`?
- **Why it matters:** the DTO decorators, the stored value, the vector set the web imports
  (US-05-06-web), and the 400 cases of AC-2.
- **Recommended:** the D-04-22 rules including the `\p{Cc}` refusal; a new progress set
  (`progress` numbers + `note`) whose `note` entries equal the Contribution ones, so each rule
  names its own BR.
- **Answer:** "As Contribution (Recommended)"
- **Decision:** Note per D-04-22 as coded, incl. the `\p{Cc}` refusal; new progress vector set
  whose `note` entries equal `contributionVectors.note` (D-05-05).

### Q2 [authz] — Does 404/403 come before the week lock?

- **Status:** answered
- **Question:** `assertOpen` creates the `app.weeks` row. If the week lock runs first, a request
  for a missing or foreign Goal still writes a week row, while AC-5 says "nothing is written".
  Order: Workspace → unlocked Goal load + `assertWorkspaceResource` → `Clock` →
  `weeksOfInstants` → `assertOpen` → `lockOfChild` → conditional Goal write → Event insert?
- **Why it matters:** the use case order, the AC-5 test (no week row for 404/403), the lock order.
- **Recommended:** yes, this order; the unlocked load takes no lock, so ADR-014's lock order holds.
- **Answer:** "Check first (Recommended)"
- **Decision:** 404/403 (unlocked load + `assertWorkspaceResource`) before `Clock`, the week lock
  and any write; a refused request leaves no `app.weeks` row. Lock order stays weeks → Project →
  Goal.

### Q3 [errors] — Unchanged value: status, and order against a stale `version`

- **Status:** answered
- **Question:** `422` or `409` for an unchanged value? When the `version` is stale too, which wins?
- **Why it matters:** the error contract the web maps; the tests of AC-3 vs AC-4.
- **Recommended:** `422`; stale wins (`409 stale_write`).
- **Answer:** "422, stale wins (Recommended)"
- **Decision:** unchanged value → `422` with the code the spec names; a stale `version` is checked
  first and answers `409 stale_write`, so a repeat of a successful save is always `409`.

### Q4 [scope] — The Goal state until US-05-03-api

- **Status:** answered
- **Question:** Does the conditional write guard only `id` + `version`, leaving lifecycle refusals
  and the `week_finalized` mapping to US-05-03-api?
- **Why it matters:** what a Completed or archived Goal gets between the two stories.
- **Recommended:** `id` + `version` only, as D-05-01 splits it.
- **Answer:** "id + version only (Recommended)"
- **Decision:** the conditional write guards `id` + `version` only; lifecycle, archived-Project and
  finalized-week refusals (and mapping `WeekFinalizedError`) are US-05-03-api.

### Q5 [response] — What the success answer carries

- **Status:** answered
- **Question:** `200` with `GoalDetailsResponseDto`, or also the new Event (`201`)?
- **Why it matters:** OpenAPI and the web update.
- **Recommended:** `200` with `GoalDetailsResponseDto`, no Event.
- **Answer:** "200 GoalDetails (Recommended)"
- **Decision:** success is `200` with `GoalDetailsResponseDto`; the Event is not returned.

### Q6 [data] — A CHECK that the Event changes the value

- **Status:** answered
- **Question:** Add `CHECK (new <> previous)` to the Event table?
- **Why it matters:** a defensive guard of epic §2.2 "No Event is created for unchanged values".
- **Recommended:** yes.
- **Answer:** "Yes (Recommended)"
- **Decision:** the Event table has `CHECK (new_progress <> previous_progress)` besides the 0–100
  CHECKs on both values; one int test proves it.

## Decisions

- D-05-05 (Q1): Progress Note = Contribution Note rules (D-04-22 as coded); new progress vector
  set, `note` entries equal to the Contribution ones — recorded in the epic's decisions.md.
- C1 (Q2): 404/403 before the `Clock`, the week lock and any write; no `app.weeks` row on refusal.
- C2 (Q3): unchanged value → `422` (code named in the spec); stale `version` wins with `409`.
- C3 (Q4): conditional write on `id` + `version` only.
- C4 (Q5): `200` + `GoalDetailsResponseDto`, no Event in the answer.
- C5 (Q6): `CHECK (new_progress <> previous_progress)` on the Event table.

## Assumptions

- None.

## Out of scope

- Refusals for a Completed or Archived Goal, an archived Project, a finalized week, their order
  and the archive race (US-05-03-api).
- Reading the Progress History (US-05-04-api, US-05-05-api); the web dialog (US-05-06-web).

## Needs an ADR

- None.

## Spec checklist

- Endpoint (name per epic §10 item 1), auth, `200` + `GoalDetailsResponseDto`; OpenAPI.
- Request DTO: `progress` int 0–100, `note` per D-05-05 (decorators of the Contribution Note),
  `version` int 1..2147483647; `forbidNonWhitelisted`; no timestamp field.
- Use case order (C1): Workspace → unlocked load + `assertWorkspaceResource` → stale check →
  unchanged check (C2) → `Clock` → `weeksOfInstants` → `assertOpen` on the returned week
  (D-05-07) → `lockOfChild` → conditional write on `id` + `version` → Event insert; `null` write →
  `409 stale_write`.
- Errors: `400 validation_failed`, `403 forbidden`, `404 goal_not_found`, `409 stale_write`,
  `422 <unchanged code>`.
- Migration: Progress Event table (uuidv7 id, `workspace_id`, composite FK to `goals(id,
  workspace_id)`, previous/new with 0–100 CHECKs and `new <> previous`, nullable Note,
  `Timestamptz(3)` timestamp, index `(goal_id, timestamp DESC, id DESC)`).
- Shared vectors `packages/shared/src/validation-vectors/<progress set>.ts` (percentage + note,
  BR-016/BR-017), exported from the subpath.
- Tests: unit (domain rules), int (atomic rollback with no orphan Event, CHECKs, no week row on
  404/403), e2e (happy path, 400 vectors, 403/404, 409, 422).

## Story changes

Edits to story.md, applied after confirmation (version 1 → 2):

- AC-1: add "the answer is `200` with the Goal's details (new progress and `version`), not the
  Event".
- AC-2: the Note follows D-05-05 (Contribution Note rules: trimmed, empty = no Note, ≤500 UTF-16
  units after trim, control characters except tab/LF/CR refused).
- AC-3: "refused with `422` and the code the spec names"; add "a stale `version` wins with
  `409 stale_write`"; add the database CHECK `new <> previous`.
- AC-5: "nothing is written, not even the week row: the 404/403 check runs before the week lock".
- Notes: the order starts with the unlocked load and 404/403; the write guards `id` + `version`
  only; D-05-05 decided.
