---
artifact_type: test_report
story: US-08-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-28T17:18:52Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-14-api — Tests

## Tests

Paths under `apps/api/`. **RULE** = `src/modules/reflections/domain/goal-progress.spec.ts`, **UNIT** =
`src/modules/reflections/application/get-week-review.spec.ts`, **REV** =
`test/reflections-week-review.e2e-spec.ts`, **KEEP** = `test/reflections-week-kept-review.e2e-spec.ts`,
**CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1, AC-5 | RULE | lists the planned Goals, then those with time, then those with only an Event by ID, each once | unit, update |
| AC-3, AC-5 | RULE | keeps the order of the Goals with time without a plan, then adds the Event-only Goals by ID | unit, update |
| Persistence | UNIT | reads the Workspace, … and Event IDs once each with a plan | unit, update |
| Persistence | UNIT | reads a second summaries, for the outside Event-only Goal alone, with a plan | unit |
| AC-4 | UNIT | takes the outside Event-only Goal of a finalized week with a plan from the kept values | unit |
| AC-1, AC-2, AC-5 | REV | lists the Current Plan, then the other Goals with time, then those with only an Event, without the untouched dropped Goal | e2e |
| AC-1, AC-3 | REV | answers the whole review, Original and Current with unrounded shares and deviations | e2e, update |
| AC-4 | KEEP | keeps the old names in every place of a week with a plan, the dropped Goal included | e2e, update |
| AC-4 | KEEP | keeps the dropped and the outside Event-only Goal as confirmed when both are archived | e2e |
| AC-4 | KEEP | shows after Finalize the confirmed review of a week with a plan, a completed and an archived Goal | e2e, update |
| AC-4, E8 | KEEP | answers 500 for a finalized week with no kept values of the outside Event-only Goal (new `it.each` row) | e2e, update |
| AC-6 | CONF | refuses a confirmation once a Goal outside the plan gets a Progress Event (row moved from `UNSHOWN_CHANGES` to `SHOWN_CHANGES`) | e2e, update |
| AC-6 | CONF | refuses a confirmation of a week with a plan once %s: the outside Event-only Goal renamed, completed, archived, its Project alone archived | e2e |
| AC-6 | CONF | the same `it.each`: the dropped Goal renamed, completed, archived, its Project alone renamed (green on entry) | e2e |

Setup only, no expectation changed: KEEP `plannedWeek` has a fifth Goal `eventOnly` (also in the list
`all` of the AC-7 `it.each`); UNIT `keptGoals.find` also returns `b` and `c`.

Cited by the spec and unchanged (plan → Existing tests that stay as they are): the AC-3, AC-4 E8 dropped
Goal, AC-5 tie, AC-6 race and OpenAPI drift rows. The integration and OpenAPI ones were not run in this
stage.

## Stubs

| File | Stub |
| --- | --- |
| `src/modules/reflections/domain/goal-progress.ts` | `reviewedGoalIdsOf(goals: { planned; withTime; withEvent }): string[]` throws `not implemented`; `plannedGoalIdsOf` and `activeGoalIdsOf` stay until IMPLEMENTATION removes them |

## Red run

`pnpm --filter @archipelago/api test` (the full unit run): 5 failed, 4002 passed (178 files passed, 2
failed).

| Test | Fails at |
| --- | --- |
| RULE, with a plan | stub: `not implemented` |
| RULE, without a plan | stub: `not implemented` |
| UNIT, once each with a plan | `goalIdsWithProgressIn` calls: expected 1, got 0 |
| UNIT, second summaries | `summariesOf` calls: expected 2, got 1 |
| UNIT, finalized kept values | `progress` does not contain `z`, `Kept z` |

`pnpm test:e2e reflections-week-review reflections-week-kept-review reflections-week-finalize-confirmation`:
exit 1, 11 failed, 84 passed.

| Test | Fails at |
| --- | --- |
| CONF, outside Goal gets a Progress Event | status: expected 409, got 200 |
| CONF, outside Event-only Goal renamed, completed, archived, Project archived (4) | status: expected 409, got 200 |
| KEEP, old names in every place | dropped Goal in `progress`: expected none, got `Goal 3` |
| KEEP, both archived | the same assertion |
| KEEP, after Finalize with a plan | the same assertion |
| KEEP, 500 without the outside Event-only Goal | status: expected 500, got 200 |
| REV, whole review | `progress` lacks the outside Goal with time |
| REV, mixed week | `progress`: 5 rows received, 7 expected |

Checks: api `lint` and `typecheck` clean; `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Green on entry

Regression guards, green before the code because `original.goals` is already in the compared read
(plan → Notes for TEST_FIRST):

| Test (CONF) | Reason |
| --- | --- |
| the dropped Goal is renamed | `original.goals` carries its name |
| the dropped Goal is completed | `original.goals` carries its state |
| the dropped Goal is archived | `original.goals` carries its state |
| the Project of the dropped Goal alone is renamed | `original.goals` carries its Project |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/reflections/domain/goal-progress.spec.ts` | `4123a82446204663a703f3af908f9007ba6491ce2261b55416b412fbd1a8a4a3` |
| `apps/api/src/modules/reflections/application/get-week-review.spec.ts` | `881dec19f7d56c365cfc69280f86c02ba3c96601e7f4dd35de8ab521bb870ea3` |
| `apps/api/test/reflections-week-review.e2e-spec.ts` | `202a774183856e95cc50d6330cfd3057f9b38f3a5ab0753c8733a8bac76528e9` |
| `apps/api/test/reflections-week-kept-review.e2e-spec.ts` | `8d1e30121b7ca6d5d5ac723e226fbcdc0d00fea129ca0780512bc35ad2c9f639` |
| `apps/api/test/reflections-week-finalize-confirmation.e2e-spec.ts` | `d359486790b2a027054edfe3ef9d36e7d65983a1bc8a8840e0f54094212a7563` |
