---
artifact_type: implementation_plan
story: US-02-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-08-web/spec-review.md, version: 3 }
---

# US-02-08-web — Plan

## Approach

`useEditProjectForm` calls the existing `useUnsavedChangesGuard` with a raw three-field `hasChanges`, awaits `leave()` before every exit the form makes itself (`updated`, `archived`, Cancel), and on `stale_write` takes only the sentinel down before `onStale()`. The shared guard gets three small changes (D-02-25): an application exit (`disarm()`/`leave()`) drops the held exit and closes the dialog; `leave()` and a new `dropSentinel()` share one pending history step; Discard skips its exit when another exit lands while it waits. The Back and `beforeunload` listeners are split so `dropSentinel()` detaches only Back. Everything else is reuse: no component, string, route, BFF or api change. This keeps tab close and in-app exits guarded through the re-read (spec F9) with the least new surface.

## Changes

Order: guard internals, test helper, edit hook, component. Paths under `apps/web/src/`.

| # | File | What and why | AC |
|---|---|---|---|
| 1 | `lib/utils/leave-listeners.ts` (modify) | Replace `attachLeaveListeners({onBack})` by `attachUnloadConfirm(): () => void` (`beforeunload` prevented) and `attachBackListener(onBack: () => void): () => void` (`popstate`). Only `use-leave-guard-state.ts` imports it. Lets `dropSentinel` keep `beforeunload`. | 2, 5 |
| 2 | `lib/utils/leave-listeners.spec.ts` (modify) | Existing two cases split per function. | 2, 5 |
| 3 | `providers/leave-guard-context.ts` (modify) | `LeaveGuard` gains `dropSentinel: () => Promise<void>`. | 5 |
| 4 | `hooks/use-leave-guard-state.ts` (modify) | See "Guard state" below. | 1, 2, 4, 5 |
| 5 | `hooks/use-leave-guard-state.spec.tsx` (modify) | Cases in the matrix. | 4, 5 |
| 6 | `test/fake-leave-guard.tsx` (modify) | `fakeLeaveGuard` adds `dropSentinel: vi.fn(() => Promise.resolve())`. | 5 |
| 7 | `features/projects/hooks/use-edit-project-form.ts` (modify) | See "Edit hook" below. | 1, 3, 4, 5 |
| 8 | `features/projects/hooks/use-edit-project-form.spec.tsx` (modify) | Cases in the matrix (spy guard via `fakeLeaveGuard()` + `guardWrapper`; existing real-provider cases stay). | 1, 3, 4, 5 |
| 9 | `features/projects/components/edit-project-form.tsx` (modify) | Takes `handleCancel` from the hook; Cancel `ButtonLink` keeps `href={returnHref}` and gets `onClick={(event) => !isModifiedClick(event) && handleCancel(event)}` (as Create; `@/lib/utils/is-modified-click`). | 3 |
| 10 | `features/projects/components/edit-project-form.spec.tsx`, `edit-project.spec.tsx` (modify) | Component cases in the matrix, real `LeaveGuardProvider`. Existing Cancel specs assert only `href` and stay valid. | 1-5 |

**Guard state (row 4).**

- Mirror `held` in a ref (`heldRef`), written together with `setHeld`: `guard` is built once and cannot read `held` state.
- `disarm()`: when `heldRef` is set, clear it, `setHeld(null)`, `isFocusKept.current = true` (D-02-25: no focus pull). It still detaches both listener removers and bumps `version`.
- Extract `popSentinel(): Promise<void>` from `leave()`: returns `pendingLeave.current` when one is pending (no second `history.back()`); resolves at once when not on the sentinel; else the existing back, `popstate`, macrotask, 500 ms fallback. `leave()` = `disarm()` + `popSentinel()`.
- `dropSentinel(): Promise<void>`: when held, act as Stay (`focusOrigin = held.origin`, `isFocusKept = false`, clear held, no `pushSentinel`); detach only the Back remover; keep `isArmed`, `version` and the unload remover; return `popSentinel()`.
- `activate()` attaches each missing remover (`unload ??=`, `back ??=`), then pushes the sentinel if not on it. `arm` still waits for a pending pop.
- `handleDiscard`: `const leaving = leave(); const v = version.current; await leaving; if (version.current !== v) return;` then `held.action()`. Another `disarm`/`leave`/`arm` meanwhile drops the exit (one history step: the pending pop is shared).
- `guard` gains `dropSentinel`.

