---
artifact_type: review
story: US-06-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T19:17:41Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-04-api — Review

## Verdict

PASS — every check passes, each AC-1..AC-6 has a passing test, and the diff follows spec, plan and
the bound patterns; no blocking finding.

## Checks

Base `54463d5`; diff `apps packages` + untracked `confirm-first-plan.race.int-spec.ts`.

| Command                                                 | Exit | Result                                                                                               |
| ------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                            | 0    | PostgreSQL + Mailpit up                                                                              |
| `pnpm --filter @archipelago/api prisma:generate`        | 0    | generated                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate`        | 0    | generated                                                                                            |
| `pnpm format:check`                                     | 0    | clean                                                                                                |
| `pnpm turbo run lint typecheck test build`              | 0    | 12/12 tasks; api lint 0 warnings, 0 errors; api unit 3329 passed; web 11053 passed                   |
| `pnpm --filter @archipelago/api test:int`               | 0    | 88 files, 880 passed                                                                                 |
| `pnpm --filter @archipelago/api test:e2e`               | 0    | 49 files, 1174 passed (incl. `focus-plans`, `openapi` drift)                                         |
| `node scripts/pattern-check.mjs 54463d5`                | 0    | nothing found; 16 files checked, 0 lines to fix                                                      |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0    | nothing found; 16 files, 0 lines to fix                                                              |
| `openapi:generate` (plan → Checks)                      | —    | not run (rewrites tracked files); drift covered by `openapi.e2e-spec.ts`, which passes in `test:e2e` |

Web lint shows 3 warnings in files outside this diff (pre-existing). Test file SHA-256: all eight
match `tests.md` → Test file hashes.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                             | Passing |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | e2e `an ineligible Goal …` (3 codes + archived-and-Completed, `fieldErrors`, first code + both indexes, no plan/week row, Active accepted); int `refuses %s …`, `names every ineligible Goal …`; unit `goal-references.spec` `returns the refusal of %s`, one-code order, mixed map; `confirm-first-plan.spec` indexes ascending | yes     |
| AC-2 | e2e `422 week_in_past` (C-1w, 2020, finalized past); int range errors, no week row; unit `planningRefusalOf`                                                                                                                                                                                                                     | yes     |
| AC-3 | e2e `+5 → 422`, `+4 → 201`, `+5 → 201` after the clock moves (set before sign-in); int `+4 accepted`; unit `planningRefusalOf`                                                                                                                                                                                                   | yes     |
| AC-4 | e2e `409 week_finalized` on a seeded current week; race (a) finalize waits for the confirm, (b) confirm waits for an uncommitted finalize then `WeekFinalizedError`, nothing stored                                                                                                                                              | yes     |
| AC-5 | race (a) archiveProject / archiveGoal / completeGoal wait for the confirm; (b) each committed first → `PlanGoalsNotEligibleError` with its reason at index 0, nothing stored                                                                                                                                                     | yes     |
| AC-6 | e2e order: foreign Goal on past week `403`, unknown Goal beyond range `404`, finalized past `422`, finalized before Goal code, Goal code over `stale_write`, `400`, `401`; unit call order and stop points; int same                                                                                                             | yes     |

## Findings

| #   | Severity     | Part         | File:line                                                             | Finding                                                                                                                                                                                                                                                                                                                                                          | Fix                                                                                                                   |
| --- | ------------ | ------------ | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability  | `focus/domain/errors.ts:9`, `goals/application/goal-references.ts:17` | `GoalIneligibility` (focus) and `GoalRefusal` (goals contract) are the same three-code union, declared twice; spec Open points F4 chose this on purpose so the focus domain imports no contract.                                                                                                                                                                 | Human's choice: (a) keep as is; (b) move `PlanGoalsNotEligibleError` to `focus/application` typed with `GoalRefusal`. |
| F2  | non-blocking | Test repairs | `test/support/weekly-plan-fixtures.ts:83`                             | Recorded, setup-only repair (Project name suffix when `seedGoals` runs twice in one Workspace); no expectation changed — accepted. Side effect: `tests.md` → Red run reported "201 instead of 409" for the multi-`seedGoals` cases, which before the repair would have failed on the unique Project name; the red evidence for those cases was not what it says. | None now; the green run proves them.                                                                                  |

Also checked, no finding: `lockForPlan` decides on the `FOR SHARE` rows (`lockOfChild.archived`,
`findForShare`), so the decision cannot race (R4); `lock()` keeps its order through the shared
`refusalOf`; range check runs before `assertOpen`, so a refused week writes no week row (R7);
`positionOf` falls back to the earliest timezone entry for a week before it
(`weeks/domain/week.ts` `timeZoneOfWeek`), so an old past week answers `422`, not `500`; error
body is `{ code, fieldErrors? }` with no Goal name (ADR-008, pattern 07); no new log call; imports
stay `focus` → `goals/contracts`, `weeks/contracts`; generated client regenerated, not hand-edited
(the drift test passes).

## Promote

Patterns: none — the refusal order and codes are this feature's behaviour (D-06-14), not a rule
another module must follow.

Module map (`docs/architecture/module-map.md`):

- **P1** — `focus` row (line 23): replace the tail "later EPIC-06 stories add refusals and new
  versions" with: "the confirm refuses, after `404`/`403`, a week before the current one
  (`422 week_in_past`) or more than 4 weeks after it (`422 week_beyond_planning_range`) through
  `positionOf` + `planningRefusalOf`, before any lock or week row; then a finalized week
  (`409 week_finalized`, `assertOpen`); then each Goal that `lockForPlan` refuses
  (`409 project_archived` / `goal_archived` / `goal_completed`, code of the first in request
  order, `fieldErrors` `goals.<i>.goalId` for each); then `409 stale_write` (D-06-14),
  US-06-04-api; later EPIC-06 stories add new versions". Status stays `delivered`; add D-06-14
  to the decisions column.
- **P2** — `goals` bullet (lines 33–35): replace "each in ascending ID, with no lifecycle or date
  check; `refOf` also serves `focus` (US-06-02-api)" with "each in ascending ID, and returns per
  refused Goal its `GoalRefusal` (`project_archived` → `goal_archived` → `goal_completed`, the
  order of `lockForNew`), read on the locked rows, with no date check and no throw for a lifecycle
  state (US-06-04-api); `refOf` also serves `focus` (US-06-02-api)".

## For the human

- Look at `focus.controller.ts` `toApiError` (the `fieldErrors` built from request indexes) and
  `GoalReferences.lockForPlan` (now returns a map; `lock()` shares `refusalOf`).
- F1: choose (a) or (b) for the duplicated three-code union (spec Open points).
- `WeekFinalizedError` on the confirm moved from `500` to `409 week_finalized`.
- US-06-07-api reuses `lockForPlan`'s map filtered to newly added Goals (spec Open points).
- Deferred manual checks: none in `tests.md`.
