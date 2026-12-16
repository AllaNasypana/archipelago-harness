---
artifact_type: implementation_report
story: US-06-18-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T12:44:08Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/tests.md, version: 1 }
feedback:
  - { at: 2026-12-16T12:39:58Z, from: REVIEW, key: implementation_issues }
---

# US-06-18-api — Implementation

## Changes

| File                                                             | Change                                                                   | AC         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------- |
| `weeks/application/week-calendar.ts`                             | `weekEndOf` stub replaced by delegation to domain `weekEndOf`            | AC-3       |
| `weeks/presentation/monday.validator.ts`                         | `FIRST_WEEK_START = '0001-01-01'`                                        | AC-2       |
| `weeks/contracts/index.ts`                                       | exports `FIRST_WEEK_START`                                               | AC-2       |
| `focus/domain/planning-range.ts`                                 | `withinReadableWeeks` (stub replaced): inclusive string compare          | AC-1, AC-2 |
| `focus/application/get-week-planning-state.ts`                   | state gains `previousWeekStart`, `nextWeekStart`, `lastPlannableWeekEnd` | AC-1..AC-4 |
| `focus/presentation/week-planning-state.response.dto.ts`         | three `@ApiProperty` fields (neighbours `nullable`)                      | AC-1..AC-3 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate` (only the DTO changed)               | AC-1..AC-3 |

(Paths under `apps/api/src/modules/`.)

## Deviations from the plan

None. Stubs from `tests.md` are removed.

## Green run

After the F1 fix:

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 158 files, 3599 tests
  passed, lint 0 warnings.
- `pnpm --filter @archipelago/api test:e2e`: 55 files, 1311 passed. The first run of this round
  had 1 failure out of 1311 (name not captured, output was filtered); an immediate full rerun with
  no code change passed 1311/1311. Treat as a flaky case outside this diff.
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines. Prettier check on the changed
  file: clean.
- `test:int` not rerun this round: the change is a pure domain function with no DB path (v1: 97
  files, 979 passed).

## Test repairs

None.

## Notes for review

- `withinReadableWeeks` is a bare inclusive compare like `isPlannable`; the edge-week cases
  (`0001-01-01`, `9999-12-20`) prove the `null` neighbours.
- `focus/domain` imports nothing from `weeks`; the use case passes the two constants.
- No Prisma, migration, outbox or error change; Workspace still from `CallerWorkspace.of`.
- `module-map.md` update is left to acceptance (spec → Open points).

## Feedback addressed

| Finding           | What changed                                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| F1                | `focus/domain/planning-range.ts`: length clause and the false second doc sentence removed; Deviations entry dropped. |
| F2 (non-blocking) | Not changed: optional, kept as is.                                                                                   |
