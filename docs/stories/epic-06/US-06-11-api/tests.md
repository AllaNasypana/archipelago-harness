---
artifact_type: test_report
story: US-06-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:54:54Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
---

# US-06-11-api — Tests

Paths under `apps/api/`. Files: **D** `src/modules/analytics/domain/week-attention.spec.ts`, **A**
`.../analytics/application/week-attention.spec.ts`, **R**
`.../analytics/presentation/week-attention.response.dto.spec.ts`, **B**
`src/modules/focus/application/plan-baselines.spec.ts`, **M**
`src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts`, **G**
`.../analytics/application/get-week-attention.int-spec.ts`, **E**
`test/analytics-week-attention.e2e-spec.ts`, **O** `test/openapi.e2e-spec.ts`.

## Tests

| AC   | Test file | Test name (start)                                                                          | Level |
| ---- | --------- | ------------------------------------------------------------------------------------------ | ----- |
| AC-1 | D         | sums the minutes of every row; lists only Goals above 0, desc, tie by goalId; same order with a plan / tracked 0 | unit  |
| AC-1 | A         | reads the week of the caller Workspace from week start to Monday after; answers week, zone, tracked | unit  |
| AC-1 | A         | one summariesOf over the distinct union; none without Contributions and plan; live fields on every row kind | unit  |
| AC-1 | M         | sums per Goal as numbers; Sunday before / Monday after out, Monday / Sunday in; archived, Completed, archived-Project Goals counted | int   |
| AC-1 | G         | sums only Monday..Sunday, most minutes first, zone and week start; zone from weekOf; live state after archive / Complete / archived Project / rename | int   |
| AC-2 | D         | Focus, Unplanned, planned rows, unplannedGoals order, 1/3 shares `toBe(100*m/t)`, planned 0 minutes → `actual: 0`, version = number | unit  |
| AC-2 | R         | exact key lists (body, version, each Goal row kind), values copied unrounded, no workspace / priority, no leak | unit  |
| AC-2 | G         | stored plannedAttention, minutes, unrounded actual; order-only save keeps `current.version` 2, new position order, dropped Goal last | int   |
| AC-2 | E         | 200 no-store with the AC-2 values, key lists, unrounded third, no workspace / priority | e2e   |
| AC-3 | D         | Original-only Goal: Focus for Original, Unplanned for Current, same tracked; one version equal | unit  |
| AC-3 | B         | number 1 and number = version among three; order kept; one version equal; null without plan; one read with tx | unit  |
| AC-3 | G         | v2 drops a Goal with minutes → in `original.goals`, `current.unplannedGoals`; one-version plan equal | int   |
| AC-4 | D         | tracked 0 + plan: minutes 0, shares and `actual` null, `unplannedGoals: []`; rows summing to 0 | unit  |
| AC-4 | R         | null shares and null minutes-0 `actual` preserved | unit  |
| AC-4 | A         | summaries asked for a plan without Contributions; `actual: null` | unit  |
| AC-4 | G, E      | confirmed plan, no Contributions: zeros, `null` shares, `goals: []` | int, e2e |
| AC-5 | D         | no baselines → `null` versions, minutes and order kept | unit  |
| AC-5 | R         | `original` / `current` `null`, not absent | unit  |
| AC-5 | M         | another Workspace's rows excluded, unknown Workspace empty | int   |
| AC-5 | G         | no plan, tie on minutes → exact order; other Workspace's plan and Contributions → zeros, `null`s | int   |
| AC-5 | E         | no plan, minutes kept, no plan row written; second user → `trackedMinutes: 0`, `goals: []`, `null`s | e2e   |
| AC-6 | G         | add, edit minutes, move out of the week, delete via use cases → next read changes, `planRowsOf` equal throughout | int   |
| AC-6 | G         | reads (planned, future and past unplanned weeks) leave `planRowsOf` and `weekRowsOf` equal | int   |
| AC-6 | E         | read without a plan writes no plan row | e2e   |
| AC-7 | A         | one call, one week, the caller's `tx` handed to all four collaborators, no new transaction | unit  |
| AC-7 | G         | finalized past week read as it is, week rows unchanged; `WeekAttention.of` in a caller tx equals the use case | int   |
| AC-7 | E         | 200 + `no-store`; past, future, far-future Monday 200; 401 `session_invalid`; 400 `validation_failed` (`week`) for non-Monday, malformed, text, impossible date | e2e   |
| AC-7 | O (update)| `getWeekAttention`, tag `analytics`, path param, 200 `WeekAttentionResponseDto` + `Cache-Control`, nullable `original`/`current` → `VersionAttentionResponseDto`, required keys, 400/401 `ApiError` | e2e   |

