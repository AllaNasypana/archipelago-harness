---
artifact_type: implementation_report
story: US-06-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T11:07:12Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T11:05:12Z, from: REVIEW, key: implementation_issues }
---

# US-06-11-api — Implementation

## Changes

Paths under `apps/api/src/modules/`. Plan # in brackets.

| File                                                                                  | Change                                                                       | AC           |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------ |
| `weeks/presentation/monday.validator.ts`, `weeks/contracts/index.ts`                  | `IsMonday`, `LAST_WEEK_START` moved from `focus/presentation`, re-exported [1-3] | AC-7     |
| `focus/presentation/weekly-plan.params.dto.ts`, `week-planning-state.query.dto.ts`    | import from `weeks/contracts` only [4]                                       | AC-7         |
| `contributions/application/contribution-repository.ts`, `infrastructure/prisma-…repository.ts` | `minutesByGoal`: one grouped `$queryRaw`, no Goal join [5, 7]      | AC-1, AC-5   |
| `contributions/application/contribution-minutes.ts`, `contracts/index.ts`, `contributions.module.ts` | `ContributionMinutes` provided and exported [6, 8, 9]          | AC-1         |
| `focus/application/plan-baselines.ts`, `contracts/index.ts`, `focus.module.ts`        | `PlanBaselines` over `findVersions`, exported [10-12]                        | AC-2, AC-3   |
| `analytics/domain/week-attention.ts`                                                  | pure `weekAttentionOf` [13]                                                  | AC-1..AC-5   |
| `analytics/application/week-attention.ts`, `get-week-attention.ts`, `contracts/index.ts` | `WeekAttention.of` (caller `tx`), `GetWeekAttention` (one Unit of Work) [14-16] | AC-1..AC-7 |
| `analytics/presentation/*.params.dto.ts`, `*.response.dto.ts`, `analytics.controller.ts` | DTOs, `GET /analytics/weeks/:week/attention` [17-19]                      | AC-1..AC-7   |
| `analytics/analytics.module.ts`, `app.module.ts`                                      | module registered [20-21]                                                    | AC-7         |
| `packages/api-client/openapi.json`, `src/generated/*`                                 | regenerated with `openapi:generate` [22]                                     | AC-7         |
| five `contributions/application/*-contribution(s)(-total).spec.ts` fakes              | throwing `minutesByGoal` stub (Impact; see Test repairs)                     | -            |

`.gitkeep` removed from `contributions/contracts`, `focus/contracts` and the used `analytics/*`
folders; `analytics/infrastructure/.gitkeep` kept. TEST_FIRST stubs are all replaced.

## Deviations from the plan

None. `analytics` non-test files import other modules only through `contracts/` (and
`*.module.ts`); only `app.module.ts` imports `analytics`.

## Green run

After the F1 fix:

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 4/4 tasks; unit 158
  files, 3578 passed; lint 0 warnings, 0 errors.
- `pnpm --filter @archipelago/api test:e2e`: exit 0; 54 files, 1275 passed (E and O included,
  `openapi.json` drift check green).
- `pnpm --filter @archipelago/api test:int`: not re-run in round 2 (the fix touches only the
  presentation mapper, which no `*.int-spec.ts` reaches); round 1: exit 0, 97 files, 979 passed.
- `node scripts/pattern-check.mjs --gate`: nothing to fix. Prettier check clean on changed files.

## Test repairs

| Test file                                                                                  | What changed                                         | Why it is technical                                              |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------- |
| `create-`, `update-`, `delete-contribution.spec.ts`, `list-contributions.spec.ts`, `get-contribution-total.spec.ts` | `minutesByGoal(): Promise<never>` rejecting `unused` on each fake | the new abstract method stops them type-checking (TS2515); no expectation touched |

## Notes for review

- `git mv` was used for `monday.validator.ts`, so that rename is staged in the index; nothing
  else was staged and nothing committed.
- `PlanBaselines` throws a plain `Error` if the history lacks version 1 or the current number
  (invariant breach, `500`), like `summariesOf` for a missing Goal.
- Domain sorts ties by `goalId` with `<` (code units), not `localeCompare`; shares are
  `100 * m / tracked`, never rounded.
- `WeekAttention.of` skips `summariesOf` when there is no Contribution and no plan.
- No migration, no outbox, no write: the read runs in one `UnitOfWork.run`.

## Feedback addressed

| Finding | Change |
| ------- | ------ |
| F1 (blocking) | `analytics/presentation/week-attention.response.dto.ts`: `shareGoalOf` is `{ ...goalOf(g), actual }`, `plannedGoalOf` is `{ ...shareGoalOf(g), plannedAttention }`. `goalOf` and `shareGoalOf` use `satisfies <Dto>` instead of a return annotation, so the spread is over a plain object type (`no-misused-spread` warns on spreading a value typed as a class) while each mapper stays checked against its DTO and remains an explicit whitelist |
| F2 (non-blocking) | not changed: owner's choice, outside the blocking set |
