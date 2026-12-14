---
artifact_type: implementation_plan
story: US-05-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T16:07:30Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec-review.md, version: 2 }
---

# US-05-14-api — Implementation plan

## Approach

The rule lives in one place: `goals` `GoalReferences.lock` drops its `refuseCompleted` flag and
always refuses a Completed Goal after the two archived checks and before the date check
(D-05-16, D-05-26). `lockForNew` and `lockForExisting` stay as thin wrappers (their `date` types
differ), so `ContributionGate`, `UpdateContribution` and `DeleteContribution` keep their code, and
`toApiError` already maps `GoalCompletedError` → `409 goal_completed`. The lock order is unchanged
(`lockOfChild`, then the Goal `FOR SHARE`), so a committed Complete is seen and an uncommitted one
is waited for (AC-3 race). AC-5 adds `status = 'completed' AS completed` to the existing
`summariesOf` SELECT and carries it through `GoalSummary`, `ContributionListItem.goal` and
`ContributionGoalDto`. No schema change, no new file, no new abstraction.

## Changes

Paths under `apps/api/src/modules/`. In implementation order:

1. `goals/application/goal-repository.ts` (modify) — port `summariesOf` returns
   `{ id: string; name: string; archived: boolean; completed: boolean; projectId: string }[]`.
   AC-5.
2. `goals/application/goal-references.ts` (modify) — private `lock(ref, tx)` loses
   `refuseCompleted`; `goal.status === 'completed'` → `GoalCompletedError` always, after
   `GoalProjectArchivedError` / `GoalArchivedError`, before `dayBounds`. `lockForNew` /
   `lockForExisting` both call `lock(ref, tx)`; JSDoc of `lockForExisting` per spec → Domain rules.
   `GoalSummary` gains `completed: boolean` after `archived`; `summariesOf` copies it and its JSDoc
   names the flag. AC-1…AC-5.
3. `contributions/application/list-contributions.ts` (modify) — `ContributionListItem.goal` type
   becomes `{ id; name; archived; completed }`; the existing `{ project, ...goal }` spread already
   passes the field, no logic change. AC-5.
4. `contributions/application/update-contribution.ts` (modify) — JSDoc of `execute` names
   D-05-16 / D-05-26 (Goal Completed after Goal archived, before the date check). No code. AC-1,
   AC-3.
5. `contributions/application/delete-contribution.ts` (modify) — class JSDoc: the Goal blocks when
   archived or Completed (D-04-31, D-05-16), replacing "never blocks beyond archiving". No code.
   AC-2, AC-3.
6. `goals/infrastructure/prisma-goal-repository.ts` (modify) — `summariesOf`: add
   `status = 'completed' AS completed` to the existing single SELECT on `app.goals` (same `WHERE`,
   no lock, Workspace-scoped); row type and mapping carry `completed`. AC-5.
7. `contributions/presentation/contribution-page.response.dto.ts` (modify) —
   `ContributionGoalDto.completed!: boolean` with `@ApiProperty()` (required), after `archived`;
   `ContributionPageResponseDto.from` unchanged. AC-5.
8. `contributions/presentation/contributions.controller.ts` (modify) — `@ApiConflictResponse`
   descriptions of `update` (:222) and `remove` (:277) list `goal_completed` after `goal_archived`
   (BR-014 as amended by D-05-16); `create` and `toApiError` unchanged. AC-1, AC-2.
9. `packages/api-client/openapi.json` and `packages/api-client/src/generated/**` (regenerate) —
   `pnpm --filter @archipelago/api openapi:generate`; never hand-edited (pattern 07). AC-5.

Test files are TEST_FIRST's, per the matrix.

## Impact

- **Intended behavior change:** Edit and Delete of a Contribution whose Goal is Completed answer
  `409 goal_completed` (D-05-16). Each test that encoded BR-014 D24 is an `update` row below. A
  grep for `lockForExisting`, `goalStatus: 'completed'`, `D24` and `completeGoal` found no other
  one: `lockForExisting` is called only by `ContributionGate`; `update-contribution*.int-spec.ts`
  and the `contributions` race int-specs seed no Completed Goal; lifecycle scenario 8 only reopens.
- **Must not change:** Create (`lockForNew` refuses Completed; a repeated `requestId` answers
  `200` first, D-04-24); `refOf`; the `404`/`403` load-check before any lock (ADR-011);
  `stale_write` last (D-04-30, ADR-012); `404` on a gone row (ADR-016 §5); a refusal writes
  nothing, so the US-05-13-api revision triggers fire on nothing.
