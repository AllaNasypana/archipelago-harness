---
artifact_type: specification
story: US-05-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-14T16:03:31Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-14T16:03:02Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-05-14-api — Keep the Contributions of a Completed Goal read-only

## Summary

Edit (`PATCH /api/v1/contributions/:id`) and Delete (`DELETE /api/v1/contributions/:id`) refuse a
Contribution whose Goal is currently Completed with `409 goal_completed`, in the D-04-20 slot of
their refusal orders (D-05-16, D-05-26), under the existing `goals` lock. The Contributions list
row's Goal gains a required `completed: boolean` (D-05-27), so the web can show such rows
read-only. Create is unchanged.

## Acceptance criteria

- **AC-1** Given a Contribution of the caller's Workspace whose Goal is Completed, not archived,
  under an Active Project, in an unfinalized week, when the caller sends a valid `PATCH` with the
  current `version` (any change, a Note-only one included; R2), then the answer is
  `409 goal_completed` with no `fieldErrors`, the stored row (date, duration, note, `version`) is
  unchanged, and `GET /api/v1/workspace/revision` answers the same value before and after.
  _(D-05-16; BR-010; CON-AC-40)_
- **AC-2** Given the same Contribution, when the caller sends `DELETE`, then the answer is
  `409 goal_completed`, the row still exists unchanged, and the Workspace revision is the same
  before and after. _(D-05-16; FR-025 as amended by C1)_
- **AC-3** Given a Contribution whose Goal is Completed, when another refusal also applies, then
  exactly one is answered, per Design → Errors (D-05-26, D-04-30, D-04-31):
  - Edit: `date_in_future` > `week_finalized` (source or destination) > `project_archived` >
    `goal_archived` > `goal_completed` > `goal_not_active_on_date` > `stale_write`.
  - Delete: `week_finalized` > `project_archived` > `goal_archived` > `goal_completed`; an ID
    already deleted is `404 contribution_not_found` (R6).
  - Both: an unknown ID is `404 contribution_not_found`, another Workspace's `403 forbidden`,
    before any lifecycle check (never `goal_completed`; NFR-002).
  - Race: while a Complete Goal is uncommitted, the `lockForExisting` check waits on the Goal row
    lock and, once Complete commits, rejects with `GoalCompletedError` — no write against a Goal
    Completed first. _(BR-014, BR-015; CON-AC-40, CON-AC-41; NFR-003; D-05-26)_
- **AC-4** Given a Goal that was Completed and then Reopened (Active, not archived), when the
  caller edits or deletes its Contribution, then the Edit answers `200` and the Delete `204` as
  before this story, on a date the Goal was Active; a date it was Completed all day still answers
  `422 goal_not_active_on_date` (D-04-30, BR-014). Create on a Completed Goal still answers `409 goal_completed`, and a repeated
  Create with a stored `requestId` still answers `200` before any refusal (D-04-24, R4).
  _(BR-010; CON-AC-15)_
- **AC-5** Given `GET /api/v1/contributions`, then every item's `goal` is exactly
  `{ id, name, archived, completed }`, `completed` being `true` when the Goal's current status is
  Completed (whatever its archive state) and `false` otherwise; `project` and `weekFinalized` are
  unchanged. OpenAPI marks `ContributionGoalDto.completed` a required boolean, and the regenerated
  `packages/api-client` carries it. _(CON-AC-33; D-05-16, D-05-21 item 2, D-05-27)_

## Out of scope

- Web display of the Completed state and the refusal message: US-05-17/18/19-web (D-05-25).
  `apps/web/src/lib/api/list-contributions.ts` maps list fields explicitly, so the new required
  field does not break web typecheck.
- Create Contribution behavior: unchanged (CON-AC-15, D-04-24); only asserted in AC-4.
- Shared validation vectors: a lifecycle refusal is not a validation rule (ADR-004, R8).
- The C1 amendment of the superseded texts — BRD BR-014 (cont., D24), §8.6 D24, FR-024, FR-025;
  EPIC-04 §3 Edit/Delete, CON-AC-26, Q-04-2, §13 item 6, revision log; epic-04 D-04-20 "(creating
  only, BR-014 D24)" and D-04-31 "a Completed Goal does not block"; the module map `goals` line
  "Completed (new only)": applied at this story's HUMAN_ACCEPTANCE from REVIEW's Promote list,
  never by IMPLEMENTATION (no stage writes `docs/product/` or `docs/epics/`).
