---
artifact_type: clarification
story: US-06-22-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T19:35:32Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
---

# US-06-22-api — Clarification

## Questions

### Q1 [data] — How a Goal records that it was archived with its Project

- **Status:** answered
- **Question:** How is "archived together with its Project" stored on a Goal?
- **Why it matters:** Restore Project must select exactly those Goals (PRJ-AC-032), the migration
  must write it (D43), and US-06-23-api reads it. `goals` has only `archived_at` and four
  transition kinds today.
- **Recommended:** a `goals`-owned column on `app.goals` (e.g. `archived_with_project boolean NOT
  NULL`, `false` for existing rows before the backfill), set by the cascade and the backfill,
  cleared by Restore. Transition kinds stay as they are, so `wasEligibleDuring` and BR-014 are
  untouched. Comparing `archived_at` with the Project's is rejected: Restore clears the Project's
  `archived_at`, and two equal times are not proof.
- **Answer:** "yes, a boolean column on goals"
- **Decision:** A boolean column on `app.goals` marks a Goal archived together with its Project;
  the cascade and the backfill set it, Restore Project clears it; transition kinds are unchanged.

### Q2 [data] — Backfill: Goal version, updated_at, and one transaction for all Workspaces

- **Status:** answered
- **Question:** Does the backfill also raise each Goal's `version` and `updated_at`, and may one
  migration transaction write Goals of many Workspaces?
- **Why it matters:** ADR-012 ties the archive flag to `version`; pattern 06 says a transaction
  writes rows of one Workspace only, and the deferred revision triggers fire for every Workspace
  touched.
- **Recommended:** `version + 1` and `updated_at` = migration time, as for a cascaded Goal (an
  open edit form then gets `409`, not a silent overwrite); one migration transaction is
  acceptable: the pattern rule binds code under `src`, and each revision is raised once at commit.
- **Answer:** "yes, both parts"
- **Decision:** The backfill sets `version + 1` and `updated_at` = migration time on every Goal it
  archives; it runs as one migration transaction over all Workspaces.

## Decisions

- C1 (Q1): "archived together with its Project" is a boolean column on `app.goals`, set by the
  cascade and the backfill, cleared by Restore Project; the column name is SPECIFICATION's choice.

- C2 (Q2): the backfill raises each archived Goal's `version` by 1 and sets `updated_at` to the
  migration time, as the live cascade does.
- C3 (Q2): the backfill is one migration transaction writing Goals of many Workspaces; pattern 06's
  one-Workspace rule binds code under `src`, not migrations.

## Assumptions

- None. R1–R13 of `context.md` were shown to the owner and none was vetoed.

## Out of scope

- Any change to the routes, `operationId`s or `ProjectResponseDto` of Archive and Restore Project (R2).
- The impact read `GET /focus/impact/project-archive/{projectId}` (US-06-21-api) and what
  US-06-23-api builds on the new column.
- New transition kinds or a change to `wasEligibleDuring` (C1, R7).
- Rebuilding or editing plans, Contributions, Progress Events or finalized weeks (R8).

## Needs an ADR

- None.

## Spec checklist

- Workflow `workflows/project-archiving/`: controller, Archive and Restore use cases, the new
  `projects` and `goals` contract operations it calls with one `tx` (R1); unchanged paths,
  `operationId`s, tags and `200` response (R2).
- Prisma: the boolean column on `app.goals` (C1) — name, default, pattern 06's statements.
- Cascade: lock order Project then Goals by ascending ID, set read after the Project lock (R3);
  per Goal `archived_at`, the mark, `version + 1`, an `archived` transition at the Project's
  time, status and progress untouched (R4); a Goal already archived is skipped and unmarked.
- Restore: exactly the marked Goals — `archived_at` cleared, mark cleared, `version + 1`,
  `restored` transition (R11).
- Repeat of Archive or Restore: `200`, nothing written (R5); `404` / `403` as today (R12);
  atomicity on failure and under concurrent Goal writes (AC-3).
- Refusals after the cascade: `409 project_archived` first (R6, D-06-28); Archive Goal on a
  cascaded Goal answers `200` (R13).
- Migration backfill: Goals of archived Projects that are not archived get the Project's
  `archived_at`, the mark, an `archived` transition at that time (D-06-27, R9), `version + 1`,
  `updated_at` = migration time (C2), in one transaction (C3); Workspace revisions raised at commit.
- Tests that the new rule makes wrong, listed as Changes (story Notes; context "Existing code").
- No write to plans, Contributions, Progress Events or week rows (R8, R10); BR-014 period after
  Restore (R7).

## Story changes

- None. The ACs stand as written; C1–C3 are design details for SPECIFICATION.