- **Setup only (no expectation change):** `test/support/goal-references-fakes.ts`
  `ReferencesOptions.goalRows` gains `completed: boolean`, and the rows its callers pass carry it.
  The `summariesOf() { return Promise.reject(...) }` fakes (`create-goal`, `update-goal`,
  `update-goal-progress`, `get-goal`, `list-goals`, `count-goals-by-project`,
  `list-goal-progress-events` specs, `test/support/goal-status-unit.ts`,
  `goal-transition-unit.ts`) need no change. The `GoalReferences` fake in
  `list-contributions.spec.ts` (:122) returns summaries that gain `completed`.
- **Web:** `apps/web/src/lib/api/list-contributions.ts` maps list fields explicitly; the web
  typecheck in Checks verifies the new required field breaks nothing.
- **Not in this story** (spec → Out of scope): the C1 amendment (BRD, EPIC-04, D-04-20, D-04-31,
  module map `goals` line). Spec-review **F3** (module map `summariesOf` "id, name, archived" →
  add `completed`) is carried to REVIEW's Promote list with that set, owner's choice.

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                                  |
| --- | -------------- | ------------------------------------------------------------------------------------ |
| 1   | Unit of Work   | No new transaction or lock; gate order (week → `goals` lock → write) untouched: #2   |
| 3   | Test levels    | Rule in unit, lock/race/SQL in `*.int-spec.ts`, HTTP in e2e; int then e2e: matrix    |
| 4   | Conventions    | ADR-008 `{ code }`; ADR-011 load-check first; ADR-012/016 orders unchanged: #2, #8   |
| 7   | HTTP errors    | Mapping stays in `presentation/`; OpenAPI from decorators; client regenerated: #7–#9 |
| 8   | Authentication | `assertWorkspaceResource`, parent-then-child lock kept; `summariesOf` scoped: #2, #6 |
| 10  | Lists          | `{ items, nextCursor }` and keyset unchanged; only the item grows: #3, #7            |

Boundaries: `contributions` imports only `goals/contracts`; `GoalSummary` stays a plain read
model; nothing in `common/`; no workflow.

## Migration

None: `app.goals.status` exists; no Prisma schema change.

## Decisions

- No library, pattern or convention is introduced.
- One private `lock`, two public wrappers (spec → Open points): they carry different `date` types
  and are the names `contributions` calls; removing one would widen the story.
- Spec-review **F4** (int date-null case): rewritten on an **Active** Goal whose seeded history is
  `[['archived', CREATED]]` with no later Active span (as the unit case at
  `goal-references.spec.ts:318`); `forExisting(seeded, null)` resolves where a date check would
  refuse. A Reopened Goal would not prove the skip. If `seed` refuses that shape, any Active Goal
  history a date check would refuse for every day will do; TEST_FIRST records it.

## AC → test matrix

`update` = an existing expectation changes; "(TMW)" = the rewrite spec → "Tests made wrong by
D-05-16" states; "(T5)" = spec → "Tests touched by AC-5". `GR` =
`apps/api/src/modules/goals/application/goal-references`; `C` =
`apps/api/src/modules/contributions/application/`; `E` = `apps/api/test/`.

