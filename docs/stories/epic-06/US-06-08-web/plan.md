---
artifact_type: implementation_plan
story: US-06-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:58:30Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
---

# US-06-08-web — Plan

## Approach

`usePlanForm` arms the shared leave guard with `useUnsavedChangesGuard(hasChanges, props.onDiscard)`
(spec → Components). `hasChanges` is `edit ? planChange !== 'unchanged' : rows.length > 0`. Every
AC-1 exit already goes through the guard (`GuardedLink`, `WeekMarkedLink`, `useWeekCalendar`,
locale menu, Log out, Back, unload), so the story adds no UI file. The form's own exits (Cancel,
Reload, `confirmed`, `plan_exists`, `saved`) become `await leave()` then the old call. The two
owner hooks add `discard` (close without a focus move) and `remarkSentinel()` on the true → false
edge of their `router.refresh()` transitions, so Back keeps asking through every re-read (spec →
"Sentinel kept"). No string, request, schema or api change. This is the smallest cut: one new
required prop, two hook edits, one handler in the form.

## Changes

Order: types → hooks → components.

| # | File (modify) | What and why | AC |
| - | ------------- | ------------ | -- |
| 1 | `apps/web/src/features/focus/types.ts` | `PlanFormProps` base gains `onDiscard: () => void` (runs when the user picks Discard Changes). | AC-1 |
| 2 | `apps/web/src/features/focus/hooks/use-plan-form.ts` | Adds `useLeaveGuard()` → `leave` and `useUnsavedChangesGuard(hasChanges, props.onDiscard)` (`'page'` scope, default) after `planChange`. `hasChanges` as above; the call sits after `rows`/`planChange` exist. In `onSubmit`: `await leave()` before `props.onConfirmed()`, before `props.onPlanExists()` (after the toast) and before `edit.onSaved()`; `stale`, `goals_refused`, `week_refused`, `failed` untouched. `handleCancel` → `async`: `if (isSaving) return; await leave(); onCancel();`. New returned `handleReload(): Promise<void>`: `await leave(); edit?.onReload();`. Guard stays armed in saving / refused / failed / conflict states (no call there). | AC-1…AC-6 |
| 3 | `apps/web/src/features/focus/components/week-tab-gate/plan-form.tsx` | Reload button `onClick={handleReload}` (from `usePlanForm`) instead of `edit.onReload`. Cancel already uses `handleCancel`. Nothing else. | AC-5 |
| 4 | `apps/web/src/features/focus/hooks/use-weekly-plan-create.ts` | Returns `discard: () => void` = `setIsOpen(false)` without `isCancelled` (no Cancel focus mark). `useLeaveGuard()` → `remarkSentinel`; takes `isPending` of its `useRefreshTransition` (now `[isPending, startRefresh]`); an effect with a `wasPending` ref calls `remarkSentinel()` on the true → false edge (the `use-progress-reread.ts` shape, without its popstate branch: spec Open points D-02-26). | AC-1, AC-5, AC-6 |
| 5 | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.tsx` | Destructures `discard` and passes `onDiscard={discard}` to `PlanForm`. | AC-1 |
| 6 | `apps/web/src/features/focus/hooks/use-weekly-plan-edit.ts` | Returns `discard: () => void` = `end()` (session over, conflict flag cleared), no focus move. `useLeaveGuard()` → `remarkSentinel`; a second effect (own `wasRefreshing` ref) on `isRefreshing || stale.isRefreshing` calls `remarkSentinel()` on the true → false edge (refused-Goals, conflict and after-save re-reads). Kept apart from the existing save-done effect (one job each). | AC-1, AC-5, AC-6 |
| 7 | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-edit.tsx` | Destructures `discard` and passes `onDiscard={discard}` to `PlanForm`. | AC-1 |

New spec files and updates to existing specs are in the AC → test matrix. Unchanged and reused:
`LeaveGuardProvider`, `UnsavedChangesDialog`, `GuardedLink`, `useUnsavedChangesGuard`,
`useLeaveGuard`, `restoreFocus`, `useStaleEdit`, `useWeekCalendar`, `WeekMarkedLink`.

## Impact

