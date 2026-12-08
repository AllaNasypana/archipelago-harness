---
artifact_type: implementation_plan
story: US-04-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/spec-review.md, version: 1 }
---

# US-04-03-api — Plan

## Approach

`weeks` gets one pure function and one `WeekCalendar` method for the instants of a local day, so
`goals` does no timezone arithmetic (ADR-017). `goals` gets a pure `wasEligibleDuring` replay, two
repository reads (`findForShare`, `transitionsOf`) and one application class `GoalReferences` with
two methods (`lockForNew`, `lockForExisting`) following spec Steps 1-6 (lock order: Project share,
then Goal share). It is exported through `goals/contracts/index.ts` and `GoalsModule`. No schema,
no migration, no endpoint. This is the simplest shape: it mirrors `ProjectReferences`
(`lockForNewChild` / `lockOfChild`) and adds no new layer.

## Changes

Order: weeks → goals domain → application → infrastructure → contract/wiring → test support.

<!-- prettier-ignore -->
| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/src/modules/weeks/domain/week.ts` (modify) | Add `dayBoundsOf(date: string, timeZone: string): { start: Date; end: Date }`: `plainDateOf(date)` (RangeError), `start` = `toZonedDateTime(timeZone)`, `end` = the same of `date + 1 day`; epoch ms to `Date`. No `Temporal` leaves the file. | AC-6 |
| 2 | `apps/api/src/modules/weeks/application/week-calendar.ts` (modify) | Add `dayBounds(workspaceId: string, date: string, tx: TransactionContext): Promise<{ start: Date; end: Date }>` = `weekOf` (zone, D-04-17) + `dayBoundsOf`. Export type `DayBounds`. | AC-6 |
| 3 | `apps/api/src/modules/weeks/contracts/index.ts` (modify) | Also export `type DayBounds`. | AC-6 |
| 4 | `apps/api/src/modules/goals/domain/errors.ts` (modify) | Add plain classes `GoalCompletedError`, `GoalNotActiveOnDateError` (like the existing ones; no `code` field, F1: the callers copy the spec Errors table into their mapping). | AC-1,2 |
| 5 | `apps/api/src/modules/goals/domain/goal-activity.ts` (create) | `wasEligibleDuring(createdAt: Date, transitions: readonly Transition[], from: Date, to: Date): boolean`; export `GoalTransitionKind` (completed, reopened, archived, restored) and `Transition { kind; occurredAt: Date }`. Pure replay per spec Domain: positive-length overlap with `[max(from, createdAt), to)`, ties keep order. | AC-2,3 |
| 6 | `apps/api/src/modules/goals/application/goal-repository.ts` (modify) | Add abstract `findForShare(id: string, tx): Promise<GoalLockView or null>` where `GoalLockView = { status: GoalStatus; archived: boolean; createdAt: Date }` (`FOR SHARE`), and `transitionsOf(id: string, tx): Promise<Transition[]>` (oldest first, ties by write order). | AC-2,5 |
| 7 | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | Implement both with `$queryRaw` (pattern 06): `SELECT status::text, archived_at IS NOT NULL, created_at FROM app.goals WHERE id = ${id}::uuid FOR SHARE`; `SELECT kind::text, occurred_at FROM app.goal_transitions WHERE goal_id = … ORDER BY occurred_at, created_at, id`. Bound parameters only. | AC-2,5 |
| 8 | `apps/api/src/modules/goals/application/goal-references.ts` (create) | `class GoalReferences(goals: GoalRepository, projects: ProjectReferences, weeks: WeekCalendar)` with `lockForNew(ref: { goalId; date: string; caller }, tx): Promise<GoalRef>` and `lockForExisting(ref: { goalId; date: string, or null for Delete; caller }, tx): Promise<GoalRef>`; export `Caller`, `GoalRef`. One private `lock(ref, mode, tx)` runs steps 1-6; `mode` only switches the Completed check. Uses `assertWorkspaceResource({ resourceType: 'goal' })`, `lockOfChild`, `findForShare` (missing after the unlocked read = plain `Error`, invariant), `dayBounds`, `transitionsOf` only when `end > createdAt`. | AC-1..5 |
| 9 | `apps/api/src/modules/goals/contracts/index.ts` (create) | Export `GoalReferences`, `type GoalRef`, and the four errors (`GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError`, `GoalNotActiveOnDateError`). Remove nothing; `.gitkeep` stays unless the folder rule says otherwise. | AC-1..5 |
| 10 | `apps/api/src/modules/goals/goals.module.ts` (modify) | `provide(GoalReferences, [GoalRepository, ProjectReferences, WeekCalendar])` and `exports: [GoalReferences]`. | AC-5 |
| 11 | `apps/api/test/support/goal-fixtures.ts` (modify) | `insertGoal` gains optional `createdAt?: Date` (sets `created_at`); new `insertGoalTransition(options: { goalId; workspaceId; kind; occurredAt: Date }): Promise<void>`. Default behaviour unchanged. | AC-2..5 |
| 12 | `apps/api/test/support/goals-test-module.ts` (modify) | Add `goalReferences: GoalReferences` to `GoalsTestApp`, built by hand from the real adapter, `projectReferences`, `weekCalendar`. | AC-1..5 |
| 13 | `apps/api/test/support/goal-references-fakes.ts` (create) | In-memory `GoalRepository` fake (`findById`, `findForShare`, `transitionsOf`, call log) for the `GoalReferences` unit spec; other methods throw. | AC-1..4 |

Generated files: none (no OpenAPI change, no `packages/api-client` regeneration).

## Impact

- Seven classes extend `GoalRepository` (`create-goal.spec.ts`, `update-goal.spec.ts`, `get-goal.spec.ts`,
  `list-goals.spec.ts`, `count-goals-by-project.spec.ts`, `test/support/goal-transition-unit.ts`,
  `test/support/goal-status-unit.ts`): the two new abstract methods need stubs (setup only, no
  expectation changes; TEST_FIRST adds them). `PrismaGoalRepository` is the only production one.
- `insertGoal` and `goalTransitionsOf` keep their behaviour; existing callers are untouched.
- `WeekCalendar` fakes in `week-use-case-fakes.ts` use the real class: no change.
- Module map (`goals` contracts, `weeks` day bounds) is edited at acceptance, not here (C1). Existing
  endpoints, errors and `409` codes of the Goal controller do not change. No new module dependency.
- F2 carried: Edit always passes the saved date (changed or not); `date: null` is Delete only. This is
  stated for US-04-07-api; the spec's Open points wording does not change this plan.
- F3: the race test reuses `test/support/goal-status-race.ts` (`waitsForLock`) and is modelled on
  `goal-status.race.int-spec.ts`.
- Existing tests whose expectation changes: none.

## Patterns

<!-- prettier-ignore -->
| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | Every method takes the caller's `tx`, opens no transaction; locks held until the caller's tx ends; Project then Goal order as Archive/Complete (#7, #8). |
| 3 | Test levels | Pure and fake-port tests are `*.spec.ts` (DB-free); adapter, locks and races are `*.int-spec.ts`; no e2e (no endpoint) (matrix). |
| 4 | ADR-011, ADR-014, ADR-017, ADR-006 | Load-then-check before any lock (#8); weeks own timezone arithmetic (#1, #2); dates are `YYYY-MM-DD` strings, instants `Date`. |
| 6 | Persistence and logging | Raw SQL with bound parameters in the adapter, `app` schema only, no log call, no Prisma type across the contract (#7, #8, #9). |
| 8 | Authentication | `assertWorkspaceResource` with `resourceType: 'goal'`, caller `{ userId, workspaceId }` from `CallerWorkspace.of` (#8); callers map `404`/`403`. |
| — | Module rules (`apps/api/AGENTS.md` Structure) | Domain has no framework (#4, #5); port in `application/`, adapter in `infrastructure/`, contract only in `contracts/` (#6-#9); no `src/common/` helper repeated. |

## Migration

None. `goal_transitions` and its `(goal_id, occurred_at)` index exist (migration
`20261203210000_add_goal_transitions`); `schema.prisma` is unchanged; nothing to regenerate.

## Decisions

- Two methods (`lockForNew`, `lockForExisting`), not a mode flag: mirrors `ProjectReferences`
  (spec Contract signatures).
- Errors stay plain classes without a `code` (F1): consistent with the delivered `GoalArchivedError`;
  the three callers copy the spec Errors table.
- `findForShare` is a new port method rather than a locking flag on `findById`: `findById` stays
  unlocked for the other use cases.
- No library, no ADR needed; `dayBounds` is a refinement of ADR-014's "boundaries" row (C1).

## AC → test matrix

<!-- prettier-ignore -->
| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-6 | unit | `apps/api/src/modules/weeks/domain/week.spec.ts` (add cases) | UTC day; `Europe/Kyiv` 23-hour day (spring) and 25-hour day (autumn); zone whose 00:00 does not exist (start = first instant of the day); end = next day's start; `2026-02-30`, `2026-1-1`, empty → `RangeError` |
| AC-6 | unit | `apps/api/src/modules/weeks/application/week-calendar.spec.ts` (add cases) | zone of the date's week (zone change between weeks); D-04-17 earliest-entry fallback for a date before the first entry; no entry → plain `Error`; same `tx` passed to the history read |
| AC-2,3 | unit | `apps/api/src/modules/goals/domain/goal-activity.spec.ts` | no transitions → true; archived before `from` and never restored → false; restored mid-day → true; archived at `from` exactly → false; restored at `to` exactly → false; archive then restore at equal instants (zero length) → false; Complete then Reopen inside the day → true; Completed all day → false; transition before `createdAt` applied as start state; window start clamped to `createdAt` (created mid-day) |
| AC-1..4 | unit | `apps/api/src/modules/goals/application/goal-references.spec.ts` | precedence: both archived → Project reason; Completed + archived → `GoalArchivedError`; Completed → `GoalCompletedError` (new) and accepted (existing); Project archived on existing; `date: null` → no `dayBounds`, no history; `end <= createdAt` (and `== createdAt`) → no history read; `end > createdAt` → history read; not-active → `GoalNotActiveOnDateError`; current checks fail before history is read; returns `{ goalId, projectId }`; unknown → `WorkspaceResourceNotFoundError`, foreign → `WorkspaceAccessDeniedError`, nothing locked |
| AC-2,5 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `findForShare` returns state and `createdAt`, `null` for unknown; row locked until the tx ends (second `FOR UPDATE NOWAIT` fails); `transitionsOf` ordered by `occurred_at`, ties by write order, `[]` for none, only that Goal |
| AC-1..5 | integration | `apps/api/src/modules/goals/application/goal-references.int-spec.ts` | real adapters: each refusal; created today with a date before creation → accepted; creation-day date accepted when Active at creation; date after an archive with no restore → `GoalNotActiveOnDateError`; Completed existing + date → accepted; other-Workspace Goal → `403` and no lock taken; unknown → `404`; a Workspace with a non-UTC zone (day bounds in the date's zone) |
| AC-5 | integration | `apps/api/src/modules/goals/application/goal-references.race.int-spec.ts` | per competitor (Archive Project, Archive Goal, Complete Goal at 100): check holds its tx → competitor waits (`waitsForLock`) and commits after; competitor committed first → check sees the new state (project / goal archived, Completed refused for new) |

## Checks

Beyond baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm build`):

- `pnpm --filter @archipelago/api test:int` (adapter and race files above; needs `pnpm db:up`).
- Dependency check: `goals/domain/goal-activity.ts` and `weeks/domain/week.ts` import no framework; only
  `weeks/domain` imports `temporal-polyfill` (`grep -rn temporal-polyfill apps/api/src`).
- `git diff --stat -- apps/api/prisma` is empty (no schema change).
