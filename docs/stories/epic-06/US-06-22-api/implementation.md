---
artifact_type: implementation_report
story: US-06-22-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-19T21:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-22-api/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/tests.md, version: 3 }
---

# US-06-22-api — Implementation report

Verdict: `PASS`. Rerun on spec v3 / plan v2 / tests v3 (Project row locked first, then one `at`); everything is green.

## Feedback addressed

Spec v3 (HUMAN_ACCEPTANCE: lock the Project row, then read the clock, one `at`): `ProjectRepository.findForUpdate` (raw `SELECT … FOR UPDATE`, `findById`'s shape) is new; `ProjectLifecycle` runs `findForUpdate` → `assertWorkspaceResource` → `clock.now()` once → conditional write → re-read on `null`, and returns `at`; the workflows read no Clock and pass that `at` to the Goal half (`ProjectsModule` keeps the `Clock` provider). The stubs of lifecycle, both workflows and `findForUpdate` were filled again.

## Changes

Paths under `apps/api/`.

| File | Change | AC |
| --- | --- | --- |
| prisma/schema.prisma | `Goal.archivedWithProject` (`prisma format` realigned the model's columns) | 1, 2, 4 |
| prisma/migrations/20261219201239_archive_goals_with_project/migration.sql | column, CHECK, one-statement backfill (`WITH … UPDATE … RETURNING` → `INSERT`), header names the pattern-06 deviation | 4 |
| src/modules/goals/application/goal-repository.ts | port `archiveWithProject`, `restoreWithProject`; `restore` doc | 1-3 |
| src/modules/goals/infrastructure/prisma-goal-repository.ts | stubs replaced by `cascade` (ascending `FOR UPDATE` subquery, one `UPDATE … RETURNING`, one history `INSERT`); own `restore` clears the mark | 1-3 |
| src/modules/goals/application/goal-archiving.ts, contracts/index.ts, goals.module.ts | `GoalArchiving` (stub filled), exported | 1, 2 |
| src/modules/projects/application/project-lifecycle.ts, project-repository.ts, infrastructure/prisma-project-repository.ts, contracts/index.ts, projects.module.ts | `ProjectLifecycle` (lock, then `at`, write, re-read), port + adapter `findForUpdate`, exported with `ProjectIdParamDto`, `ProjectResponseDto`; `Clock` provider kept | 1-3 |
| src/modules/projects/application/{archive,restore}-project.ts | deleted (moved) | 1, 2 |
| src/modules/projects/presentation/projects.controller.ts | archive and restore methods removed | 1, 2 |
| src/workflows/project-archiving/{archive,restore}-project.ts | stubs filled: one `UnitOfWork.run`, no Clock, the `at` of the Project half, Goal half only when `changed` | 1-3 |
| src/workflows/project-archiving/project-archiving.controller.ts, project-archiving.module.ts; src/app.module.ts | moved routes (decorators verbatim), module, wiring | 1, 2 |
| src/modules/goals/application/*.spec.ts (7), test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts; src/modules/projects/application/{create,get,list,update}-project.spec.ts, project-references.spec.ts | fakes gain the new port methods (see Test repairs) | — |

No new error, DTO, log field, index or outbox event. `pnpm openapi:generate` leaves `packages/api-client` byte-equal (`git status packages` empty; R2).

## Deviations from the plan

- None in code. The backfill's `INSERT … SELECT` names `'archived'` without a cast (plan #2) and runs unchanged on the AC-4 `TEMP` tables.
- The migration was created while the dev database `archipelago` was up; `--create-only` did not apply it. Not applied to dev.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api prisma:generate`; `tsc --noEmit` | exit 0 |
| `pnpm test` (unit) | 166 files, 3718 passed |
| `pnpm test:int` | 101 files, 1055 passed |
| `pnpm test:e2e` | 58 files, 1370 passed (includes `openapi.e2e-spec`, both new project-archiving specs, `focus-plan-independence`, `goals-archive`) |
| `pnpm openapi:generate` | `packages/api-client` unchanged |
| `node scripts/pattern-check.mjs --gate` / `--width` | nothing found |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 4 tasks successful, lint no warnings |

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| src/modules/goals/infrastructure/goals-archived-with-project-migration.int-spec.ts | before `client.query(sql)`: `SET CONSTRAINTS ALL IMMEDIATE` then `ALL DEFERRED` | Setup. The seed rows left pending deferred-trigger events, so the migration's first `ALTER` failed with "pending trigger events"; the real migration runs on committed rows. Expectations and the "ALTER after a write fails" trap are unchanged. |
| src/modules/goals/application/{create,update,update-goal-progress,get,list,count-goals-by-project,list-goal-progress-events}-goal*.spec.ts; test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts | each `extends GoalRepository` fake gains `archiveWithProject` / `restoreWithProject`, each `extends ProjectRepository` fake (`projects/application/{create,get,list,update}-project.spec.ts`, `project-references.spec.ts`) gains `findForUpdate`, rejecting `'unused'` | Mock shape: the abstract ports grew members (plan → Impact, "Setup only"). No expectation touched. |

## Notes for review

- Lock order (spec → Lock order): Project `FOR UPDATE` first, then the clock, then the Project conditional `UPDATE`, then the Goal subquery `ORDER BY id FOR UPDATE`; the guard is repeated in the `UPDATE` so a row changed while waiting is skipped (READ COMMITTED). The races (Edit first, own Archive first, Edit after) pass.
- `ProjectLifecycle.change` holds the lock-check-clock-write-reread sequence once for both operations; `changed: false` is the only signal the workflow uses to skip the Goal half (ADR-016 §4).
- `prisma format` rewrote the alignment of the whole `Goal` model block: noise in the diff, no semantic change.
- Prettier ran over `src/modules` once after the edits; no unrelated file changed (`git status`).
- For the human (plan, F3/F4): DTO re-export from `projects/contracts` and real-adapter failure test kept as specified.
- The dev database is not migrated; the human applies the migration after acceptance.
