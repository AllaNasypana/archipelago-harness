---
artifact_type: test_report
story: US-06-22-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-19T20:55:12Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-22-api/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-19T20:20:00Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-22-api — Test report

Paths under `apps/api/`; `g/`, `p/`, `wf/` = `src/modules/goals/`, `src/modules/projects/`, `src/workflows/project-archiving/`. Letters (A–N, M1) as in plan.md.

## Feedback addressed

Rerun on spec v3 / plan v2: the Project row is locked first, then `ProjectLifecycle` reads `at` once and returns it; the workflow reads no Clock. Changed A, B, C, G; new N.

- **A** workflow specs: lifecycle fake answers `{ project, changed, at }` to `(ref, tx)`; Goal half gets that `at`; four constructor arguments.
- **B** `project-lifecycle.spec.ts` rewritten: `findForUpdate` → `clock.now` once → write; 403/404 end after the lock read.
- **C** new "clock only after the Project row lock" (Archive, Restore): holder `findForShare`, clock moved while waiting.
- **G** new (c) "clock after lock" in the complete and reopen race specs: writer at T1, Archive Project waits, clock → T2; Project and cascade at T2.
- **N** new `find-for-update.int-spec.ts`.

## Tests

| AC | Test file | Cases | Level |
| -- | --------- | ----- | ----- |
| 1–3 (A) | wf/{archive,restore}-project.spec.ts | Project then Goal half in one tx; Goal half gets the returned `at`; no Clock; no Goal call when `changed: false`; error rethrown | unit, **update** |
| 1–3 (B) | p/application/project-lifecycle.spec.ts | lock → clock once → write, `{ project, changed, at }`; repeat / concurrent re-read; 403/404 before clock and write | unit, **update** |
| 1–3 (C) | wf/project-archiving.int-spec.ts | moved: cascade, repeat, concurrent archives, 403/404, failure part-way; new clock after lock | int, **moved** |
| 1–3 (D) | g/infrastructure/prisma-goal-repository.archive-with-project.int-spec.ts | set, skips, ids ascending, R12, restore marked only, rollback | int |
| 2 | g/infrastructure/prisma-goal-repository.transition.int-spec.ts | own Restore clears the mark | int, **update** |
| 3 (E) | g/application/update-goal.archive-race.int-spec.ts | (a) edit first; (c) edit after the cascade | int, **update** |
| 3 (F) | g/application/archive-goal.archive-race.int-spec.ts | (a) archive/restore Goal first; own Archive then Restore Project | int, **update** |
| 3 (G) | g/application/{complete,reopen}-goal.archive-race.int-spec.ts | (a) history `[x, archived]`, mark; new (c) clock after lock | int, **update** |
| 3 (N) | p/infrastructure/prisma-project-repository.find-for-update.int-spec.ts | null; any Workspace and state, `findById` shape; `FOR SHARE` waits (`55P03`) | int |
| 3 | g/application/update-goal-progress.archive-race.int-spec.ts | (a) archive-project: Goal archived, mark | int, **update** |
| 2, 3 (H) | g/application/update-goal-progress.lifecycle.int-spec.ts | version + 1 on archive; (b) restore: 3 → 4 | int, **update** |
| 4 (I) | g/infrastructure/goals-archived-with-project-migration.int-spec.ts | migration.sql on TEMP tables; real column, default, CHECK | int |
| 1–3, 5 (J) | test/project-archiving.e2e-spec.ts | cascade, impact count, Restore, backfilled shape, repeats, 403/404/400/401, AC-5 | e2e |
| 5 (K) | test/focus-plan-independence.e2e-spec.ts | row 1 `archived: true`; new "Project restore, Goal archived with it" | e2e, **update** |
| 2 (L) | test/goals-archive.e2e-spec.ts | `other` unarchived, version 3; `kept` equal | e2e, **update** |
| 6 | test/project-archiving-refusals.e2e-spec.ts | 11 refusals (409), 4 repeats (200), BR-014 422 then 201 | e2e |
| R2 | test/openapi.e2e-spec.ts | unchanged, stays green | e2e |

Dates per plan → Decisions. Races ending in an `archived` row use a clock after `AT` so history sorts after the racing action.

## Stubs

Compile-only, each throws `not implemented`:

- `p/application/project-lifecycle.ts` (`ProjectLifecycle(projects, clock)`, `archive(ref, tx)` / `restore(ref, tx)` → `{ project, changed, at }`), exported from `projects/contracts`; re-stubbed at this rerun (the v1 body is replaced).
- `wf/{archive,restore}-project.ts`: four constructor arguments, no Clock; re-stubbed.
- `PrismaProjectRepository.findForUpdate` only; the abstract `ProjectRepository` and its fakes are untouched (the B fake declares the method).
- Wiring: `ProjectsModule` gains `Clock` → `SystemClock` and `provide(ProjectLifecycle, [ProjectRepository, Clock])`; `ProjectArchivingModule` drops its Clock.
- Unchanged from v2: `g/application/goal-archiving.ts` and its export; `archiveWithProject` / `restoreWithProject` on `PrismaGoalRepository` (real).

Support (hashed): `projects-test-module.ts` drops `archiveProject` / `restoreProject`; `goals-test-module.ts` gains them (no Clock; `ProjectLifecycle` gets the test clock), `projectLifecycle`, `goalArchiving` (M1); `goal-fixtures.ts` gains `archived_with_project`, `archivedWithProjectColumnExists()`, `insertGoal({ archivedAt, archivedWithProject })`.

Removed (moved): `p/application/{archive,restore}-project.spec.ts`, `archive-project.int-spec.ts`.

## Red run

