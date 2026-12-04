---
artifact_type: implementation_report
story: US-03-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T14:07:34Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
---

# US-03-12-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `features/goals/components/goal-overdue-badge.tsx` | Stub replaced: `badge badge-warning` span, `Clock` `aria-hidden`, label prop; no client directive | AC-1 |
| `features/goals/components/goal-details.tsx` | `goal: GoalRead`; Deadline row is an `inline-row` with the date and, only when `goal.overdue`, the badge; Project and Status rows use `inline-row` | AC-1, AC-2, AC-3 |
| `features/goals/utils/require-goal.ts` | Returns `GoalRead \| null` | AC-4 |
| `lib/api/get-goal.ts` | `isGoalReadBody` (boolean `overdue`, not true with null deadline); `getGoal` returns `Result<GoalRead>` and copies `overdue`; `isGoalBody` untouched | AC-4 |
| `features/i18n/messages/en.json`, `uk.json` | `goals.details.overdue`: "Overdue" / "Прострочено" | AC-3 |
| `styles/theme.css` | `--warning-text: #b45309`, `--color-warning-text`, header clause; `--warning` unchanged | AC-5 |
| `styles/components.css` | `.badge-warning` text is `text-warning-text`; new `.inline-row` (`flex flex-wrap items-center gap-2`) | AC-3, AC-5 |

## Deviations from the plan

None.

## Green run

| Command (from `apps/web`) | Result |
| --- | --- |
| `pnpm test` | exit 0; 388 files, 6643 passed, 0 failed |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0; 0 errors, 3 warnings (existing files, not touched) |
| `test:int` | not run (needs DB and `apps/web/.env`); its only change is a fixture field |

Prettier was run on the changed source files.

## Test repairs

| File | What changed | Why technical |
| ---- | ------------ | ------------- |
| `features/goals/components/edit-goal-gate.spec.tsx` | Not in `tests.md`. Fixture typed `GoalRead` with `overdue: false` (was `Goal`) | `requireGoal` now returns `GoalRead`; the mock value failed `tsc`. Mock shape only, no expectation changed |

## Notes for review

- Manual check (320-1440 px, en/uk, P2 badge color) from `tests.md` stays `not met`: no browser here; for HUMAN_ACCEPTANCE.
- Promotion of `--warning-text` and `.inline-row` to `09-styles.md` is left to HUMAN_ACCEPTANCE (spec Open points).
- The P2 Priority badge text color changes with `.badge-warning` (named in spec).
