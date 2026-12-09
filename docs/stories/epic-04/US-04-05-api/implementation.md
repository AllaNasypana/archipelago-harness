---
artifact_type: implementation_report
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:05:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/tests.md, version: 1 }
---

# US-04-05-api — Implementation

## Changes

Paths under `apps/api/` (plan # in brackets). All stubs of `tests.md` are filled; none remain.

| File | Change | AC |
|---|---|---|
| `src/modules/weeks/application/week-calendar.ts` | `currentWeek` = `mondayOf(today)` + `weekEndOf` [4] | 1 |
| `src/modules/weeks/application/week-status.ts` | `finalizedOf`: distinct Mondays, one `finalizedAmong` [3] | 2 |
| `src/modules/weeks/infrastructure/prisma-week-repository.ts` | `finalizedAmong`: unlocked raw `SELECT`, no row created [2] | 2 |
| `src/modules/weeks/weeks.module.ts` | provide and export `WeekStatus` [5] | 2 |
| `src/modules/goals/infrastructure/prisma-goal-repository.ts` | `idsOfProject`, `summariesOf` raw SQL, Workspace-scoped, no `projects` read [7] | 2, 3, 5 |
| `src/modules/goals/application/goal-references.ts` | `idsOfProject` delegates; `summariesOf` = Goal read + one `ProjectReferences.summariesOf`; missing ID throws [8] | 2, 3, 5 |
| `src/modules/contributions/application/contribution-cursor.ts` | `[date, id]` cursor format and parse [9] | 1, 4 |
| `src/modules/contributions/application/list-contributions.ts` | use case, one read-only Unit of Work, spec flow 1-6 [11] | 1-5 |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.ts` | `list`: `Prisma.sql` terms joined by AND, keyset, `LIMIT take` [12] | 1, 3, 6 |
| `prisma/schema.prisma`, `prisma/migrations/20261209195207_add_contributions_list_index/migration.sql` | index `contributions_workspace_id_date_id_idx`, SQL is only `CREATE INDEX` [13, 14] | 1 |
| `src/modules/contributions/presentation/contribution-cursor.validator.ts`, `date-range.validator.ts` | `invalid_cursor`; `date_range_order` on `from` and `to` [15, 16] | 4 |
| `src/modules/contributions/presentation/list-contributions.query.dto.ts` | query DTO per spec [17] | 3, 4 |
| `src/modules/contributions/presentation/contribution-page.response.dto.ts` | item, Goal, Project and page DTOs [18] | 2 |
| `src/modules/contributions/presentation/contributions.controller.ts`, `contributions.module.ts` | `GET /contributions` `listContributions`; provider [19, 20] | 1-6 |
| `src/common/calendar-date.validator.ts` | `isCalendarDate` exported (see Deviations) | 4 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` [22] | 1-6 |

New contract operations (for the module map at HUMAN_ACCEPTANCE): `GoalReferences.idsOfProject`,
`GoalReferences.summariesOf` (+ type `GoalSummary`), `WeekCalendar.currentWeek`, `WeekStatus.finalizedOf`.
The shared `dateRangeVectors` (plan #21) was written at TEST_FIRST and is unchanged.

## Deviations from the plan

- `isCalendarDate` in `common/calendar-date.validator.ts` is now exported and reused by the cursor
  parser and `IsDateRangeOrdered`, instead of a second local date check (plan #9 said local): one
  rule, no copy. One word changed in an existing file.
- `prisma migrate dev --create-only` was the only migration command; the migration is not applied to
  `archipelago`; `test:int` / `test:e2e` applied it to `archipelago_test`. No redo.

## Green run

- `pnpm --filter @archipelago/api test`: exit 0, 119 files, 2670 passed.
- `pnpm --filter @archipelago/api test:int` (DB up): exit 0, 64 files, 648 passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 38 files, 854 passed (drift test included).
- `pnpm lint`, `pnpm typecheck`: exit 0. `pnpm format:check`: clean.
- `pnpm --filter @archipelago/api openapi:generate` run before the last e2e: the committed
  `openapi.json` equals the generated one (drift test green). Web `pnpm test` / `build` not run (api story).

## Test repairs

| Test file | What changed | Why it is technical |
|---|---|---|
| `src/modules/contributions/infrastructure/prisma-contribution-repository.list.int-spec.ts` | four `insertContribution({ ...user, ... })` calls without an `id` got `id: undefined` | `seed()` returns the user's `id`; the spread passed it as the Contribution ID, so the second insert hit `contributions_pkey` (setup defect, no expectation touched) |

## Notes for review

- `GoalReferences.summariesOf` reads Goals, then Projects of the Goals actually found; a missing
  Goal throws before the Project read is used, a foreign Goal ID is "missing" (Workspace-scoped query).
- `list` builds the WHERE from bound `Prisma.sql` fragments (no string concatenation); `goalIds: []`
  never reaches SQL (use case short-circuits, D-04-06).
- `IsDateRangeOrdered` reads `from`/`to` from the validated object; it passes unless both are calendar dates.
- Module-map update left to HUMAN_ACCEPTANCE (plan F3). Dependency check script not run separately;
  imports of `contributions` are `contracts/` only (lint green).
