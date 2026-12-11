---
artifact_type: implementation_report
story: US-04-18-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T21:55:40Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T21:54:10Z, from: REVIEW, key: implementation_issues }
---

# US-04-18-web — Implementation

Paths under `apps/web/src/`. Plan row numbers in brackets.

## Feedback addressed

| Finding | Change                                                                                                                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | JSDoc of `app/api/contributions/total/route.ts` (now 98/100/98 columns) and `features/contributions/utils/contribution-day-total-query.ts` (97/96/96) rewrapped at the 100-column `printWidth`; wording unchanged |
| F2, F3  | Non-blocking, not changed (F2: the plan's inline type, owner's choice; F3: no fix asked)                                                                                                                          |

## Changes

| File                                                                | Change                                                                                                                               | AC               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| `features/contributions/types.ts` [1]                               | `ContributionFormState` doc: Add and Edit both supply `dayTotalWarning`                                                              | AC-4             |
| `features/contributions/constants.ts` [2]                           | Day-total key comment: Add and Edit                                                                                                  | AC-2             |
| `features/contributions/schemas/contribution-filters-schema.ts` [3] | Stub replaced: `contributionTotalQuerySchema` = filters + `excludeId` (UUID, lower-cased, malformed dropped)                         | AC-6             |
| `features/contributions/server.ts` [4]                              | Exports `contributionTotalQuerySchema`                                                                                               | AC-6             |
| `lib/api/get-contribution-total.ts` [5]                             | `excludeId?` in `ContributionTotalQuery`; sent after the four filters; `apiFailure` `fields` = four filters (400 stays `unexpected`) | AC-6, AC-3       |
| `app/api/contributions/total/route.ts` [6]                          | Parses the new schema, passes `excludeId` on, doc updated                                                                            | AC-6             |
| `features/contributions/requests/get-contribution-total.ts` [7]     | `filters` widened with `excludeId?`, appended after `contributionFilterParams` only when present                                     | AC-6             |
| `features/contributions/utils/contribution-day-total-query.ts` [8]  | `excludeId?` param; key `[...DAY_TOTAL, date, excludeId]` with it, unchanged without                                                 | AC-1, AC-2, AC-3 |
| `features/contributions/hooks/use-day-total-warning.ts` [9]         | `excludeId?` 4th param passed to the options                                                                                         | AC-1, AC-2       |
| `features/contributions/hooks/use-edit-contribution-form.ts` [10]   | Calls `useDayTotalWarning(date, hours, minutes, reload.current.id)`; returns `dayTotalWarning: isLocked ? null : …`                  | AC-1..AC-5       |

No component, message, style or api-client change; `ContributionFilters` and `contribution-filters.ts` untouched.

## Deviations from the plan

None.

## Green run

| Command (from `apps/web` unless noted)                            | Result                                                                                                                         |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm test`                                                       | exit 0, 548 files, 9636 passed, 0 failed                                                                                       |
| `pnpm lint`                                                       | exit 0, 0 errors; 3 warnings, none in this story's files (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm typecheck`                                                  | exit 0                                                                                                                         |
| `node scripts/pattern-check.mjs` (repo root)                      | nothing found, 10 files, 0 lines to fix                                                                                        |
| `pnpm exec prettier --check` on the two rewrapped files (round 2) | clean                                                                                                                          |

All rows rerun after the F1 fix, same results. The TEST_FIRST stub is removed (`grep STUB` only finds an unrelated goals comment).

## Test repairs

None. Test files are as `tests.md` hashes them; none edited.

## Notes for review

- Pattern self-check: no new class, string, `useMemo`/`useCallback` or type outside `types.ts`; `excludeId` appears only in the total read path.
- The Edit read is kept while locked and only hidden (plan Decisions).
- Manual checks: none (plan).
- Pre-existing lint warnings in three unrelated files left as they are.
