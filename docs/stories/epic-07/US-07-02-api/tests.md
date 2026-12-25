---
artifact_type: test_report
story: US-07-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T10:19:32Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-api — Tests

## Tests

Paths under `apps/api/`: `M` = `src/modules`, `T` = `test`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1, AC-5 | `M/goals/application/goal-references.spec.ts` | "answers priority and progress keyed by Goal for the caller Workspace, reading no Project" | unit, `update` |
| AC-5 | same | "rejects with a plain Error naming the Goal that is not found" | unit, `update` |
| AC-1, AC-3 | `M/analytics/application/get-dashboard.spec.ts` | "reads each once for the Focus Goals of both versions, and not at all without a plan" | unit, `update` |
| AC-1 | `M/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts` | "answers P1, P2 and P3 with the progress as a number, 0 and 100 included" | int, `update` |
| AC-5 | same | "answers only the own Goal when asked for a foreign one too" | int, `update` |
| AC-3 | `M/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` | "sums every date of each asked Goal as a number, one row per Goal with Contributions" | int, `update` |
| AC-5 | same | "answers only the own Goal when asked for a foreign one too" | int, `update` |
| AC-1 | `T/analytics-dashboard.e2e-spec.ts` | "gives a row with the own priority and progress to an Active, a Completed, an archived Goal and a Goal of an archived Project" | e2e, `update` |
| AC-1 | same | "gives the priority and progress of now for the previous week, not those of the confirmation" | e2e, `update` |
| AC-2 | same | "compares the same Tracked Time with the Original and the Current version…" (exact body: three fields on Focus rows, none on `unplannedGoals`) | e2e, `update` |
| AC-3 | same | "gives each Focus Goal the sum of its Contributions of every week, the same in both versions" | e2e, `update` |
| AC-3 | same | "gives each Planned value and null shares… for a plan without Contributions in the week, the all-time minutes still given" (retitled, one Contribution in the previous week; also the spec row "`trackedMinutes` 0") | e2e, `update` |
| AC-4 | same | "differs only in that Goal progress, in both versions, after a progress update" | e2e, `update` |
| AC-1, AC-3 | `T/openapi.e2e-spec.ts` | "describes reading the Dashboard…" (three required fields with enum and bounds, not nullable; absent from `AttentionPlannedGoalResponseDto`) | e2e, `update` |
| AC-1 | `T/analytics-week-attention.e2e-spec.ts` | "answers 200 no-store with the minutes…" (also the exact keys of a Focus row) | e2e, `update` |
| — | `M/goals/application/{create-goal,update-goal,update-goal-progress,get-goal,list-goals,count-goals-by-project,list-goal-progress-events}.spec.ts`, `T/support/{goal-transition-unit,goal-status-unit}.ts` | setup only: `priorityAndProgressOf` rejecting `unused` | unit, `update` |
| — | `M/contributions/application/{create-contribution,update-contribution,delete-contribution,list-contributions,get-contribution-total}.spec.ts` | setup only: `allTimeMinutesByGoal` rejecting `unused` | unit, `update` |
| — | `T/support/goal-references-fakes.ts` | setup only: recording fake, new option `priorityAndProgressRows` | support, `update` |

In `get-dashboard.spec.ts`, `setup` also passes two more constructor arguments, and its fakes answer baselines, week minutes and all-time minutes; existing expectations are unchanged.

Existing e2e "`GET /contributions`" (`contributions-list.e2e-spec.ts`, exact `goal` object) is unchanged and passes.

## Stubs

Paths under `apps/api/src/modules/`. Every new method rejects with `not implemented`; IMPLEMENTATION fills it.

