---
artifact_type: implementation_report
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:20:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-10-web — Implementation

Paths under `apps/web/src/`; `F` = `features/contributions`.

## Changes

| File                                      | Change                                                                                                        | AC        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------- |
| `F/constants.ts`                          | `CONTRIBUTION_DAY_TOTAL_QUERY_KEY`, `DAY_MINUTES` (from TEST_FIRST, kept)                                     | 1, 5, 6   |
| `F/utils/to-duration-minutes.ts`          | private `TOTAL_MAX` replaced by `DAY_MINUTES`                                                                 | 2, 3      |
| `F/utils/exceeded-day-total.ts`           | stub filled: sum when valid Duration and > 1440, else `null`                                                  | 1-3       |
| `F/utils/contribution-day-total-query.ts` | stub filled: own key, `enabled: date !== ''`, `getContributionTotal({from,to}, () => false)`                  | 1, 5, 6   |
| `F/hooks/use-day-total-warning.ts`        | stub filled: `useQuery` + `exceededDayTotal`, text by `formatMessage`, `formatCalendarDate`, `formatDuration` | 1-3, 5, 6 |
| `F/hooks/use-contribution-form.ts`        | calls the hook, returns `dayTotalWarning`                                                                     | 1, 4      |
| `F/components/day-total-warning.tsx`      | stub filled: always-mounted `role="status"`, box, `TriangleAlert` `aria-hidden`                               | 1, 2, 7   |
| `F/components/contribution-form.tsx`      | renders `DayTotalWarning` after the Note, before the `saveFailed` banner                                      | 1, 7      |
| `features/i18n/messages/{en,uk}.json`     | `contributions.form.dayTotalOver`                                                                             | 1         |

All stubs listed in `tests.md` are removed. No Next.js API used.

## Deviations from the plan

None.

## Green run

| Command                                    | Exit | Result                                                                                                             |
| ------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------ |
| `pnpm --filter @archipelago/web test`      | 0    | 500 files, 8762 passed, 0 failed                                                                                   |
| `pnpm --filter @archipelago/web typecheck` | 0    | clean                                                                                                              |
| `pnpm --filter @archipelago/web lint`      | 0    | 0 errors; 3 warnings, all in untouched files (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `node scripts/pattern-check.mjs`           | 0    | nothing found, 0 lines to fix                                                                                      |
| `pnpm format:check`                        | 0    | clean                                                                                                              |

## Test repairs

None.

## Notes for review

- Manual checks M1 (320 px wrap) and M2 (screen reader) in `tests.md` are not made by this stage; they stay `not met` for the human at acceptance.
- Pattern self-check: no memo hooks (01); no `Intl.*`; class set of the warning exists once (09); types come from `types.ts` (08).
- Pre-existing lint warnings in files this story does not touch are left as they are.
