---
artifact_type: implementation_report
story: US-06-03-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-15T18:07:04Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T17:55:00Z, from: TEST_FIRST, key: rerun }
  - { at: 2026-12-15T18:01:32Z, from: REVIEW, key: implementation_issues }
---

# US-06-03-api: Implementation

Paths under `apps/api/src/modules/`. Plan # in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `projects/application/project-repository.ts`, `infrastructure/prisma-project-repository.ts` | `findActive`: raw SQL, `archived_at IS NULL`, `priorityFromColumn` [1, 2] | 4, 5 |
| `projects/application/project-references.ts` | `activeOf` over `findActive`, no lock [3] | 4 |
| `goals/application/goal-repository.ts`, `infrastructure/prisma-goal-repository.ts` | `eligibleIn`: Active, non-archived, `ANY(projectIds)`; keyset from the private `goalKeyset(after)`, now shared with `list` [4, 5] | 4, 5 |
| `goals/application/goal-references.ts`, `contracts/index.ts` | `eligibleForPlan`: `activeOf`, `[]` without a call, `eligibleIn`, attach Project; `EligibleGoal` exported [6, 7] | 4 |
| `focus/application/weekly-plan-repository.ts`, `infrastructure/prisma-weekly-plan-repository.ts` | `findCurrent`: one `$queryRaw` (plan, Current version, Goals joined to positions, `ORDER BY position`), `null` without a plan [8, 9] | 1, 2, 5 |
| `focus/application/weekly-plan-assembler.ts` | `assemble`: `weekOf` always, `summariesOf` only with a plan, live merge, `planTotalsOf` [10] | 1, 2, 3 |
| `focus/application/get-weekly-plan.ts` | one `UnitOfWork.run`, no lock, no `assertOpen` [11] | 1, 2, 3, 5 |
| `focus/application/confirm-first-plan.ts` | `ConfirmedPlan` removed; returns `assemble(...)` after `createFirst` [12] | 2, 3 |
| `focus/application/eligible-goal-cursor.ts`, `list-eligible-goals.ts` | cursor copy; `take = limit + 1`, `nextCursor` [13, 14] | 4, 6 |
| `focus/presentation/eligible-goal-cursor.validator.ts`, `eligible-goals.query.dto.ts`, `eligible-goal.response.dto.ts` | `invalidCursor`, `limit` 1-100, page DTOs [15-17] | 4, 6 |
| `focus/presentation/weekly-plan.response.dto.ts` | reshaped: `plan` nullable, version, row and project DTOs [18] | 1-3 |
| `focus/presentation/focus.controller.ts`, `focus.module.ts` | `getWeeklyPlan`, `listEligibleGoals` (`no-store`); providers [19, 20] | 1-6 |
| `packages/api-client/*` | regenerated with `pnpm --filter @archipelago/api openapi:generate` [21] | contract |

## Deviations from the plan

None. `plan` uses `@ApiProperty({ type: () => Dto, nullable: true })`; the openapi e2e accepts the emitted form.

## Green run

After the F1 fold, from the repository root:

- `node scripts/pattern-check.mjs --gate`: exit 0, nothing found; prettier run on the changed file.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4/4 successful; lint 0 warnings, 0 errors; unit 144 files, 3308 passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 49 files, 1155 passed.
- `pnpm --filter @archipelago/api test:int`: two full runs, each 859 passed, 1 failed, and each time
  a different `identity` outbox mail test (`verification-email-requested.handler`, then
  `user-registered.handler`: 5000 ms timeout waiting for Mailpit). Not touched by this story or this
  fold; the `identity` file plus all `goals` int files pass alone (27 files, 273 passed).
  REVIEW's v2 run had 860 passed.
- Not run: `pnpm build`.

## Test repairs

None.

## Feedback addressed

- REVIEW F1 (blocking): `goals/infrastructure/prisma-goal-repository.ts` has one private
  `goalKeyset(after: GoalCursor | null): Prisma.Sql` (`Prisma.empty` for `null`, same expanded-`OR`
  SQL, priority computed once); `list` and `eligibleIn` both use it. No behavior change: the Goals
  List unit/int/e2e and the eligible int/e2e tests pass unchanged.
- F2, F3 (non-blocking): left as they are; F3 is the human's choice.

## Notes for review

- The ADR-018 order test (Cyrillic before Latin) was fixed in tests.md v2; code unchanged.
- The `201` of `POST /focus/plans/{week}` is a breaking body change (spec AC-2); no web caller yet.
- Eligible read takes no lock (spec Open points).
