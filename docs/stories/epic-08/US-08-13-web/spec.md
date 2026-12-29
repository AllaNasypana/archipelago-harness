---
artifact_type: specification
story: US-08-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T14:32:18Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T14:29:14Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-13-web — Keep the Updated notice right after an account change and a late save

## Summary

Whoever signs in or registers through the form starts with a new document, so nothing the tab kept for the
previous session can give a false Updated line. A save that ends while the Dashboard is being opened is no
longer missed: the new values and the line appear.

Terms: **save** = a stored Contribution (create, edit, delete), plan or progress made in this tab.
**Entry** = one Dashboard page of the history with one period. **Count** = the number of saves in
`dashboard-save-store`. **Date** of a read = a count not later than its request. **Outdated** = a read whose date is
below the count now.

Risk is raised from normal to high: the story changes what the sign-in and registration forms do after a
success (`risk.high_when`, "touches authentication"). Cookies, session, BFF and tokens are not touched.

## Acceptance criteria

- **AC-1** Given user A saw the Dashboard, then saved and did not return to it, and the session ended with no
  new document loaded, when another user signs in or registers through the form in the same tab, then that
  user's first open of the Dashboard shows the current values and no Updated line, also when that user saved
  before it. The same holds when A signs in again. After the form succeeds, the page that opens is the same as
  before this story, in the current language.
  _(D-07-11 item 2, D-08-06 item 7, D-08-21, EPIC-07 §10 case 15, FR-039, D56, FR-001, FR-034, C1, C2)_
- **AC-2** Given a save that settles after the user pressed a link to the Dashboard and before the page is
  first shown, then the Dashboard shows the new values without a manual refresh, and the Updated line when
  they differ from what this tab last showed for that week. When the press was the first switch to the other
  period, the new values are shown and there is no line, because a change of period never gives one.
  _(D-07-11 item 3, D-08-06 item 7, EPIC-07 §5, AD-AC-47, AD-10, FR-039, D75, D-07-05, D-07-09, D-07-10)_
- **AC-3** Given a week finalized on the Reflection page and no other change, when the user returns to the
  Dashboard, then the status is Finalized and there is no Updated line. _(D-08-03, D75)_

## Out of scope

| What | Why, or where |
| --- | --- |
| What counts as a difference; look, texts and 5 seconds of the line; the api | delivered (US-07-08-web), unchanged |
| Google sign-in, Log out, session ends found by a BFF call | they already load a new document (A2) |
| Password reset, which leads to Login by a client navigation | the sign-in that follows loads the new document |
| Query keys with the account, or clearing the TanStack Query cache | clarification; the new document ends the cache as a side effect (A1) |
| Reset code in the two stores | C1 |
| Real Safari (D-08-01 item 4) | US-08-01-ops |

## Design — web

### Route

No new route, parameter or redirect. One new Next.js file, `src/instrumentation-client.ts`
(`01-app/03-api-reference/03-file-conventions/instrumentation-client.md`, under
`apps/web/node_modules/next/dist/docs/`). Its export `onRouterTransitionStart(url, navigationType)` is stable;
only the third argument is experimental, and it is not used.

### Components

Paths under `apps/web/src/`.

| File | Change |
| --- | --- |
| `features/auth/hooks/use-sign-in-form.ts` | after a success `disarm()` of `useLeaveGuard()`, then `window.location.replace(path)` instead of `router.replace(path)`, same `path`; `useRouter` goes |
| `features/auth/hooks/use-register-form.ts` | the same |
| `lib/utils/dashboard-save-store.ts` | also keeps a **note**, a count not later than the request of what the last navigation shows: `noteNavigationStart(type: 'push' \| 'replace' \| 'traverse'): void` notes the count for `push` and `replace` and `0` for `traverse`; `getNavigationNote(): number \| null`, `null` until the first navigation in this document |
| `instrumentation-client.ts` (new) | `onRouterTransitionStart` calls `noteNavigationStart(navigationType)` for every URL; nothing else, no logging |
| `features/analytics/utils/dashboard-read-store.ts` | `showDashboard`: an entry not known yet is dated `getNavigationNote() ?? getDashboardSaves()`; a known entry keeps its date. No other rule changes |

**AC-1, why this is enough.**

- Both stores and the `QueryClient` are module or React state of the document; a new document starts without
  them. Web-patterns §13 uses `window.location.replace` for the same reason when a session ends.
- The path stays an internal one: `recoveryDestination` (through `internalReturnPath`), `/<locale>/dashboard`
  or `/<locale>/welcome`. No raw query value reaches `location`.
- `disarm()` comes first, as web-patterns §8 asks of a full-document exit, so the browser never asks about leaving.

**AC-2, how the date is right.**

- `navigate` and `traverse` in `next/dist/client/components/sequential-router-queue.js` call the hook in the
  same task as the press, before the navigation is dispatched. This covers `Link`, `router.push` after Discard,
  `router.replace`, Back and Forward: every way in listed in `context.md`, with no change in any link.
