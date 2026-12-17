---
artifact_type: implementation_plan
story: US-06-20-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-17T12:49:11Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-20-api/spec-review.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
---

# US-06-20-api — Plan

## Approach

One pure rule file `focus/domain/needs-review.ts` decides the inactive Goals of a week and the
reasons of a plan; `planTotalsOf` keeps only totals (spec R1). `WeeklyPlanAssembler` reads the
week position itself (`positionOf` replaces `weekOf`) and, for the Current version of a current or
future week, asks the new `GoalReferences.latestCompletionsOf` (one statement over
`app.goal_transitions`) about the Completed Goals only. All five answers already pass through the
assembler, so no use case, controller or route changes; the response DTOs gain two fields and the
client is regenerated. Nothing is stored, no migration (AC-4).

## Changes

Paths under `apps/api/src/modules/` unless stated. Order: domain, application, infrastructure,
presentation, generated.

| #   | File                                                    | What and why                                      | AC         |
| --- | ------------------------------------------------------- | ------------------------------------------------- | ---------- |
| 1   | create `focus/domain/needs-review.ts`                   | Pure rule (signatures below)                      | AC-1..4    |
| 2   | modify `focus/domain/weekly-plan.ts`                    | `planTotalsOf` drops `needsReview` (R1)           | AC-1       |
| 3   | modify `goals/application/goal-repository.ts`           | Abstract `latestCompletionsOf`                    | AC-2, AC-5 |
| 4   | modify `goals/infrastructure/prisma-goal-repository.ts` | Implement #3, one `$queryRaw`                     | AC-2, AC-5 |
| 5   | modify `goals/application/goal-references.ts`           | Contract read `latestCompletionsOf`               | AC-2, AC-5 |
| 6   | modify `focus/application/weekly-plan-assembler.ts`     | `positionOf`, causes, reasons                     | AC-1..5    |
| 7   | modify `focus/presentation/weekly-plan.response.dto.ts` | Two new fields, snapshot                          | AC-1, 3, 5 |
| 8   | regenerate `packages/api-client`                        | `pnpm --filter @archipelago/api openapi:generate` | AC-5       |

Details:

- **#1** imports only `MAX_TOTAL_PLANNED_ATTENTION` from `weekly-plan.ts`. Exports
  `type NeedsReviewReason = 'unallocated' | 'inactive_goals'`,
  `type InactiveGoalFacts = { goalId; archived; projectArchived; completed; latestCompletedAt: Date | null }`,
  `inactiveGoalIdsOf(input: { appliesToWeek: boolean; week: { start: Date; end: Date } | null; goals: readonly InactiveGoalFacts[] }): string[]`,
  `needsReviewOf(input: { totalPlannedAttention: number; inactiveGoalIds: readonly string[] }): { needsReview: boolean; needsReviewReasons: NeedsReviewReason[] }`.
  Rules exactly as spec "Domain rules" (exempt only a `completed` Goal with
  `start <= latestCompletedAt < end`; order `unallocated` then `inactive_goals`).
- **#3** `latestCompletionsOf(goalIds: string[], workspaceId: string, tx: TransactionContext): Promise<{ goalId: string; completedAt: Date }[]>`:
  latest `completed` transition per Goal, no entry without one.
- **#4** `MAX(occurred_at)` grouped by `goal_id`, `kind = 'completed'`, `goal_id = ANY(..::uuid[])`,
  `workspace_id`; same style as `summariesOf`/`transitionsOf`; index `(goal_id, occurred_at)` serves it.
- **#5** `latestCompletionsOf(ref: { goalIds: string[]; caller: Caller }, tx): Promise<ReadonlyMap<string, Date>>`;
  `[]` → empty map, no repository call; `caller.workspaceId`; no lock. `GoalReferences` is already
  exported by `goals/contracts`, nothing to add there.