| AC   | Level | File                                                                        | Cases  |
| ---- | ----- | --------------------------------------------------------------------------- | ------ |
| AC-1 | unit  | update `GR.spec.ts`                                                         | M1     |
| AC-1 | e2e   | update `E/contributions-update.e2e-spec.ts`                                 | M2     |
| AC-2 | int   | update `C/delete-contribution.int-spec.ts`                                  | M3     |
| AC-2 | e2e   | update `E/contributions-delete.e2e-spec.ts`                                 | M4     |
| AC-3 | unit  | `GR.spec.ts`                                                                | M5     |
| AC-3 | int   | update `GR.race.int-spec.ts`, `GR.int-spec.ts`                              | M6     |
| AC-3 | e2e   | `E/contributions-update.e2e-spec.ts`                                        | M7, M9 |
| AC-3 | e2e   | `E/contributions-delete.e2e-spec.ts`                                        | M8, M9 |
| AC-4 | unit  | update `GR.spec.ts`                                                         | M10    |
| AC-4 | int   | update `GR.int-spec.ts`                                                     | M11    |
| AC-4 | e2e   | update `E/contributions-lifecycle.e2e-spec.ts`                              | M12    |
| AC-4 | e2e   | update `E/goals-progress-independence.e2e-spec.ts`                          | M13    |
| AC-4 | e2e   | `E/contributions-create.e2e-spec.ts` (unchanged)                            | M14    |
| AC-5 | int   | update `goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | M15    |
| AC-5 | unit  | update `GR.spec.ts`, `C/list-contributions.spec.ts`                         | M16    |
| AC-5 | e2e   | update `E/contributions-list.e2e-spec.ts`                                   | M17    |
| AC-5 | e2e   | update `E/openapi.e2e-spec.ts`                                              | M18    |

Cases:

- **M1** `lockForExisting` "accepts a Completed, non-archived Goal" → rejects
  `GoalCompletedError`; log only `findById, lockOfChild, findForShare` (no history) (TMW).
- **M2** "is not blocked by a Completed Goal" → Note-only PATCH with the current `version`:
  `409 { code: 'goal_completed' }` (no `fieldErrors`), row (date, duration, note, version)
  unchanged, `GET /api/v1/workspace/revision` equal before and after; new: a date + duration
  change also `409 goal_completed`.
- **M3** "deletes the row of a Completed Goal" → rejects `GoalCompletedError`, row stays (TMW).
- **M4** "is not blocked by a Completed Goal" → `409 { code: 'goal_completed' }`, row still
  stored unchanged, revision equal before and after.
- **M5** `lockForExisting` `it.each` adds "Project archived and Goal Completed: the Project
  reason wins" → `GoalProjectArchivedError`, no history read; "an archived Completed Goal" →
  `GoalArchivedError` stays.
- **M6** race "(b) Complete Goal first" → still waits on the lock, then after `COMMIT` rejects
  `GoalCompletedError` (TMW); int "accepts a Completed, non-archived Goal on a date it was
  Active" → `GoalCompletedError` on that Active date, i.e. before the date check (TMW).
- **M7** new under `precedence of refusals`, each on a Completed Goal: `date_in_future` wins;
  `week_finalized` wins; `project_archived` wins; `goal_archived` wins (Completed and archived);
  `goal_completed` wins over `goal_not_active_on_date` (new date inside an earlier
  archived-then-restored span of the now-Completed Goal); `goal_completed` wins over
  `stale_write` (old `version`, row unchanged).
- **M8** new, on a Completed Goal: `week_finalized` wins; `project_archived` wins;
  `goal_archived` wins; a repeated delete (ID already deleted) → `404 contribution_not_found`.
- **M9** new: another Workspace's Contribution whose Goal is Completed → `403 { code:
'forbidden' }`, never `goal_completed`, row unchanged (as "does not reveal a foreign finalized
  week"); unknown ID → `404 contribution_not_found` stays (existing case).
- **M10** rewritten on a Goal Completed then Reopened (status `active`, history `completed`,
  `reopened`): "refused for a day it was Completed all day" → `GoalNotActiveOnDateError`;
  "accepts … a date on which it was still Active" → resolves; "skips the history for a date
  before creation" → no `transitionsOf` (TMW).
- **M11** rewritten on a Goal Completed then Reopened: "refuses … a date it was Completed all
  day" → `GoalNotActiveOnDateError`; "accepts a date before creation" → resolves; date null →
  per Decisions (F4) (TMW).
- **M12** scenario 4 → after Complete: edit and delete `409 goal_completed`, Goal row and
  history equal; after Reopen: edit `200`, delete `204` (TMW).
- **M13** "edit then delete on a Completed Goal at 100%" → setup an Active Goal at 100%; edit and
  delete succeed; progress and Events unchanged (§2.1 rule 9) (TMW).
- **M14** stay green: "answers 409 goal_completed for a Goal that was Active on the date"; the
  repeat "after its Goal was Completed" → `200`.
- **M15** `summariesOf` rows carry `completed`: Completed `true`, Active `false`, archived and
  Completed → `archived: true, completed: true` (T5).
- **M16** `GoalReferences.summariesOf` block: summaries `{ id, name, archived, completed,
project }`, `true` and `false` copied; `ListContributions` "answers items in row order…" and
  every exact `goal` object carry `completed`, one row `true` (T5).
- **M17** "carries date, duration, … nothing else" → `goal` exactly `{ id, name, archived:
false, completed: false }`; "lists the Contributions of a Completed Goal…" → Completed row
  `completed: true`, others `false`; new: an archived Completed Goal → `archived: true,
completed: true` (T5).
- **M18** `ContributionGoalDto` required `archived, completed, id, name`, `completed` boolean;
  `ContributionProjectDto` stays `archived, id, name`; `updateContribution` and
  `deleteContribution` `409` include `goal_completed`; drift vs
  `packages/api-client/openapi.json` (T5).

No manual check: every AC has an automated test.

## Checks

Beyond `pnpm turbo run lint typecheck test --filter=@archipelago/api`:

- `pnpm --filter @archipelago/api openapi:generate`; `git status packages/api-client` shows only
  the committed regeneration (pattern 07).
- `pnpm db:up`; `pnpm --filter @archipelago/api test:int`, then
  `pnpm --filter @archipelago/api test:e2e` (serially, pattern 03).
- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`.
- `node scripts/pattern-check.mjs --gate`.