- BR-011, BR-015, CON-AC-18, CON-AC-26, CON-AC-27, EPIC-04 §3 Edit/Delete: already enforced by the
  gate and `lock`; this story only keeps their precedence over Completed (AC-3).
- EPIC-04 §6 "Edit/Delete actions only when eligible": web stories; AC-5 gives them the field.
- EPIC-05 §2.1 rule 9: unchanged; its e2e keeps its intent with a new setup (Tests made wrong).
- ADR-012, ADR-016 §1/§5, D-04-23: unchanged; `stale_write` stays last, `404` on a gone row stays.
- A Reopen committed before Edit/Delete: follows from the same lock read; AC-4 covers it
  sequentially.

## Design — api

### Endpoints

All under `SessionGuard` (unchanged):

- `PATCH /api/v1/contributions/:id` → `200 ContributionResponseDto`: refuses a Completed Goal;
  `409` docs list `goal_completed`.
- `DELETE /api/v1/contributions/:id` → `204`: same.
- `GET /api/v1/contributions` → `200 ContributionPageResponseDto`: `goal.completed` added.

### Request DTO

No change.

### Response DTO

- `ContributionGoalDto.completed: boolean` — `@ApiProperty()` (required), declared after
  `archived`; `true` iff the Goal's current status is `completed`.
- `ContributionProjectDto`, `ContributionListItemDto`, `ContributionPageResponseDto.from`:
  unchanged (`goal` passes through from `ContributionListItem`).

### Errors

ADR-008 format. `toApiError` in `contributions/presentation/contributions.controller.ts` already
maps `GoalCompletedError` → `409 goal_completed` for every endpoint; no mapping change.