- `push`, `replace`: the read is asked for after the press, so the count at the press is not later than it. A page
  pressed earlier and not shown is not used again: `staleTimes.dynamic` is `0` (`next/dist/server/config-shared.js`,
  not set in `next.config.ts`), and the same URL pressed again is asked for anew (`isSamePageNavigation` in
  `next/dist/client/components/render-tree.js`). No link or call in `src` asks for a prefetch of its own (`prefetch`).
- `traverse`: Back and Forward can show a read that an earlier press asked for and that was never shown
  (`readFromBFCache` in `next/dist/client/components/render-tree.js`; read, not run). When it was asked for is not
  known, so such an entry gets the earliest date, `0`.
- Tried in a small app outside the repository with Next.js 16.4.5, `cacheComponents` and
  `partialPrefetching`, in Chromium, `next dev` and `next start`: with a save after the press, by `Link` and by
  `router.push`, the page read the count from before that save in its layout effect. Both files share one
  instance of the store.
- Every navigation replaces the note, so the press on the Dashboard link sets its own. A save settled before that
  press is contained in the read and costs no second one.
- A date that is too early costs one more read; it never hides a save. So after any save in this document, Back or
  Forward to an entry not known yet reads twice; without a save it reads once.
- What follows an outdated read is delivered: it uses nothing up, gives no line and is read again once.

### Form

Fields, validation, errors and toasts of both forms are unchanged.

### UI states

| State | Shows |
| --- | --- |
| Form after a success, until the new document | as today: the busy label, the button disabled, a second submit sends nothing (`isLoading`, `hasSucceeded`) |
| Form after a failure | as today; no document is loaded |
| New document | the destination with its delivered loading; it takes the form's place in the history, as today |
| AC-2, late save | the old values may show for a moment without the line; then the new values, with the line when they differ (R2) |
| AC-2, the second read fails | the Load error, no line, no toast; Try again brings the values and the line (R3, D-05-22, FR-049) |
| AC-2, Back or Forward to a Dashboard that was pressed and never shown | as a late save: the old values for a moment, then the new ones, with the line when they differ |
| AC-2, the late save changed nothing in the shown week | no line (R4) |
| AC-2, the late save was refused or failed | no line, no second read for it: it is not counted (R4) |
| AC-2, a week this tab never showed before | the new values, no line (R1) |
| AC-2, offline when the outdated read is shown | the old values until the connection returns, as delivered |

### Design

Mockup `01-dashboard.html`, state Updated, as delivered: a status line for 5 seconds without Close
(README → EPIC-07). Nothing is drawn anew, no token or class is added (NFR-007).

### Strings

None.

### BFF and data

No route handler, adapter or request changes. `establishSession` runs before the `204` in
`app/api/auth/sign-in/route.ts` and `register/route.ts`, and `createSession` (`lib/auth/session.ts`) sets the cookie
there, so the new document is requested with it.

### Accessibility

No new control, text or keyboard stop (NFR-005, NFR-006). The 320 px checks of the line are delivered in
`e2e/dashboard-updated.browser-spec.ts`. A sign-in now ends in a full page load, so the focus
starts at the top of the new document.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: A signs in again | browser | after the steps below, on Login: the Dashboard shows the time with A's save, and no line |
| AC-1: another user registers | browser | after the steps below, from Login by its link to Register: Welcome, then its link to the Dashboard: that user's Dashboard, and no line |
| AC-1: that user saved before the first open | unit, existing | `dashboard-read-store.spec.ts`, "gives none on the first open after a save (AC-3)": a new document is a tab without a remembered week |
| AC-1: destination after sign-in | component | `location.replace` once with `/en/dashboard` and `/uk/dashboard` on Login; on Session Expired with the return path in the current language, and with the Dashboard for a refused or absent one; no call after a failure |
| AC-1: destination after registration | component | `location.replace` once with `/en/welcome` and `/uk/welcome`; no call after a failure or `session_not_established` |
| AC-1: the leave guard | component | both forms: with the guard armed, a success leaves it disarmed at the moment `location.replace` is called |
| UI states: busy until the new document | component | after `204` the button stays disabled with its busy label and a second submit sends nothing, both forms |
| AC-2: a late save | unit | week shown, left, `push` noted, save, new entry opened: the read is outdated, no line, no values on screen; the next differing read gives the line |
| AC-2: a save before the press | unit | week shown, left, `push` noted, save, `push` noted again, new entry opened: the read is not outdated and gives the line |
| AC-2: no navigation noted | unit, existing | `dashboard-read-store.spec.ts`, "is none after a save before a new entry is opened (AC-1)" stays green |
| AC-2: a known entry | unit | a later note does not change its date, seen by a new read that arrives at it. `push`: entry shown and left, save, `push` noted, the entry opened again, a new read: outdated. `traverse`: save, `push` noted, entry shown and left, `traverse` noted, the entry opened again, a new read: not outdated |
| AC-2: pressed, never shown, then Back | unit | week shown, left, `push` noted, save, `push` noted (another link), `traverse` noted, new entry opened: the read is outdated, no line; the next differing read gives the line |
| AC-2: Back without a save | unit | `traverse` noted, new entry opened, no save in the document: the read is not outdated |
| AC-2: first switch to the other period | unit | week shown, `push` noted, save, the same page with the other period: the read is outdated, and neither it nor the next read gives a line |
| AC-2: the hook file | unit | after a save, `onRouterTransitionStart` notes the current count for `push` and `replace`, and `0` for `traverse` |
| AC-2: the whole path | browser | the steps below: the new time and the line, without a reload |
| UI states: a refused or failed save | unit (hook), existing | `use-delete-contribution.spec.tsx`, "raises it for %s %i times": a refusal and a failure raise it 0 times |
| UI states: the second read fails | component, existing | `dashboard-rereads.spec.tsx`: "is the Load error after a save, which stays unused" (an outdated read shown, then the failed one: no line, no toast), "shows the Load error with no line and no toast, then Try again brings values and line" |
| UI states: nothing changed; week not shown before | unit, existing | `dashboard-read-store.spec.ts`: "gives none for equal values and uses the save up (AC-3, AC-4)", "gives none for a week not shown before and uses the save up (AC-3, AC-4)" |
| UI states: offline | unit (hook), existing | `use-dashboard-read.spec.tsx`, "asks for nothing while offline"; `use-page-reread.spec.tsx`, "refreshes once when the connection returns (AC-4)" |
| AC-3: no line | unit and browser, existing | `week-snapshot.spec.ts`, case "another finalization"; `e2e/dashboard.browser-spec.ts`, "Back from the finalized week shows it Finalized, with the same attention (US-08-11-web AC-3)" |
| AC-3: the status by the sidebar | browser, existing | `e2e/dashboard.browser-spec.ts`, "the sidebar leads to the finalized week, its plan and time read-only (US-08-11-web AC-3)"; it changes the period, so it proves the status and not the line |

