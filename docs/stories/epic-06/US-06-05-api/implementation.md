---
artifact_type: implementation_report
story: US-06-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T22:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-05-api — Implementation

Verdict: `PASS`. All story tests and package checks are green.

## Changes

Paths under `apps/api/src/modules/` unless noted. All stubs from `tests.md` are filled.

| File | Change | AC |
| --- | --- | --- |
| `focus/domain/expected-attention.ts` | `expectedAttentionOf`: integer weights (4·PW project + 6·PW goal), floor, largest remainder, tie to earlier index | AC-1, AC-2 |
| `focus/application/get-expected-attention.ts` | one `UnitOfWork.run`: `CallerWorkspace.of`, `refOf` per ID in order, `prioritiesOf`, request order | AC-1..AC-5 |
| `focus/presentation/expected-attention.query.dto.ts` | `goalId[]`: `@Transform` (lone string to array, lower-case), array/min/max/unique/uuid-each | AC-4 |
| `focus/presentation/expected-attention.response.dto.ts` | `ExpectedAttentionResponseDto { items }`, item `{ goalId, expectedAttention }`, `from` | AC-1, AC-2 |
| `focus/presentation/focus.controller.ts` | `GET focus/expected-attention`, `getExpectedAttention`, `no-store`, error decorators, `toApiError` | AC-1, AC-4..AC-6 |
| `focus/focus.module.ts` | `provide(GetExpectedAttention, [UnitOfWork, CallerWorkspace, GoalReferences])` | AC-1 |
| `goals/application/goal-references.ts`, `goals/contracts/index.ts` | `prioritiesOf` (Goals once, `ProjectReferences.prioritiesOf` once for distinct Projects), type `GoalPriorities` exported | AC-2 |
| `goals/application/goal-repository.ts`, `goals/infrastructure/prisma-goal-repository.ts` | port + `$queryRaw` `prioritiesOf`, Workspace filter, no state filter | AC-2, AC-5 |
| `projects/application/project-references.ts` | `prioritiesOf`: empty IDs, one repository call, missing ID plain `Error` | AC-2 |
| `projects/application/project-repository.ts`, `projects/infrastructure/prisma-project-repository.ts` | port + `$queryRaw` `findPriorities`, no archive filter | AC-2 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate`: new operation and 2 schemas only | contract |

## Deviations from the plan

- `explode: true` is not accepted by `@ApiProperty`'s type (typecheck error TS2353), so it is
  omitted. The document has the `goalId` query as a required array of uuid with `minItems` 1,
  `maxItems` 5 and no `explode` (OAS default `true`), which the spec allows. No `@ApiQuery` needed.
- No other deviation.

## Green run

From the repository root / `apps/api`:

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; lint 0 warnings, 0 errors;
  unit 3386 passed (148 files).
- `pnpm --filter @archipelago/api test:int`: exit 0; 892 passed (91 files).
- `pnpm --filter @archipelago/api test:e2e` after `openapi:generate`: exit 0; 1194 passed (50 files),
  AC-3 expectation now 48/52. The OpenAPI drift check and the new `openapi.e2e-spec.ts` case pass.
- `node scripts/pattern-check.mjs --gate`: nothing to fix. Prettier clean on changed files.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `goals/application/{count-goals-by-project,create-goal,get-goal,list-goal-progress-events,list-goals,update-goal-progress,update-goal}.spec.ts`, `test/support/goal-status-unit.ts`, `test/support/goal-transition-unit.ts` | `FakeGoalRepository.prioritiesOf()` stub rejecting `unused` | the port gained an abstract method (plan Impact); setup only, no expectation touched |
| `projects/application/{archive,create,get,list,restore,update}-project.spec.ts` | `FakeProjectRepository.findPriorities()` stub rejecting `unused` | same |

## Notes for review

- Rerun: `tests.md` v2 corrected the AC-3 e2e expectation to `48, 52` (BR-023); the code was
  unchanged and now passes. Lint, typecheck, unit (3386), int (892) were rerun/cached green.
- `prioritiesOf` takes no lock by design (spec, Open points); a priority changed between two reads
  moves the next answer only.
- The plan read, confirm and `summariesOf` are untouched.
