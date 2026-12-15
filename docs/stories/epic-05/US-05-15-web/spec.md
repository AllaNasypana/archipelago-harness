---
artifact_type: specification
story: US-05-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-14T17:52:40Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-14T17:40:43Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-14, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-05-15-web — Re-read the page on return to the tab without losing input

## Summary

One client listener in the `(protected)` layout re-reads the page when the user returns to the
tab: it invalidates the TanStack queries at once and runs `router.refresh()` in a transition,
held while the page has unsaved input, an open modal, a pending mutation or its own re-read. A
clean Edit page remounts with the fresh `version` and keeps the field focus; a list that already
shows good data (rows or Empty) keeps it when that background re-read fails. Nothing new is drawn.

## Acceptance criteria

- **AC-1** Given a page under `(protected)`, when `visibilitychange` leaves the document visible,
  the window gets `focus`, `online` fires, or `pageshow` fires with `persisted === true`, then
  the page re-reads once: every query is invalidated (active ones refetch) and
  `router.refresh()` runs in a transition. Triggers that arrive while a re-read is due or running
  (e.g. `visibilitychange` + `focus` together) join it: one invalidation, one refresh. A
  `visibilitychange` to hidden and a `pageshow` with `persisted === false` (first load) do
  nothing. `QUERY_DEFAULTS.refetchOnWindowFocus` stays `false`. _(D-05-18 (1); D-03-42 as
  amended; A3)_
- **AC-2** Given any hold — the leave guard armed (or its leave still stepping back in history),
  a Radix modal dialog open (`FormDialog`, `ConfirmDialog`, `UnsavedChangesDialog`, the mobile
  navigation `Sheet`; not `DropdownMenu`, `Select`, `DatePicker`, `Tooltip`), any TanStack
  mutation pending, or a page-own re-read pending — when a re-read is due, then the queries are
  invalidated at once and `router.refresh()` waits; it runs exactly once when no hold is left.
  _(D-05-19; FR-050; A1, A2)_
- **AC-3** Given a clean Edit Goal or Edit Project page, when the listener's re-read brings a newer
  `version`, then the form remounts with the fresh values; keyboard focus that was inside the
  form returns to the same control (table "Focus after remount"); focus outside the form is left
  alone; nothing is announced, no toast, no banner. The stale path (`isStale` → Name) is
  unchanged. _(D-05-19; D-05-23; NFR-005)_
- **AC-4** Given a paged list (`usePagedList`: Goals, Projects, Contributions, Progress History)
  or the Goal Details Contributions section already showing data (rows, entries or the Empty
  state, the Goal List's Empty block included), when a refetch started by the listener fails (not
  `session_*`), then the data shown stays — rows stay rows, Empty stays Empty — with no error
  block, no toast and no Try again; Load More and the shown total stay as they were.
  _(D-05-22; FR-049)_
- **AC-5** Given the same list or section, when a refetch fails after the tab started a mutation
  (save, delete, restore, state change), then the error block shows as today. A `session_*`
  failure keeps today's D-03-41 path in both cases. Only data shown as good at the trigger is
  kept: a list or section that shows the error block when the listener re-reads keeps the error
  block if that re-read fails too (never the older data from before it). A background failure
  already shown as kept data (AC-4) stays so when the tab then starts a mutation, until that
  query's next fetch settles. _(D-05-22; D-03-41; A4)_
- **AC-6** Given the listener's refresh ends while the leave guard is armed and the armed form was
  not remounted (the user started typing during the refresh and the `version` stayed the same, or
  the armed form is a dialog form), then the guard's history sentinel is marked again
  (`remarkSentinel()`) and browser Back still asks the Unsaved Changes question. _(FR-050;
  pattern 08 leave-guard rule)_

## Out of scope

- The revision poll (D-05-18 (2), D-05-24): US-05-16-web, which reuses this listener and hold.
- Pages outside `(protected)`: `(auth)`, `(onboarding)`, `(public)` keep today's behavior.
- D-03-41 session handling, `useSessionClearRedirect`, `retry: false` (D-03-42): unchanged. An
  ended session on return replaces the page even over a changed form (A4).
