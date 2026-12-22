---
artifact_type: review
story: US-06-22-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T21:03:46Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-22-api/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/tests.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-22-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-22-api — Review

## Verdict

PASS — every check passes, each of AC-1–AC-6 (with the v3 AC-3 "clock read after the Project row lock") has a passing test, the diff follows spec v3 and plan v2, and no blocking finding.

## Feedback addressed

Rerun on spec v3, plan v2, tests v3, implementation v3 (HUMAN_ACCEPTANCE: lock the Project row, then read the clock, one `at`). Review v1 had no blocking finding; N1 is kept. Re-checked: `ProjectLifecycle` (`findForUpdate` → `assertWorkspaceResource` → `clock.now()` once → conditional write → re-read), `PrismaProjectRepository.findForUpdate`, both workflow use cases (no `Clock`, Goal half gets the returned `at`), `ProjectsModule` (`Clock` kept, `ProjectLifecycle` exported), test cases A, B, C, G, N. Checks re-run in full; Promote P1, P2 updated.

## Checks

Base `88a8952`, run from the repo root in this order.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached from IMPLEMENTATION); api unit 166 files, 3718 passed; api lint "0 warnings and 0 errors"; web lint 3 warnings in files outside the diff (web untouched) |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1055 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 58 files, 1370 passed |
| `node scripts/pattern-check.mjs 88a8952` | 0 | nothing found (52 files checked for comment width) |
| `pnpm --filter @archipelago/api openapi:generate && git diff --exit-code packages/api-client` (plan → Checks) | 0 | `packages/api-client` byte-equal (R2) |

