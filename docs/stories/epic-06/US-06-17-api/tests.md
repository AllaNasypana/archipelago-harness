---
artifact_type: test_report
story: US-06-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-17-api — Tests

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts | `it.each` 8 bodies: reports an array item of %s as nested_validation per item, nothing else (US-06-17-api AC-1) | unit, update |
| AC-2 | apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts | same 8 bodies (US-06-17-api AC-2) | unit, update |
| AC-1 | apps/api/test/focus-plans.e2e-spec.ts | table row `an array item (US-06-17-api AC-1)`: 400, `goals.0`, `nested_validation`, `NOTHING` stored | e2e, update |
| AC-2 | apps/api/test/focus-plan-save.e2e-spec.ts | table row `an array item (US-06-17-api AC-2)`: 400, `goals.0`, `nested_validation`, rows equal `before` | e2e, update |
| AC-3 | existing cases of the files above, the four confirm/save `*.int-spec.ts`, `openapi.e2e-spec.ts` | run unchanged, no edit | unit / int / e2e |

The 8 bodies: `[[g]]`, `[[]]`, `[g,[g]]` (`goals.1`), `[[g,g]]`, `[[1]]`, `[[null]]`, `[[{}]]`, `[[g],[g]]` (`goals.0`, `goals.1`). Files are `update` only because rows or cases were added; no existing expectation changed.

## Stubs

None.

## Red run

- `pnpm exec vitest run src/modules/focus/presentation` (apps/api): exit 1, 16 failed, 214 passed (all existing cases green).
  - `[[g]]`, `[[]]`, `[g,[g]]`, `[[g,g]]`, `[[g],[g]]` (both specs): fail at `fieldErrorsOf`, `expected undefined to be an instance of ApiErrorException` (the body passes today, R1).
  - `[[1]]`, `[[null]]` (both specs): `['goals.0.0']` → expected `['goals.0']`.
  - `[[{}]]` (both specs): `['goals.0.0.goalId', ...]` → expected `['goals.0']`.
- `pnpm test:e2e -- focus-plans focus-plan-save`: exit 1, 2 failed, 1258 passed.
  - `answers 400 for an array item (US-06-17-api AC-1) ...` (focus-plans): status 404 → expected 400 (`goal_not_found`, R6).
  - `answers 400 for an array item (US-06-17-api AC-2) ...` (focus-plan-save): status 404 → expected 400.
- `node scripts/pattern-check.mjs --gate`: 0 lines to fix. Not run: `test:int` (AC-3 specs untouched; the implementor runs them).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts | a9f9d0269c58abedb4697d66e6c7deee9d6c9af0920857b1ad6e8dc800fe1cf2 |
| apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts | 34bf698b9615365f4e0ede5513a17d990af78184369126c639d2b82be77ee172 |
| apps/api/test/focus-plans.e2e-spec.ts | b756f89b929112ed544d388491b3de36459bc0f30daaf8596b4a614153859f8d |
| apps/api/test/focus-plan-save.e2e-spec.ts | f0d5e0a9235de8afff9b570e9d6de5a990fc75e4177e682ae57e40cb1df6b30d |
