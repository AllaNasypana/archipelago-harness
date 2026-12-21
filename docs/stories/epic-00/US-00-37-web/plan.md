---
artifact_type: implementation_plan
story: US-00-37-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-21T23:16:32Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-37-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
---

# US-00-37-web — Plan

## Approach

The defect is one hook, `usePageReread` (spec → Cause). Two changes in it, no new file in the app:
(1) `refreshIfFree` returns while `getOnline()` is false (read at call time), so the phase stays
`due` and the refresh runs once the connection is back (D-06-40); (2) the trigger listeners are
added once per mount and call the latest handlers through a ref, as `latestStartPoll` does in
`use-revision-poll.ts`, so the `online` event is no longer skipped when a store re-renders the hook
between listeners (AC-6). The hook subscribes to `subscribeOnline` only to be re-rendered by the
`online` event: its dependency-free "last hold ended" effect then runs the held refresh. Hook cases
U1–U4 (+U5 for AC-6 at hook level) are red today; the Playwright checks B1–B3 prove the real
browser, in three projects, against `pnpm dev`. Restore and Log out hooks are not touched.

## Changes

| # | File (create / modify) | What and why | AC |
| - | ---------------------- | ------------ | -- |
| 1 | `apps/web/src/components/layout/page-reread-listener/use-page-reread.ts` (modify, hook) | (a) `refreshIfFree`: add `!getOnline()` to the early return next to the hold checks (`getOnline` from `./network-online`, read at call time, never a render value). (b) Call `useSyncExternalStore(subscribeOnline, getOnline, getServerOnline)` without using the result, with a one-line comment: it re-renders the hook on `online`/`offline` so the "last hold ended" effect runs the held refresh. (c) Trigger effect: `const latestTrigger = useRef(...)` holding `{ onTrigger, onVisibility, onPageShow }` (or one `handlers` object) refreshed in a dependency-free effect declared before the listener effect; the listener effect gets `[]` deps and registers thin wrappers that call `latest.current.*`, same four events as today. No signature change: `usePageReread(): void`. | AC-1–AC-4, AC-6 |
| 2 | `apps/web/e2e/sign-up.ts` (modify, browser-check helper) | Export the typed full name as `export const SIGN_UP_FULL_NAME = 'Browser Check'` and use it in the `fill` call; checks find the profile trigger by it (`profile-menu/index.tsx` renders it as the trigger's text). | AC-2 |
| 3 | `apps/web/e2e/archived-contribution.ts` (create, browser-check helper) | `archivedContribution(page: Page, target: ArchivedTarget): Promise<{ goalName: string; projectName: string }>`: `page.evaluate` same-origin `fetch` steps 1–5 of spec → BFF and data (project, goal, `GET /api/weeks/today`, contribution with `crypto.randomUUID()` `requestId`, archive of the target); throws on any other status than the spec lists; names unique per run (`crypto.randomUUID()`). Returns the names (Restore label parameters). `ArchivedTarget = 'goal' or 'project'` is a local type of the file. Needs a signed-in page. | AC-1, AC-3 |
| 4 | `apps/web/e2e/offline-actions.browser-spec.ts` (create, browser check) | B1 (`goal`, `project`), B2, B3 as spec → Tests. A local `recordRequests(page)` helper inside the file (not shared: one spec uses it) records main-frame navigation requests, non-`GET` requests outside `/__nextjs_`, and soft refreshes (`GET`, `rsc` header, page path, not navigation); `clear()` at `setOffline(false)`. Trigger = `context.setOffline(true)` then `page.evaluate(() => window.dispatchEvent(new Event('focus')))`. Labels from `en.json` (`errors.unexpected`, `contributions.list.restriction.restoreGoalLabel`/`restoreProjectLabel`, `appShell.logOut`) with ICU params replaced by the names; roles and accessible names only. | AC-1–AC-4, AC-6 |
| 5 | `apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx` (modify) | New describe "usePageReread offline (AC-4, AC-6, D-06-40)" with U1–U5 (Tests matrix). Existing cases untouched. | AC-4, AC-6 |

Nothing else changes: no BFF route, `next.config`, `playwright.config.ts`, message file, runbook, or
the two action hooks. Order: 1 → 2 → 3 → 4 (5 and 4 are written first by TEST_FIRST).

## Impact

- **With a connection:** every path as today, except the `online` trigger now fires after a real
  reconnect (it was skipped, spec → Cause). Existing cases E1 (`use-page-reread.spec.tsx`) dispatch
  from a script and stay green; they need no change, only a re-run. `index.spec.tsx` of the listener
  mounts the hook: re-run.
- **Existing tests needing setup change:** none expected. The `offline.ts` helpers (`goOffline`,
  `goOnline`, `resetOnline`) are reused as they are.
- **Requests:** offline, `startReread` still invalidates queries; TanStack pauses their fetch
  (default `networkMode`), so no request grows. After the reconnect: one soft refresh, plus the
  paused queries' refetch (all `GET`). Nothing grows with user data.
- **Race / second trigger:** the phase machine is untouched: `due` while offline, `running` once; a
  second trigger returns at `startReread` (phase not `idle`), so one refresh per reconnect (U3).
  Unmount removes the four listeners once; a state read inside a stale closure is avoided by the
  ref, never by re-adding.
- **Regress watch:** the listener effect's `[]` deps must not capture `startReread` directly (it
  closes over `phase`, `queryClient`, `router`): only the ref's `.current`. The ref-updating effect
  runs before the listener effect and after every render, so the latest closure is used.
