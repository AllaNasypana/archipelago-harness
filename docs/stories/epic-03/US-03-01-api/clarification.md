---
artifact_type: clarification
story: US-03-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-02T21:24:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
---

# US-03-01-api — Clarification

## Questions

### Q1 [validation] — Goal Description rule (D-03-06, OPEN)

- **Status:** answered
- **Question:** BR-008 says only "Description ≤1,000". Does the Goal Description follow the
  Project rules D-02-07 (trim ends only; empty, blank, `null` and absent → `NULL`; ≤1,000 UTF-16
  units after trim) and D-02-12 (`\p{Cc}` except tab, LF, CR → `control_characters`)?
- **Why it matters:** The DTO transform and validators, the vector set (reuse
  `descriptionVectors` or a new set), US-03-06-api and the two web stories.
- **Recommended:** Yes, the same rules and the shared `descriptionVectors` set: Goals and
  Projects behave alike, and the existing vectors already prove both sides.
- **Answer:** "Same as Project (Recommended)"
- **Decision:** The Goal Description follows D-02-07 and D-02-12 and reuses
  `descriptionVectors`; D-03-06 is DECIDED.

### Q2 [concurrency] — Archive Project racing Create Goal

- **Status:** answered
- **Question:** Under READ COMMITTED the Goal insert's foreign key and Archive Project's update
  do not conflict, so a create that read the Project as Active can commit a Goal under a Project
  archived a moment earlier (against BR-009, epic §2.4, GOAL-AC-40). Close the race with (a) the
  `projects` contract method reading the Project row `FOR SHARE` inside the Goal's Unit of Work,
  or (b) accept and document the window?
- **Why it matters:** The contract's signature and adapter query, and an integration test that
  proves the order.
- **Recommended:** (a): NFR-003 asks for integrity under concurrency; the lock is one clause and
  costs nothing at this scale.
- **Answer:** "Lock the Project row (Recommended)"
- **Decision:** The `projects` contract method reads the Project row `FOR SHARE` inside the
  Goal's Unit of Work; an integration test proves the order (D-03-14).

### Q3 [errors] — Order of the refusals

- **Status:** answered
- **Question:** Is the order `400 validation_failed` (all field errors, `projectId` included) →
  `404 project_not_found` / `403 forbidden` → `409 project_archived` (no `fieldErrors`) →
  `409 goal_name_taken` (the insert)? A taken name under an archived Project is then
  `project_archived`, and no insert is tried.
- **Why it matters:** The e2e expectations and the use-case flow; the web maps
  `project_archived` to a form-level error and `goal_name_taken` to the Name field.
- **Recommended:** This order: the parent's refusals come before any write (ADR-011 load, then
  check), and the unique index decides only a write that may happen.
- **Answer:** "This order (Recommended)"
- **Decision:** Refusals in this order: `400 validation_failed` → `404 project_not_found` /
  `403 forbidden` → `409 project_archived` (no `fieldErrors`) → `409 goal_name_taken`; no insert
  is tried under an archived Project.

### Q4 [response] — The Goal response shape

- **Status:** answered
- **Question:** Is the Goal in every response `{ id, projectId, name (stored), description:
string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`, with `name_key`
  never returned and no Project name or state?
- **Why it matters:** OpenAPI, the generated client and every web story of the epic.
- **Recommended:** This shape: `archived` as a boolean keeps status and archive apart (§2.1),
  and `projectId` lets Create navigate and the Details read compose the parent.
- **Answer:** "This shape (Recommended)"
- **Decision:** The Goal response shape is the proposed one, for every Goal endpoint of the epic
  (D-03-15).

### Q5 [data] — Columns for later states created now

- **Status:** answered
- **Question:** Create the Goal table now with every column of §2.1: `status` (default active),
  `archived_at timestamptz NULL`, `progress smallint NOT NULL DEFAULT 0 CHECK (0–100)`,
  `deadline date NULL`, `version`, `created_at`, `updated_at`?
- **Why it matters:** Later stories (edit, archive, complete) then add no migration to this
  table.
- **Recommended:** Yes: the story returns status, archive state and progress, so the columns
  exist from the start; exact types are settled at SPECIFICATION.
- **Answer:** "All columns now (Recommended)"
- **Decision:** The `goals` table is created with every §2.1 column (`status`, `archived_at`,
  `progress`, `deadline`, `version`, `created_at`, `updated_at`); exact types at SPECIFICATION.

### Q6 [validation] — Deadline format and bounds

- **Status:** answered
- **Question:** Absent or `null` → no deadline; otherwise a `YYYY-MM-DD` string that is a real
  Gregorian date, year `0001`–`9999`, anything else `400 validation_failed` on `deadline`? Does
  the Deadline get a shared vector set (ADR-004), since the web mirrors it (GOAL-AC-11)?
- **Why it matters:** The DTO validator, a possible `deadlineVectors` set the web imports, and
  which inputs reach PostgreSQL `date`.
- **Recommended:** This rule and a small `deadlineVectors` set (accept: past, far future, leap
  day `2028-02-29`; reject: `2027-02-29`, `2026-02-30`, `""`, wrong formats, `0000-01-01`).
