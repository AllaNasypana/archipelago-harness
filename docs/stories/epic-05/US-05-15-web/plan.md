---
artifact_type: implementation_plan
story: US-05-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T18:11:17Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-15-web/spec-review.md, version: 3 }
risk: high
---

# US-05-15-web — Plan

## Approach

A module store (`lib/utils/page-reread-store.ts`; spec → "Why a module store") holds hold owners
and background marks. Holds are raised where they live: `DialogOverlay` (mounted only while a modal
is open), the leave guard, every page-own refresh transition (`useRefreshTransition`),
`useIsMutating()`. One listener leaf in `(protected)/layout.tsx` runs the spec's state machine and
writes the marks from cache events; the readers ask `useBackgroundFailure` and keep what they
showed. The Edit pages track focus on the card around the keyed form and restore it after a newer
`version` mounts. No route, string or style.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/types/page-reread.ts` (create) | `BackgroundMark = { phase: 'pending' \| 'settled'; dataUpdatedAt: number; errorUpdateCount: number }`; `RereadSnapshot = { isHeld: boolean; marks: ReadonlyMap<string, BackgroundMark> }` | 2, 4, 5 |
| 2 | `src/lib/utils/page-reread-store.ts` (create) | Browser util, no React. `setRereadHold(owner: string, isHeld: boolean): void` (idempotent set add/delete). `markPending(hash, state)`, `settleMark(hash, state)`, `dropMark(hash)`, `dropPendingMarks()`, `dropAllMarks()`. `subscribeRereadStore(onChange): () => void`, `getRereadSnapshot(): RereadSnapshot`, `getServerRereadSnapshot(): RereadSnapshot`. A new immutable snapshot is built on every change and notifies only then. The server snapshot is one constant (`isHeld: false`, empty map). No test-only reset: owners release on unmount and the listener drops all marks on unmount | 2, 4, 5 |
| 3 | `src/hooks/use-reread-hold.ts` (create) | `useRereadHold(isActive: boolean): void`. Owner = `useId()`. An effect on `[owner, isActive]` sets the hold, and its cleanup releases it | 2 |
| 4 | `src/hooks/use-refresh-transition.ts` (create) | `useRefreshTransition(): [isPending: boolean, start: TransitionStartFunction]`. It wraps `useTransition()` and calls `useRereadHold(isPending)` | 2 |
| 5 | `src/hooks/use-background-failure.ts` (create) | `useBackgroundFailure(queryKey: readonly unknown[], result: { dataUpdatedAt: number; errorUpdateCount: number }): boolean`. It reads the marks with `useSyncExternalStore` (subscribe, getter, server getter from #2) at `hashKey(queryKey)`. It is pure from the snapshot and the result, and the rule is spec → Background mark, "Reading it" | 4, 5 |
| 6 | `src/components/layout/page-reread-listener/use-page-reread.ts` (create) | `usePageReread(): void`. It uses `useRouter` (`next/navigation`), `useQueryClient`, `useIsMutating()`, `useSyncExternalStore` → `isHeld`, `useLeaveGuard().remarkSentinel`, and a **plain** `useTransition` (never `useRefreshTransition`, so its own refresh is no hold). The phase `idle \| due \| running` is a ref, read only in handlers and effects. Triggers, the `cancelRefetch: false` invalidation and the transitions follow spec → Re-read state machine. Leaving `running` is detected on the `isPending` true→false edge (as `useStaleEdit` does) and calls `remarkSentinel()`. On a trigger with `queryClient.isMutating() === 0`, each active query that is not fetching and has good data gets `markPending(query.queryHash, …)`. Good data is `status === 'success'`, or `error` whose settled mark matches. One effect subscribes `getQueryCache()` (`updated` + action `success`/`error` → settle or drop; `removed` → drop) and `getMutationCache()` (`added` → `dropPendingMarks()`). Every effect has cleanup, and unmount calls `dropAllMarks()` | 1, 2, 4, 5, 6 |
| 7 | `src/components/layout/page-reread-listener/index.tsx` (create) | `'use client'`. `PageRereadListener()` calls `usePageReread()` and returns `null` | 1 |
| 8 | `src/components/ui/dialog-overlay/index.tsx` (modify) | Adds `useRereadHold(true)`. All three primitives (`FormDialog`, `ConfirmDialog` → `UnsavedChangesDialog`, `Sheet`) render it inside `Dialog.Portal`, which mounts it only while open. Fix the doc comment to name all of them | 2 |
| 9 | `src/providers/leave-guard-provider/use-leave-guard-state.ts` (modify) | Owner = `useId()`. A private `syncHold()` → `setRereadHold(owner, isArmed.current \|\| pendingLeave.current !== null)`, called after `activate()`, `disarm()`, the start of `popSentinel()` and its `.then`. The unmount effect also releases the owner. `LeaveGuard` type unchanged | 2 |
| 10 | `src/hooks/use-paged-list.ts` (modify) | Calls `useBackgroundFailure(queryOptions.queryKey, query)` unconditionally. In `view()`, `isError`, not ended and not `hasFailedNext`, with the flag set → `items.length > 0 ? 'rows' : 'none'`. `loadMore` / `totalCount` keep following `currentView` | 4, 5 |
| 11 | `src/features/goals/hooks/use-goal-list-empty-when.ts` (modify) | The key comes from the same `goalListQueryOptions(keyFilters, NEVER_ENDED)` object. `useBackgroundFailure` is called unconditionally and then combined: `(!isError \|\| isBackground)` (spec-review F11) | 4, 5 |
| 12 | `src/features/contributions/hooks/use-goal-contributions.ts` (modify) | Calls `useBackgroundFailure` once per query (`total`, `latest`), unconditionally, before any return. For each query, keeps the outcome last **shown** in `useState`, adjusted during render (the `prevX` pattern, no ref read in render): a defined `data` replaces it, unless `kind === 'failed'` with the flag set. The view is then built from the shown outcomes, as today | 4, 5 |
| 13 | `src/hooks/use-remount-focus.ts` (create) | `useRemountFocus(version: number, isStale: boolean): { ref: RefObject<HTMLDivElement \| null>; onFocus: FocusEventHandler; onBlur: FocusEventHandler }`. Record and restore follow spec → Focus after remount. A last-mounted-version ref makes the first mount and an Activity re-show no-ops. There is no restore while `isStale` (that path's form focuses Name in its mount effect, which runs before the parent's) | 3 |
| 14 | `src/lib/utils/form-focus-key.ts` (create) | `FormFocusKey = { kind: 'field'; name: string } \| { kind: 'date-picker' } \| { kind: 'cancel' } \| { kind: 'save' }`. `formFocusKey(element: Element): FormFocusKey \| null` and `findFormFocusTarget(root: HTMLElement, key: FormFocusKey): HTMLElement \| null`. Selectors: an `input`/`textarea` `[name]` maps to that name, and a radio maps to `input[name=<n>]:checked`, else the first in the group. The trigger is `isDatePickerTrigger`. Cancel is the `a` in `.form-actions`. Save is `button[type=submit]` | 3 |
| 15 | `src/features/goals/hooks/use-edit-goal-page.ts` (create) | `useEditGoalPage(version: number)` returns `{ isStale, onStale, onSubmitStart, focus }`, from `useStaleEdit(version)` and `useRemountFocus(version, isStale)` | 3 |
| 16 | `src/features/projects/hooks/use-edit-project-page.ts` (create) | `useEditProjectPage(version: number)`, the same shape (no Deadline row on Edit Project) | 3 |
| 17 | `features/goals/components/edit-goal-gate/edit-goal.tsx` (modify) | Calls `useEditGoalPage(goal.version)`. `div.card.form-card` gets `ref` / `onFocus` / `onBlur`. No class change | 3 |
| 18 | `features/projects/components/edit-project-gate/edit-project.tsx` (modify) | Same, on `div.card.p-6.sm:p-8` | 3 |
| 19 | Page-own re-reads (modify) | `useTransition` → `useRefreshTransition` in `hooks/use-retry-load.ts`, `hooks/use-stale-edit.ts`, `features/goals/hooks/use-progress-reread.ts`, `use-goal-state.ts`, `features/projects/hooks/use-project-state.ts`, `features/contributions/hooks/use-restore-contribution-state.ts`. Global `startTransition` → the start function of `useRefreshTransition` in `features/goals/hooks/use-update-progress-form.ts` (lines 76, 194) and `features/contributions/hooks/use-contribution-form.ts` (line 141). Nothing else changes | 2 |
| 20 | `src/app/[locale]/(protected)/layout.tsx` (modify) | Renders `<PageRereadListener />` right after `<SignedOutListener />` | 1 |

## Impact

- Unchanged: pages outside `(protected)`, `QUERY_DEFAULTS`, D-03-41, ADR-012 409 paths, the Load
  More failure line, `useContributionRangeTotal`, `use-project-list-create-visibility.ts`,
  `use-page-retry.ts` and the auth refreshes (spec → Out of scope).
- Existing tests stay as they are (no mark exists without the listener): the "failed refetch →
  error" cases of `use-paged-list`, `use-goal-list-empty-when` (AC-8) and
  `use-goal-contributions`; `edit-goal` / `edit-project` specs (they mock only
  `next/navigation`); `use-stale-edit`, dialog/sheet/confirm, `use-leave-guard-state`,
  `use-update-progress-form` (no transition mock). `session-gating.spec.ts` checks only
  `instant`; `component-folders.spec.ts` accepts the new folder (`index.tsx`).
- Module store: a spec that mounts the listener or a hold owner unmounts it (Testing Library
  cleanup); the listener drops all marks on unmount.
- F4, F5: spec text, option (a), approved with no deviation; "Limit of D-05-19" and F6 accepted.
- D-05-18 Promote (patterns 13, 05) is at HUMAN_ACCEPTANCE, not here.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No `useMemo`/`useCallback`. Refs are read only in handlers and effects (#6, #13). The Contributions kept outcome is state adjusted in render, not a ref (#12). Hooks are called unconditionally (#11, #12, F11) |
| 5 | Context | No new Provider: a module store with `useSyncExternalStore`, as in `use-toast-pause.ts` (#2, #5, #6) |
| 6 | Suspense, transitions | Every refresh runs in a transition (#4, #6, #19). No `<Suspense>` around `children` is added in the layout (#20) |
| 8 | File roles | The layout only composes (#20). The component calls one hook (#7, #8, #17, #18). The page hook combines two (#15, #16). The store, the focus helpers and the types live in `lib/utils` and `types` (#1, #2, #14). `src/hooks` and `components/layout` import no feature (#3–#7, #13). The leave-guard remark rule is kept (AC-6, #6) |
| 10a | Form primitives | Edit forms are unchanged: `key={version}`, the guard, the Activity reset. Focus is found through `register` names and the shared `DatePicker` marker (#14) |
| 12 | Tests | `next/navigation` is mocked with `vi.mock`, plus a test `QueryClient` and `fakeLeaveGuard`. Each spec unmounts its store owners |
| 13 | Browser navigation | `router.refresh()` comes from `next/navigation`. `pageshow`, `visibilitychange`, `focus` and `online` are subscribed in an effect with cleanup (#6) |

## Migration

None.

## Decisions

| Decision | Choice and why |
| --- | --- |
| Refresh API | `useRouter().refresh()` in `startTransition`. `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` says it keeps unaffected client state |
| Activity scope | `cacheComponents: true`, so a refresh affects the current route only: `01-app/02-guides/preserving-ui-state.md` |
| Mark key | `hashKey` from `@tanstack/react-query`, which re-exports `@tanstack/query-core` 5.107.1 (`export *`, `index.js` l.19). The listener uses `query.queryHash`, which is the same value because no query sets `queryKeyHashFn` (grep: none) |
| Cache events | `QueryCache` `updated` / `removed` and `MutationCache` `added` (query-core 5.107.1 `queryCache.js`, `mutationCache.js`) |
| Hold owner id | `useId()`: stable per instance, no new dependency |
| Store vs Provider | Module store, per spec (pattern 05; precedent `use-toast-pause.ts` / `document-hidden.ts`) |

No new dependency; no ADR (D-05-18 amends D-03-42 in the epic).

## AC → test matrix

Specs: test `QueryClient`, `vi.mock('next/navigation')`, `fakeLeaveGuard`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit (hook) | `src/components/layout/page-reread-listener/use-page-reread.spec.tsx` | visible: one invalidate + one refresh; hidden: nothing; focus; online; pageshow persisted; pageshow not persisted: nothing; visible + focus together: one of each; trigger while running: joined; next trigger after idle: re-reads again; element focus not a trigger; listeners removed on unmount; invalidate called with `cancelRefetch: false` |
| AC-1 | component | `src/components/layout/page-reread-listener/index.spec.tsx` | renders nothing |
| AC-1 | unit | `src/providers/query-provider/index.spec.tsx` (exists, l.32) | `refetchOnWindowFocus: false` kept |
| AC-1 | manual, deferred | US-05-20-ops | (1) change in tab B shows in tab A on return (Goal Details, a list, clean Edit Goal); (3) bfcache restore re-reads; (5) offline → online re-reads; Chrome, Firefox, Safari |
| AC-2 | unit (hook) | `use-page-reread.spec.tsx` | held by a store owner: invalidate at once, no refresh; owner released → exactly one refresh; two holds, one released → still held; pending mutation (`useMutation` in a test) → held until settled; several triggers during a hold → one refresh |
| AC-2 | unit | `src/lib/utils/page-reread-store.spec.ts` | the same owner set twice → one hold; release unknown owner → no-op; snapshot identity changes only on change; server snapshot constant; dropPendingMarks keeps settled ones |
| AC-2 | unit (hook) | `src/hooks/use-reread-hold.spec.tsx` | active → held; inactive → released; unmount → released; two instances independent |
| AC-2 | unit (hook) | `src/hooks/use-refresh-transition.spec.tsx` | pending transition → held; settled → released |
| AC-2 | component | `src/components/ui/dialog-overlay/index.spec.tsx` | `ConfirmDialog` open → held, closed → released; `Sheet` open → held; open `DropdownMenu` → not held |
| AC-2 | unit (hook) | `src/providers/leave-guard-provider/use-leave-guard-state.spec.tsx` (add cases) | arm → held; disarm → released; `leave()` → held until the pop settles; arm twice / disarm twice → no leak; unmount → released |
| AC-2 | manual, deferred | US-05-20-ops | (2) dirty Edit form and open dialog in tab A keep input on return; the page refreshes after Cancel/close |
| AC-3 | unit | `src/lib/utils/form-focus-key.spec.ts` | text input name; textarea name; radio → checked of group; radio group none checked → first; date-picker trigger; Cancel link; Save button; element outside the form → null |
| AC-3 | unit (hook) | `src/hooks/use-remount-focus.spec.tsx` | one case per row of spec → Focus after remount: Name, Description, Priority radio, Deadline trigger, Cancel, Save; outside the form → untouched; `body` by the user (`focusout` on a connected node, `document.hasFocus` true) → untouched; window switch (`hasFocus` false) → kept; first mount → no focus; Activity re-show with the same version → no focus; `isStale` → no restore; active element elsewhere at restore → untouched |
| AC-3 | component | `features/goals/components/edit-goal-gate/edit-goal.spec.tsx` (add) | rerender with newer `version`, focus in Description → fresh values shown, focus on Description; no banner, no toast; focus on back link → untouched |
| AC-3 | component | `features/projects/components/edit-project-gate/edit-project.spec.tsx` (add) | the same for Name; Priority radio → checked radio |
| AC-3 | manual, deferred | US-05-20-ops | (4) focus stays in the Edit field after the remount |
| AC-4 | unit (hook) | `src/hooks/use-background-failure.spec.tsx` | no mark → false; pending mark, values changed → true; pending mark, unchanged → false; settled mark matches → true; settled mark, later settle → false |
| AC-4 | unit (hook) | `src/hooks/use-paged-list.spec.tsx` (add) | marked failure over rows → `'rows'`, Load More and total kept; over an empty first page → `'none'`; two background failures in a row → rows stay; `session_*` failure → today's path |
| AC-4 | unit (hook) | `features/goals/hooks/use-goal-list-empty-when.spec.tsx` (add) | marked failure over an empty first page → true; two background failures in a row → true |
| AC-4 | unit (hook) | `features/contributions/hooks/use-goal-contributions.spec.tsx` (add) | marked failure over `count 0` → `'empty'`; over populated → the same populated entries and texts; no toast |
| AC-4, AC-5 | unit (hook) | `use-page-reread.spec.tsx` | marks: success query marked pending; error-block query not marked; query fetching at trigger not marked; mutation pending at trigger → nothing marked; first settle → settled; next settle → dropped; `removed` → dropped; mutation `added` → pending dropped, settled kept; unmount → all dropped |
| AC-5 | unit (hook) | `use-paged-list.spec.tsx` (add) | own mutation → refetch fails → `'error'`; then trigger → fails again → still `'error'`, never the pre-mutation rows; background-kept rows, then mutation starts → still rows until the next settle |
| AC-5 | unit (hook) | `use-goal-list-empty-when.spec.tsx` (add) | own mutation then failure → false |
| AC-5 | unit (hook) | `use-goal-contributions.spec.tsx` (add) | own mutation → failed → `'error'`; trigger → failed again → `'error'`, never the old entries |
| AC-6 | unit (hook) | `use-page-reread.spec.tsx` | refresh ends → `remarkSentinel` called once; held refresh not yet run → not called; no refresh run → not called |
| AC-6 | unit (hook) | `use-leave-guard-state.spec.tsx` (exists) | `remarkSentinel` while armed, the marker stripped → marker back (already covered; kept) |

No `update` rows: no existing expectation changes.

## Checks

- Web `prisma:generate`, then `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `node scripts/pattern-check.mjs --gate`; `pnpm --filter @archipelago/web build` (layout + leaf).
