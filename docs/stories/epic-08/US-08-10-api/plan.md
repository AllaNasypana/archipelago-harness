---
artifact_type: implementation_plan
story: US-08-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T20:08:29Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
---

# US-08-10-api — Implementation plan

## Approach

`reflections` gets a second table, `app.reflection_goals`: one row per Goal of a finalized week with the
name and state the review showed. `WeekConfirmation` already builds the review it compares; it now also
stores the Goals of that same read, in the same transaction. `WeekReview.of`, the one calculation behind
the endpoint, puts the kept values over the live ones when the week is finalized, before it builds the
rest of the review. So every place that shows a Goal, and `reviewVersion`, follow without a list of
places. `analytics`, `goals`, `projects`, `weeks`, the HTTP contract and all writers stay as they are.

## Changes

Paths are under `apps/api/`; **R** = `src/modules/reflections`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `prisma/schema.prisma` (modify) | model `ReflectionGoal` (spec → Persistence); its `///` line names the owner, the Monday CHECK and why `projectId` has no relation. Back-relations `reflectionGoals` on `Workspace` and `Goal`, schema-only | 5, 6 |
| 2 | `prisma/migrations/<timestamp>_add_reflection_goals/migration.sql` (create) | see Migration | 5, 6 |
| 3 | `R/application/kept-goals-repository.ts` (create) | abstract `KeptGoalsRepository`: `insertAll(input: { workspaceId: string; weekStart: string; goals: ReviewedGoal[] }, tx: TransactionContext): Promise<void>`; `find(ref: { workspaceId: string; weekStart: string }, tx): Promise<ReviewedGoal[]>`. `import type` of #4, as #4 has of this file | 1, 2, 5 |
| 4 | `R/application/week-review.ts` (modify) | Exports `ReviewedGoal`. Constructor `(attention, goals, calendar, keptGoals: KeptGoalsRepository)`. With a `finalizedAt`: one `find`, then a pure file-local helper replaces `name`, `completed`, `archived` and `project` in `goals` and in `goals` and `unplannedGoals` of both versions; figures and `dayMinutes` stay. This happens before `progress` and `weeklyAttention` are built. `activeGoals` takes the Event-only Goals from the kept values, without `summariesOf`. A Goal without kept values throws a plain `Error` with its ID (E8), in one lookup that both use. With `null`: no `find`, everything as today | 1, 2, 3, 7 |
| 5 | `R/application/week-confirmation.ts` (modify) | Constructor `(weekReview, answers, keptGoals: KeptGoalsRepository)`. `assertCurrent` becomes `confirm`, same input, `Promise<void>`: review read, answers read, compare or throw, then `insertAll` with each Goal once from `attention.goals` and `progress` of that read. The awaits stay in this order. Doc comments say that it keeps what it compared | 5, 6 |
| 6 | `R/infrastructure/prisma-kept-goals-repository.ts` (create) | `PrismaKeptGoalsRepository extends KeptGoalsRepository`. `insertAll`: no statement for no Goals, else one raw `INSERT … SELECT … ORDER BY goal_id` that names each column (the entries of `progress` carry more fields); no `ON CONFLICT`, no catch. `find`: by Workspace and week, IDs as text, mapped to `ReviewedGoal` | 1, 2, 5, 6 |
| 7 | `R/reflections.module.ts` (modify) | `{ provide: KeptGoalsRepository, useClass: PrismaKeptGoalsRepository }`; the port in the parts of `WeekReview` and `WeekConfirmation`. No export; `contracts/index.ts` is not changed | 1, 5 |
| 8 | `src/workflows/week-finalization/finalize-week.ts` (modify) | calls `confirm` instead of `assertCurrent`, still only after `null` from `lock` and before `mark`; the comment above it covers the keeping | 5, 6 |
| 9 | `scripts/move-test-account-back.ts` (modify) | `reflection_goals` in `TABLES_WITHOUT_WEEK`; the comment gains the second reason (spec → Local command) | D-08-09 |

**Written by TEST_FIRST** (test support):

| # | File | What |
| --- | --- | --- |
| T1 | `test/support/identity-fixtures.ts` (modify) | `cleanIdentity()` deletes `reflection_goals` before `goals`, beside `reflection_answers`, behind `tableExists`: without the guard every suite with a user fails in the red run |
| T2 | `test/support/reflection-goals-fixtures.ts` (create) | `insertKeptGoals(options: { workspaceId: string; weekStart: string; goalIds: string[] }): Promise<void>`: keeps the present name and state of these Goals and their Projects, as a finalization would. Behind `tableExists`, as `insertAnswers` |
| T3 | `test/support/week-finalization-test-module.ts` (modify) | one `PrismaKeptGoalsRepository` for `WeekReview` and `WeekConfirmation`; also returns `reviewOf(userId: string, week: string)`, the read of `GetWeekReview` |
| T4 | `test/support/week-e2e.ts` (modify) | `confirmIn` of REV moves here with `app` and the clock as parameters, since KEEP needs it too; it restores the clock to its value on entry. REV calls it. The copies in other files stay |

