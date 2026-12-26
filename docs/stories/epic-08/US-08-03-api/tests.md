---
artifact_type: test_report
story: US-08-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T07:22:45Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-03-api — Tests

## Tests

Paths: `M/` = `apps/api/src/modules/`, `E/` = `apps/api/test/`; "week e2e" =
`E/reflections-week-review.e2e-spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `M/goals/application/goal-references.progress-in-week.int-spec.ts` | "takes the last value before each boundary …"; "takes the value of the greater ID …" (2 orders); "gives each Goal its own values in one call …" | integration |
| AC-1, 3 | week e2e | "answers the whole review, Original and Current …" (now with `progress`) | e2e, update |
| AC-1 | `E/openapi.e2e-spec.ts` | "describes the progress of the week review …" | e2e, update |
| AC-1 | `M/reflections/application/get-week-review.spec.ts` | "reads no progress until the finalized state has resolved" | unit, update |
| AC-2 | week e2e | "carries the Start of a Goal without an Event in the week to its End …" | e2e, update |
| AC-3 | `M/reflections/domain/goal-progress.spec.ts` | "lists the Current Plan in its order, then …" | unit |
| AC-4 | `goal-progress.spec.ts` | "keeps the order of the Goals with time, then …" | unit |
| AC-4 | `…progress-in-week.int-spec.ts` | "gives once each Goal of the Workspace, in any state …" | integration |
| AC-4 | week e2e | "lists without a plan the Goals with time …" | e2e, update |
| AC-4 | week e2e | "answers zero Tracked Time …" (`progress: []`); "takes no plan, Contribution or finalized state from another Workspace" (Event added) | e2e, update |
| AC-4 | `get-week-review.spec.ts` | "reads no progress for a week it refuses" | unit, update |
| AC-5 | `M/weeks/domain/week.spec.ts` | `weekBoundsOf`: "bounds %s as weekOfInstant does …" (6 cases) | unit, update |
| AC-5 | `M/weeks/application/week-calendar.spec.ts` | `pastWeek`: "answers the week with its Sunday, zone and bounds …"; "answers null for %s" (2 cases) | unit, update |
| AC-5 | `M/reflections/application/reviewable-week.spec.ts` | "accepts %s with its Sunday and timezone" (now with `bounds`, 3 cases) | unit, update |
| AC-5 | week e2e | "counts an Event at a timezone change to the %s in one week only" (east, west) | e2e, update |
| Persistence | `get-week-review.spec.ts` | the "once each" case (now with a plan: start-and-end once, no Event IDs); three "without a plan" cases | unit, update |
| setup | `M/goals/application/update-goal-progress.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/create-goal.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/update-goal.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/list-goal-progress-events.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/get-goal.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/list-goals.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `M/goals/application/count-goals-by-project.spec.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | unit, update |
| setup | `E/support/goal-references-fakes.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | test support, update |
| setup | `E/support/goal-transition-unit.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | test support, update |
| setup | `E/support/goal-status-unit.ts` | fake `GoalRepository`: two new methods, rejecting `unused` | test support, update |

`get-week-review.spec.ts` also has `setup` options (no plan, timed Goals, Event Goals) and passes the
`goals` fake as the new last argument.

## Stubs

Paths under `apps/api/src/modules/`. Each body throws `not implemented`; parameters that lint would flag
are `_`-prefixed (rename freely).

| File | Stub |
| --- | --- |
| `weeks/domain/week.ts` | `weekBoundsOf` |
| `weeks/application/week-calendar.ts`, `weeks/contracts/index.ts` | `WeekCalendar.pastWeek`; type `PastWeek` and its export |
| `goals/application/goal-repository.ts` | abstract `goalIdsWithProgressIn`, `startAndEndProgressOf` |
| `goals/infrastructure/prisma-goal-repository.ts` | both, rejecting |
| `goals/application/goal-references.ts` | both contract methods |
| `reflections/domain/goal-progress.ts` (new) | `plannedGoalIdsOf`, `activeGoalIdsOf`, `progressChangeOf` |
| `reflections/application/get-week-review.ts` | new last constructor parameter `goals: GoalReferences`, unused (real wiring, not a throw) |
| `reflections/reflections.module.ts` | imports `GoalsModule`, injects `GoalReferences` (real wiring) |

`ReviewableWeek`, the response DTO, the controller and `packages/api-client` are untouched.

## Red run

From `apps/api`, one after the other. `pnpm exec vitest run`: exit 1, 20 failed, 3881 passed.
`pnpm test:int`: exit 1, 5 failed, 1101 passed. `pnpm test:e2e`: exit 1, 8 failed, 1438 passed (the
OpenAPI drift test passes). Every failure is a new or updated case. `pnpm turbo run typecheck lint
--filter=@archipelago/api`: 0 errors, 0 warnings; `node scripts/pattern-check.mjs --gate`: nothing found.

| Failing test | Fails at |
| --- | --- |
| `goal-progress.spec.ts`, Current then Original | stub `plannedGoalIdsOf` |
| `goal-progress.spec.ts`, time then Event-only | stub `activeGoalIdsOf` |
| `week.spec.ts`, 6 `weekBoundsOf` cases | stub `weekBoundsOf` |
| `week-calendar.spec.ts`, 3 `pastWeek` cases | stub `pastWeek` |
| `reviewable-week.spec.ts`, first week of use / a week between / latest past week | exact object: `bounds` expected, absent |
| `get-week-review.spec.ts`, "once each" | `startAndEndProgressOf` calls: 1 expected, 0 |
| `get-week-review.spec.ts`, Event-only summaries alone | `goalIdsWithProgressIn` calls: 1 expected, 0 |
| `get-week-review.spec.ts`, no second summaries | same |
| `get-week-review.spec.ts`, only the Event IDs | same |
| `get-week-review.spec.ts`, no progress until finalized resolved | same, after the gate opens |
| `get-week-review.spec.ts`, refused week | same, on the accepted read |
| int: boundaries | stub `startAndEndProgressOf` |
| int: greater ID, lower first | stub `startAndEndProgressOf` |
| int: greater ID, greater first | stub `startAndEndProgressOf` |
| int: several Goals | stub `startAndEndProgressOf` |
| int: Goals with an Event | stub `goalIdsWithProgressIn` |
| week e2e: whole review | `toEqual`: body lacks `progress` |
| week e2e: zero Tracked Time | `toEqual`: body lacks `progress` |
| week e2e: another Workspace | `toMatchObject`: the owner's body lacks `progress` |
| week e2e: carries Start | `progress`: 2 items expected, `undefined` |
| week e2e: without a plan | `progress`: 3 items expected, `undefined` |
| week e2e: change to the east | `progress` of the owning week: 1 item expected, `undefined` |
| week e2e: change to the west | same |
| `openapi.e2e-spec.ts`, progress | `required` contains `progress`: it does not |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/reflections/domain/goal-progress.spec.ts` | `006e7d33810b4e38238cc6c661df388231c9de37c9f124f6c14a42bc3e728286` |
| `apps/api/src/modules/goals/application/goal-references.progress-in-week.int-spec.ts` | `b32c5ecdc9b433c293fdda075688cb0f0f8d4c43d8389598c581d77fb6ed3c4d` |
| `apps/api/src/modules/weeks/domain/week.spec.ts` | `7815234db9bf1e5b25a2420c6221894717b15ebece93a354f85044c2c7fb3ed9` |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | `028baeb41772beac810a215b812f76cbda31550d54e4686b515b18d5a418cae6` |
| `apps/api/src/modules/reflections/application/reviewable-week.spec.ts` | `74c37039836d453dacc1bd945167c8b16d7d3f39d2419fb9a54dcd7424903442` |
| `apps/api/src/modules/reflections/application/get-week-review.spec.ts` | `be6bcf25c0e16d64c48c6c0cbb0b809e4102278832ee98e9f338061723cc34c7` |
| `apps/api/test/reflections-week-review.e2e-spec.ts` | `10190864a8e9ce0d4c3c4e015a333520357dd0f4d664ef5b8c841dca910ad1b8` |
| `apps/api/test/openapi.e2e-spec.ts` | `06c27a9a587d33cec3ca4e6c252de9c4a64d618356778d630abd251617f31ed0` |
| `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | `d2c62416cd599ed268f5f7440850aeb3062c268838d957f9f3829b87fb491f3d` |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | `44b967e59daac7de1ccd7c818cc02d49e167ea686ce004b7b03c3518669026b7` |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | `9bc4739e747a41b7224b1eab011f478c586fa34aded6a786de6ca39f1ad5ceed` |
| `apps/api/src/modules/goals/application/list-goal-progress-events.spec.ts` | `f47992e4415e4fd2bac341b0245c5695178b1653e60e516a192e7a866f035452` |
| `apps/api/src/modules/goals/application/get-goal.spec.ts` | `6db9f45300cb06371111e4127669aba7882ae9d9480407fee9634578dbeab32c` |
| `apps/api/src/modules/goals/application/list-goals.spec.ts` | `81db820ed9e2453fba79591dc23fcf45a34bdadc8953e5c7c8efcbdd2e4a0207` |
| `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts` | `4e02ff7be5e72b50c5322fe45aebb4ccab7b08d6223ae56f0b6fac1448500cfa` |
| `apps/api/test/support/goal-references-fakes.ts` | `b9476d120083f6268bec85b155df7a597aaf8b0b28143b215dac7aaf395c0eeb` |
| `apps/api/test/support/goal-transition-unit.ts` | `2b90d1c7d9da4e0aaac4c73c6dae25e13dbfb85d0f8340569ce9c031ea70716a` |
| `apps/api/test/support/goal-status-unit.ts` | `2afbd8eded34ca241b5b1af9f6c8c4406d7c8ec86e2e194bf6a578432dab1095` |