**Edit hook (row 7).**

- `useWatch` on `['name','priority','description']`; `descriptionLength` reads the third. `hasChanges` = any raw value differs from `project.name`, `project.priority`, `project.description ?? ''`; no trim.
- `useUnsavedChangesGuard(hasChanges, () => {})`. The input stays `hasChanges` through the re-read, so no clean-effect `leave()` fires.
- `useLeaveGuard()` gives `leave`, `dropSentinel`, `arm`.
- `leaveFor(href): Promise<void>`: set `hasLeft`, `await leave()`, `router.replace(href)`. `handleValid` awaits it for `updated` and `archived` (toast first, as today).
- `handleCancel(event: { preventDefault(): void }): Promise<void>`: `preventDefault`, `await leave()`, `router.replace(returnHref)`; no `hasLeft`. Returned by the hook.
- `stale`: set ref `isSentinelDown`, `await dropSentinel()`, `if (!isVisible.current) return`, `onStale()`.
- Same-version re-arm: `useLayoutEffect` on `[isStale, hasChanges]`: when `!isStale && isSentinelDown.current && hasChanges`, clear the ref and `arm(() => {})` (idempotent: re-attaches Back, pushes one sentinel). A remount (new `version` key) is a new instance with a fresh ref; its clean effect's `leave()` finds no sentinel and drops a dialog opened in the window.
- No `useMemo`/`useCallback` (web-patterns §1, ADR-003).

## Impact

- **Create Project** (shared guard) only gains "a success with an open dialog closes it". Its specs and those of every guarded exit (`use-guarded-navigate`, `GuardedLink`, sidebar, brand link, locale toggle, Log out, session-ended redirects) must stay green; any `LeaveGuard` literal outside `fakeLeaveGuard` needs `dropSentinel` (typecheck finds it).
- Edit Cancel on a clean form moves from link navigation to `replace` (AC-3).
- Unchanged: Activity hide/reset, `isVisible` drop of late outcomes, `isLocked`, outcome mapping, toasts, banner, remount by `project.version`.
- **`leave()` 500 ms fallback** (spec Open points): `popstate` follows `history.back()` within one task in a visible tab; the fallback matters only in a throttled or frozen background tab where nobody acts. No change.
- **Refresh vs Back** (spec Open points): `node_modules/next/dist/client/components/app-router-instance.js:151-154` runs a navigate or restore (popstate) action at once and marks the pending refresh `discarded`. Back in the re-read window leaves Edit, the Activity hide drops the late outcome; that is the owner-accepted F9 gap.
- For `HUMAN_ACCEPTANCE`, not this plan: F10 (Discard per exit kind), F13 (record the F9 answer as D-02-26), F14 (Cancel replace vs push, promotion to web-patterns §8).

## Migration

None: no Prisma, `bff` schema, api or generated-client change.

## Decisions

- **Split listeners** (two functions, two refs) over one remover with a flag: the smallest way for `dropSentinel` to keep `beforeunload`.
- **`dropSentinel()` as its own guard operation** over a flag on `disarm()`: "armed, sentinel off, Back detached" is a state `disarm()` must not create.
- **`heldRef` mirror** over reading `held`: the guard object is built once.
- **Discard race by the `version` counter**: `arm`/`disarm` already bump it; no new flag.
- **Re-arm in the edit hook via `arm`**, not in `useUnsavedChangesGuard`: its effect cannot re-run on `isStale` (input stays `true`), and only Edit has the window.
- **Cancel by `replace`** (story AC-3); Create keeps `push`.
- Next.js: `useRouter().replace/refresh` and the Native History API note in `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md`; no new API, flag, library or ADR.

