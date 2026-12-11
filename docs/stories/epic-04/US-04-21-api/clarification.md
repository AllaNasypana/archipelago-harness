---
artifact_type: clarification
story: US-04-21-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T19:38:33Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
---

# US-04-21-api — Clarification

## Questions

### Q1 [errors] — Update: refusal order and what "unchanged" compares with

- **Status:** answered
- **Question:** On Update, where does the Deadline refusal sit in the D-03-25 order, and what does
  "unchanged" compare with when the request's `version` is stale?
- **Why it matters:** A client may send `version` 1 with the past Deadline it read while the stored
  row is now version 2 with another Deadline. Comparing with the row read in the transaction would
  call the request a "change" and refuse it for the Deadline, when the honest answer is
  `stale_write`. The order also decides which code wins over `goal_name_taken` (the unique index
  fires only at the write).
- **Recommended:** `409 project_archived` → `409 goal_archived` → `409 stale_write` (stored
  `version` ≠ request's) → Deadline refusal → write (`goal_name_taken` at the write). The Deadline
  is compared only with a stored row at the request's `version`; the conditional write still
  guards a concurrent change.
- **Answer:** "Stale first (Recommended)"
- **Decision:** C1 — Update order: `409 project_archived` → `409 goal_archived` → `409 stale_write`
  → Deadline refusal → write (`goal_name_taken`); "unchanged" = equal to the stored Deadline of
  the Goal at the request's `version`.

### Q2 [errors] — Create: refusal order

- **Status:** answered
- **Question:** On Create, where does the Deadline refusal sit relative to `404 project_not_found`,
  `403 forbidden` and `409 project_archived`?
- **Why it matters:** Decides which code a request with several faults gets; tests pin it.
- **Recommended:** After them (the Project is resolved and locked first, as today) and before the
  insert, where `goal_name_taken` is decided.
- **Answer:** "After project checks (Recommended)"
- **Decision:** C2 — Create order: `404 project_not_found` / `403 forbidden` → `409
  project_archived` → Deadline refusal → insert (`goal_name_taken`).

## Decisions

- C1 (Q1): Update refusal order `project_archived` → `goal_archived` → `stale_write` → Deadline
  refusal → write (`goal_name_taken`); a stale `version` answers `stale_write` whatever the
  Deadline; "unchanged" compares with the stored Deadline at the request's `version`.
- C2 (Q2): Create refusal order `project_not_found` / `forbidden` → `project_archived` → Deadline
  refusal → insert (`goal_name_taken`).

## Assumptions

- None beyond the repository answers R1–R11 of `context.md` (not vetoed).

## Out of scope

- A Zod mirror or a new vector set (D-04-18); the web form (US-04-21-web).
- Changing the Overdue rule (FR-021) or the Deadline format rule (D-03-16).

## Needs an ADR

- None.

## Spec checklist

- Create Goal and Update Goal: the Deadline rule as a use-case rule (pure domain function beside
  `isOverdue`), today from `WeekCalendar.today(workspaceId, tx)` inside the Unit of Work.
- "Changed" on Update: request Deadline ≠ stored Deadline at the request's `version`; `null` and
  absent (→ `null`, delivered contract) always accepted; stored `null` → past is a change.
- Refusal: status (`400` with `fieldErrors.deadline` or `422`) and a stable code, chosen per
  ADR-008; domain error class in `goals/domain/errors.ts`; controller mapping; OpenAPI for both
  operations; regenerated client (`openapi:generate`, drift e2e).
- Refusal orders C1 and C2; nothing saved and `version` unchanged on refusal.
- Boundary test around a non-UTC day change (`FakeClock` + fake timezone history), day before
  refused and today accepted, on Create and Update.
- Superseded tests and wording: the two past dates in `goals-create.e2e-spec.ts` and the
  `deadlineVectors` comment and accept note (values unchanged); unit specs gain a `WeekCalendar`
  fake.
- Workspace without a timezone entry stays `500` (D-04-17).

## Story changes

- AC-1 append: "The refusal comes after `404 project_not_found` / `403 forbidden` and `409
  project_archived` and before the insert (C2)."
- AC-2 append: "The order is `409 project_archived` → `409 goal_archived` → `409 stale_write` →
  this refusal → the write; 'different from the stored one' compares with the Goal at the
  request's `version` (C1)."
- Notes: replace "whether an absent `deadline` on Update means unchanged follows the delivered
  Update contract" with "an absent `deadline` on Update is `null` (the delivered contract), so it
  clears and is accepted".