- F8 (spec review): a Link prefetch also carries `RSC`; the soft-refresh record also requires no
  `next-router-prefetch` header, so the count does not depend on dev (prefetch off). F7: U3/U4
  prove the `online` re-render path through their own event (below), not through an earlier
  re-render.
- Commit trailers (spec → Open points): `Story: US-00-36-web`, `Story: US-05-16-web`,
  `Story: US-05-15-web`, `Defect: escaped`; for the orchestrator.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 06 | Suspense | No loading state, no `Suspense`, no `use()`; the refresh stays `startTransition(() => router.refresh())` in the listener's own `useTransition` (the listener's refresh is no hold): #1 |
| 08 | File roles | #1 stays a `use-*.ts` hook in its folder, `getOnline` and friends reused from `network-online.ts`; no new type or util file; e2e helpers sit beside `sign-up.ts` as it does: #2, #3, #4 |
| 11 | BFF session | Browser checks reach the BFF only same-origin from the page after `signUp` (cookie + `Origin` for `withSameOrigin`); no token, no Server Action, no api call from the check: #3 |
| 12 | Tests | One case per level: rule at hook level (U1–U5), the real browser only for what jsdom cannot show (B1–B3); `signUp(page)` per test, no `storageState`/seed/table write; locate by role and name from `en.json`; `src/test/offline.ts` reused: #4, #5 |
| 13 | Browser navigation | The offline hold and "listeners added once per mount" extend the `PageRereadListener` bullet (promotion at HUMAN_ACCEPTANCE, not now); hooks stay offline-safe (`navigator.onLine` read at call time): #1 |
| AGENTS §5.2 | Simplicity | One ref + one extra store subscription, no option, no new module; the hooks that already fail in place stay untouched: #1 |

Pattern search: `grep` for a second use of the hold logic found only `getRereadSnapshot().isHeld` /
`isMutating` in `refreshIfFree` (one home). The `latestStartPoll` ref idiom exists in
`use-revision-poll.ts`; it is repeated in shape, not extracted (two uses, two different handler
sets, no shared abstraction needed).

## Migration

None.

## Decisions

- **Ref of latest handlers, listeners added once** (not `useCallback` + deps, not a deferred
  `setTimeout(0)` removal): the spec's trace shows the removal during dispatch is the cause; a ref
  mirrors `latestStartPoll` and keeps one registration. A `setTimeout` fix would still churn
  listeners each render.
- **Hold by `getOnline()` inside `refreshIfFree`**, not in `startReread`: marks and invalidation
  keep running offline (AC-4); only the refresh waits, as under a D-05-19 hold.
