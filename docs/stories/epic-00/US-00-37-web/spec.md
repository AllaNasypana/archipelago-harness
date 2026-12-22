---
artifact_type: specification
story: US-00-37-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-21T23:12:07Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
feedback:
  - { at: 2026-12-21T22:49:40Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-21T23:00:44Z, from: HUMAN_SPEC_APPROVAL, comment: 'fixз F4' }
risk: normal
---

# US-00-37-web — Fail Restore Goal and Log out in place when offline

## Summary

Offline, the page re-read of every `(protected)` page (`PageRereadListener`, D-05-18) runs
`router.refresh()` on a window `focus`. That refresh fails and Next.js replaces the page with a
full browser navigation, so the browser shows its "No internet" page. Restore Goal, Restore Project
and Log out themselves already fail in place. The story holds the listener's refresh while the
browser is offline (D-06-40), makes the `online` re-read of D-05-18 run again (it never runs
after a real reconnect today), and proves both with Playwright checks in three browsers.

## Cause (traced)

- **The two hooks fail in place.** Playwright, `pnpm dev` and `next start`, Chromium and
  Firefox: `setOffline(true)`, then a click with no window `focus`. Result: the failed `POST`, the
  `errors.unexpected` toast, no document request, the page kept. Restore Goal and Log out alike.
- **The page load comes from the listener.** The same run with a window `focus` after
  `setOffline` and before the click. Result: `GET <page>?_rsc=…` fails, the console reads
  `Failed to fetch RSC payload … Falling back to browser navigation`, then a main-frame document
  request for the page goes out. Chromium shows `chrome-error://chromewebdata/`, Firefox "Problem
  loading page". WebKit sends the same failed document request but keeps the page. In Chromium and
  Firefox the Restore button and the menu are gone before the click.
- **Why focus.** Toggling Offline in DevTools and clicking back into the page raises a window
  `focus` (OF-2 pass). `usePageReread` (`use-page-reread.ts`) re-reads on `focus`,
  `visibilitychange`, `online` and `pageshow`, and `startReread` → `refreshIfFree` calls
  `router.refresh()` when nothing holds it. Offline, Next.js turns a failed RSC fetch into a
  browser navigation: the catch of `fetchServerResponse` in
  `node_modules/next/dist/client/components/router-reducer/fetch-server-response.js`
  (`experimental.useOffline` is off).
- **Why Archive Project was `met` in OF-2.** Its dialog was open at the focus. `DialogOverlay`
  (`components/ui/dialog-overlay`) calls `useRereadHold(true)`, so the refresh was held. The row
  buttons and the menu have no hold.
- **Why US-00-36-web's tests passed.** They render the hooks without `PageRereadListener` and
  raise no window `focus`.
- **Why no refresh after a real reconnect.** The trigger effect of `usePageReread` has no
  dependency array, so it removes and re-adds its listeners after every render. On `online`,
  the `useSyncExternalStore(subscribeOnline, …)` of `useRevisionPoll` (`use-revision-poll.ts`),
  subscribed earlier, runs first and re-renders the hook. Between listeners of an event the
  browser dispatches, a microtask checkpoint lets React commit, and the effect cleanup removes
  `onTrigger` before the event reaches it: a listener removed during dispatch is skipped, one
  added during it is not called. Traced in Chromium, Firefox and WebKit with `setOffline(true)`,
  then `(false)` and a wrapped `addEventListener`: `call` of three listeners, then
  `remove onTrigger`, `add onTrigger`, no call, no `RSC` request. With the removal of
  `onTrigger` deferred by `setTimeout(0)` (nothing else changed), the same run calls it and sends
  one `GET /en/dashboard` with the `RSC` header. A script `dispatchEvent('online')` has no
  checkpoint between listeners, so it refreshes; the existing hook tests dispatch from a script
  with no re-render between listeners, so they do not reach this path.
- **`next start`** reproduced once (2026-12-21): `next start -p 3100` over HTTP with
  `APP_ORIGIN=http://localhost:3100`, on the existing `.next` build (dated after the last
  `apps/web/src` commit, 67e1b35), in Chromium and Firefox. Same result as dev. The reconnect trace
  above ran under `pnpm dev` only (M1 covers `next start`).