Not new tests: the existing `weekly-plan.params.dto.spec.ts` and `week-planning-state.query.dto.spec.ts`
stay as they are (plan → Impact). The drift check (`openapi.json` equals the document) already exists
in O and is green now; it turns red after the new route unless the client is regenerated.

## Stubs

Created only so tests compile; IMPLEMENTATION fills or replaces each (each throws `not implemented`,
rejects for async):

- `src/modules/analytics/domain/week-attention.ts` — the domain types (`MinutesRow`, `Baseline`,
  `PlannedFigure`, `UnplannedFigure`, `VersionFigures`, `AttentionFigures`) and `weekAttentionOf`.
  The type and field names are the ones the tests use (`version`, `focusMinutes`, …): keep them.
- `src/modules/analytics/application/week-attention.ts` — the `*Read` types and `WeekAttention`
  (constructor `WeekCalendar`, `ContributionMinutes`, `PlanBaselines`, `GoalReferences`; `of`).
- `src/modules/analytics/application/get-week-attention.ts` — `GetWeekAttention` (constructor
  `UnitOfWork`, `CallerWorkspace`, `WeekAttention`; `execute`).
- `src/modules/analytics/presentation/week-attention.response.dto.ts` — `WeekAttentionResponseDto.from`.
- `src/modules/contributions/application/contribution-minutes.ts` — `ContributionMinutes.byGoal`, `GoalMinutes`.
- `src/modules/focus/application/plan-baselines.ts` — `PlanBaselines.of`, `PlanBaseline`.
- `contribution-repository.ts` (abstract `minutesByGoal`) and `prisma-contribution-repository.ts`
  (`minutesByGoal` rejecting): edits to existing files, to be replaced by the real query.
- `test/support/analytics-test-module.ts` (test support, plan → Decisions), kept.

Known type error until IMPLEMENTATION: the five unit fakes `extends ContributionRepository`
(`create-`, `update-`, `delete-contribution.spec.ts`, `list-contributions.spec.ts`,
`get-contribution-total.spec.ts`) lack `minutesByGoal`, so `pnpm typecheck` fails with TS2515 on
those five files (plan → Impact: a throwing stub each, recorded in `implementation.md`). Vitest does
not typecheck, so those tests still pass.

## Red run

- `pnpm --filter @archipelago/api test` (unit): exit 1; 34 failed, 3544 passed. D (17), A (7), B (5),
  R (5) fail at the stub call (`Error: not implemented`), none in arrange; the B null-plan test
  fails as "promise rejected `not implemented` instead of resolving".
- `pnpm test:int <M, G>`: exit 1; 22 failed (M 8, G 14). M: `minutesByGoal` rejects `not implemented`
  after the seed rows were inserted. G: every test reaches `getWeekAttention.execute` /
  `weekAttention.of` (`not implemented`) after confirm, save and track arranged; the later arrange
  steps of the AC-6 and finalized-week tests were run once with the read neutralized and passed.
- `pnpm test:e2e <E, O>`: exit 1; 15 failed. E (14): `404` where `200` / `401` / `400` is expected
  (route absent; the plan POSTs and Contribution POSTs return 201 first). O (1):
  `operationId` undefined → `'getWeekAttention'`.
- `pnpm lint`: clean. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/api/src/modules/analytics/domain/week-attention.spec.ts | c1fa10145f706859a9280c0b5291c70c4eca5994be6e5424c7a035ed0482489c |
| apps/api/src/modules/analytics/application/week-attention.spec.ts | a95245d57d803808673e8e1dd9ee382dfe6bcf33bccc3e1f3a1d28f0da7597c8 |
| apps/api/src/modules/analytics/application/get-week-attention.int-spec.ts | 4e4247f2cbdc94710c07ceb56e443cbe880380db7cef3fd958bad3a05b5ce31d |
| apps/api/src/modules/analytics/presentation/week-attention.response.dto.spec.ts | 75e1aa4ca25f594cef62ce02d6a3bccd4472ecd0d013f415b5067457f4e32f1e |
| apps/api/src/modules/focus/application/plan-baselines.spec.ts | 63aa9502bebdffc93a990923f090daa744074dd3c1af56f6e4c86a13af3aae60 |
| apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.minutes.int-spec.ts | 96d5d006dfab5ba169ec089ae1ac3b2f0306aedf102068edabe185fb14a58b32 |
| apps/api/test/analytics-week-attention.e2e-spec.ts | e6dd651a68025d265d2194d5c4ad0291e2ed85d6390efaf2e8b12bab80e5eda8 |
| apps/api/test/openapi.e2e-spec.ts | 5e6c24b4c39a0b2632c22d01d1de92efbc8c9cb807d8b2743759ca7505f30fff |
| apps/api/test/support/analytics-test-module.ts | b4833efa4b4ed13161504a25669e56ef2b7bb4892977ab147727d1cc52fa85d7 |
