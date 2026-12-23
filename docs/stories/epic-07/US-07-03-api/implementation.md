---
artifact_type: implementation_report
story: US-07-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T11:42:05Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-23T11:41:21Z, from: REVIEW, key: implementation_issues }
---

# US-07-03-api — Implementation

## Changes

Paths are under `apps/api/src/modules/analytics/` unless they start with `packages/`.

| File | Change | AC |
| --- | --- | --- |
| `domain/insights.ts` | Stub replaced: `insightsOf` with the four rules, integer distance for threshold and order, `MAX_INSIGHTS = 4` | AC-1–AC-5 |
| `application/get-dashboard.ts` | `DashboardVersionRead.insights`; the version mapper calls `insightsOf` with the week's tracked minutes; no new query | AC-1–AC-5 |
| `presentation/insight.response.dto.ts` (new) | The four insight DTOs | AC-1–AC-4 |
| `presentation/dashboard.response.dto.ts` | `insights`: `oneOf` + discriminator on `kind`, `maxItems` 4, `ApiExtraModels`; mapped unchanged | AC-5 |
| `presentation/analytics.controller.ts` | `getDashboard` description names the insights | AC-5 |
| `packages/api-client/openapi.json`, `src/generated/{types.gen,index}.ts` | Regenerated with `openapi:generate` | AC-5 |

## Deviations from the plan

none

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 4 of 4 tasks; api unit 169 files, 3781 tests passed; lint 0 warnings, 0 errors |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/api-client --filter=@archipelago/web` | 9 of 9 tasks; web 741 files, 13839 tests passed |
| `pnpm --filter @archipelago/api test:e2e analytics openapi` | 3 files, 98 tests passed |
| `pnpm --filter @archipelago/api test:int analytics` | 1 file, 14 tests passed |
| `node scripts/pattern-check.mjs --gate` / `--width` | 0 lines to fix / nothing found |
| `pnpm format:check` | passed |

The whole `test:int` and `test:e2e` suites were not run: only `analytics` internals and the Dashboard contract changed (no schema, `contracts/`, `common/`, workflow or test helper).

## Test repairs

None. The SHA-256 of the three test files equals the one in `tests.md`.

## Notes for review

- `insightsOf` takes `version.unplanned` and each Goal's `actual` with a non-null assertion: both are numbers whenever tracked minutes are above 0 (plan → Changes, notes for #1).
- The generated `insights` item type is the plain union of the four DTO types, each with a literal `kind`.
- For acceptance: the `analytics` row of the module map says "US-07-03-api extends it"; it needs rewriting with the insights.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `domain/insights.ts:53`: comment replaced with the text the review gives; it now names only the tie-break (D55). No code or test changed; the checks under Green run were run again after the edit |
