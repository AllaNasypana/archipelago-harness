---
artifact_type: implementation_report
story: US-06-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:08:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-17-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts | `@Transform(..., { toClassOnly: true })` on `goals` (after `@Type`): each array item becomes a distinct `Symbol`, so `@ValidateNested({ each: true })` reports `goals.<i>: nested_validation`; one-line comment on why the substitute is not `null`. The save DTO inherits it. | AC-1, AC-2 |

No other source file, no OpenAPI or `packages/api-client` change (`git status packages` clean). Tests came from TEST_FIRST (4 files), unchanged.

## Deviations from the plan

None. Decorator order `@Type` then `@Transform` is proven by the production-pipe DTO cases.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; 154 files, 3544 tests passed.
- `pnpm --filter @archipelago/api test:int`: exit 0; 95 files, 957 passed (AC-3 int specs unchanged).
- `pnpm --filter @archipelago/api test:e2e`: exit 0; 53 files, 1260 passed (includes the two new rows and `openapi.e2e-spec.ts`).
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines to fix.

## Test repairs

None.

## Notes for review

- `Symbol` substitute is a validation-only value (`toClassOnly`); it never reaches a controller since validation refuses it.
- Prettier run on the changed DTO only.