## Impact

**Existing tests that need only setup** (TEST_FIRST; no expectation changes)

- REV, three cases that finalize by SQL with a Goal: "answers finalized with the instant of finalization
  beside the figures (AC-1)", "gives the cells of a finalized week (AC-1)", "takes no plan, Contribution or
  finalized state from another Workspace (AC-5)". Each seeds T2 for its Goal.
- `get-week-review.spec.ts`: `WeekReview` gets a fake `KeptGoalsRepository`.

Spec-review F4 is declined: in INT, "gives two calls at once…", the second call's confirmation is not
current, so reaching `confirm` already fails that test; "a repeat" shows that nothing is kept again.

**Must not change**

- `WeekAttention.of` and its result: the Dashboard and `GET /analytics/weeks/{week}/attention` stay live.
- The review of a pending week, its queries included; the figures, Goal set and order of any review.
- The answers row and its endpoints; `WeekLock`, `WeekFinalization`; all errors of US-08-09-api.
- The OpenAPI document and `packages/api-client`.

**Data access and concurrency (AGENTS.md §5.2)**

| Question | Answer |
| --- | --- |
| Finalize | one `INSERT` more, under the week lock; one row per Goal of one week's review |
| Read, finalized week | one `SELECT` more, served by the unique key. The two live queries of `WeekAttention.of` run and their names are replaced (spec → Use cases); no query per Goal |
| Read, pending week | nothing added |
| Lock order | week row, then `FOR KEY SHARE` on the Goals in ascending ID, then the Workspace row at commit (spec → Locks) |
| Two calls at once, a retry | the second finds the stored time and never reaches `confirm` |
| Goal or Project changed since the comparison | the compared values are stored; the change counts as later (D-08-17). A rename of a Goal that runs meanwhile makes the insert wait for it, at most until that short transaction ends |
| Archive of a Project at the same time | no deadlock: no lock on the Project, Goals in the order of `cascade` |
| Another Workspace | every statement carries the resolved `workspaceId`; the composite key refuses a foreign Goal |
| A state the UI never sends | a kept row of an open week cannot arise; if it did, the unique key rolls the finalization back |
| Fails halfway | one transaction: rows, mark and a new week row go together |

**What could regress**

- A place that shows a Goal and is built before the replacement would stay live: `progress`,
  `weeklyAttention` and the Event-only Goals. "AC-1, AC-2: every place" covers all three.
- `cleanIdentity()` runs in every database suite: a missed delete fails them on the `RESTRICT` key.
- Weeks finalized earlier on a developer's database answer `500` (D-08-18). No backfill, no fallback.

