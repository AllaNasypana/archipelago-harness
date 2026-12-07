---
artifact_type: implementation_report
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:15:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/tests.md, version: 1 }
---

# US-03-07-api — Implementation

## Changes

Paths under `apps/api/` unless noted.

| File | Change | AC |
| --- | --- | --- |
| `prisma/schema.prisma` | `Goal` unique `(id, workspaceId)`; enum `GoalTransitionKind`; model `GoalTransition`; back-relations | 1, 2 |
| `prisma/migrations/20261203210000_add_goal_transitions/migration.sql` | enum, table, index `(goal_id, occurred_at)`, unique on `goals`, FK to `workspaces`, composite FK RESTRICT. Additive only | 1, 2 |
| `src/modules/goals/application/goal-repository.ts` | port `archive`, `restore` (already added by TEST_FIRST, unchanged) | 1, 2, 4 |
| `src/modules/goals/application/archive-goal.ts`, `restore-goal.ts` | stubs replaced: load, `assertWorkspaceResource`, target reached → read only, else `lockOfChild` → write (`Clock`) → `null` re-reads; `summaryOf` | 1-5 |
| `src/modules/goals/infrastructure/prisma-goal-repository.ts` | `archive`/`restore` over private `transition`: conditional raw `UPDATE … RETURNING`, history `INSERT` in same `tx` only on a row; shared `goalColumns` fragment | 1, 2, 4 |
| `src/modules/goals/presentation/goals.controller.ts` | `POST :id/archive`, `POST :id/restore`, 200, `archiveGoal`/`restoreGoal`, 404/403/409 mapping | 1-5 |
| `src/modules/goals/goals.module.ts` | `Clock` provider, `ArchiveGoal`, `RestoreGoal` | 1, 2 |
| `prisma/` client, `packages/api-client/**` | regenerated (`prisma generate`, `openapi:generate`) | 1, 2, 5 |

## Deviations from the plan

- `prisma migrate dev --create-only` refuses a non-interactive shell. `migration.sql` came from `prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script`, with the enum block restored by hand; same SQL the command would write. The test run applied it to `archipelago_test` only; dev database untouched.
- Plan row 6 says "no pre-read"; kept. Existing `update` column list reused only for the two new writes (a shared fragment), `update`/`create` left as they were.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api lint` | exit 0 |
| `pnpm --filter @archipelago/api typecheck` | exit 0 |
| `pnpm --filter @archipelago/api test` | 95 files, 1941 passed |
| `pnpm --filter @archipelago/api test:int` | 49 files, 483 passed |
| `pnpm --filter @archipelago/api test:e2e` | 31 files, 610 passed (openapi drift check green after `openapi:generate`) |
| `prettier --check apps/api/src apps/api/test packages/api-client/src` | clean |

Not run: `pnpm build`, web package checks (no web change).

## Test repairs

None. The SHA-256 of the five story spec files, listed in `tests.md`, still matches.

## Notes for review

- Migration is the AGENTS.md §7 item: additive, no `DROP`, no data change.
- Archive/Restore Project regression (AC-3) is green without code change.
- `ArchiveGoal` and `RestoreGoal` are near-identical on purpose (spec: two classes; the shared part sits in the adapter); the only differences are the target-state predicate and the port method.
- `lockOfChild` is taken only for a real change (spec step 3), so a repeat under an archived Project answers `200` (D-03-27).
