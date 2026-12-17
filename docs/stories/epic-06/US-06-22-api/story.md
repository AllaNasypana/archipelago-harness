---
id: US-06-22-api
epic: EPIC-06
layer: api
title: Archive a Project with its Goals and restore them together
risk: high
depends_on: US-06-12-api
brd_refs: [BR-009, BR-011, BR-014, FR-015, NFR-002, NFR-003]
epic_refs:
  [
    EPIC-02 PRJ-AC-024,
    EPIC-02 PRJ-AC-025,
    EPIC-02 PRJ-AC-028,
    EPIC-02 PRJ-AC-032,
    EPIC-02 PRJ-AC-034,
    EPIC-03 GOAL-AC-35,
    EPIC-03 GOAL-AC-36,
    D-06-27,
    D-06-28,
    D-06-29,
  ]
version: 1
---

# US-06-22-api — Archive a Project with its Goals and restore them together

**As** a signed-in user **I want** archiving a Project to archive its Goals, and restoring it to
bring exactly those Goals back **so that** an archived area leaves no active Goal behind.

- **AC-1** Given an Active Project with Goals that are not archived, Active or Completed, when I
  archive it, then the Project and those Goals are archived in one transaction, each Goal keeps its
  status and progress, each Goal's archive is recorded in its lifecycle history, and a Goal
  archived before is unchanged. _(PRJ-AC-025; PRJ-BR-013; BR-009 D43; EPIC-02 §7)_
- **AC-2** Given a Project archived with its Goals, when I restore it, then exactly the Goals
  archived together with it are restored, recorded in their lifecycle history, with their status
  and progress; a Goal archived on its own before stays archived. _(PRJ-AC-032; GOAL-AC-35; BR-009,
  BR-011 D43)_
- **AC-3** Given a failure or a concurrent change part-way, then neither the Project nor any Goal
  changes; a repeated archive or restore answers the current Project and changes nothing; a
  Project of another Workspace is refused as today. _(PRJ-AC-025; ADR-016 §4; ADR-012; ADR-011)_
- **AC-4** Given Projects archived before this rule, then after the migration each of their Goals
  that was not archived is archived as if together with its Project, so Restore Project brings it
  back. _(BR-009 D43; BR-014 D23; D-06-27)_
- **AC-5** Given saved plans, Contributions, Progress Events and finalized weeks, then archive and
  restore change none of them; the plan-independence checks of US-06-12-api follow the new rule.
  _(PRJ-AC-028, 034; GOAL-AC-36; D-02-04)_

Notes: workflow `project-archiving` (`apps/api/src/workflows/`, module map row, planned):
`goals` depends on `projects`, so only a workflow can archive both in one Unit of Work (AGENTS.md
§3 rules 7, 9). The endpoints of Archive and Restore Project keep their paths unless SPECIFICATION
says otherwise. Size exception: one transaction across two modules plus the migration that marks
which Goals were archived with their Project and backfills the Goals of Projects already archived
(D43), as US-06-02-api was. `risk: high`: a cross-module transaction and a migration that rewrites
existing rows. Existing tests this rule makes wrong are listed in the plan as Changes, among them
`projects-archive`, `projects-restore` and `focus-plan-independence` (US-06-12-api AC-1; that
`DONE` story is not edited) and any test that archives a Project and then expects an unarchived
Goal (e.g. `focus-plan-save`, `workspace-revision`). Settled by the owner: the backfill
records the Project's archive time (D-06-27); a Goal of an archived Project is still refused with
`409 project_archived` (D-06-28). The module map row becomes `delivered` at acceptance.