**Steps of the AC-1 checks (C2).**

1. A sees the Dashboard, goes to Contributions by the sidebar and saves in the form; the saved row is shown.
2. A marker is set on `window`. The cookies are cleared and the sidebar link Projects is pressed at once (not
   Dashboard, which would be a return): Login opens.
3. The form is filled. Just before the submit the marker must still be there, or the check fails: another
   document would make it green for nothing. So `signIn` and `signUp` of `e2e/sign-up.ts`, which start with
   `page.goto`, cannot be used as they are. The password stays out of failure output, as there.
4. After the submit the marker must be gone (D-08-21).
5. The absence of the line is counted once, without a retry, after the values are shown.

**If the first run is green (A1).** The browser checks are written and run before the component rows. The claim
under test is that no line appears, so step 4 is left out of that run. If both show no line on
unchanged code, they stay without step 4, the two form hooks do not change and the component rows of AC-1 are
not written. AC-2 does not depend on this.

**Steps of the AC-2 check.** Delaying only the request would let the server read after the save, which is green
today.

1. The user sees the Dashboard with time, opens Projects, then Contributions, and confirms Delete of an entry.
   The `DELETE` is held before it reaches the server.
2. Back leads to Projects; the Dashboard link is pressed.
3. The answer to that navigation (not to a prefetch) is fetched from the server, with the old time, and held.
4. The `DELETE` is let go, and the check waits until the page has its answer. At that moment Projects must
   still be shown and the Dashboard title must not be visible, or the check fails: a save that settles after
   the first frame is handled today. In the small app under `next dev`, against which these checks run, the
   earlier page stayed for as long as the answer was held, in the three browsers.
5. The held answer is delivered; later requests pass. The new time and the line appear.

One kind of save is enough in the browser: the store does not tell them apart, and each hook's report is tested
(US-07-08-web). The levels follow ADR-001. Browser checks run in Chromium, Firefox and WebKit (ADR-021).

## Feedback addressed

- F1: an entry first shown by Back or Forward is dated `0` (Components, "how the date is right", UI states); the two
  claims are corrected, two unit rows are added, the row of the hook file is changed and the open point is gone.
- F2: both hooks call `disarm()` before `location.replace` (Components, "why this is enough"), with a component row.
- F3: rows for a refused save, a failed second read and offline name the existing tests that observe them.

## Open points

- Specs that expect `router.replace` after a success: `use-sign-in-form.spec.tsx`, `use-register-form.spec.tsx`,
  and `index.spec.tsx` of `sign-in-form`, `register-form` and `session-recovery`. `use-log-out.spec.tsx` shows how
  `location` is replaced in a test. `useLeaveGuard` throws without its provider: the wrappers of the first four have
  none; planning checks the page specs of `login`, `register` and `session-expired` too.
- That a press without a cookie reaches Login in the same document was tried outside the repository only, in the
  three browsers, by a `307` of `proxy.ts` and by a gate's `redirect()` to a route handler. In the application a
  BFF read without a cookie can load a new document first; the marker shows it.
- For acceptance: the commit trailers `Story: US-07-08-web` and `Defect: escaped` (R9); web-patterns §13 gets the
  sign-in and registration in its row of full document loads, and `onRouterTransitionStart` as the way to see
  every navigation start; the `analytics` row of the module map.