- **#6** `PlanGoalRow` gains `causesNeedsReview: boolean`; the `plan` of `WeeklyPlanRead` and
  `PlanVersionRead` is `ReturnType<typeof planTotalsOf> & ReturnType<typeof needsReviewOf>`.
  `appliesToWeek` = `kind` is `current` or `future` (and, for versions, `current: true`). A private
  helper calls `dayBounds(weekStart)`, `dayBounds(weekEnd)` and `latestCompletionsOf` only when
  `appliesToWeek` and some summary is Completed, builds `InactiveGoalFacts` from the summaries
  (`projectArchived` = `project.archived`) and calls `inactiveGoalIdsOf`. Other version items call
  `needsReviewOf` with no inactive Goal. No plan → no Goal read.
- **#7** `WeeklyPlanGoalResponseDto.causesNeedsReview`; `WeeklyPlanVersionResponseDto.needsReviewReasons`
  (`@ApiProperty({ enum: [...], isArray: true })`) and the new `needsReview` description (spec
  "Response DTO"); `SNAPSHOT_FIELDS`, `snapshotOf`, `rowOf` carry them. The versions DTO
  (`PickType` of `SNAPSHOT_FIELDS`) follows with no edit.

No change: use cases, `focus.controller.ts`, `focus.module.ts`, `goals/contracts/index.ts`, Prisma schema.

## Impact

- **Fakes (setup only):** every `class FakeGoalRepository extends GoalRepository` (nine files:
  seven `goals/application/*.spec.ts`, `test/support/goal-transition-unit.ts`,
  `test/support/goal-references-fakes.ts`) gains a `latestCompletionsOf` stub or typecheck fails;
  `goal-references-fakes.ts` answers it from a map. The `weeks` fakes of the assembler specs answer
  `positionOf` and `dayBounds`.
- `ConfirmFirstPlan`, `SavePlanChanges`: one more history read inside the assembler (spec F3);
  their specs fake the assembler, so their `positionOf` assertions stay.
- Web `needsReview` readers are US-06-20-web; until then "Not allocated 0%" shows for a 100% plan
  with an inactive Goal (spec F5; EPIC_REVIEW checks US-06-20-web is DONE). Analytics untouched.
- Module map rows `focus`, `goals`: updated at HUMAN_ACCEPTANCE.
- Unchanged: statuses, error codes, request shapes, `unallocated`, `totalPlannedAttention`; reads take
  no lock and write nothing.

## Patterns