- `useWeeklyPlanCreate` / `useWeeklyPlanEdit` now call `useLeaveGuard()`, which throws without a
  `LeaveGuardProvider`. Existing specs already render under `TestProviders` or the provider
  (`use-weekly-plan-edit.spec.tsx`, `weekly-plan-create.spec.tsx`, `weekly-plan-edit.spec.tsx`,
  `index.spec.tsx`, `plan-form.spec.tsx`, `use-plan-form.spec.tsx`): no setup change.
- `PlanFormProps.onDiscard` is required: setup-only change (a `vi.fn()`) in
  `plan-form.spec.tsx` `renderForm` props, `use-plan-form.spec.tsx` `renderPlanForm` and
  `editProps` and the other `PlanFormProps` literals (lines ~414, ~756, ~796). Expectations
  unchanged.
- Timing: `handleCancel` and the `confirmed` / `plan_exists` / `saved` calls now run after an
  awaited `leave()` (a microtask later). Existing assertions that read `onCancel` / `onConfirmed`
  right after `await user.click` (`plan-form.spec.tsx` ~541, ~651, ~1212, ~1948, ~1983 and the
  `use-plan-form.spec.tsx` `submit` / Cancel cases) may need `waitFor`; that is a technical repair
  (a missing wait, same expectation) IMPLEMENTATION records, not an `update` row.
- Real `LeaveGuardProvider` in jsdom now pushes a history sentinel when a form with a row opens;
  specs that count `history.length` or `pushState` calls (none found in the focus feature) would
  see it. `router.push` mocks are unaffected.
- Unchanged: the BFF, requests, schemas, strings, Save lock, `useStaleEdit`, the silent session
  exits (`disarm()`, D-02-24), and US-06-09-web's carried draft (changes Create `hasChanges` later).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 01 | React Compiler | no manual memo; effects are edge detectors with refs, not derived state: #4, #6 |
| 08 | File roles | logic stays in hooks, components only pass a prop / handler; no new file or type outside `types.ts`; own exits await `leave()` before navigating or re-reading: #1–#7. The conflict sentinel is kept and `remarkSentinel()` used instead of `dropSentinel()` — a named deviation from §8's page-form sentence (spec → Design; promotion candidate at HUMAN_ACCEPTANCE): #6 |
| 09 | Styles | no class, token or element added: all |
| 10a | Form primitives | Save lock, Select, `isLoading` on Reload unchanged: #2, #3 |
| 12 | Tests | specs use `TestProviders`, `fakeLeaveGuard` / `guardWrapper`, `vi.mock('next/navigation')`; dialog behaviour (focus, trap, Esc) is reused from the shared dialog's own specs: matrix |
| 13 | Browser navigation | Back goes through the provider sentinel; own exits `leave()` first so the history pop ends before a `router.refresh()`; real-browser Back and reload are deferred to US-06-16-ops: #2, #4, #6 |

## Migration

None.

## Decisions