## AC → test matrix

| AC | Level | Test file | Cases |
|---|---|---|---|
| 2, 5 | unit | `lib/utils/leave-listeners.spec.ts` | unload confirm prevented only while attached; back listener calls `onBack` only while attached; the two are independent |
| 4, 5 | unit (hook) | `hooks/use-leave-guard-state.spec.tsx` | `disarm()` with held closes dialog and Discard cannot run it; same for `leave()`; no focus restore after that close; Stay still restores; second `leave()` while pending → one `back()`, both resolve; `leave()` during Discard's pending `leave()` → held action never runs; `dropSentinel`: dialog closes with focus restored, one `back()`, `isArmed()` true, `beforeunload` prevented, later `popstate` opens no dialog, `request()` still holds; not on sentinel → no `back()`; `arm` after it pushes once and re-attaches Back; `arm` while its pop is pending waits; Create-style request/Stay/Discard unchanged |
| 1, 3-5 | unit (hook) | `features/projects/hooks/use-edit-project-form.spec.tsx` | arms only when a raw value differs (name, priority, description each; added space; changed back → clean); `updated` and `archived` call `leave()` before `router.replace`, replace once, unchanged form makes no history call; `handleCancel` → `preventDefault`, `leave()`, `replace(returnHref)`; `stale` → `dropSentinel` then `onStale` (order); `leave()`/`disarm()` not called while `isStale`; hidden during the await → no `onStale`; `isStale` true→false with edits and dropped sentinel → `arm` once; without edits → no `arm`; remount with new `project` → clean |
| 1-5 | component | `features/projects/components/edit-project-form.spec.tsx` | changed form + back link → dialog, URL and values kept; Stay keeps values and errors; Escape and outside click = Stay; Discard from a link → one `back()` then the held navigation; `beforeunload` prevented only while changed; Cancel plain click from changed form → no dialog, one `back()`, `replace(returnHref)`, no `pushState`; Cancel from clean or changed-back form → no `back()`; Ctrl/Cmd/middle click → no handler; Discard after browser Back → no extra `back()`; Save `updated` from changed form → no dialog, one `back()`, `replace(returnHref)`; `project_archived` → warning toast, one `back()`, `replace` to Details |
| 4, 5 | component | `features/projects/components/edit-project.spec.tsx` | dialog open + `updated` / `project_archived` → dialog closes, no held exit, focus unchanged; dialog open + `stale_write` → dialog closes, `back()` before `router.refresh()`, remounted form clean, no `pushState`; changed form, `stale` answer, sidebar click before refresh ends → dialog, `beforeunload` prevented; `popstate` in the window → no dialog, no extra `back()`; same-version re-read → toast, edits kept, `pushState` once more; dialog open + `field_errors` → dialog stays, error under its field; Discard under way + `updated` lands → held exit not run, one `back()` |
| 2, 3, 5 | manual, real browser | `tests.md` rows (recorded `not met`; made at `HUMAN_ACCEPTANCE`) | AC-2: close tab, reload, typed URL, external link → browser confirmation on a changed form, none on a clean one. AC-3: Cancel and Save from list and Details origins → one Back reaches the page before Edit; changed-back form → one Back leaves Edit; Discard per exit kind. AC-5: after a `stale_write` reload one Back leaves Edit; a sidebar click during a slowed re-read opens the dialog. Evidence: result per step |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test` for `@archipelago/web`; `pnpm format:check`.
- Shared-guard regression: web tests matching `use-leave-guard`, `use-guarded-navigate`, `create-project`, `guarded-link`, `sidebar-nav`, `brand-link`, `project-page-header`.
- Grep: no `attachLeaveListeners` left; `window.history` used only in `history-sentinel.ts` and `use-leave-guard-state.ts` (web-patterns §13).