- **No Next.js API is introduced.** `router.refresh()` (`useRouter`) is unchanged, doc
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`;
  `experimental.useOffline` is rejected (spec → Out of scope). No library, no ADR needed.
- **Hook-level AC-6 case (U5)** added as the spec's Open points allow: a `window` `online` listener
  registered before `mount()` that re-renders the hook inside the dispatch.
- **Browser checks run against `pnpm dev` only** (spec C2; ADR-021).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-4 | hook | `apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx` | U1 (each of `focus`, `visibilitychange` to visible, `pageshow` persisted): `goOffline()` only, no event; query invalidated, `router.refresh` not called. U2: re-read due and held (D-05-19 hold), `goOffline()`, hold released: no refresh. U3: after U1, `goOnline()` + `online` event: `refresh` exactly once in total. U4: after U1, online again while a hold is set: none until released, then one. Red today (U1, U2, U3 refresh offline) |
| AC-6 | hook | same file | U5: a `window` `online` listener registered before `mount()` re-renders the hook (state update inside the dispatch); phase idle, no other trigger; `online` dispatched: one invalidation and exactly one `refresh`. Red today: listener re-added mid-dispatch, never called. One level for the rule; B3 is the second level only for the real reconnect in real browsers |
| AC-1 | browser ×3 | `apps/web/e2e/offline-actions.browser-spec.ts` | B1 `goal` and `project`: offline + `focus`, 1 s, no main-frame navigation request; Restore click: toast visible, button enabled, no navigation; reconnect, 6 s: no navigation, no non-`GET`, one soft refresh; `goto` shows Restore again. Red today: navigation in all three projects |
| AC-2 | browser ×3 | same file | B2: offline + `focus`, 1 s, no navigation; profile trigger by `SIGN_UP_FULL_NAME`, choose Log out: toast, no navigation; Log out again sends a second `POST /api/auth/sign-out`; reconnect as B1; `goto('/en/dashboard')` stays signed in. Red today |
| AC-3 | browser ×3 | same file | B1/B2 reconnect part: 6 s after `setOffline(false)` and `clear()`: no non-`GET` (excluding `/__nextjs_*`), no navigation; Goal still archived, session alive (the `goto` assertions) |
| AC-4 | browser ×3 | same file | B1/B2: exactly one soft refresh after reconnect (browser observable of the hold; hook proof is U1–U4) |
| AC-6 | browser ×3 | same file | B3: `signUp`, `/en/dashboard`, 2 s, `setOffline(true)`, 1 s, `setOffline(false)`, `clear()`, 6 s: exactly one soft refresh, no navigation. Red today: no `RSC` request |
| AC-5 | hook, component, route handler | existing, no change: `use-page-reread.spec.tsx` (online triggers, holds, marks, leave guard, poll), `use-restore-contribution-state.spec.tsx`, `use-log-out.spec.tsx`, `shell-profile-menu/index.spec.tsx`, `app/api/auth/sign-out/route.int-spec.ts` | pass unchanged (E1–E3) |
| AC-1, AC-2 (hook fails in place) | hook | existing `use-restore-contribution-state.spec.tsx`, `use-log-out.spec.tsx` | E4 pass unchanged: the hooks fail in place without the listener; the page load is B1/B2's red |
| AC-1–AC-3, AC-6 | manual, deferred | M1 in `tests.md` → Deferred manual checks | OF-2 again in Chrome and Firefox under `pnpm dev` and `next start`: DevTools Offline, click into the page, Restore Goal, Log out, Online; Network panel per action. Expected: toast and no document request each; after Online no `POST`, one `?_rsc=` `GET`; Goal archived, session alive. Run by US-06-27-ops; OF-4 expected text changes there |

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web` and `pnpm format:check` on the
  changed files; `node scripts/pattern-check.mjs --gate`.
- Browser checks (local, needs `pnpm db:up` + `pnpm dev` + `playwright install`):
  `pnpm --filter @archipelago/web test:browser -- offline-actions` in three projects, red on today's
  code (TEST_FIRST) and green after #1; `no-horizontal-scroll` still passes after the #2 edit.
- Read lint warnings for `use-page-reread.ts`, `offline-actions.browser-spec.ts`,
  `archived-contribution.ts` (no unused `useSyncExternalStore` result warning: do not bind it, or
  `void` it if the rule asks).
