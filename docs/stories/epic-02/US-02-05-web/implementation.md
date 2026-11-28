---
artifact_type: implementation_report
story: US-02-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T20:39:39Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-11-27T20:38:32Z, from: REVIEW, key: implementation_issues }
---

# US-02-05-web — Implementation

Paths under `apps/web/src/`. All stubs of `tests.md` replaced.

## Changes

| File                                                                             | Change                                                                                                                  | AC      |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------- |
| `features/projects/requests/post-project-transition.ts`                          | body-less `POST /api/projects/<id>/<action>`; 200 done, 401 + `redirectIfEnded` session_ended, else unexpected          | 3, 4, 6 |
| `features/projects/hooks/use-project-state.ts`                                   | dialog state, lock, `useMutation`, re-read in a transition, edge effect (D1-D3), Activity visit counter, `onCloseFocus` | 1-5     |
| `components/ui/confirm-dialog.tsx`                                               | Radix Dialog centered modal; Esc/outside blocked while `isBusy`; focus first button                                     | 1, 2, 7 |
| `components/ui/banner.tsx`                                                       | `destructive` tone, optional `description`                                                                              | 3       |
| `features/projects/components/archive-project-dialog.tsx`                        | dialog content, four bullets, alert, Cancel (`aria-disabled`, no-op while busy) and confirm                             | 1-3, 7  |
| `features/projects/components/project-state-actions.tsx`                         | Archive / Restore buttons, dialog always mounted (D1)                                                                   | 1, 3, 4 |
| `features/projects/components/project-details.tsx`, `project-page-header.tsx`    | actions row (Edit conditional, then `ProjectStateActions`); `h1` gets `PROJECT_TITLE_ID`                                | 1, 4    |
| `features/i18n/messages/en.json`, `uk.json`                                      | new `projects.details` keys                                                                                             | 7       |
| `lib/api/call-project-transition.ts`, `archive-project.ts`, `restore-project.ts` | server-only adapters on the `update-project.ts` template                                                                | 6       |
| `app/api/projects/[id]/archive/route.ts`, `restore/route.ts`                     | `POST = withSameOrigin(...)`, body never read                                                                           | 6       |

`types.ts` / `constants.ts` additions were in place from TEST_FIRST.

## Feedback addressed

- **F1 (§9):** new `components/ui/dialog-overlay.tsx` (`DialogOverlay`) is the only home of the backdrop classes; `sheet.tsx` and `confirm-dialog.tsx` render it. A component, not a `components.css` class: that file's header sends dialog parts to `components/ui`.
- **F2 (§8):** `focusTitle` moved to new `features/projects/utils/focus-project-title.ts` as `focusProjectTitle()`; `PendingCall` moved to `features/projects/types.ts`. The hook file declares only its hook and `UseProjectStateArgs`.

## Deviations from the plan

- None in structure. The hook counts Activity hides in `visit` (a ref) instead of an `isVisible` flag: after hide and show the flag is true again, so a late outcome of the earlier visit would not be dropped.
- Spec says `lib/api/project-transition.ts`; the plan's `call-project-transition.ts` (F3) and the tests are followed.
- `project-state-actions.tsx` destructures the hook result: `react-hooks/refs` flags property access on an object holding a ref.

## Green run

| Command (in `apps/web` / via filter)       | Result                                   |
| ------------------------------------------ | ---------------------------------------- |
| `pnpm --filter @archipelago/web lint`      | exit 0, 0 errors, 2 warnings (existing)  |
| `pnpm --filter @archipelago/web typecheck` | exit 0                                   |
| `pnpm --filter @archipelago/web test`      | exit 0, 247 files, 3766 passed, 0 failed |

Re-run after the F1/F2 fixes, same results.

## Test repairs

| File                                                    | What changed                                                                                                                               | Why technical                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `lib/api/restore-project.spec.ts`                       | fixture `status: 'restored'` to `'active'`                                                                                                 | invalid fixture value (not a Project status); `archive-project.spec.ts` uses a valid one; expectation unchanged     |
| `components/ui/confirm-dialog.spec.tsx`                 | close-focus test: `async`, wait one macrotask and `mockClear()` before the rerender, `waitFor` the call                                    | Radix reports the close in a `setTimeout`; the previous test's unmount leaked a second call; still expects one call |
| `features/projects/hooks/use-project-state.spec.tsx`    | `holdRefresh` records each held promise, `afterEach` resolves them in `act`; two `new Promise(() => {})` refreshes now use `holdRefresh()` | React runs async transitions in sequence, so a never-ended re-read blocked the next test's transition (teardown)    |
| `features/projects/components/project-details.spec.tsx` | D4 test: `{ hidden: true }` on the Restore button and Edit link queries                                                                    | the open modal sets `aria-hidden` on the page behind it; selector only                                              |

## Notes for review

- Manual checks M1-M3 are `not met` (no real browser here); they stay for the human at HUMAN_ACCEPTANCE.
- Next.js docs used as in the plan (route handler `route.md`, `use-router.md`, `preserving-ui-state.md`).
- The lock covers the call and the re-read (`isLocked` + `pending`), so a confirm click while `aria-disabled` sends nothing.
- Archive failure toast text follows D3 (`archiveDialog.error`); Restore failure and Restore success toasts go through `showErrorToast` directly (D2).
