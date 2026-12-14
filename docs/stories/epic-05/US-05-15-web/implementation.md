---
artifact_type: implementation_report
story: US-05-15-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-14T18:58:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/tests.md, version: 4 }
feedback:
  - { at: 2026-12-14T18:51:24Z, from: HUMAN_ACCEPTANCE, comment: "F8 (b), F5; F6, F7 untouched" }
  - { at: 2026-12-14T18:39:45Z, from: REVIEW, key: test_gap }
---

# US-05-15-web — Implementation

Verdict: `PASS`. All story tests (the two round-4 cases included) and the package checks pass.

## Feedback addressed

Round: owner rejection at HUMAN_ACCEPTANCE (review v2).

| Item | Change |
| --- | --- |
| F8 (b) | `dropPendingMarks()` in `lib/utils/page-reread-store.ts` turns a pending mark with `isKept` into a settled one (same `dataUpdatedAt`, `errorUpdateCount`, no `isKept`) and drops the others, so kept data stays shown until its refetch settles (AC-5) |
| F5 | `@/hooks/use-refresh-transition` import moved into the `@/` group in `use-goal-state.ts`, `use-project-state.ts`, `use-progress-reread.ts`, `use-restore-contribution-state.ts` |
| F6, F7 | Not touched (owner). D-05-19 limit accepted by the owner |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/page-reread-store.ts`, `types/page-reread.ts` | module store: hold owners, marks (`isKept`), immutable snapshots | 2, 4, 5 |
| `hooks/use-reread-hold.ts`, `use-refresh-transition.ts`, `use-background-failure.ts` | new hooks | 2, 4, 5 |
| `components/layout/page-reread-listener/use-page-reread.ts`, `mark-active-queries.ts` | triggers, state machine, marks, `remarkSentinel()` | 1, 2, 4, 5, 6 |
| `components/ui/dialog-overlay/index.tsx` | `useRereadHold(true)` | 2 |
| `providers/leave-guard-provider/use-leave-guard-state.ts` | `syncHold()` while armed or leaving | 2 |
| `hooks/use-paged-list.ts`, `features/goals/hooks/use-goal-list-empty-when.ts` | background failure keeps rows / Empty | 4, 5 |
| `features/contributions/hooks/use-goal-contributions.ts`, `use-shown-outcome.ts` (new) | kept shown outcome per query | 4, 5 |
| `lib/utils/form-focus-key.ts`, `hooks/use-remount-focus.ts`, `hooks/use-edit-page.ts` (new) | focus record and restore; shared Edit page hook | 3 |
| `edit-goal.tsx`, `edit-project.tsx` | call `useEditPage`; card `div` spreads `focus` | 3 |
| 6 page-own re-read hooks, `use-update-progress-form.ts`, `use-contribution-form.ts` | `useRefreshTransition` | 2 |
| `app/[locale]/(protected)/layout.tsx` | renders `<PageRereadListener />` | 1 |

## Deviations from the plan

- `useShownOutcome` in its own file (§8); `mark-active-queries.ts` beside the listener hook (§8).
- One `useEditPage` in `src/hooks` instead of the two feature hooks of plan #15, #16 (identical
  bodies, review F3).
- Edit pages spread `{...focus}` on the card `div`: `focus.ref` / `onFocus` as props tripped
  `react-hooks/refs`.
- `use-progress-reread.ts`: `startReread` added to an effect's deps (a custom hook's start
  function is unknown to the lint rule; it is stable).
- The mark of kept data carries `isKept` (an extra optional field of `BackgroundMark`, plan #1)
  instead of the spec's equal values, which would show the error block while the kept query
  refetches (AC-4).

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; lint 0 errors, same 3
  older warnings; 594 files / 10721 tests passed, 0 failed.
- `node scripts/pattern-check.mjs --gate`: 0 lines. Prettier run on the changed files.

## Test repairs

None.

## Notes for review

- `page-reread-listener/index.tsx` is flagged by non-gate `pattern-check.mjs` §8 (component named
  after its folder; the `index.tsx` convention covers it, review F6).
- Deferred manual checks of `tests.md` are left to US-05-20-ops.
- Open points F4, F5 (option a), the D-05-19 limit and F6 are as in `spec.md`.
