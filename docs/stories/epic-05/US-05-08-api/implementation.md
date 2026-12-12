---
artifact_type: implementation_report
story: US-05-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T13:55:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/tests.md, version: 1 }
---

# US-05-08-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/api/prisma/migrations/20261212134755_refuse_goal_progress_event_changes/migration.sql` | new, hand-written: function `goal_progress_events_refuse_change()` (one `RAISE`, `restrict_violation` = 23001, `TG_OP` in a constant frame), row trigger `goal_progress_events_refuse_row_change` (`BEFORE UPDATE OR DELETE`), statement trigger `goal_progress_events_refuse_truncate` | AC-1, 2, 5 |
| `apps/api/test/support/identity-fixtures.ts`, int spec | written at TEST_FIRST (helper `deleteProgressEventsOf`, `cleanIdentity()` calls it); not touched here | AC-4 |

No `src` code, `schema.prisma`, generated client or `packages/api-client` change.

## Deviations from the plan

None. The first `prisma migrate dev --create-only` also printed the already-committed
`20261212121220_add_goal_progress_events` as applied to the dev database (it was pending there).

## Green run

- `prisma migrate dev --create-only --name refuse_goal_progress_event_changes`: created, empty diff.
- `prisma migrate dev` (R9): applies the new migration; ends "Your database is now in sync with
  your schema."
- `pnpm --filter @archipelago/api test:int`: exit 0, 75 files, 745 tests passed (the new int spec
  included).
- `pnpm --filter @archipelago/api test:e2e`: 43 files, 993 tests passed.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4 tasks successful, no warnings.
- `node scripts/pattern-check.mjs --width`: 0 comment lines to rewrap.
- Bypass check 1 (spec): prints nothing. Bypass check 2: prints only
  `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts`.
- `git diff --quiet f0ceb95 --` the four AC-3 files: exit 0 (unedited).
- `git diff --stat f0ceb95 -- apps/api/prisma/schema.prisma packages/api-client`: empty.

## Test repairs

None.

## Notes for review

- Migration SQL uses unqualified names, as the previous migration; they resolve to `app`.
- `archipelago` (dev) database now has the migration applied by `migrate dev` as the plan (R9)
  requires; nothing else was run against it.