- `pnpm --filter @archipelago/api test` → exit 1: 18 fail in 3 files (3700 pass): `project-lifecycle.spec` 10, the two workflow specs 4 each, all at the stub (`not implemented` or `toBeInstanceOf` on it).
- `test:int` → exit 1: 39 fail in 14 files (1016 pass). `project-archiving.int-spec` 11 (9 at the stub; the two clock cases at "must wait for the Project row lock: false → true"); `find-for-update.int-spec` 4 at the stub; complete / reopen race (a) "must still wait: true → false" and (c) "must wait for the Goal lock: false → true". Collateral via M1 (`archiveProject` is the stub; green with the workflow): `archive-goal`, `update-goal`, `update-goal-progress` (race, lifecycle), focus `*.race`, `save-plan-changes`, `get-weekly-plan`, `create-goal.archive-race`, `goal-references.race`.
- `test:e2e` → exit 1: 57 fail in 11 files (1313 pass), all through the stub route: `project-archiving` 9, `-refusals` 16, `focus-plan-independence` 8, `projects-archive` 10, `projects-restore` 6, 1–2 each in `goals-archive`, `goals-progress`, `goals-progress-independence`, `contributions-lifecycle`, `focus-plan-save`, `workspace-revision` (existing e2e that archive over HTTP, unedited). The v1 guards (403/404/400/401) fail too while the stub stands; `openapi.e2e-spec` passes.
- `pnpm exec tsc --noEmit`, `pnpm lint`: no output; `node scripts/pattern-check.mjs --gate` → 0 lines.

## Green on entry

- Goal half, migration and D, E, F, H, I, own Restore: unchanged by this rerun. `archive-goal.archive-race.int-spec.ts` (a) restore row states what IMPLEMENTATION already does (5 of 5 pass).

## Test file hashes

Re-recorded at this rerun; changed since v2: `project-lifecycle.spec.ts`, `{archive,restore}-project.spec.ts`, `project-archiving.int-spec.ts`, `{complete,reopen}-goal.archive-race.int-spec.ts`, `goals-test-module.ts`; new `find-for-update.int-spec.ts`.

| Test file | SHA-256 |
| --------- | ------- |
| g/application/archive-goal.archive-race.int-spec.ts | 2e639dd4d4ec9d0ceca0d9b8e1125a3a6d7105d9da90d2e0c9588c08d3e69480 |
| g/application/complete-goal.archive-race.int-spec.ts | 3df1385f6e1cbccbd4df78eb6c0c42fc0ef128f59e7435eaabe888f4b22378f4 |
| g/application/reopen-goal.archive-race.int-spec.ts | 47f3ec31cda0ead80e9991130474ff30e040848e4ea7eb897d6d3f8a9145e53c |
| g/application/update-goal-progress.archive-race.int-spec.ts | 156f7da701c334c81ce30da6de9d50f0fe805a5105acf702e0509d7ae9c14e61 |
| g/application/update-goal-progress.lifecycle.int-spec.ts | 1a88e5c8c7d13d6ab1fd77863b7a9649cc049f5686d7a4deda67ea4c90e920d7 |
| g/application/update-goal.archive-race.int-spec.ts | 1eb16f6146337819c08e79c8dc7991d79d82b7beec099f8aeb4f230d9e75e763 |
| g/infrastructure/prisma-goal-repository.transition.int-spec.ts | b87670b6b4944732b29e2e7fa361ecfdea8a0f4788d66aa1a7dba02945bf3b4f |
| test/focus-plan-independence.e2e-spec.ts | c8058650e30561cf751563883337acbcbaa99ae2cb0fab82b26320d50f9162fa |
| test/goals-archive.e2e-spec.ts | 978266516c616347fd4b0996fd27933db0b1188554186e5313bec81a605b3c6e |
| test/support/goal-fixtures.ts | 353a167df92db0fbe288935e072ebcf4a7494b8787c46f91a475a3f202894a6c |
| test/support/goals-test-module.ts | 5a1ff9ddd09ef302a1600901de31786ab10c2ec29f969aff9f1c0240d6f7b1ec |
| test/support/projects-test-module.ts | dbc76b60b361f63aed41a67fa0f5a4fd66fe5ecca67554f29d598cb0feb51d3c |
| g/infrastructure/goals-archived-with-project-migration.int-spec.ts | 00661c3dc893fc4028777d7b5145bbbb50071dabe14f618148ce4316002d3ae7 |
| g/infrastructure/prisma-goal-repository.archive-with-project.int-spec.ts | 40cb13227fe7b3d8db929ddf20cf6e02ad8ed93141ed3ac92cca1c1fa05588da |
| p/application/project-lifecycle.spec.ts | 5de8fff06d1f55f746953a2b8b8f03bd2be31b13c1b06b32615133e6f6921fbb |
| wf/archive-project.spec.ts | cba50bf6ef623340a3dbd1b753a3d95cd256d762f28d8abbc32dbe2f7788acbc |
| wf/project-archiving.int-spec.ts | c3755cbad76b02c4a3c1103ea36eb04dcbab276b11e0d82f2e51e5655b7bd6d2 |
| wf/restore-project.spec.ts | 5fefeb55c575345fa63bb013823d3de3db84712aab7ebc5e585ae2bb6c3c7524 |
| test/project-archiving-refusals.e2e-spec.ts | 8c19d5b8ded6f282c3c2bc3f33a4266cd7d3ae27290f4df336f8635886b671f3 |
| test/project-archiving.e2e-spec.ts | efd817c9da8c6e57f7046b1f40d8b4a7afad8f1e5694ebd7ed65a469192f77c2 |
| p/infrastructure/prisma-project-repository.find-for-update.int-spec.ts | dd671e0089f92969df81ea1b4deaeb8f429e6d7f4916a77a794bd64909d543b6 |