**At acceptance, not in this diff:** rows `reflections` and `week-finalization` of
`docs/architecture/module-map.md` (spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | The one `run` of `FinalizeWeek`; `tx` handed on; week row first, then own rows; errors rethrown unchanged (#5, #6, #8) |
| 1 | Workflow module | Imports `contracts/` only; the contract publishes the service, not the repository (#7, #8) |
| 3 | Tests | Database cases only in `int` and `e2e`; holds and failures sit in the real adapters; the guarded cleanup (T1–T3) |
| 4 | ADR-005, 006, 011, 014, 016 | `uuidv7()` key, date as text, `workspace_id` with composite key, keeping under the exclusive lock, a repeat writes nothing (#1, #2, #6, #8) |
| 6 | Persistence, logging | snake_case maps, `week_start` in raw SQL only, CHECK and revision trigger in the creating migration, the move command decided (#1, #2, #6, #9). No log call |

Searched before planning: `GoalSummary` and `liveOf` of the other modules have another shape or are
private; `ReviewedGoal` exists and is reused. No helper covers #6.

## Migration (api `app`)

- `prisma migrate dev --create-only --name add_reflection_goals`, then add by hand
  `reflection_goals_week_start_monday_check` and the deferred trigger
  `reflection_goals_bump_workspace_revision`, both as in `20261226103011_add_reflection_answers`.
- The header comment says what is hand-written and why, and that `project_id` has no foreign key on
  purpose (deadlock with Archive).
- Additive: one empty table; no existing row is read or changed, no backfill.
- Locally: `prisma migrate dev`, then `prisma:generate`; `globalSetup` migrates the test database. If
  Prisma proposes a reset, stop and report it; never reset.

## Decisions

| Topic | Choice |
| --- | --- |
| Library, ADR | none new |
| Form of the insert | `unnest` of typed arrays, as `prisma-weekly-plan-repository.ts` does for `uuid[]` and `int[]`. No code here binds `text[]` or `boolean[]` yet: if they do not bind, one `VALUES` list by `Prisma.join`, still one ordered statement |
| Where the replacement lives | `week-review.ts`, beside the other pure helpers of the read; no class or file of its own for one caller |

## AC → test matrix

What each case asserts is in spec → Tests, under the same name. Under `apps/api/`:
**KEEP** = `test/reflections-week-kept-review.e2e-spec.ts` (new),
**REV** = `test/reflections-week-review.e2e-spec.ts`,
**FIN** = `test/reflections-week-finalize.e2e-spec.ts`,
**CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts`,
**INT** = `src/workflows/week-finalization/week-finalization.int-spec.ts`,
**RACE** = `src/workflows/week-finalization/week-finalization.race.int-spec.ts`,
**REPO** = `R/infrastructure/prisma-kept-goals-repository.int-spec.ts` (new).

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | KEEP | Project: new name; Archive; Restore of one archived with its Goals before the finalization |
| AC-2 | e2e | KEEP | Goal: new name; Archive; Complete at 100%; Restore; Reopen; new progress in the current week |
| AC-1, AC-2 | e2e | KEEP | every place: planned week (dropped Goal included); week without a plan (Event-only Goal included) |
| AC-1, AC-2 | unit | `R/application/get-week-review.spec.ts` | a finalized week without a plan: kept values read once, `summariesOf` never asked for the Event-only Goals. Another guarantee: the number of queries |
| AC-3 | e2e | KEEP | the pending one of two past weeks shows the new values, the finalized one is equal |
| AC-3 | e2e, existing | REV | "lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4)" |
| AC-4 | e2e | KEEP | rows equal over review, save of the answers and Finalize |
| AC-4 | e2e | **update** FIN | "changes no Goal, Progress Event, Contribution, plan or answers row (AC-1)": `reflection_goals` is left out of the comparison, as `weeks` is; all else stays |
| AC-5 | e2e | KEEP | same review before and after: planned week; week without a plan; each with a completed and an archived Goal |
| AC-5 | integration | RACE | a rename commits after the comparison read; Archive of a Project with two shown Goals held between its halves |
| AC-6 | e2e, existing | CONF | "refuses a confirmation once %s (AC-1)" |
| AC-6 | integration | INT | failure after the mark, week with a Goal: no kept row, week pending; the next call finalizes and keeps |
| AC-6 | e2e | KEEP | a repeat after a rename: first time, kept rows, revision and review unchanged |
| AC-7, E8 | e2e | KEEP | `500`: no kept values; all but the planned Goal with time; all but the dropped Goal; all but the Event-only Goal |
| AC-7 | e2e | KEEP | a week without any Goal, finalized: `200`, empty lists |
| AC-2 (D-08-02) | e2e | KEEP | `GET /analytics/weeks/{week}/attention` of the finalized week shows the new name |
| AC-1 (scope) | integration | REPO | `find` gives only the asked Workspace and week |
| AC-5 (constraints) | integration | REPO | a Tuesday → `23514`; a second row of Workspace, week and Goal → `23505`; a Goal of another Workspace → `23503` |
| Revision trigger | integration, existing | `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | the catalog case; no edit |
| Local command | integration, existing | `scripts/move-test-account-back.command.int-spec.ts` | "are all either moved or listed as having no week (AC-7)"; no edit |

The levels are those of the spec; the unit row is added. No manual check.

**Notes for the test writer**

- Planned week: version 1 with three Goals through T4, then version 2 without the dropped one by
  `insertPlanVersion`, which keeps its position row. A Goal added only by that helper has no position row
  and is not read.
- Start states (Restore, Reopen, "same review"): confirm the plan first, since it refuses archived and
  completed Goals; then archive or complete; then read the confirmation and finalize. Archive the Project
  through its endpoint, so that its Goals are marked as archived with it.
- RACE, rename: pass one `PrismaReflectionAnswersRepository` to T3 and read the confirmation before
  `holdAfter(answers, 'find')`: `confirmationOf` calls `find` too and would use up the hold. Await the
  rename, then `proceed()`.
- RACE, Archive: `holdAfter(app.projectLifecycle, 'archive')` with `app.archiveProject`. Finalize must
  settle while Archive is held, so no `expectWaiting`; `proceed()` in `finally`.
- A repeat: read the revision after the rename, before the second Finalize. The kept rows are
  `accountRowsOf(workspaceId).reflection_goals`; assert that they are not empty before comparing.
- Unit case: `finalizedAmong` of the fake must answer the week; `CountingWeekRepository` answers none.
- The red run: INT, RACE and REPO cannot resolve #6. Green before the code, and to be recorded as such:
  AC-4 in KEEP, "same review", "no Goal", the live attention, the existing e2e cases, and "new progress in
  the current week" (the review never showed live progress; it guards that). The other KEEP cases fail on
  a live value or on `200` instead of `500`; "a repeat" on the missing kept rows.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`, one after the other:

1. `pnpm --filter @archipelago/api prisma:generate`
2. `pnpm --filter @archipelago/api test:int`
3. `pnpm --filter @archipelago/api test:e2e`
4. `pnpm --filter @archipelago/api openapi:generate`: leaves no diff in `packages/api-client`
5. `grep -rn "assertCurrent" apps/api/src apps/api/test`: no match
6. `node scripts/pattern-check.mjs --gate`
