---
artifact_type: test_report
story: US-08-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T06:10:31Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-02-api — Tests

## Tests

Paths are under `apps/api/`; the unit files are in `src/modules/`. 38 new cases: 20 unit, 18 e2e.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `test/reflections-week-review.e2e-spec.ts` | answers the whole review, Original and Current with unrounded shares and deviations | e2e |
| AC-1 | `test/reflections-week-review.e2e-spec.ts` | answers the same numbers as the Dashboard for the Previous Week | e2e |
| AC-1 | `test/reflections-week-review.e2e-spec.ts` | answers finalized with the instant of finalization beside the figures | e2e |
| AC-1 | `test/reflections-week-review.e2e-spec.ts` | sets Cache-Control: no-store on the 200 | e2e |
| AC-1 (step 3 before 4) | `reflections/application/get-week-review.spec.ts` | does not read the minutes until the finalized state has resolved | unit |
| AC-2 | `test/reflections-week-review.e2e-spec.ts` | answers null versions with the Tracked Time and Goals for a week without a plan | e2e |
| AC-2 | `test/reflections-week-review.e2e-spec.ts` | answers Planned with null Actual, deviation, Focus and Unplanned for a plan without time | e2e |
| AC-2 | `test/reflections-week-review.e2e-spec.ts` | answers zero Tracked Time and null versions without a plan or time, and writes no week row | e2e |
| AC-3 | `test/reflections-week-review.e2e-spec.ts` | shows the new Actual after a Contribution of a pending week is added, edited and deleted | e2e |
| AC-4 (E3), AC-5 | `reflections/application/reviewable-week.spec.ts` | accepts (first week, week between, latest past week) with Sunday and timezone (3) | unit |
| AC-4 (E3) | `reflections/application/reviewable-week.spec.ts` | refuses (current, next, 9999-12-20, week before the first, 0001-01-01) (5) | unit |
| AC-4 | `reflections/application/get-week-review.spec.ts` | reads neither week rows nor minutes for a week it refuses | unit |
| AC-4 | `reflections/presentation/week-review.params.dto.spec.ts` | accepts the Monday 2026-03-16, 0001-01-01, 9999-12-20 (3) | unit |
| AC-4 (E1) | `reflections/presentation/week-review.params.dto.spec.ts` | refuses 2026-02-30, 2026-3-16, tomorrow, 9999-12-27 with calendar_date alone (4) | unit |
| AC-4 (E2) | `reflections/presentation/week-review.params.dto.spec.ts` | refuses a Tuesday, a Sunday with monday alone (2) | unit |
| AC-4 (E1–E3) | `test/reflections-week-review.e2e-spec.ts` | answers 400 for a non-date, a Tuesday, the current Monday (3) | e2e |
| AC-4 (E3) | `test/reflections-week-review.e2e-spec.ts` | refuses a week before the first one, despite a Contribution and a finalized row there | e2e |
| AC-5 | `test/reflections-week-review.e2e-spec.ts` | keeps the timezone and dates fixed for the week on each side of a timezone change | e2e |
| AC-5 | `test/reflections-week-review.e2e-spec.ts` | takes no plan, Contribution or finalized state from another Workspace | e2e |
| Persistence | `reflections/application/get-week-review.spec.ts` | reads the Workspace, history, clock, week row, minutes, plan and Goal summaries once each | unit |
| E4 | `test/reflections-week-review.e2e-spec.ts` | answers 401 session_invalid before the week is checked, no token / garbage token (2) | e2e |
| E5 | `test/reflections-week-review.e2e-spec.ts` | answers 500 internal_error for a Workspace without a timezone entry | e2e |
| Contract (AC-1, 2, 4) | `test/openapi.e2e-spec.ts` | describes the week review: … no deviation of an outside Goal | e2e, update (new case) |
| setup | `test/support/week-fixtures.ts` | `finalizeWeek` takes an optional `finalizedAt`; default still `now()` | support, update |

## Stubs

Under `apps/api/src/modules/reflections/`; signatures as in the plan.

| File | Content |
| --- | --- |
| `domain/errors.ts` | `WeekNotReviewableError`, complete (a plain class) |
| `application/reviewable-week.ts` | `ReviewableWeek.of` rejects `not implemented` |
| `application/get-week-review.ts` | the types `ReviewVersionRead`, `WeekReviewRead`; `GetWeekReview.execute` rejects `not implemented` |
| `presentation/week-review.params.dto.ts` | `WeekReviewParamsDto` without validators |

- The stubs keep constructor arguments as public `readonly` fields so they compile without unused
  warnings; the implementation makes them `private`.
- `ReviewVersionRead` is derived from `WeekAttentionRead`, so no new `analytics` export was needed;
  plan #3 and #5 replace it with `VersionAttentionRead`.
- No controller, module, `analytics` or `packages/api-client` change.

## Red run

Before the run, the e2e suite's arrange steps and literals were checked once with a temporary copy
(deleted) reading the existing analytics attention route with the deviations added: 15 of 17 passed,
and the two failures were the refusals that route does not make.

`pnpm --filter @archipelago/api test`: exit 1, 3 files failed, 20 failed / 3865 passed.

| Failing test | Fails at |
| --- | --- |
| `ReviewableWeek.of`, 3 accepted cases | `resolves`: rejected `not implemented` |
| `ReviewableWeek.of`, 5 refused cases | `not implemented` is not a `WeekNotReviewableError` |
| use case: a refused week | `not implemented` is not a `WeekNotReviewableError` |
| use case: reads once each | stub call, `GetWeekReview.execute` |
| use case: minutes after the finalized state | week-row reads: expected 1, got 0 |
| params DTO, 3 accepted | rejected instead of resolving (no validator, key refused) |
| params DTO, 6 refused | `fieldErrors` for `week` expected, none given |

`pnpm --filter @archipelago/api test:e2e`: exit 1, 2 files failed, 18 failed / 1423 passed.

| Failing test | Fails at |
| --- | --- |
| AC-1 (4), AC-2 (3), AC-3, AC-5 (2) | status: expected 200, got 404 |
| AC-4 (4) | status: expected 400, got 404 |
| E4 (2) | status: expected 401, got 404 |
| E5 | status: expected 500, got 404 |
| OpenAPI case | `operationId`: expected `getWeekReview`, got undefined |

Other checks: `test:int` exit 0 (1101 passed); `typecheck` and `lint` clean;
`node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/reflections/application/reviewable-week.spec.ts` | `f76130c87b78350fdbfbfecfe975d5868b7fbd6c19edfca38e7312f3254ae515` |
| `apps/api/src/modules/reflections/application/get-week-review.spec.ts` | `74a1af6f1c171e911fb534d3bb998b13e3d514b32ebb511ce9619ceb61e82079` |
| `apps/api/src/modules/reflections/presentation/week-review.params.dto.spec.ts` | `5f360756e0bdf13aebf9dd4f8b773d6647ff179fb6d226fb2c674fb2c70a53e7` |
| `apps/api/test/reflections-week-review.e2e-spec.ts` | `6390d5e3462c49e95f859cef7d2502caa1f88c73c177c5283567d54ab9571e7f` |
| `apps/api/test/openapi.e2e-spec.ts` | `14dd64c0f6718eb27c71355681a0f432d6a62c1e83a60547085d969bfc5d3141` |
| `apps/api/test/support/week-fixtures.ts` | `bad74442c1455ca375d8459b7f928ba9dde492e6a8f06d7138379725db2a5262` |
