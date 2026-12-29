---
artifact_type: implementation_report
story: US-08-09-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-26T19:25:36Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-09-api/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
---

# US-08-09-api — Implementation report

Rerun: spec v3 and plan v2 need no source change (a Contribution's Goal is no named change). The
only test change since version 1 is the removed CONF case. Version 3 repeats the checks on a
recreated test database, with no source or test change.

## Changes

Paths under `apps/api/src/`; R = `modules/reflections`, W = `workflows/week-finalization`.

| File | Change | AC |
| --- | --- | --- |
| `R/application/week-review.ts` | stub replaced: `WeekReview.of`, the calculation, read types and helpers moved from `get-week-review.ts` | 1, 6 |
| `R/application/review-fingerprint.ts` (new) | `reviewFingerprintOf`, `REVIEW_VERSION_PATTERN` | 1, 6, 7 |
| `R/application/week-confirmation.ts` | stub replaced: `assertCurrent` compares review hash and answers version | 1-6 |
| `R/application/get-week-review.ts` | status, then `WeekReview.of`; returns `reviewVersion` (`VersionedWeekReview`) | 1, 2 |
| `R/presentation/week-review.response.dto.ts` | `reviewVersion` | 2, 7 |
| `R/contracts/index.ts`, `R/reflections.module.ts` | publish and export `WeekConfirmation` (`WeekReview` stays private) | 1, 7 |
| `R/domain/errors.ts` | `WeekReviewChangedError` (added by TEST_FIRST, unchanged) | 1 |
| `W/finalize-week.request.dto.ts` (new) | `reviewVersion`, `answersVersion` | 7 |
| `W/finalize-week.ts` | a stored time is returned uncompared; otherwise `assertCurrent`, then `mark` | 1-7 |
| `W/week-finalization.controller.ts`, `.module.ts` | body, `409 week_review_changed`, wiring | 1, 7 |
| `packages/api-client/openapi.json`, `src/generated/**` | regenerated | 7 |

No migration, no change in a writer of the week, `WeekLock`, `WeekFinalization` or `apps/web`.

## Deviations from the plan

None.

## Green run

| Command (one after the other) | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api test:int` (whole) | 0 | 109 files, 1137 passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | 0 | 65 files, 1533 passed |
| `pnpm --filter @archipelago/api test:int` (whole, again, after e2e) | 0 | 109 files, 1137 passed |
| `pnpm --filter @archipelago/api openapi:generate && pnpm typecheck` | 0 | 6 of 6 tasks; generated files unchanged by the run |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0 | lint 0 warnings; 180 files, 3993 tests passed |
| `node scripts/pattern-check.mjs --gate` and `--width` | 0, 0 | 0 lines to fix |
| `grep -rn "workflows/" apps/api/src/modules` | 1 | no match |

The SHA-256 of every test and support file equals `tests.md` → Test file hashes.

### The earlier `test:int` failure (version 2)

- It was one case of `goal-progress-events-immutability.int-spec.ts` (US-05-08-api), which counts the
  whole `app.goal_progress_events` table: `archipelago_test` held a row left by an earlier run.
- At the start of this run `archipelago_test` did not exist; the tests recreated it. This stage did
  not drop it.
- `app.goal_progress_events` and `app.users` held 0 rows after each of the three suite runs above, so
  the leftover did not recur. Which run left the old row is still not established.

## Test repairs

None.

## Notes for review

- `reviewVersion` is the hash of the runtime object, not of its TypeScript type. In `progress`, a Goal
  taken from the attention figures also carries `minutes` (and, with a plan, `plannedAttention` and
  `actual`), as it did before the move. All are figures the review already shows. Goal fields are
  built field by field, and the Project summary holds only `id`, `name` and `archived`
  (`findSummaries` selects only those, also for an Event-only Goal, whose summary is passed
  through), so no priority, ID of a Contribution or row version is hashed. A field added to these objects later joins the hash.
- `contracts/` also publishes `REVIEW_VERSION_PATTERN` (plan → Decisions).
- At acceptance (not in this diff): the `week-finalization` and `reflections` rows of the module map.
