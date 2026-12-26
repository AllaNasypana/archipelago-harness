---
artifact_type: implementation_report
story: US-08-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T11:45:42Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-08-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
---

# US-08-08-api — Implementation

## Changes

Paths are under `apps/api/src/` unless they start with `packages/`.

| File | Change | AC |
| --- | --- | --- |
| `modules/weeks/application/week-repository.ts` | `lockForFinalization`, `markFinalized`; class comment moved to `lockShared` | 1, 4 |
| `modules/weeks/application/week-finalization.ts` | `WeekFinalization.lock` / `mark`; `mark` reads `Clock` | 1, 4 |
| `modules/weeks/infrastructure/prisma-week-repository.ts` | the two statements; `insertIfMissing` shared with `lockShared` | 1, 4, 5 |
| `modules/weeks/contracts/index.ts`, `weeks.module.ts` | publish, provide and export `WeekFinalization` | 1 |
| `modules/reflections/contracts/index.ts` (new; `.gitkeep` removed), `reflections.module.ts` | publish the check, error, two DTOs and `PastWeekItem`; export `ReviewableWeek` | 1, 2 |
| `workflows/week-finalization/` `finalize-week.ts`, `week-finalization.controller.ts`, `week-finalization.module.ts` | the use case, `POST reflections/weeks/:week/finalize`, wiring | 1-5 |
| `app.module.ts` | registers `WeekFinalizationModule` | 1 |
| `packages/api-client/openapi.json`, `src/generated/**` | regenerated | 1 |

No migration. All stubs of `tests.md` are filled.

## Deviations from the plan

None.

## Green run

After `pnpm db:up`, from the repository root, one after the other. The two long suites were piped
through `tail`, so their exit code was not captured; their summaries are quoted.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api test:int` (whole) | not captured | 108 files passed, 1121 tests passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | not captured | 64 files passed, 1496 tests passed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0 | 4 tasks successful (test: 180 files, 3993 passed) |
| `pnpm typecheck` (all packages) | 0 | 6 tasks successful |
| `pnpm --filter @archipelago/api lint` | 0 | no findings |
| `pnpm --filter @archipelago/api openapi:generate`, run again | 0 | no further change in `packages/api-client` |
| `grep -rn "workflows/" apps/api/src/modules` | 1 | no match, as expected |
| `node scripts/pattern-check.mjs --gate`, `--width` | 0 | 0 lines to fix |

## Test repairs

None. The SHA-256 of the ten files in `tests.md` → Test file hashes is unchanged.

## Notes for review

- `lockForFinalization` inserts and locks in two statements on purpose: under `READ COMMITTED` the
  `FOR UPDATE` needs its own snapshot to see the time another finalizer committed.
- `markFinalized` on 0 rows throws without a re-read (spec → Persistence): the row is held.
- The controller maps only `WeekNotReviewableError`; no `no-store`, log call or outbox event.
- At acceptance (plan): the module map rows and the ADR-014 row of `api-patterns.md` §4.