| §        | Topic                  | How the plan follows it (Changes #)                                                                     |
| -------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| 3        | Test levels and files  | Unit with fakes, repository and reads in `*.int-spec.ts`, HTTP in e2e (matrix)                          |
| 4        | ADR-011, 006, 014, 017 | Workspace-filtered read (#4); bounds only from `dayBounds`, no `Temporal` (#6)                          |
| 7        | HTTP errors            | No new status or code; plain enum `@ApiProperty` (#7)                                                   |
| 8        | Authentication         | Guards unchanged; the new read takes the `Caller` (#5, #6)                                              |
| AGENTS 3 | Module boundaries      | Rule in `focus/domain`, no framework import; `goals` through `GoalReferences`, a `Map` out (#1, #5, #6) |
| AGENTS 5 | Generated code         | Client regenerated, not edited (#8)                                                                     |

Pattern check: `dayBounds` exists in `weeks` (reused); `summariesOf` is the query model for #4;
nothing in `src/common/` duplicates the rule; each `FakeGoalRepository` is a local class by convention.

## Migration

None: no column, table, index or backfill. A Completed Goal without a transition stays a cause (C1).

## Decisions

- `appliesToWeek` is decided in the assembler from `WeekPosition.kind`; the domain gets a boolean.
- Port returns an array, contract a `Map`, like `summariesOf`/`prioritiesOf`.
- No library, no shared vectors (no validation rule, ADR-004), no ADR.

## AC → test matrix

Cases are the spec's "Tests" list. `update` rows change an existing expectation (never loosened);
fake changes are setup (Impact). No `manual, deferred` row: every AC has an automated test.

| AC         | Level               | Test file (under `apps/api/`)                                                                                                  | Cases                                                                                                                                                                                                                                                                                  |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1..4    | unit                | `src/modules/focus/domain/needs-review.spec.ts`                                                                                | each inactive state; Completed before, in, after the week; no transition; `start` in, `end` out; DST; reopened then archived; completed in week then again after; `appliesToWeek: false`; reason lists; totals 1, 90, 99, 100; restored still Completed → cause, restored Active → not |
| AC-1       | unit, update        | `src/modules/focus/domain/weekly-plan.spec.ts`                                                                                 | `planTotalsOf` `it.each` loses `needsReview` (cases move to needs-review.spec)                                                                                                                                                                                                         |
| AC-5       | unit                | `src/modules/goals/application/goal-references.spec.ts`                                                                        | caller `workspaceId` passed; `[]` → no repository call                                                                                                                                                                                                                                 |
| AC-1, 3    | unit, update        | `src/modules/focus/application/get-weekly-plan.spec.ts`                                                                        | `positionOf` once with `[WORKSPACE, WEEK]`; past → total only; current → causes; no completions read without a Completed Goal; null plan → no Goal read                                                                                                                                |
| AC-1, 3    | unit, update        | `src/modules/focus/application/list-weekly-plan-versions.spec.ts`                                                              | same fakes; only the `current` item marked                                                                                                                                                                                                                                             |
| AC-5       | unit, update        | `src/modules/focus/application/get-carry-forward.spec.ts`                                                                      | past source → `['unallocated']`                                                                                                                                                                                                                                                        |
| AC-5       | unit, update        | `src/modules/focus/application/{confirm-first-plan,save-plan-changes}.spec.ts`                                                 | typed fixture gains the new fields                                                                                                                                                                                                                                                     |
| AC-1, 5    | unit, update        | `src/modules/focus/presentation/{weekly-plan,weekly-plan-versions}.response.dto.spec.ts`                                       | deep-equal and exact key lists gain the fields; new mapping case                                                                                                                                                                                                                       |
| AC-2, 5    | integration         | `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts`                                               | latest of several; `reopened` ignored; foreign Workspace dropped; none → absent                                                                                                                                                                                                        |
| AC-1, 2, 4 | integration, update | `src/modules/focus/application/get-weekly-plan.int-spec.ts`                                                                    | in-week completion exempt, also after archive; before week → cause; past week; removal, restore, reopen clear; restore of earlier completion stays; rows unchanged; "live flags" case → three causes                                                                                   |
| AC-5       | integration, update | `src/modules/focus/application/{confirm-first-plan,get-carry-forward,list-weekly-plan-versions,save-plan-changes}.int-spec.ts` | new fields as spec; save: `['unallocated','inactive_goals']`                                                                                                                                                                                                                           |
| AC-1, 3, 5 | e2e, update         | `test/focus-plan-read.e2e-spec.ts`, `test/focus-plan-versions.e2e-spec.ts`                                                     | archive through API → cause in read, confirm body, `current` item; earlier item and past week total only; other user `plan: null`; key lists                                                                                                                                           |
| AC-5       | e2e, update         | `test/focus-carry-forward.e2e-spec.ts`                                                                                         | current-week source: `a`, `b`, `legacy` causes, `c` not                                                                                                                                                                                                                                |
| AC-4, 5    | e2e, update         | `test/{focus-plans,focus-plan-save,focus-plan-independence}.e2e-spec.ts`                                                       | bodies gain the fields; `stored()` drops derived fields, rows unchanged                                                                                                                                                                                                                |
| AC-5       | e2e, update         | `test/openapi.e2e-spec.ts`                                                                                                     | properties and `required` gain both fields, enum listed                                                                                                                                                                                                                                |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`; the client diff is only the two fields and the enum.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`; then `test:int` and `test:e2e`
  one after the other (`pnpm db:up`).
- `pnpm --filter @archipelago/web prisma:generate` then `pnpm --filter @archipelago/web typecheck`
  (web reads `needsReview`; it must still compile).
- `node scripts/pattern-check.mjs --gate`.
