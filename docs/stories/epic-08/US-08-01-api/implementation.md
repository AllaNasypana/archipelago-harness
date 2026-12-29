---
artifact_type: implementation_report
story: US-08-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T20:05:57Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/tests.md, version: 1 }
---

# US-08-01-api — Implementation

## Changes

Paths under `apps/api/src/`; `#` is the row of plan.md → Changes. All stubs of tests.md are gone.

| File | Change | AC |
| --- | --- | --- |
| `modules/weeks/domain/week.ts` | `pastWeeksOf`: clamp, step back to the first week, `firstWeekEnd` (#1) | AC-1–4, 7 |
| `modules/reflections/domain/reflection-status.ts` | new: statuses and `reflectionStatusOf` (#2) | AC-2 |
| `modules/weeks/application/week-repository.ts`, `modules/weeks/infrastructure/prisma-week-repository.ts` | `finalizedAmong` returns `{ weekStart, finalizedAt }` (#3, #8) | AC-2 |
| `modules/weeks/application/week-status.ts` | `finalizedAtOf`; `finalizedOf` answers from it, same contract (#4) | AC-2 |
| `modules/weeks/application/week-calendar.ts` | `pastWeeks`, `PastWeeks` (#5) | AC-1, 3, 7 |
| `modules/reflections/application/{past-week-cursor,list-past-weeks}.ts` | cursor format and parser; the use case in one Unit of Work (#6, #7) | AC-1–4, 6, 7 |
| `modules/reflections/presentation/*` | cursor validator, query DTO, response DTOs, controller `GET /reflections/weeks` (#9–#12) | AC-1–3, 6, 7 |
| `modules/reflections/reflections.module.ts`, `app.module.ts` | module registered (#13, #14) | all |
| `modules/reflections/{domain,application,presentation}/.gitkeep` | deleted (#15) | — |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated; only additions (the export line of `index.ts` is rewritten with the new names) (#16) | contract |

No schema change or migration.

## Deviations from the plan

None.

## Green run

All exit 0 (unpiped), after the last code edit; the Turborepo rows replayed from the cache. `test:int` and `test:e2e` ran whole (a `weeks` contract changed).

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api test:int` | 104 files, 1101 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 61 files, 1423 tests passed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 4 tasks successful; 173 files, 3865 unit tests passed |
| `pnpm typecheck` / `pnpm build` (all packages) | 6 / 4 tasks successful |
| `pnpm --filter @archipelago/api lint` | no warning |
| `pnpm format:check` | clean |
| `node scripts/pattern-check.mjs --gate` and `--width` | nothing found |

`openapi:generate`: a first run stopped at `nest build` on a type error in the new use case; the committed output is from the next, successful run, and the drift test in `test:e2e` passed on it.

## Test repairs

None. The ten SHA-256 values of tests.md → Test file hashes match.

## Notes for review

- `finalizedOf` is used by `contributions`, `goals`, `focus` and `analytics`: the query count is unchanged, one more column per row. Their suites pass unchanged.
- The empty-list guard is now in `WeekStatus.finalizedAtOf`; the adapter keeps its own.
- The controller parses the cursor again after validation, as the other lists do; the default 25 is applied there.
- At acceptance (plan.md → Impact): module map rows of `reflections` and `weeks`, the Week row of api-patterns §4, the `finalizedOf` line of pattern 01.