Test hashes: all 21 files of `tests.md` → Test file hashes match. Changed test files not in that table — the seven `goals/application/*.spec.ts` fakes, `test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts` and the five `projects/application` spec fakes — only add the new port methods rejecting `'unused'`, recorded under implementation.md → Test repairs (mock shape). The migration int-spec repair (`SET CONSTRAINTS ALL IMMEDIATE` / `DEFERRED` after the seed) is recorded and technical (pattern 03, US-05-13-api).

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `test/project-archiving.e2e-spec.ts` (cascade; set = impact `goalCount`); `prisma-goal-repository.archive-with-project.int-spec.ts`; `wf/project-archiving.int-spec.ts` | yes |
| AC-2 | `project-archiving.e2e-spec.ts` (restore marked only; backfilled shape); `archive-with-project.int-spec` restore cases; `transition.int-spec` own Restore clears mark; `goals-archive.e2e-spec.ts` | yes |
| AC-3 | `wf/project-archiving.int-spec.ts` (failure part-way, repeat, concurrent archives, 403/404, clock only after the Project row lock for Archive and Restore); `{complete,reopen}-goal.archive-race` (c) clock after lock (writer at T1, Project and cascade at T2); `project-lifecycle.spec.ts` (lock → clock once → write; 403/404 with no clock read or write); `prisma-project-repository.find-for-update.int-spec.ts`; `update-goal.archive-race` (a), (c); `archive-goal.archive-race`; `update-goal-progress.archive-race`; `wf/{archive,restore}-project.spec.ts`; e2e repeat, 403 + warn, 404/400/401 | yes |
| AC-4 | `goals-archived-with-project-migration.int-spec.ts` (TEMP tables with deferred triggers; real column, default, CHECK) | yes |
| AC-5 | `project-archiving.e2e-spec.ts` (Contributions, Progress Events, plans deep-equal); `focus-plan-independence.e2e-spec.ts` row 1, row 2, new row | yes |
| AC-6 | `test/project-archiving-refusals.e2e-spec.ts` (11 refusals `409 project_archived`, 4 repeats `200`, BR-014 `422` then `201`) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Correctness | `apps/api/src/modules/projects/application/project-lifecycle.ts:47` | `(current ?? found)!.project` keeps the non-null assertion of the old `ArchiveProject`; `found` is non-null after `assertWorkspaceResource`, which TypeScript cannot see. | None needed; a narrowing assert would be a separate change. |
| N2 | non-blocking | Readability | `apps/api/src/modules/goals/application/{complete,reopen}-goal.archive-race.int-spec.ts` (c) | The (c) cases copy the (a) label "the Archive Project must wait for the Goal lock"; Archive Project first waits on the Project row (`FOR UPDATE` against `lockOfChild`'s `FOR SHARE`). The label predates the story in (a). | Optional: "… for the Project row lock" in both (c) cases; owner's call. |

Reviewed and holding: Lock order (spec → Lock order, R3) — `findForUpdate` is raw `SELECT … FOR UPDATE` on `app.projects` by ID in the caller's `tx`, `findById`'s shape; the clock is read after the lock and after the 403/404 check, once; the Goal half takes that `at`; the workflow has no `Clock` and `ProjectArchivingModule` provides none. Boundaries — the workflow reaches `projects`, `goals`, `workspaces`, `identity` only through `contracts/`; `goals` → `projects` stays the only module edge, no `forwardRef`; `projects` declares its own `Caller` type; one `UnitOfWork.run` per use case, no catch (pattern 01, AGENTS §3.7, §3.9). Security — load-then-check on the locked row before the clock and any write; Goal statements filter by `project_id` and caller `workspace_id` (ADR-011, R12); guard and controller moved verbatim; no log line added (§7). Concurrency — Goal set `ORDER BY id FOR UPDATE` with the guard repeated in the outer `UPDATE`; history only for returned rows; repeat writes no Goal (ADR-012, ADR-016 §4). Persistence (06) — `app` schema only, `@map`, hand-written CHECK with header; three-statement deviation spec-approved and stated; backfill one statement. Contract — paths, `operationId`s, tags, `ProjectResponseDto` unchanged, client byte-equal; DTO re-export per spec (D-02-10, R2). Rules read: `apps/api/AGENTS.md`, `api-patterns.md`, topics 01, 03, 06, 07, 08; no other index topic fits. Scope — only `apps/api`; `prisma format` realigned the `Goal` block.

## Promote

Each block below is the exact text to insert.

- **P1** — `docs/architecture/module-map.md`, Workflows table: replace the `project-archiving` row with

  ```text
  | `project-archiving` | Archive and Restore Project (`POST /projects/{id}/archive`, `/restore`, routes moved from `projects`): in one Unit of Work `ProjectLifecycle.archive` / `restore` (`projects` contract: Project row `FOR UPDATE`, load-then-check, then the one instant `at` from `Clock`, conditional write, `changed: false` on a repeat), then — only when changed — `GoalArchiving.archiveWithProject` / `restoreWithProject` (`goals` contract) with that `at`; the workflow reads no clock; lock order Project row, then Goals ascending ID; a Goal archived with its Project carries `goals.archived_with_project`, and Restore Project restores exactly those (US-06-22-api) | delivered | EPIC-06 | BR-009 (D43), ADR-011, ADR-012, ADR-016, D-06-27, D-06-28 |
  ```

- **P2** — same file, row `projects`, end of the "Owns" cell, append

  ```text
  ; `ProjectLifecycle.archive` / `restore` in `contracts/` (the Project half of Archive and Restore: locks the row `FOR UPDATE`, then reads `Clock` once, returns `{ project, changed, at }`, used only by `project-archiving`; `ProjectIdParamDto`, `ProjectResponseDto` re-exported for its controller, US-06-22-api)
  ```

- **P3** — same file, row `goals`, end of the "Owns" cell, append

  ```text
  ; `GoalArchiving.archiveWithProject` / `restoreWithProject` in `contracts/` (the Goals of one Project of the caller's Workspace, the caller holding the Project row; `version + 1` and one `archived` / `restored` transition each; returns the IDs changed; mark `archived_with_project`, cleared by any Restore, US-06-22-api)
  ```

- **P4** — `apps/api/docs/patterns/06-persistence-logging.md`, end of the "three statements" bullet, append (no new index line)

  ```text
  Exception: a required column whose value for every existing row is one constant may be added in one `ADD COLUMN … NOT NULL DEFAULT <constant>`, ahead of any data backfill in the same migration (the deferred revision triggers refuse an `ALTER` after a row write, pattern 03); a backfill that writes two tables is one statement (`WITH … UPDATE … RETURNING` → `INSERT`). The header names the exception (US-06-22-api).
  ```

## For the human

- Look at `apps/api/src/modules/projects/application/project-lifecycle.ts` (lock, check, clock, write), `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (`cascade`) and `apps/api/prisma/migrations/20261219201239_archive_goals_with_project/migration.sql`: the cross-module lock order and the backfill that rewrites existing rows (`risk: high`).
- `findForUpdate` locks the row before the Workspace check, so a request for another Workspace's Project holds its row briefly before `403` (spec → Contract operations); no data is returned or written.
- The dev database `archipelago` is not migrated (implementation.md); run `pnpm --filter @archipelago/api exec prisma migrate dev` after acceptance. The test DB migrates in `globalSetup`.
- Spec-review F3 / F4 kept by the spec: DTO re-export from `projects/contracts` instead of workflow-owned DTOs (deviation from pattern 01's workflow bullet), and the "failure part-way" test replacing one method of a real adapter. If the re-export should become a rule for moved routes, edit pattern 01 at acceptance.
- Fixtures that seed an archived Project with an unarchived Goal by SQL still run; that state no longer arises and the database does not refuse it (spec → Open points).
- No deferred manual check (`tests.md` has none).
