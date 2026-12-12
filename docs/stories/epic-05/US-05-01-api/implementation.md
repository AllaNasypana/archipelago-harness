---
artifact_type: implementation_report
story: US-05-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:36:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/tests.md, version: 2 }
---

# US-05-01-api — Implementation

## Changes

| File (apps/api/src/modules/weeks/) | Change | AC |
| --- | --- | --- |
| domain/week.ts | private `ownerOf` extracted from `todayOf` (same behavior, `NO_ENTRY`); `todayOf` uses it; `weekOfInstant` replaces the stub | 1, 2, 4 |
| application/week-calendar.ts | `weeksOfInstants` replaces the stub: `[]` for an empty list without reading, else one `listOf`, then `weekOfInstant` per instant | 2, 3, 6 |

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; lint (no warnings) and
  typecheck pass; test 126 files, 2899 passed, 0 failed.
- `pnpm --filter @archipelago/api test:int`: exit 0; 72 files, 708 passed (includes the 7 new
  `week-of-instant.int-spec.ts` cases and the weeks regressions).
- `node scripts/pattern-check.mjs --width`: 0 comment lines to rewrap. Prettier check: clean.

## Test repairs

None. The test defect of the previous run was fixed by TEST_FIRST (tests.md v2).

## Notes for review

- `weekOfInstant(h, now).weekStart` equals `mondayOf(todayOf(h, now))` (equivalence tests pass).
- No endpoint changed, so no OpenAPI or api-client regeneration.
