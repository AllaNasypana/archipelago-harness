---
artifact_type: review
story: US-03-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T21:56:26Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-web/tests.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-08-web — Review

## Verdict

PASS — every check passes, every AC is covered by a passing test, and there are no blocking findings. Two manual checks (320 px, the Complete → Reopen path on a Goal set to 100%) are still to be made by the human.

## Checks

Run from the repository root, base `3df5965`, working tree as delivered.

| Command                                          | Exit | Result                                                                                                                                                                   |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | containers up                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; web 379 files / 6465 tests, api 97 files / 1982 tests; web lint 0 errors, 3 warnings in files the story did not touch (`edit-goal.spec.tsx` and two others) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 13 files / 275 tests passed                                                                                                                                              |

## AC coverage

Paths are under `apps/web/src/`.

| AC  | Test                                                                                                                                                                                                       | Passing                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | `goal-view-state.spec.ts` (`canCompleteGoal`), `goal-details.spec.tsx`, `goal-state-actions.spec.tsx` (order, primary, absent at 99 / archived / project archived, en + uk)                                | yes                                              |
| 2   | `complete-goal-dialog.spec.tsx` (four bullets, percent, focus on Cancel); `goal-state-actions.spec.tsx` (Cancel / Esc / outside, focus return, Tab wrap, `aria-hidden` outside, focus pulled back)         | yes                                              |
| 3   | `goal-state-actions.spec.tsx` "POSTs the complete route … title focused and no toast"; `use-goal-state.spec.tsx`                                                                                           | yes                                              |
| 4   | `goal-view-state.spec.ts` (`canReopenGoal`), `goal-details.spec.tsx`, `goal-state-actions.spec.tsx` (outline, `locked` hint, absent cases)                                                                 | yes                                              |
| 5   | `goal-state-actions.spec.tsx` Reopen group; `use-goal-state.spec.tsx`                                                                                                                                      | yes                                              |
| 6   | `goal-state-actions.spec.tsx` (banner in dialog, close + destructive toast when Complete is gone, Reopen toast with focus kept); `use-goal-state.spec.tsx`                                                 | yes                                              |
| 7   | `use-goal-state.spec.tsx` + `goal-state-actions.spec.tsx` (three codes, no toast while open, then title + warning; Reopen toasts); `post-goal-transition.spec.ts` (archive / restore never `goal_changed`) | yes                                              |
| 8   | `goal-state-actions.spec.tsx` (busy, Cancel disabled, Esc / outside ignored, second click one call, F4); `use-goal-state.spec.tsx` (lock, no retry, 200 repeat)                                            | yes                                              |
| 9   | `complete/route.spec.ts`, `reopen/route.spec.ts`, `complete-goal.spec.ts`, `reopen-goal.spec.ts`, `call-goal-transition.spec.ts`, `post-goal-transition.spec.ts`                                           | yes                                              |
| 10  | locale parity spec + `uk` assertions in the component specs                                                                                                                                                | yes; 320 px manual, not made (see For the human) |

## Findings

| #   | Severity     | Part        | File:line                                                  | Finding                                                                                                                                                                                                                                                                      | Fix                                                                                           |
| --- | ------------ | ----------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Correctness | `docs/stories/epic-03/US-03-08-web/tests.md` (manual rows) | The two manual checks (320 px with the dialog open; Complete → Reopen on a Goal at 100% in the dev DB) have no evidence. The automated tests cover the same ACs.                                                                                                             | Human makes them at `HUMAN_ACCEPTANCE` (For the human → Before accepting).                    |
| 2   | non-blocking | Readability | `features/goals/components/complete-goal-dialog.tsx:33-66` | It repeats the `ConfirmDialog` shell of `archive-goal-dialog.tsx` (the Cancel button and its busy guard, the confirm button, the error `Banner`); only the icon, the strings and the bullets differ. The spec asked for this shape, and two copies are still easy to change. | When a third Goal confirmation arrives, extract a shared Goal confirm shell; leave as is now. |

Test repairs: all 11 spec hashes match `tests.md`. The one recorded repair (F4 selector in `goal-state-actions.spec.tsx`, `implementation.md` → Test repairs) is technical, and the expectation (`not aria-busy`) is unchanged.

Other parts checked, no finding:

- **Boundaries and security.** New adapters start with `import 'server-only'` and import only the types `CompleteGoalData` / `ReopenGoalData`. Both routes are `withSameOrigin`, never read the body, answer `{ id }` and send failures through `sessionFailureResponse`. Nothing is logged, and no token reaches the client.
- **Contract.** It matches the US-03-08-api spec: expected 409s are Complete `goal_archived` and `goal_progress_below_100`, Reopen `goal_archived`, plus the shared `project_archived` and 401s. Every other code is `unexpected`.
- **Patterns.** It follows 01 (no memoization), 03 (the confirmation is local state), 07, 08 (UI files only render; the logic is in the hook / util / request; types are in `types.ts`), 09 / 09a (shared variants, `focusPageTitle`, `isLoading`, `keepFocus`), 10 (`en` + `uk` key parity), 11, 12 (the dialog set) and 13 (`router.refresh()`).
- **Framework.** The doc paths `03-file-conventions/route.md` and `04-functions/use-router.md` exist, and no new Next.js API is used.
- **Scope.** All changed files are under `apps/web/src`.

## Promote

- **P1** — `docs/architecture/module-map.md`, web features table, row `goals`: in the Goal Details clause, replace "Archive with a confirmation dialog and Restore Goal via BFF `POST /api/goals/[id]/archive` and `/restore`, re-read by `router.refresh()`; Restore disabled while the Project is archived" with "Archive and Mark as Completed (at 100%) with a confirmation dialog, Restore Goal and Reopen Goal at once, via BFF `POST /api/goals/[id]/archive`, `/restore`, `/complete` and `/reopen`, re-read by `router.refresh()`; a refusal by an archived Project or a Goal changed elsewhere re-reads with a `warning` toast; Restore disabled while the Project is archived". The rest of the row is unchanged: status `delivered`, epics `EPIC-03, 05`.

No pattern topic to promote. `callGoalTransition`'s extra expected codes and the `goal_changed` outcome belong to this feature's code.

## For the human

**Before accepting**

1. **320 px (AC-10).** Run the app and open a Goal at 100% (step 2). Set the viewport to 320 px, check Goal Details for horizontal scroll, then press Mark as Completed and check again with the dialog open. Evidence: a screenshot or the recorded width.
2. **Complete → Reopen (AC-1, AC-3, AC-5; C2).** On the local dev database only, run `UPDATE app.goals SET progress = 100 WHERE id = '<id>'` for one of your own Active Goals, then reload its Details.
   - Mark as Completed should be the primary action, followed by Edit and Archive.
   - Cancel should change nothing.
   - Confirm should show Completed, with the focus on the title, the locked hint and no toast.
   - Reopen Goal should show Active at 100% with no toast, and Mark as Completed offered again.

**Look at in the diff**

- `features/goals/hooks/use-goal-state.ts`: the re-read-edge judgment for `complete` versus the immediate toasts for `reopen` / `restore`, and `busyAction` versus `isBusy`.
- `goal-details.tsx`: the Edit link now renders as `children` of `GoalStateActions`.

**Residual risks**

- `goal_progress_below_100` cannot occur before EPIC-05, so it is proven only with mocked responses.
- The lint warnings come from files this story did not touch.