- PATCH: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` →
  `422 date_in_future` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
  **`409 goal_completed`** → `422 goal_not_active_on_date` → `409 stale_write` (row gone on the
  re-read → `404 contribution_not_found`).
- DELETE: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` →
  `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
  **`409 goal_completed`** → conditional delete (gone → `404`, moved → `409 stale_write`).
- OpenAPI: the `@ApiConflictResponse` descriptions of `update` and `remove` add `goal_completed`
  (BR-014 as amended by D-05-16). `test/openapi.e2e-spec.ts` checks codes as substrings of the
  serialized `409` response.

### Authorization

Unchanged (R9, NFR-002, ADR-011, pattern 08): the Contribution is loaded by ID and passed to
`assertWorkspaceResource` before any lock; the Goal is resolved through `GoalReferences` in the
same transaction; Workspace from the principal. `summariesOf` stays Workspace-scoped.

### Domain rules

- **`goals` owns** "a Completed Goal refuses new and existing Contributions alike" (D-05-16,
  CON-AC-15): `GoalReferences.lock` loses its `refuseCompleted` parameter and always refuses
  Completed — after Project archived and Goal archived, before the date check (the existing order
  is already D-05-26). `lockForNew` and `lockForExisting` stay (date `string` vs
  `string | null`). JSDoc of `lockForExisting` becomes: an existing Contribution refuses a
  Completed, archived or archived-Project Goal (D-04-20, D-05-16); `date` is null for Delete.
- **`contributions`**: no new code path; `ContributionGate.run` unchanged. JSDoc of
  `DeleteContribution` ("the Goal's state never blocks beyond archiving (D-04-31)") and of
  `UpdateContribution.execute` updated to name D-05-16 / D-05-26.
- Race (NFR-003, CON-AC-41): unchanged lock order — `lockOfChild`, then the Goal `FOR SHARE`;
  Complete and Reopen update the Goal row, so a committed Complete is seen, an uncommitted one is
  waited for (R3).
- A refusal writes nothing: the gate throws before the write, the Unit of Work rolls back, the
  US-05-13-api revision triggers fire on nothing (R7).
- Module dependencies unchanged (`contributions` → `goals` contracts); no workflow, nothing in
  `common/`.

### Persistence

No schema change, no migration.

- `GoalRepository.summariesOf` (port) returns `{ id, name, archived, completed, projectId }[]`.
- `PrismaGoalRepository.summariesOf` adds `status = 'completed' AS completed` to its existing
  single `SELECT` on `app.goals` (same query, no lock, Workspace-scoped).
- `GoalSummary` (`goals/contracts`) becomes `{ id, name, archived, completed, project }`;
  `GoalReferences.summariesOf` copies the field; `ContributionListItem.goal` type adds it.

### Side effects

None. A successful Edit/Delete bumps the Workspace revision through the existing triggers.

### Shared vectors

None (R8, ADR-004).

### Contract regeneration

`pnpm --filter @archipelago/api openapi:generate` (pattern 07) writes
`packages/api-client/openapi.json` and its `src/generated`; never hand-edited.

### Tests made wrong by D-05-16

Each is listed in `tests.md` as changed by D-05-16 / D-05-26; none silently edited or deleted.

- `test/contributions-update.e2e-spec.ts` → "is not blocked by a Completed Goal":
  `409 goal_completed`, row unchanged (AC-1).
- `test/contributions-delete.e2e-spec.ts` → "is not blocked by a Completed Goal":
  `409 goal_completed`, row stays (AC-2).
- `test/contributions-lifecycle.e2e-spec.ts` → "edit then delete on a Completed Goal leave it
  equal (scenario 4, BR-014 D24)": Complete → edit and delete refused → Reopen → edit `200`,
  delete `204` (AC-1, AC-2, AC-4).
- `test/goals-progress-independence.e2e-spec.ts` → "edit then delete on a Completed Goal at 100%
  (AC-1)": keeps its §2.1 rule 9 intent on an Active Goal at 100% (BR-010: 100% never completes);
  progress and Events unchanged.
- `contributions/application/delete-contribution.int-spec.ts` → "deletes the row of a Completed
  Goal (AC-1, BR-014 D24)": rejects with `GoalCompletedError`, row stays.
- `goals/application/goal-references.spec.ts`, block `GoalReferences.lockForExisting`:
  - "accepts a Completed, non-archived Goal (AC-4)" → rejects with `GoalCompletedError`, history
    never read (Completed before the date check).
  - "revalidates the date from the history: a Completed Goal is refused for a day it was
    Completed all day…", "accepts a Completed Goal for a date on which it was still Active…",
    "skips the history for a date before creation, even for a Completed Goal…" → keep the
    date-check intent with a Goal Completed then Reopened (Active now, a Completed span in its
    history), since `lockForExisting` now meets a Completed span only that way.
- `goals/application/goal-references.int-spec.ts`, `describe('lockForExisting')`:
  - "accepts a Completed, non-archived Goal on a date it was Active…" → `GoalCompletedError`.
  - "refuses a Completed Goal on a date it was Completed all day…", "accepts a date before
    creation of a Completed Goal…", "runs no date check for date null: a Completed Goal with no
    Active day in its history is accepted…" → same intent with a Goal Completed then Reopened
    (the date-null case: such a Goal is accepted with no date check).
- `goals/application/goal-references.race.int-spec.ts` → "(b) Complete Goal first: an existing
  Contribution is still accepted (Completed is allowed)…": inverted — it waited on the lock and,
  after the holder commits Complete, rejects with `GoalCompletedError` (AC-3).

Added (AC-3): the `it.each` "refuses %s with its own reason (AC-4)" of `lockForExisting` in
`goal-references.spec.ts` gains the case "Project archived and Goal Completed: the Project reason
wins" — `{ projectArchived: true, goal: { status: 'completed' } }` → `GoalProjectArchivedError`,
no history read (as its `lockForNew` twin). Its existing cases stay unchanged.

Unchanged: `contribution-gate.spec.ts` (propagation only), the `refOf` cases.

### Tests touched by AC-5 (add `completed`, nothing else changes)

- `test/openapi.e2e-spec.ts` → "describes GET /api/v1/contributions as listContributions…":
  required of `ContributionGoalDto` = `archived, completed, id, name` (boolean);
  `ContributionProjectDto` stays `archived, id, name`.
- `test/openapi.e2e-spec.ts` → "describes PATCH /api/v1/contributions/{id} as
  updateContribution…" and "describes DELETE /api/v1/contributions/{id} as
  deleteContribution…": `goal_completed` joins the `409` codes.
- `test/contributions-list.e2e-spec.ts` → "carries date, duration, note, version, Goal and Project
  and weekFinalized, nothing else": `goal` exactly
  `{ id, name, archived: false, completed: false }`.
- `test/contributions-list.e2e-spec.ts` → "lists the Contributions of a Completed Goal, an
  archived Goal and an archived Project, with the archived flags": the Completed row
  `completed: true`, the others `false`.
- `contributions/application/list-contributions.spec.ts` → "answers items in row order with their
  Goal, Project, version and weekFinalized (AC-2)" and any exact `goal` object in that file.
- `goals/infrastructure/prisma-goal-repository.references.int-spec.ts` → "summariesOf answers
  name, archived flag and projectId of each Goal, and nothing from app.projects (AC-2)": rows carry
  `completed`; a Completed Goal `true`, an Active one `false`.
- `goals/application/goal-references.spec.ts` block `GoalReferences.summariesOf`, and
  `test/support/goal-references-fakes.ts` `goalRows` type: carry `completed`.

### Test levels per AC (pattern 03)

- AC-1: unit (`lockForExisting` rejects Completed); e2e PATCH (`409`, row and revision unchanged,
  a Note-only edit).
- AC-2: int (`DeleteContribution`, row stays); e2e DELETE (`409`, row and revision unchanged).
- AC-3: unit `lockForExisting` `it.each` (Project archived over Completed — the added case;
  archived Goal over Completed — "an archived Completed Goal"); unit "accepts a Completed,
  non-archived Goal (AC-4)" as rewritten (Completed refused with no history read, so before the
  date check); e2e Edit:
  `week_finalized`, `goal_archived` over `goal_completed`, `goal_completed` over
  `goal_not_active_on_date` and over `stale_write`; e2e Delete: `week_finalized` over
  `goal_completed`, `404` for a deleted ID; int race (b).
- AC-4: e2e lifecycle scenario 4 (Reopen → `200`/`204`); the `422` after Reopen — unit
  "revalidates the date from the history: a Completed Goal is refused for a day it was Completed
  all day…" and int "refuses a Completed Goal on a date it was Completed all day…", both rewritten
  to a Goal Completed then Reopened → `GoalNotActiveOnDateError`; the `200` side — the rewritten
  unit "accepts a Completed Goal for a date on which it was still Active…" and int "accepts a
  date before creation of a Completed Goal…"; Delete (date null) — the rewritten int "runs no
  date check for date null…" (accepted). Stay green unchanged:
  `test/contributions-create.e2e-spec.ts` → "answers 409 goal_completed for a Goal that was Active
  on the date" and, in "AC-4: a repeat is not refused where Create would refuse", "after its Goal
  was Completed".
- AC-5: int repository; unit `summariesOf` and `ListContributions`; e2e list shape; openapi e2e
  (fails on client drift).

## Open points

- `risk: high` as proposed by D-05-21 item 3: the story spans `goals` and `contributions`.

- With both callers refusing Completed, the `refuseCompleted` flag is dead; removing it is the
  simplest form (planning may keep the two public methods as thin wrappers over one `lock`).
- The module map `goals` and `contributions` lines keep their D-04 references until the C1
  amendment at HUMAN_ACCEPTANCE; REVIEW's Promote list carries the full C1 set, and may add
  `completed` to the module map `summariesOf` wording ("id, name, archived") with it (F3).

## Feedback addressed

- **F1** (SPEC_REVIEW, blocking): Tests made wrong → "Added (AC-3)" names a new `lockForExisting`
  `it.each` case, Project archived + Goal Completed → `GoalProjectArchivedError`; Test levels →
  AC-3 maps it.
- **F2** (SPEC_REVIEW, blocking): Test levels → AC-4 now maps the rewritten unit and int
  Completed-then-Reopened cases that prove the `422 goal_not_active_on_date`, and those for the
  `200` and Delete (date null) sides.
- **F3** (non-blocking): noted under Open points for REVIEW's Promote list; no design change.