- No library, no new Next.js API. `router.refresh()` inside `useRefreshTransition` is unchanged
  (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`,
  `refresh()`); page Activity as in `01-app/02-guides/preserving-ui-state.md`.
- Discard closes the form at once (`discard` in the owner hooks), not on Activity hide: the
  sidebar link to the same week keeps page and key, so neither hide nor remount would drop the draft
  (spec → "Discard closes at once"). Precedent: `use-update-progress-form.ts`.
- `discard` and `handleReload` live in the owner hook / `usePlanForm`, not in `plan-form.tsx`, so
  the form file keeps no logic (§8).
- No ADR needed: no project-wide convention; the §8 widening is a promotion candidate only.

## AC → test matrix

New files: `weekly-plan-guard.spec.tsx` (components; renders `WeeklyPlanCreate` /
`WeeklyPlanEdit` inside the real `LeaveGuardProvider` with a `GuardedLink` outside the form and a
`vi.mock('next/navigation')` push spy), `use-weekly-plan-create.spec.tsx` (no spec exists),
`use-week-calendar.spec.tsx` (no spec exists). Paths below are under
`apps/web/src/features/focus/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-1 Create | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | row added, link clicked → dialog, no push; Stay → dialog gone, row and value kept, no push; link + Discard → Empty state, push once, focus not on Create; Create pressed again → no row |
| AC-1 Edit | component | same | number changed; order only: each opens the dialog on the link; Discard → read view, push once, focus not on Edit Plan; Edit Plan again → opened plan (numbers, order), not the dropped change |
| AC-1 browser Back | component | same | changed draft, `popstate` → dialog; Stay → sentinel pushed again |
| AC-1 tab and week links | component | same | armed: click on a `WeekMarkedLink` tab and on Previous week opens the dialog, no push |
| AC-1 calendar | unit (hook) | hooks/use-week-calendar.spec.tsx | another week while armed → `request` called, no push until the request runs; the shown week → nothing; not armed → push at once |
| AC-1 sidebar, language, Log out | component | existing, no change: `guarded-link/index.spec.tsx`, `locale-menu/index.spec.tsx`, `shell-profile-menu/index.spec.tsx` (names in spec → Tests) | — |
| AC-2 | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | changed draft: dispatched `beforeunload` is `defaultPrevented`; after Cancel it is not (the provider's own spec covers armed/disarm) |
| AC-3 (a) | unit (hook) | hooks/use-plan-form.spec.tsx | Cancel on a changed draft with `fakeLeaveGuard`: `onCancel` not called until `leave` resolves, then once; saving → `leave` and `onCancel` not called |
| AC-3 (a) | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | Cancel on a changed draft → no dialog |
| AC-3 (b) | component | same | Create opened, link → no dialog; a row added then removed → no dialog; Edit Goal removed and added back (same number, same place) → no dialog |
| AC-3 (c) | unit (hook) | hooks/use-plan-form.spec.tsx | `confirmed` / `saved` / `plan_exists`: `onConfirmed` / `edit.onSaved` / `onPlanExists` not called until `leave` resolves (deferred promise), then once; `plan_exists` toast shown before |
| AC-3 D-02-25 | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | link clicked during a pending save → dialog; the `201` (create) / `200` (edit) lands → dialog gone, push never called |
| AC-4 initial focus, Esc / outside | component | existing, no change: `unsaved-changes-dialog/index.spec.tsx` (names in spec → Tests) | — |
| AC-4 focus after Stay | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | Stay after a tab-link click → focus on that link (Back: existing `use-leave-guard-state.spec.tsx`) |
| AC-5 conflict | unit (hook) | hooks/use-plan-form.spec.tsx | `handleReload` (edit): `edit.onReload` not called until `leave` resolves, then once; `stale` outcome → `leave` not called |
| AC-5 conflict | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | `isStale` true with a changed draft: link opens the dialog; `isStale` false again: still opens it; Reload → no dialog |
| AC-5, AC-6 sentinel | unit (hook) | hooks/use-weekly-plan-edit.spec.tsx | `fakeLeaveGuard`: `remarkSentinel` once when the refused-Goals re-read ends; once when the conflict re-read ends; not while pending; `discard` ends the session and sets no Cancel focus mark |
| AC-5, AC-6 sentinel | unit (hook) | hooks/use-weekly-plan-create.spec.tsx | `remarkSentinel` once when `refreshGoals` ends, not while pending; `discard` closes without refocusing Create (`cancel` still does) |
| AC-6 | component | components/week-tab-gate/weekly-plan-guard.spec.tsx | while the save is pending, and after `goals_refused`, `week_refused`, `failed`: a link opens the dialog |
| AC-1, AC-2, AC-4 real browser | manual, deferred | US-06-16-ops row "Unsaved Changes on a week switch and a tab change" | Chrome, Firefox, Safari: changed draft, then Next week, Comparison tab, Back, reload → dialog (browser confirmation on reload), Stay keeps the draft, focus on the control or page title; evidence per browser (tests.md → Deferred manual checks) |

No `update` rows: no existing expectation changes (Impact: setup and timing only).

## Checks

`pnpm --filter @archipelago/web prisma:generate`, then
`pnpm turbo run lint typecheck test --filter=@archipelago/web`, `pnpm format:check` and
`node scripts/pattern-check.mjs --gate`.