- ADR-012 Web and EPIC-05 §3.3: the 409 `stale_write` paths and the Update Progress conflict
  re-read stay their own; NFR-003 is met by them, not by this story.
- ADR-016 §6: mutations never retry; the listener starts none.
- ADR-019: no list moves between gate and TanStack reads.
- The Contributions List range total (`useContributionRangeTotal`) and the shared
  `contributionTotalQueryOptions` / `latestContributionsQueryOptions`: unchanged (A3).
- `use-email-verified-refresh`, `use-resend-verification`: they call `router.refresh()` outside a
  transition (no pending state to observe); not page-own re-reads for the hold.
- Met as is: D-05-21 item 1 (hold and listener ship together); ADR-001 (tests); README →
  Messages, Dialogs focus, Forms leave, EPIC-03 Load More (no new state).
- Updating pattern 13 and pattern 05 (D-03-42 line): at HUMAN_ACCEPTANCE (D-05-18 Promote).
- Cross-tab, real bfcache and browser checks: US-05-20-ops (Open points → Deferred).
- `components/layout/page-error-page/use-page-retry.ts`: its transition re-renders an error
  segment and holds no input; not a page-own re-read, unchanged.

## Design — web

### Route

| Item        | Value                                                                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes      | every page under `app/[locale]/(protected)/`; no new route, no redirect                                                                                                                                  |
| Layout      | `(protected)/layout.tsx` stays a Server Component; renders `<PageRereadListener />` beside `<SignedOutListener />`, before `children`                                                                    |
| Client part | `PageRereadListener` only (`'use client'` leaf, renders `null`)                                                                                                                                          |
| Refresh API | `useRouter().refresh()` from `next/navigation`, in `startTransition` — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` (refresh keeps unaffected client state) |
| bfcache     | `pageshow` `persisted` is the browser's bfcache restore; subscribed in an effect with cleanup (pattern 13)                                                                                               |
| Activity    | `cacheComponents: true`: a refresh affects the current route only (`02-guides/preserving-ui-state.md`)                                                                                                   |

### Components (file roles, pattern 08)

File — role — what it does:

- `src/lib/utils/page-reread-store.ts` (new) — util — module-level store: holds as a set of owners (`setRereadHold(owner, isHeld)`, idempotent); background marks (below); `subscribe` + immutable snapshots for `useSyncExternalStore`
- `src/hooks/use-background-failure.ts` (new) — hook — `useBackgroundFailure(queryKey, result: { dataUpdatedAt; errorUpdateCount }): boolean` — mark by `hashKey(queryKey)` via `useSyncExternalStore` (server snapshot: the empty marks map)
- `src/hooks/use-reread-hold.ts` (new) — hook — `useRereadHold(isActive: boolean): void` — its own owner is held while `isActive` and mounted
- `src/hooks/use-refresh-transition.ts` (new) — hook — `useRefreshTransition()` — the `useTransition()` tuple, its `isPending` reported through `useRereadHold`
- `components/layout/page-reread-listener/index.tsx` (new) — component — calls `usePageReread()`, returns `null`
- `components/layout/page-reread-listener/use-page-reread.ts` (new) — hook — triggers, state machine (below), `useIsMutating()`, the store snapshot, marks, `remarkSentinel()` after its refresh
- `components/ui/dialog-overlay/index.tsx` — component — adds `useRereadHold(true)`: Radix `Presence` mounts it only while a modal is open; all four modals render it
- `providers/leave-guard-provider/use-leave-guard-state.ts` — hook — its owner is held while armed or while `pendingLeave` steps back (`setRereadHold`, so repeated `arm` / `disarm` cannot leak; no clash with the file's `useState` `setHeld`); `LeaveGuard` type unchanged
- `hooks/use-paged-list.ts` — hook — `view()`: a failed refetch (not next page, not ended) with `useBackgroundFailure` true → the view its data gives: `items.length > 0 ? 'rows' : 'none'` (`loadMore`, `totalCount` follow `currentView` as today)
- `features/goals/hooks/use-goal-list-empty-when.ts` — hook — `!isError` → `(!isError || useBackgroundFailure(queryKey, result))`, the key from the same `goalListQueryOptions(keyFilters, …)`; without it `GoalList` returns `null` on `'none'` and the gate hides too: a blank list
- `features/contributions/hooks/use-goal-contributions.ts` — hook — per query (`total`, `latest`) keeps the last outcome **shown**, in state adjusted during render (no ref read in render, pattern 01): every defined `data` replaces it except a `failed` one with `useBackgroundFailure` true, which shows the kept one. A kept `total` with `count === 0` is `'empty'`; a kept `failed` is `'error'` (AC-5)
- `features/goals/hooks/use-edit-goal-page.ts`, `features/projects/hooks/use-edit-project-page.ts` (new) — hook — the Edit page's one hook (pattern 08: one hook call per component): `useStaleEdit` + `useRemountFocus`
- `edit-goal.tsx`, `edit-project.tsx` — component — call the page hook; the card `div` that wraps the keyed form takes its `ref` and focus handlers: `card form-card` (Edit Goal), `card p-6 sm:p-8` (Edit Project); no class change
- `src/hooks/use-remount-focus.ts` (new) — hook — `useRemountFocus(version)` → `{ ref, onFocus, onBlur }`: tracking and restore (table "Focus after remount")
- page-own re-reads (list below) — hook — the transition around `router.refresh()` comes from `useRefreshTransition`

Other observers of these keys, not changed:
`features/projects/hooks/use-project-list-create-visibility.ts` — it reads `error` only with no
data or for a session end; otherwise it decides from `data` / `isPlaceholderData`, so kept rows
or a kept Empty give the header the same answer as without the failure; the range total — A3.

Page-own re-reads: `useTransition` → `useRefreshTransition` in `hooks/use-retry-load.ts`,
`hooks/use-stale-edit.ts`, `features/goals/hooks/use-progress-reread.ts`, `use-goal-state.ts`,
`features/projects/hooks/use-project-state.ts`,
`features/contributions/hooks/use-restore-contribution-state.ts`. React's global
`startTransition` (no pending state) → the start function of `useRefreshTransition` in
`features/goals/hooks/use-update-progress-form.ts` (both `router.refresh()` calls) and
`features/contributions/hooks/use-contribution-form.ts` (the goal-refusal refresh). Nothing else
in these hooks changes.

Why a module store, not a Provider: `UnsavedChangesDialog` renders in `LeaveGuardProvider`
(`[locale]/layout.tsx`), above `(protected)` and `QueryProvider`; a Provider hook throws when
missing (pattern 05). Precedent: `components/ui/toaster/use-toast-pause.ts`. Mutations
are read with `useIsMutating()` in the listener hook (under `QueryProvider`). `src/hooks` imports
no feature; `components/layout` imports only `src/hooks`, `lib/utils`, TanStack and Next.

### Re-read state machine (`use-page-reread.ts`)

| State   | On a trigger                                                                                                       | On holds ending / refresh ending                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| idle    | mark (below); `invalidateQueries(undefined, { cancelRefetch: false })`; → `due`, then `running` at once if no hold | —                                                                   |
| due     | ignored (joins)                                                                                                    | no hold left → `startTransition(() => router.refresh())`; → running |
| running | ignored (joins)                                                                                                    | transition ends → `remarkSentinel()`; → idle                        |

- `cancelRefetch: false`: a running Load More or a mutation's own refetch is neither cancelled nor
  restarted, so its failure is never taken for a background one.
- Triggers: `document` `visibilitychange` (only when `visibilityState === 'visible'`); `window`
  `focus` (no capture, so element focus does not count), `online`, `pageshow` (only `persisted`).
- A held refresh that outlives a navigation (Save → `router.replace`) runs on the page reached;
  it re-reads that page once.
- **Background mark** (store, keyed by `hashKey(queryKey)`; entries immutable, the map replaced
  on every change):

| Event (listener, effects with cleanup)                           | Mark                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| trigger, per active query not fetching that shows good data      | pending (replaces any), with `state.dataUpdatedAt`, `state.errorUpdateCount`         |
| trigger, a query showing its error block, or `pending`           | none: a failure stays the error block (AC-5)                                         |
| `QueryCache` `updated`, action `success` / `error`, mark pending | settled: frozen to the state after that settle (`dataUpdatedAt`, `errorUpdateCount`) |
| same event, mark settled (the query's next fetch settled)        | dropped                                                                              |
| `QueryCache` `removed`                                           | dropped                                                                              |
| `MutationCache` `added` (the tab starts a mutation)              | pending marks dropped; settled marks kept (AC-5)                                     |

- While a mutation is pending (`queryClient.isMutating() > 0`, read in the trigger handler) the
  invalidation marks nothing: the mutation's `onSuccess` invalidation runs before its `success`
  event (`query-core` `mutation.js`), so its refetch could be taken for the first settle.
- **Reading it** (`useBackgroundFailure`, pure from the snapshot and the observer result, no
  mutable read in render — pattern 01): settled → true when the result's `dataUpdatedAt` and
  `errorUpdateCount` equal the frozen ones; pending → true when either differs from the marked
  ones; no mark → false. The caller adds the
  failure test: `isError` (`usePagedList`), `data.kind === 'failed'` (Contributions). Any later
  settle (mount refetch, Try again, filter return, the mutation's own refetch) changes the
  values, so its failure is not background.
- **Good data** (AC-5): `status === 'success'`, or `error` with a settled mark matching its state
  (kept data shown, so a second background failure keeps it too). A failed Contributions
  read is `success` data (`{ kind: 'failed' }`), so its reader keeps a shown `failed` too.

### Focus after remount (AC-3)

| Focus before the refresh                                   | After the remount                              |
| ---------------------------------------------------------- | ---------------------------------------------- |
| Name, Description (`register` name)                        | the same field (`setFocus(name)` or by `name`) |
| a Priority radio                                           | the checked radio of the group (its Tab stop)  |
| the Deadline `DatePicker` trigger (Edit Goal)              | the Deadline trigger                           |
| Cancel or Save                                             | the same button                                |
| outside the form (back link, sidebar, header)              | record cleared → untouched                     |
| moved to `body` by the user (click on the page background) | record cleared → untouched                     |
| `isStale` is true (409 path)                               | Name, as today                                 |

Tracking (no dependence on React commit order), on the card `div` that wraps the keyed form
(outside `key={version}`): `onFocus` records the focused control (field name, or Cancel / Save);
`onBlur` with `relatedTarget` inside the wrapper keeps it, outside clears it. With
`relatedTarget` null the decision waits a microtask (precedent `hooks/use-load-more-focus.ts`,
Chrome's `focusout` on a node still connected while it leaves): target no longer connected
(remount) → kept; `document.hasFocus()` false (tab or window switch) → kept; otherwise (the user
moved focus to `body`) → cleared. Restore runs only when a record exists, after a mount whose
`version` is newer than the last mounted one (never the first mount or an Activity re-show), and
only when `document.activeElement` is then `body` or inside the wrapper. Each table row has its
own test (the `body` row: `focusout` on a connected node, `document.hasFocus` true).

### Form

No new form or field; no Zod change. The Edit forms keep `key={version}`, their `hasChanges`
guard and their mutation `version` (ADR-012).

### UI states

| State                               | Shows                                                 |
| ----------------------------------- | ----------------------------------------------------- |
| re-read running                     | nothing new; no spinner, no dimming beyond today's    |
| background failure over rows        | rows, Load More, total (AC-4); no block, no toast     |
| background failure over Empty       | Empty (AC-4); the Goal List's server Empty block too  |
| background failure over error block | the error block (AC-5)                                |
| background failure, nothing shown   | today's state (loading / error block)                 |
| failed after own mutation           | today's error block (AC-5)                            |
| held                                | the page as it is; queries already refreshed in place |

Tests the plan must carry for AC-4 / AC-5 (test `QueryClient`, `renderHook`):

- `usePagedList`: marked failure over rows → `'rows'`; over an empty first page → `'none'`.
- `useGoalListEmptyWhen`: marked failure over an empty first page → true; the existing "is false
  when the key holds an error after a failed refetch (AC-8)" stays as it is (no mark).
- `useGoalContributions`: marked failure over `count 0` → `'empty'`; over populated → populated.
- Both readers, the AC-5 sequence: own mutation → refetch fails → error block; trigger → refetch
  fails again → still the error block, never the pre-mutation data.
- `usePagedList`, `useGoalListEmptyWhen`: two background failures in a row → rows / Empty stay.

### Design

No mockup panel, no correction, no token or class added; the app shell is untouched.

### Strings

None (no visible element, no announcement — D-05-23).

### BFF and data

| Item           | Value                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| Route handlers | none added or changed; the re-read uses the existing `GET` routes of each query and the page's server reads |
| Api client     | no change; no `dependency_spec`                                                                             |
| Errors         | `session_*` on a refetch → D-03-41 (unchanged); any other failure → AC-4 / AC-5                             |
| Session        | none changed                                                                                                |

### Accessibility

- AC-3 keeps keyboard focus on a remount (NFR-005); nothing is announced.
- Modal focus traps are unchanged: a held refresh never runs under an open dialog (AC-2).
- No new focusable element; 320 px unaffected.

## Open points

- **Limit of D-05-19 (for the owner at HUMAN_ACCEPTANCE):** the hold stops a refresh from
  starting; it cannot abort one already running. Typing into a clean Edit form during that round
  trip is lost when the refresh brings a newer `version` (remount). Keeping the old key while
  dirty is not a fix: the form would then save its old values with the new `version` and
  overwrite silently (NFR-003). US-05-20-ops observes the window.
- **F4 — owner choice at HUMAN_SPEC_APPROVAL:** D-05-23 says "the same field, by field name".
  (a) As specified: Cancel / Save return to themselves, a Priority radio to the checked one, the
  Deadline trigger to itself. (b) Only the `register`-named fields (Name, Description) are
  restored; buttons, radios and the trigger are left untouched.
- **F5 — owner choice at HUMAN_SPEC_APPROVAL:** (a) As specified (A3): triggers while a re-read is
  due or running join it, so under a long hold later returns do not invalidate again (a list
  such as Progress History can stay as old as the first return). (b) Every trigger invalidates
  the queries (D-05-19 "TanStack queries are not held"); only the refresh is merged.
- Accepted (F6): a query already fetching at the trigger (a Load More in flight) is neither
  marked nor refetched (`cancelRefetch: false`); it misses that re-read and the next trigger
  covers it.
- `fakeLeaveGuard` (`src/test/fake-leave-guard.tsx`) needs no change: the `LeaveGuard` type stays.
- Module-level store: tests unmount (Testing Library cleanup) or reset it, or a held owner leaks.
- **Deferred manual checks** (plan marks them `deferred`, `tests.md` → Deferred manual checks, for
  US-05-20-ops): (1) a change in tab B shows in tab A on return (Goal Details, a list, Edit Goal
  clean); (2) a dirty Edit form and an open dialog in tab A keep their input on return, the page
  refreshes after Cancel/close; (3) a bfcache restore (`pageshow` persisted) re-reads; (4) focus
  stays in the Edit field after the remount; (5) offline → online re-reads; Chrome, Firefox,
  Safari.

## Feedback addressed

- **Finding:** Change
- **F8:** One Empty rule: AC-4 names rows and Empty; `usePagedList` returns the view its data gives (`'rows'` / `'none'`); Contributions' kept `count 0` stays `'empty'`; `use-goal-list-empty-when.ts` reads the mark (Components); `use-project-list-create-visibility.ts` excluded with its reason; UI-states rows and tests added.
- **F9:** Only queries showing good data are marked (mark table, Good data; kept data stays good, so two failures in a row keep it); Contributions keeps a shown `failed`; AC-5 states it; both readers tested.
- **F10:** Setter renamed `setRereadHold`.
- **F4, F5:** unchanged (Open points).
