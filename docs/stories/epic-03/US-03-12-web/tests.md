---
artifact_type: test_report
story: US-03-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T14:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
---

# US-03-12-web — Tests

Paths are under `apps/web/src/`.

## Tests

| AC               | Test file                                              | Test name (short)                                                                                                    | Level         |
| ---------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------- |
| AC-1             | `features/goals/components/goal-overdue-badge.spec.tsx` | label as `badge badge-warning`; clock svg `aria-hidden`; not interactive                                             | component     |
| AC-1, AC-3       | `features/goals/components/goal-details.spec.tsx`       | Overdue badge in the Deadline `dd`, hidden icon, `inline-row` parent, en + uk; once, not in title; Project/Status rows `inline-row` | component, `update` |
| AC-2             | `features/goals/components/goal-details.spec.tsx`       | `overdue: false` shows no badge for past date / Completed / archived / archived Project; null deadline: "No deadline" | component    |
| AC-3             | `features/i18n/utils/messages.spec.ts`                  | `goals.details.overdue` real text in en and uk                                                                        | unit, `update` |
| AC-4             | `lib/api/get-goal.spec.ts`                              | flag returned as sent (true+date, false+null, false+past); missing, null, "true", 1, true+null deadline → unexpected; existing success cases carry `overdue`; `isGoalReadBody` table | unit, `update` |
| AC-4             | `features/goals/utils/require-goal.spec.ts`             | fixture only: `overdue: false` added, returned Goal equals read data                                                  | unit, `update` |
| AC-4             | `features/goals/components/goal-details-gate.spec.tsx`  | fixture only: `overdue: false` added, gate passes the value through                                                   | unit, `update` |
| AC-4             | `app/api/goals/[id]/route.int-spec.ts`                  | fixture only: `nestGoal()` gets `overdue: false`                                                                      | integration, `update` |
| AC-4             | `lib/api/list-goals.spec.ts`                            | unchanged, stays green                                                                                                | unit          |
| AC-5             | `styles/theme.spec.ts`                                  | `warning-text` on `warning-soft` at 4.5; `--warning` stays `#d97706`; `--color-warning-text`; `.badge-warning` uses `text-warning-text`; `.inline-row` set | unit, `update` |
| AC-3 (manual)    | HUMAN_ACCEPTANCE, spec "Manual check" 1-4              | see below                                                                                                             | manual        |

### Manual check (not met)

| Steps | Evidence | Status |
| ----- | -------- | ------ |
| 1. Create an Active Goal with a past Deadline (GOAL-AC-06); open Goal Details. 2. At 320, 360, 640, 1024, 1440 px in `en` and `uk`: badge beside the date, wraps under it when narrow, no horizontal page scroll. 3. Complete or archive the Goal, reload: badge gone, status unchanged (GOAL-AC-38). 4. Open a P2 Goal on Projects and Goals pages: badge text is the darker orange. | Screenshot or note per width | not met |

## Stubs

- `features/goals/components/goal-overdue-badge.tsx`: exports `GoalOverdueBadge({ label })` returning `null`, and `GoalOverdueBadgeProps`.
- `lib/api/get-goal.ts`: adds `export type GoalRead` (final form) and `isGoalReadBody` that throws `not implemented`; `getGoal` is unchanged.

## Red run

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): exit 1; 34 failed, 6609 passed, 5 files failed. `tsc --noEmit`: clean. `test:int` not run (needs DB and `apps/web/.env`); its only change is a fixture field.

- `get-goal.spec.ts` (21): success cases lack `overdue` in `data` (9, incl. 7 "keeps ... as is" and the UI-fields case, 3 "flag as sent" counted here); missing/null/"true"/1/true+null return ok instead of unexpected (5); `isGoalReadBody` throws `not implemented` (5).
- `goal-overdue-badge.spec.tsx` (3): stub renders nothing.
- `goal-details.spec.tsx` (5): no badge rendered (en, uk, once-in-page), no `inline-row` on Project/Status rows (en, uk).
- `theme.spec.ts` (4): `--warning-text` token missing, `.badge-warning` still `text-warning`, `.inline-row` undefined.
- `messages.spec.ts` (1): `goals.details.overdue` missing.

## Green on entry

Regression guards, correct to pass now: `goal-details.spec.tsx` AC-2 cases (4 `it.each` + "No deadline") because no badge exists yet; `require-goal.spec.ts`, `goal-details-gate.spec.tsx` (fixture-only); `list-goals.spec.ts`.

## Test file hashes

| Test file                                                | SHA-256                                                          |
| -------------------------------------------------------- | ---------------------------------------------------------------- |
| `features/goals/components/goal-overdue-badge.spec.tsx`  | b882209f7b13240764c6276c5e5ca70a9dd98d99f88b784326e8aadb5e7d3f31 |
| `features/goals/components/goal-details.spec.tsx`        | 526ba11fadf4d3f0824891e5b6cae1b988360085c7dd5c2a7d4a442da1fcbc28 |
| `features/goals/components/goal-details-gate.spec.tsx`   | 40595aadf093d76261feaa6f3da2783f88c61e10e4ffa2b16dbc3e66013b3d36 |
| `features/goals/utils/require-goal.spec.ts`              | 9fa2c7434b6cb736a21fd72fa112ad50bc28ceafa1d51cb4f3803ef8ce6c243f |
| `features/i18n/utils/messages.spec.ts`                   | be871aee40be77147e25f22073f15e8f798fe378faac800cc24a157f61c7cb3e |
| `lib/api/get-goal.spec.ts`                               | 8027acad3161823831a541b35d8c2de92c979ff817cc5f9d6753fcdeca46cce6 |
| `app/api/goals/[id]/route.int-spec.ts`                   | 46a6cd3ad59cf491ae32b56f5cf1056612613c8b0b6daa3665273a30ec717f2e |
| `styles/theme.spec.ts`                                   | e9a74676a4305b4e92c6a1c1305513c54c7e7389929d99d7044e977eee1eb893 |