One cause for both actions, so no split (story Notes). It is also the cause of OF-4, the focus
re-read with no action, which this story therefore fixes (clarification → Out of scope, "unless
it is the cause").

## Acceptance criteria

- **AC-1** Given a signed-in user on the Contributions page with a row of an archived Goal (or
  Project) and the browser offline, whether or not a re-read trigger (D-05-18) fired, when they
  press Restore Goal (or Restore Project), then the restore request fails, the `errors.unexpected`
  toast shows, no document request of the main frame is sent and the page stays as it was, and the
  Restore button can be pressed again. _(D-06-26; US-00-36-web AC-4; FR-049; C2)_
- **AC-2** Given a signed-in user on any `(protected)` page and the browser offline, whether or
  not a re-read trigger fired, when they choose Log out in
  the header profile menu, then the sign-out request fails, the `errors.unexpected` toast shows,
  no document request of the main frame is sent, the session is kept, and Log out can be chosen
  again. _(D-06-26; US-00-36-web AC-4; FR-004; FR-049)_
- **AC-3** Given either failed attempt, when the connection returns, then over the next 6 s (more
  than one 5 s revision poll, D-05-24) the page sends no request other than `GET`, to any URL (BFF
  routes, Server Actions on the page URL), except Next.js dev endpoints (`/__nextjs_*`, Open
  points), and no document request of the main frame is sent. Afterwards the Goal is still archived
  and the session is still signed in. The `online` re-read (D-05-18: `GET`s and one soft refresh,
  AC-4, AC-6) runs. _(D-06-26; NFR-003 cont.; ADR-016 §6; C1)_
- **AC-4** Given the browser is offline, when any page re-read trigger fires (`focus`,
  `visibilitychange` to visible, `pageshow` persisted), then the queries are invalidated as
  today and the re-read's `router.refresh()` is held. It runs once when the browser is online
  again and no D-05-19 hold is left: after a real reconnect, exactly one soft refresh as in AC-6.
  A re-read already due and held by D-05-19 does not refresh while offline when its last hold
  ends. _(D-06-40 amending D-05-18 / D-05-19)_
- **AC-5** Given a connection, then the page re-read, Restore Goal, Restore Project and Log out
  behave as today (apart from AC-6): a restore re-reads the lists and the page, and Log out revokes
  the session, other tabs lose access and Login shows "You have been signed out". _(FR-004; BR-011;
  D-03-42; D-05-18; D-05-19; D-06-40)_
- **AC-6** Given a signed-in user on a `(protected)` page with no re-read due, when the browser
  goes offline and back online with no other trigger, then the `online` re-read runs: the
  queries are invalidated and exactly one soft refresh is sent (a `GET` of the page URL with the
  `RSC` header, not a document request) within 6 s. _(D-05-18 (1); story AC-3 "The re-read on
  `online` … stays"; C1; owner at HUMAN_SPEC_APPROVAL, "fix F4")_

Story AC → spec AC: AC-1 → AC-1, AC-4; AC-2 → AC-2, AC-4; AC-3 → AC-3, AC-6; AC-4 → AC-5.

## Out of scope

- Changes to `use-restore-contribution-state.ts`, `use-log-out.ts` or their requests: they
  already fail in place (Cause).
- A connection that drops while the listener's refresh is already running: not the OF-2 path, and
  no `navigator.onLine` check can see it beforehand.
- `navigator.onLine` `true` with no real connection (captive portal): the ACs say "no
  connection", and DevTools and Playwright both set `onLine` false.
- `experimental.useOffline` (`03-api-reference/05-config/01-next-config-js/useOffline.md`):
  experimental and project-wide, and it retries navigations and Server Actions once back online,
  against NFR-003 cont. / ADR-016 §6.
- Browser checks against `next start` and any `playwright.config.ts` change (C2).
- Offline text, a new UI state, mockups, strings, an NFR-006 row (D-06-26; R1, R6).
- Edits to `docs/runbooks/keyboard-verification.md` (OF-2, OF-4): owned by US-06-27-ops (M1).

Context quotes met: NFR-003 cont. (AC-3), FR-004 (AC-2, AC-5), FR-049 (AC-1, AC-2), BR-011 (AC-5,
unchanged), NFR-005 Menus (unchanged menu; Log out is reached by the existing menu), NFR-005 "How it
is verified" (three projects), NFR-006 (no page changes, R6), D-06-26 / D-06-39 / D-06-40, D-03-42,
D-05-18 / D-05-19 (AC-4, AC-5, AC-6), ADR-016 §4 (a repeated Restore is safe, unchanged) and §6,
ADR-021 Decisions 1 and 3, ADR-001 Decision 2 (`renderHook` cases), design Messages and Restricted
rows (existing toast and buttons), OF-2 / OF-4, epic-review F1 (`next start` reproduced),
US-00-36-web AC-4.

## Design — web

### Route

No route, layout or file convention changes. `PageRereadListener` stays in
`app/[locale]/(protected)/layout.tsx`. `router.refresh()` per
`01-app/03-api-reference/04-functions/use-router.md`.

### Components

- `components/layout/page-reread-listener/use-page-reread.ts` (hook): `refreshIfFree` does not
  call `router.refresh()` while offline, and the phase stays `due`, as under a D-05-19 hold.
  The trigger listeners (`focus`, `visibilitychange`, `online`, `pageshow`) are added on mount
  and removed on unmount only, never re-added after a render; each calls the latest
  `startReread`, as `latestStartPoll` does in `use-revision-poll.ts` (mechanism: PLANNING).
  Nothing else changes: the trigger list, `startReread` (marks, invalidation), poll, baseline,
  sentinel.
- `components/layout/page-reread-listener/network-online.ts` (util): reused as is (`getOnline`,
  `subscribeOnline`).
- `e2e/sign-up.ts` (browser-check helper): exports the full name it types as a constant. The
  checks find the profile trigger by it (its accessible name, `profile-menu/index.tsx`) without
  copied text.
- `e2e/archived-contribution.ts` (new helper):
  `archivedContribution(page, target: 'goal' | 'project')` returns the names it created (BFF and
  data).
- `e2e/offline-actions.browser-spec.ts` (new): checks B1, B2, B3.

**Offline rule (amends D-05-18 / D-05-19, D-06-40).** The browser being offline
(`navigator.onLine === false`) is one more hold on the re-read's `router.refresh()`, the same
way as the D-05-19 holds. A trigger still starts the re-read: the queries are marked and
invalidated, and TanStack pauses their fetch until the connection returns (default query
`networkMode`). The refresh runs once after the connection returns, when no other hold is left.
`refreshIfFree` reads `getOnline()` (`network-online.ts`) at call time, like its other gates
(`getRereadSnapshot().isHeld`, `queryClient.isMutating()`), never a value from the last render:
a test or browser may set `navigator.onLine` false with no `offline` event and so no re-render.
`usePageReread` also subscribes with
`useSyncExternalStore(subscribeOnline, getOnline, getServerOnline)` only so that the `online`
event re-renders it and its dependency-free effect ("The last hold ended") calls `refreshIfFree`
(the `online` trigger alone does not: `startReread` returns early while the phase is `due`). It
does not rely on the same store read inside `useRevisionPoll`. With a connection every path is
the same as today, except that the `online` trigger now runs (AC-6).

**Online trigger (AC-6).** Not an amendment: D-05-18 (1) already names `online`; the code meets
it again. On a reconnect exactly one refresh runs. Re-read already `due` (held offline): the
re-render on `online` runs it through "The last hold ended" and `onTrigger` finds the phase not
`idle` and returns. Phase `idle`: `onTrigger` starts the re-read and refreshes. The same
stable listeners apply to `visibilitychange`, whose store (`subscribeDocumentHidden`,
`lib/utils/document-hidden.ts`) re-renders the hook the same way (Open points).

### Form

None.

### UI states

- Restore offline: unchanged. The `errors.unexpected` toast shows and the button is enabled
  again (offline branch of `use-restore-contribution-state.ts`).
- Log out offline: unchanged. The `errors.unexpected` toast shows and the lock is released
  (`use-log-out.ts`).
- Re-read offline: the page stays as it is, the queries refetch on reconnect, and there is no new
  indicator (D-06-26).

### Design

No mockup and no visual change (R6).

### Strings

None (R1). Checks read `errors.unexpected`, `contributions.list.restriction.restoreGoalLabel` /
`restoreProjectLabel` and `appShell.logOut` from `src/features/i18n/messages/en.json`.

### BFF and data

No route handler or api change. Browser-check data (C3): `archivedContribution` runs `fetch`
from the page after `signUp(page)`, so the browser sends the session cookie and the `Origin`
that `withSameOrigin` (`lib/auth/same-origin.ts`) needs. In order:

1. `POST /api/projects` `{ name, priority: 'P1' }` → 201 `id`
2. `POST /api/goals` `{ name, projectId, priority: 'P1' }` → 201 `id`
3. `GET /api/weeks/today` → `today` (the api's date, not the browser's clock)
4. `POST /api/contributions` `{ goalId, date: today, durationMinutes: 30, requestId: uuid }` → 201
5. `POST /api/goals/{id}/archive` (target `goal`) or `POST /api/projects/{id}/archive`
   (target `project`) → 200

Each step throws on any other status. Names are unique per run. During SPECIFICATION all five
steps returned these statuses in Chromium, Firefox and WebKit for both targets; `today` came back
a day after the UTC date, so the browser's clock must not be used. The row then showed the button
named by `restoreGoalLabel` / `restoreProjectLabel`.

### Accessibility

Unchanged: the toast, the Restore button and the menu keyboard path (NFR-005 Menus). Checks locate
by role and accessible name.

## Tests

| Case                                                                                        | Level                          | The test asserts                                                                                                   |
| ------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| U1 — AC-4: offline, then `focus` / `visibilitychange` visible / `pageshow` persisted (each) | hook                           | the query is invalidated, and `router.refresh` is not called. Red today                                            |
| U2 — AC-4: a re-read due and held, then offline, then the hold released                     | hook                           | `router.refresh` is not called. Red today                                                                          |
| U3 — AC-4: after U1, `goOnline()` and an `online` event                                     | hook                           | `router.refresh` is called exactly once in total, after `online`. Red today: the offline trigger already refreshed |
| U4 — AC-4: after U1, online again while a D-05-19 hold is set                               | hook                           | no refresh until the hold is released, then one                                                                    |
| B1 — AC-1, AC-3, AC-4, `goal` and `project`                                                 | browser ×3                     | see B1 below. Red today                                                                                            |
| B2 — AC-2, AC-3, AC-4                                                                       | browser ×3                     | see B2 below. Red today                                                                                            |
| B3 — AC-6                                                                                   | browser ×3                     | see B3 below. Red today: no `RSC` request                                                                          |
| E1–E4 — AC-5, AC-6, offline                                                                 | hook, component, int, existing | pass unchanged (list below)                                                                                        |
| M1 — what the checks do not show                                                            | manual, deferred               | below                                                                                                              |

Existing tests:

- **E1** (AC-5, re-read online): `use-page-reread.spec.tsx` describes "usePageReread triggers
  (AC-1)" (its "re-reads once on %s: one invalidation, one refresh (AC-1)" also proves the
  invalidation of AC-6 on `online`), "… holds (AC-2)", "… marks (AC-4, AC-5)", "… leave guard
  (AC-6)", "… revision poll (AC-1 to AC-5, AC-7)".
- **E2** (AC-5, Restore online): `use-restore-contribution-state.spec.tsx` "invalidates the
  contributions, Goals List and Projects queries, then refreshes the page (AC-3, ADR-016 §6)".
- **E3** (AC-5, Log out online): `use-log-out.spec.tsx` "posts to the BFF once, broadcasts,
  closes, then replaces to Login in %s (AC-2)"; `shell-profile-menu/index.spec.tsx` "logs out at
  once when nothing is armed: one request, then Login"; `app/api/auth/sign-out/route.int-spec.ts`.
- **E4** (hooks offline stay in place): `use-restore-contribution-state.spec.tsx` "fails Restore
  %s at once with the destructive toast, no re-read, the focus kept, and sends nothing when the
  connection returns (AC-4)"; `use-log-out.spec.tsx` "fails at once with the unexpected toast,
  stays on the page and sends nothing when the connection returns (AC-4)".

U1–U4 go in `use-page-reread.spec.tsx` and use `src/test/offline.ts`; U1 and U2 go offline with
`goOffline()` alone (no `offline` event), which only a call-time read passes. The browser checks run
in the chromium, firefox and webkit projects. Each one records, from `page.on('request')`, the
main-frame navigation requests (`request.isNavigationRequest()` with `request.frame() ===
page.mainFrame()`), every non-`GET` request whose path does not start with `/__nextjs_` (AC-3), and
every soft refresh: a `GET` with the `RSC` header (`rsc` in `request.headers()`) whose path is the
page's, not a navigation request. At `setOffline(false)` the records are cleared; the reconnect
assertions count only requests recorded after it (the offline `POST`s are already in them, as
Playwright emits `request` for failed requests too). The trigger is `context.setOffline(true)`, then
a `focus` event dispatched on `window` (what returning from DevTools does).

- **B1:** `signUp`, `archivedContribution`, open `/en/contributions`, trigger, wait 1 s and expect
  no main-frame navigation request (so the red run fails on this assertion, not on a missing
  button), then click the Restore button named by its label (`restoreGoalLabel` /
  `restoreProjectLabel` with `{goal}` / `{project}` set to the name `archivedContribution` returns).
  Expect: the toast is visible, the button is enabled, and there is no main-frame navigation
  request. Then `setOffline(false)`, clear the records and wait 6 s. Expect: no navigation request,
  no non-`GET` request, and exactly one soft refresh (AC-4). Finally
  `page.goto('/en/contributions')` still shows the Restore button. Red today: a navigation request
  in all three projects.
- **B2:** `signUp`, open `/en/dashboard`, trigger, wait 1 s and expect no
  navigation request (as in B1), open the profile trigger named by the
  exported full name and choose `appShell.logOut`. Expect: the toast is visible and there is no
  navigation request. Choosing Log out again sends a second `POST /api/auth/sign-out`. After
  reconnecting, as in B1. Finally `page.goto('/en/dashboard')` stays on `/en/dashboard`, not
  Login.
- **B3:** `signUp`, open `/en/dashboard`, wait 2 s, `setOffline(true)`, wait 1 s, no other
  trigger, `setOffline(false)`, clear the records, wait 6 s. Expect exactly one soft refresh and
  no navigation request. Red today in all three projects: no `RSC` request (Cause). Browser level:
  a real reconnect in a real browser.

B1 and B2 replace the manual rows of AC-1…AC-3 in Playwright's browsers (ADR-021 Decision 3).
They run against `pnpm dev` only (C2).

**Deferred manual check M1** (for `tests.md` → Deferred manual checks; run by US-06-27-ops):

- **AC:** AC-1…AC-3, AC-6.
- **Steps:** OF-2 again, in Chrome and Firefox, once under `pnpm dev` and once under
  `next start`: toggle Offline in DevTools, click back into the page, then Restore Goal from a
  Contributions row, then Log out, then Online. Keep the Network panel open for each action.
- **Expected:** each action fails at once with the toast and no reload. The Network panel shows no
  document request and, after Online, no `POST` and one `?_rsc=` `GET` of the page. The Goal is
  still archived and the session is alive.
- **Evidence:** per browser and mode, the Network panel rows per action and the page after Online.
- **Note for that story:** with this fix, OF-4 (offline focus, no action) is expected to show no
  full page load either, so its expected text changes there.

## Open points

- **`visibilitychange` (unverified).** `subscribeDocumentHidden` (`lib/utils/document-hidden.ts`)
  listens to `visibilitychange` before `onVisibility` is re-added, so a return to the tab may skip
  that trigger today the same way; headless Playwright keeps the page visible, so it was not
  reproduced. The stable listeners of Design cover it; no AC or test rests on it.
- Commit trailers: the `online` trigger came with US-05-15-web (ebd7a45); the `subscribeOnline`
  store whose re-render skips it came with US-05-16-web (d118e07). The fix repairs both accepted
  stories: `Story: US-05-16-web` and `Story: US-05-15-web` beside `Story: US-00-36-web`.
- PLANNING may add a hook case for AC-6 at a lower level: a `window` `online` listener registered
  before `mount()` that re-renders the hook synchronously inside the dispatch, so a listener
  re-added after each render is skipped. B3 stays the proof of the real reconnect.
- Promotion at `HUMAN_ACCEPTANCE`: the offline hold and the rule "listeners added once per
  mount" join the `PageRereadListener` bullet of `13-browser-navigation.md`, beside the existing
  offline bullet for hooks (US-00-36-web).
- In Next.js dev runs, `POST /__nextjs_original-stack-frames` follows the failed RSC fetch: a
  dev-overlay request (`next/dist/client`), not an app write, absent under `next start`. This is
  why AC-3 excludes `/__nextjs_*` and nothing else.
- If US-06-28-web defers no row, the owner may drop US-06-27-ops (backlog → Open questions). M1
  would then need another home.

## Feedback addressed

- **F4** (owner: "fix F4"): Gap traced (Cause, "Why no refresh after a real reconnect", all three
  browsers). Design: trigger listeners added once per mount; "Online trigger" states the one-refresh
  paths. AC-6 added, AC-4 names the browser observable. Tests: B3 (red today), B1/B2 expect exactly
  one soft refresh after reconnect. M1 expects one `?_rsc=` `GET`. The gap Open point and
  Out-of-scope line removed.