| File | Stub |
| --- | --- |
| `goals/application/goal-repository.ts` | abstract `priorityAndProgressOf` |
| `goals/infrastructure/prisma-goal-repository.ts` | `priorityAndProgressOf` |
| `goals/application/goal-references.ts` | type `GoalPriorityAndProgress`, `priorityAndProgressOf` |
| `goals/contracts/index.ts` | exports the type |
| `contributions/application/contribution-repository.ts` | abstract `allTimeMinutesByGoal` |
| `contributions/infrastructure/prisma-contribution-repository.ts` | `allTimeMinutesByGoal` |
| `contributions/application/contribution-minutes.ts` | `allTimeByGoal` (the class comment is still to be reworded, plan #6) |
| `analytics/application/get-dashboard.ts` | constructor gains `goals`, `minutes` (declared `readonly`, unused; make them `private`); `execute` unchanged |
| `analytics/analytics.module.ts` | injects `GoalReferences`, `ContributionMinutes` into `GetDashboard` |

Response DTO, `openapi.json` and the generated client are untouched.

## Red run

`pnpm db:up`, then one after the other:

- `pnpm --filter @archipelago/api test`: exit 1; 3 failed, 3768 passed.
- `pnpm --filter @archipelago/api test:int`: exit 1; 4 failed, 1068 passed.
- `pnpm --filter @archipelago/api test:e2e`: exit 1; 7 failed, 1394 passed.

| Failing test (short) | Fails at |
| --- | --- |
| references: keyed by Goal | stub: `not implemented` |
| references: missing Goal | message expected to contain the Goal ID, received `not implemented` |
| GetDashboard: reads each once | `priorityAndProgressOf` calls: expected 1, got 0 |
| int goals: P1/P2/P3 | stub: `not implemented` |
| int goals: foreign Goal | expected to resolve, stub rejects |
| int contributions: all dates | stub: `not implemented` |
| int contributions: foreign Goal | expected to resolve, stub rejects |
| e2e: AC-2 exact body | body lacks `priority`, `progress`, `allTimeMinutes` |
| e2e: no Contributions in the week | same three fields missing |
| e2e: four Goal states | rows lack `priority`, `progress` |
| e2e: previous week, values of now | rows lack `priority`, `progress` |
| e2e: sums over weeks | rows lack `allTimeMinutes` |
| e2e: progress update | body after the update lacks `progress` 40 |
| openapi: Dashboard | `priority` schema: expected the enum, received `undefined` |

Green before the code by plan, not counted as red: the exact Focus-row keys in `analytics-week-attention.e2e-spec.ts` (a guard that the attention body does not grow). The "without a plan" half of the `GetDashboard` test sits in the same test as the red half.

`pnpm turbo run typecheck lint --filter=@archipelago/api`: exit 0, 0 lint warnings. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/analytics/application/get-dashboard.spec.ts` | `e62055880c10583d9fb364bc23057197e87223e21991d815d220b5200547692a` |
| `apps/api/src/modules/contributions/application/create-contribution.spec.ts` | `8b46d7b9eca4effbeab86f9c622676ea11603d0de348867c5939e76024d322f2` |
| `apps/api/src/modules/contributions/application/delete-contribution.spec.ts` | `1e8498ddd70b8bd56f6df79ac719cd453b36d815bc685ccfeb878349be0724e8` |
| `apps/api/src/modules/contributions/application/get-contribution-total.spec.ts` | `25fcf8ed8317e0ecc377a99a9deb86b8cd1bcb6e96cc2d6793e741638605de20` |
| `apps/api/src/modules/contributions/application/list-contributions.spec.ts` | `150c8ed4a7de2c4fd031f485c5dc107115251404fc7ad4db6dbec844f8e3c71c` |
| `apps/api/src/modules/contributions/application/update-contribution.spec.ts` | `a034609f1a24172248fbeff6c5e93be741313b0b2448f1f0bb69c72c672be379` |
| `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts` | `c434e45a63dc9aac72d8a855cfb9ae5e25be1f7902ffb7532193709960fc44c9` |
| `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts` | `54b89dc1b3c6aa5a4566592eb23421fe0e974bfbe9935cef2465557ce43e9987` |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | `d5a366113ea194dd0af004ba917f131159764ca6f1665647427a219222a843ce` |
| `apps/api/src/modules/goals/application/get-goal.spec.ts` | `e30302da5a412af40b70654945fab5b902d6414ac5d8f75eb35acff41633bb89` |
| `apps/api/src/modules/goals/application/goal-references.spec.ts` | `fb0f5ec41a88165bc2d76c4feed0da343094630083ce5796c30a84b89ffe5e0a` |
| `apps/api/src/modules/goals/application/list-goal-progress-events.spec.ts` | `4550293b239dc490ba0e162fc45270e8808dbbdfb59b33c7d7858a8793d010db` |
| `apps/api/src/modules/goals/application/list-goals.spec.ts` | `f23b05585bc52b5167d55834fd4ff0a6dd19fef7cd973d85c108f0c06ef45e84` |
| `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | `1c59a802cbd1f498d2cfd8e12d3840b16deadd97d54d602f2e93af8a6167d070` |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | `eab03140aeb816a8aeeb105ea8327b94c6fd319eaf928891d8302b027e8c7053` |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.priorities.int-spec.ts` | `bee5957548c0b11142d0df0fec92012b8185c439b563a6978ed1209ed6a3f07a` |
| `apps/api/test/analytics-dashboard.e2e-spec.ts` | `88692242daebb8f8f1e18ac548ba016609a37b5d39b0708ca1c23d8d4fa350bd` |
| `apps/api/test/analytics-week-attention.e2e-spec.ts` | `7ac57866bdbc58340243587233874344d65ac27acb7500f81584a84f07481472` |
| `apps/api/test/openapi.e2e-spec.ts` | `89f5e0dbbc50ebb66f1a960b040ece8c21b770e92b8fec64f4232fd7136a31e6` |
| `apps/api/test/support/goal-references-fakes.ts` | `6482ad4cbb4081f77f7c77af4e83ea137ca03d5c05b39945869d98c24f0927c2` |
| `apps/api/test/support/goal-status-unit.ts` | `079e6ad9e65f95018f0be1b1b969b0ccbcb1ee2d7508f1196871aaf1e7b4818c` |
| `apps/api/test/support/goal-transition-unit.ts` | `0f3f07013d4d9b19661adfc977d1842f7ab9077e529991b20f54fceeed80e94a` |
