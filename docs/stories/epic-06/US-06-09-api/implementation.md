---
artifact_type: implementation_report
story: US-06-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T00:05:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-09-api — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `apps/api/src/modules/focus/application/get-carry-forward.ts` | Stub replaced: one `UnitOfWork.run`; `CallerWorkspace`, `positionOf` + `PlanningRange`, `weekAfter(week, -1)`; the source's Current is read only when the asked week is plannable and unplanned; `assemble` with the source Monday. Read only | AC-1..AC-6 |
| `apps/api/src/modules/focus/focus.module.ts` | `provide(GetCarryForward, [...])` | AC-1 |
| `apps/api/src/modules/focus/presentation/focus.controller.ts` | `GET plans/:week/carry-forward`, `getCarryForward`, `no-store`, 200/400/401 | AC-1..AC-6 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated (`openapi:generate`) | contract |

## Deviations from the plan

None.

## Green run

- Unit `get-carry-forward.spec.ts`: 10/10. `test:int`: 94 files, 944 tests passed.
- `test:e2e`: 52 files, 1243 tests passed (incl. `focus-carry-forward`, `openapi`).
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 152 files, 3513 tests.
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines. Prettier check on the changed paths: clean.

## Test repairs

| Test file | What changed | Why it is technical |
| --------- | ------------ | ------------------- |
| `apps/api/src/modules/focus/application/get-carry-forward.spec.ts` | In the `it.each` AC-5 case the fake was seeded with all four preceding Mondays at once; now `planned: [planOf(source)]` per case | Setup: the shared list made current + 4 itself planned (it is the source of current + 5), so it could not carry. Expected values (carried only for current and current + 4) and the cases are unchanged, as spec Tests states |

## Notes for review

- Spec-review F2 (`0001-01-01`, year-0000 source): no guard added, as decided.
- The `stored` ternary in `get-carry-forward.ts` reads the source only after the asked week reads as unplanned; the unit test checks the source is not read otherwise.
- The test hash of `get-carry-forward.spec.ts` in `tests.md` is stale because of the repair above.