- **Answer:** "Rule + shared vectors (Recommended)"
- **Decision:** The Deadline rule is the proposed one, with a shared `deadlineVectors` set this
  story writes (D-03-16).

### Q7 [response] — Endpoint

- **Status:** answered
- **Question:** `POST /api/v1/goals` with `projectId` in the body, or
  `POST /api/v1/projects/:projectId/goals`?
- **Why it matters:** The controller, the OpenAPI path and the BFF route; `fieldErrors.projectId`
  on a non-UUID exists only with the body form (story AC-4).
- **Recommended:** `POST /api/v1/goals` with `projectId` in the body: the Goal is a top-level
  resource, the Create form chooses the Project as a field, and the `goals` module owns the route.
- **Answer:** "POST /api/v1/goals (Recommended)"
- **Decision:** The endpoint is `POST /api/v1/goals` with `projectId` in the body.

## Decisions

- D-03-06 (Q1): the Goal Description follows the Project Description rules (D-02-07,
  D-02-12) and reuses `descriptionVectors` — recorded in the epic's decisions.md.
- D-03-14 (Q2): the parent Project is read `FOR SHARE` in the Goal's Unit of Work, so Archive
  Project and Create Goal cannot interleave — recorded in the epic's decisions.md.
- C1 (Q3): refusals are checked in the order validation → Project not found / forbidden →
  Project archived → name taken.
- D-03-15 (Q4): the Goal response shape, with `status` and `archived` as separate fields —
  recorded in the epic's decisions.md.
- C2 (Q5): the `goals` table has every §2.1 column from the start.
- D-03-16 (Q6): the Deadline format and the shared `deadlineVectors` set — recorded in the
  epic's decisions.md.
- C3 (Q7): `POST /api/v1/goals`, `projectId` in the body.

## Assumptions

- None.

## Out of scope

- Reading, listing, editing, archiving, completing a Goal and its progress (later stories).
- Lifecycle history rows (D-03-05: starts with US-03-07-api).
- Any change to existing tables, including a composite foreign key to `projects` (context R7).
- Whether later Goal mutations lock the Project row (D-03-14: asked at their CLARIFICATION).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `POST /api/v1/goals`, `SessionGuard`, `201` without `Location`; OpenAPI with the
  `ApiError` codes it returns; regenerated `packages/api-client`.
- Request DTO: `projectId` (UUID), `name` (ADR-015, D-02-08, 2–100), `description` (D-03-06),
  `priority` (D-02-06, required), `deadline` (D-03-16); unknown fields refused (context R5).
- Response: the Goal shape of D-03-15.
- Errors in the order of C1: `400`, `404 project_not_found`, `403 forbidden`,
  `409 project_archived`, `409 goal_name_taken` with `fieldErrors.name`; `401` without a session.
- The `projects` contract method: signature, `FOR SHARE` read in the caller's Unit of Work
  (D-03-14), what it returns; Workspace check through `workspaces/contracts`.
- Prisma model and migration of `goals`: all §2.1 columns (C2), `workspace_id`, `name_key`,
  unique `(project_id, name_key)`, checks on `priority` and `progress`; no existing table changes.
- Where the shared pieces live that `goals` cannot import from `projects` (Priority, its column
  mapping, the Description validator and trim): `common/` or a copy.
- Vectors: `storedNameVectors` and `descriptionVectors` reused; new `deadlineVectors`.
- Tests: concurrent creates of one name give one Goal; Archive Project racing Create Goal;
  cross-Workspace `projectId` → `403`, nothing created; e2e for every status and code.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given the request, then the Name is normalized and checked like a Project
  name (2–100 after normalization, no control characters), the Description follows the Project
  Description rule (trimmed, blank stored as none, at most 1,000 characters, D-03-06), the
  Priority is required (`P1`, `P2`, `P3`, no default) and the Deadline is absent, `null` or a
  real `YYYY-MM-DD` calendar date, past, today or future (D-03-16); anything else is
  `400 validation_failed` with `fieldErrors`. _(GOAL-AC-02, GOAL-AC-04…06, GOAL-AC-11; ADR-015,
  D-02-06, D-02-08)_
- AC-4 changed to: Given a `projectId` that is not a UUID the answer is `400 validation_failed`;
  of an unknown Project `404 project_not_found`; of another Workspace's Project `403 forbidden`;
  of an Archived Project `409 project_archived`, checked in that order and before the name;
  a Project archived while the Goal is being created never ends up with that Goal unless the
  Goal was committed first (D-03-14); nothing is created on a refusal. _(GOAL-AC-40, GOAL-AC-44,
  BR-009, NFR-003, ADR-011)_
- AC-1: after "`201` with the Goal" add "(shape D-03-15)"; the endpoint is `POST /api/v1/goals`.
- `epic_refs` gains D-03-06, D-03-14, D-03-15, D-03-16.
- Notes, Vectors line changed to: the Name reuses `storedNameVectors`, the Description reuses
  `descriptionVectors` (D-03-06), and this story writes `deadlineVectors` (D-03-16).
