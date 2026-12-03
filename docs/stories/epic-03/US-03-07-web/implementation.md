---
artifact_type: implementation_report
story: US-03-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T20:54:51Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T20:53:51Z, from: REVIEW, key: implementation_issues }
---

# US-03-07-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File                                                                    | Change                                                                          | AC      |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------- |
| `features/goals/types.ts`, `constants.ts`                               | Already final from TEST_FIRST (`GoalTransition*`, `PendingGoalCall`, banner id) | 2-6     |
| `lib/utils/focus-page-title.ts`                                         | `focusPageTitle()` (was the stub)                                               | 2,3,6   |
| `features/projects/utils/focus-project-title.ts`                        | Deleted; `use-project-state.ts` imports `focusPageTitle`                        | -       |
| `features/goals/requests/post-goal-transition.ts`                       | POST, outcome mapping incl. `409 project_archived`; never rejects               | 2,3,5,6 |
| `features/goals/hooks/use-goal-state.ts`                                | Lock, re-read edge, spec rules table, toasts, `closeToTitle`, Activity reset    | 2,3,5,6 |
| `components/ui/banner.tsx`                                              | Optional `id` on the root                                                       | 4       |
| `features/goals/components/goal-banner.tsx`                             | both-archived banner gets `GOAL_BANNER_ID`                                      | 4       |
| `features/goals/components/archive-goal-dialog.tsx`                     | `ConfirmDialog`, four bullets (`.consequence-list`), alert, Archive icon        | 1,2,5   |
| `features/goals/components/goal-state-actions.tsx`                      | Archive / Restore / disabled Restore; dialog always rendered                    | 1-6     |
| `features/goals/components/goal-details.tsx`                            | `actions` wrapper `empty:hidden`: Edit then `GoalStateActions`, always mounted  | 1,3,4   |
| `features/i18n/messages/en.json`, `uk.json`                             | 13 keys under `goals.details`, verbatim from spec                               | 5       |
| `lib/api/call-goal-transition.ts`, `archive-goal.ts`, `restore-goal.ts` | Server-only call; expected 401 x2 and `409 project_archived`                    | 2,3,6   |
| `app/api/goals/[id]/archive/route.ts`, `restore/route.ts`               | `withSameOrigin` POST, copy of project routes                                   | 2,3,6   |
| `styles/components.css`                                                 | New `.consequence-list` (dialog consequence bullets, §9 second use)             | 1       |
| `features/projects/components/archive-project-dialog.tsx`               | `<ul>` uses `.consequence-list` instead of the inline set                       | -       |

## Deviations from the plan

- None of substance. `useGoalState` calls `useMutation` without `useQueryClient` (no invalidation, D1).
  Next.js APIs used are the ones the plan cites (D5); no new one.

## Feedback addressed

| Finding              | Change                                                                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)        | Class set `list-disc space-y-1 pl-5 text-sm text-foreground` moved to `.consequence-list` in `styles/components.css`; both `archive-goal-dialog.tsx` and `archive-project-dialog.tsx` use it. No test asserts these classes; no test changed. For P3: `09-styles.md` needs its line at acceptance. |
| F2–F6 (non-blocking) | Not changed this round; F2 left so the diff stays on F1 only.                                                                                                                                                                                                                                      |

## Green run

- `pnpm --filter @archipelago/web test`: exit 0, 374 files, 6262 passed, 0 failed
  (red run: 193 failed).
- `pnpm --filter @archipelago/web lint`: exit 0, 0 errors, 3 warnings in files this story does not
  touch (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`).
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `pnpm format:check`: exit 0.
- `grep -rn "focus-project-title\|focusProjectTitle" apps/web/src`: no match;
  `use-project-state.spec.tsx` green unchanged.
- Test-file SHA-256 of six spot-checked specs equal `tests.md` (Prettier ran over `features/goals`
  and changed none).

## Test repairs

None.

## Notes for review

- M-1 (320 px real browser, en/uk) is not made: no browser available to this stage; stays `not met`
  for the human (`tests.md`). jsdom tests cover focus order and dialog behavior.
- Disabled Restore uses `Button` `keepFocus` + `disabled` (`aria-disabled`, focusable); the click
  handler also returns early when `projectArchived`.
- Archive `project_archived`: the toast is shown at the re-read edge after close and title focus;
  Restore `project_archived` and `unexpected`: toast now (no modal open).
- Not run this round: integration tests (none planned, D6), `pnpm build` (REVIEW ran both green on v1).
