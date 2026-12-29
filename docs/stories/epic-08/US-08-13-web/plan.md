---
artifact_type: implementation_plan
story: US-08-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T14:57:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T14:53:43Z, from: HUMAN_PLAN_APPROVAL, comment: "виправ F1 і F2" }
---

# US-08-13-web — Implementation plan

## Approach

- **AC-2.** The router tells `instrumentation-client.ts` about each navigation at the press. The save store notes
  the count of that moment, and the read store dates a new Dashboard entry with the note instead of the count at
  its first frame. Everything after an outdated read is delivered, and no link changes.
- **AC-1.** Sign-in and registration end in `window.location.replace`, as a session end already does. The new
  document drops both stores and the query cache, so the stores need no reset code (C1, D-08-21).
- **AC-3** is delivered and only traced.
- AC-1 was never reproduced, so its browser checks run first and decide whether the form hooks change (**The A1 decision**).

## Changes

Paths under `apps/web/src/`. Rows 4 and 5: only if the A1 decision says so.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/utils/dashboard-save-store.ts` (modify) | Adds the note: `noteNavigationStart(type: 'push' \| 'replace' \| 'traverse'): void` (the count now; `0` for `traverse`) and `getNavigationNote(): number \| null` (`null` before the first navigation). No listener is called. The file comment also describes the note and why `traverse` is `0` | AC-2 |
| 2 | `features/analytics/utils/dashboard-read-store.ts` (modify) | `showDashboard`: an entry not known yet is dated `getNavigationNote() ?? getDashboardSaves()`. One expression; nothing else changes | AC-2 |
| 3 | `instrumentation-client.ts` (create) | `onRouterTransitionStart(url: string, navigationType: 'push' \| 'replace' \| 'traverse'): void` calls `noteNavigationStart(navigationType)`. No URL filter, no logging | AC-2 |
| 4 | `features/auth/hooks/use-sign-in-form.ts` (modify) | After a success: `disarm()` of `useLeaveGuard()`, then `window.location.replace(path)` with the same `path`. `useRouter` goes; `hasSucceeded`, `isLoading` and the failure branches stay | AC-1 |
| 5 | `features/auth/hooks/use-register-form.ts` (modify) | The same, with `/<locale>/welcome` | AC-1 |

Test support, written by TEST_FIRST: `e2e/sign-up.ts` and `e2e/dashboard-updated.browser-spec.ts` (Browser checks, below).

## The A1 decision

TEST_FIRST works in this order and records the way, the counts and the outcome in `tests.md`.

**1. The run.** Write the two AC-1 browser checks **without** "the marker is gone after the submit". Run them on unchanged
code in the three browsers with `--repeat-each=3`: 18 runs. After the values, wait once for 3 s for the line: it is set
in an effect, so one early count could miss it. This wait does not stay in the file.

**2. Is the order reached?** A run counts only if the marker is still there just before the submit. It can be lost: a
browser read without the cookie answers `session_missing`, and `useSessionClearRedirect` (used by
`use-contribution-list.ts`) loads a new document. That one also ends on Login, so only the marker tells. There are two
ways to press Projects, and no third:

| Way | Steps after A's save |
| --- | --- |
| 1 | on Contributions: the saved row is shown and no `/api/` request is running; set the marker, clear the cookies, press Projects at once |
| 2, only if way 1 lost the marker in any run | first the sidebar link Weekly Focus, whose sections are read on the server; its title is shown and no `/api/` request is running; then as way 1 |

A way is good when the marker is there in all its 18 runs. The first good way stays in the file.

**3. The outcome.** The first that fits.

| Outcome | Then |
| --- | --- |
| **Red:** the line appears in any run that counts, by either way | Changes 4 and 5 are made, matrix rows 3 to 7 are written, the marker step goes into both checks. No good way: `BLOCKED`, asking only what to do with the unstable checks |
| **Green:** a good way, and no run that counts shows the line | The checks stay without the marker step. Rows 3 to 7, the provider setup under Impact and Changes 4 and 5 are dropped |
| **Not reproducible:** the marker was lost in all 18 runs of both ways | As Green (story.md → Notes): a new document always came first. The checks stay with way 1 and no marker, and prove only that no line appears; `beforeSubmit` is dropped. Departs from step 3 of the spec's AC-1 steps by the human's comment on plan v1 |
| **Unclear:** no good way, some runs count, none shows the line | `BLOCKED` with a question and the counts per way and browser: make Changes 4 and 5 without a stable browser check (D-08-21), or drop them |

AC-2 does not depend on the outcome.

## Browser checks

Steps: spec → Tests. What the code adds to them:

| Subject | Decision |
| --- | --- |
| `e2e/sign-up.ts` | The part after `page.goto` of each helper becomes an exported function for a form already open: `registerHere(page, password, beforeSubmit?: () => Promise<void>): Promise<string>` (the email) and `signInHere(page, email, password, beforeSubmit?): Promise<void>`. `beforeSubmit` runs between the last field and the submit and holds the marker check. The `PLAYWRIGHT_NO_COPY_PROMPT` and `redacted` handling covers the whole of each function. `signUp` and `signIn` call them after `goto` (`signIn` also after `networkidle`) and behave as before |
| `openDashboard` | takes an optional password and also returns A's email, so that A can sign in again |
| AC-1, the way to Login | `page.context().clearCookies()`, then the sidebar link Projects at once, by way 1 or 2 of the A1 decision. To Register: the link `auth.signIn` shows on Login. From Welcome: the link `auth.welcome.skip` |
| AC-1, no line | after the values are visible let two animation frames pass, then count once, without a retry |
| AC-2, data | a plan with 90 min (`dashboardData`, `hasTime: true`) and one more entry of 30 min (`bffCall`), both before the Dashboard is opened: it shows "2 h", and "1 h 30 min" after the Delete of the 30 min |
| AC-2, the held Delete | by method `DELETE`, because the URL pattern also matches reads; hold and release as in `e2e/answers-conflict.ts` |
| AC-2, the held answer | only the **first** request for `/en/dashboard` with the header `rsc` and without `next-router-prefetch` and `next-router-segment-prefetch`: `route.fetch()`, hold, `route.fulfill({ response })`. |
| AC-2, the order | when the `DELETE` response has finished, let the page run one more task (`page.evaluate`), so that `onSettled` has reported; then assert Projects shown and the Dashboard title absent, once; only then release the answer |

The AC-2 check must be red on unchanged code: the old time stays and no line comes. A green first run means that the
order was not reached; the check is then wrong, not the finding.

## Impact

**Specs that need setup only** (if Changes 4 and 5 are made). `useLeaveGuard` throws without its provider, so these get
`LeaveGuardProvider` in their wrapper: `use-sign-in-form.spec.tsx`, `use-register-form.spec.tsx`,
`sign-in-form/index.spec.tsx`, `register-form/index.spec.tsx`, and two the spec does not name, which render the real forms:
`google-sign-in/index.spec.tsx` and `google-sign-in-alert/index.spec.tsx`. `session-recovery/index.spec.tsx` has it.
The page specs of `login`, `register` and `session-expired` mock the forms and do not change.

**The fake `location`.** `{ ...window.location, replace }`, restored after each test. It needs `href`: arming the real guard
reads it (`history-sentinel.ts`). In the five `update` specs the `replace` spy moves from the router mock to it, so
that the existing "not called after a failure" assertions keep their meaning; on a dead router mock they would always pass.

**Must not change**

- Destinations, texts, toasts, the submit lock and the busy label of both forms; the rules of the read store for known
  entries, used saves and lines; every existing case of `dashboard-read-store.spec.ts` (no navigation is noted there).
- `sign-up-failure.browser-spec.ts` stays green unchanged: it guards the redaction in `e2e/sign-up.ts`.

**Requests, races, regressions**

- Queries: none added. After a save in this document, Back or Forward to an entry not known yet reads the page twice
  instead of once. It is bounded (one re-read per shown read) and accepted in the spec; spec-review points it out
  to the human.
- Sign-in and registration load a whole document instead of a client navigation, once per sign-in.
- A second submit after a success sends nothing: `hasSucceeded` holds until the document is gone.
- A second navigation before the first is shown replaces the note, and only the last one is shown. The guard's own
  history step notes `0`, which is only ever too early.
- The session cookie is set in the same `204` (spec → BFF and data), so the new document is signed in.
- Every browser spec signs up through `signUp`, which now ends in a document load. `waitForURL` waits for its load event,
  so later steps start on a loaded page; the whole browser suite is run to prove it.

**Review notes.** spec-review v2 has no open finding.

**At acceptance** (not a Changes row): the promotions and the commit trailers in spec → Open points.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No memoization added; the hooks touch `location` only in the submit handler: #4, #5 |
| 5 | Context | The guard is read through its hook `useLeaveGuard`; no new Provider: #4, #5 |
| 8 | File roles | Store functions stay in `lib/utils`, which imports no feature; `instrumentation-client.ts` imports only `lib`; a full-document exit calls `disarm()` first: #1 to #5 |
| 10 | Localization | The paths keep the current locale prefix; no string: #4, #5 |
| 10a | Form primitives | The button stays `isLoading` until the page is replaced, and the `useRef` lock stays. The Activity reset does not apply: the document is gone, and `replace` leaves no history entry of the form: #4, #5 |
| 11 | BFF session | No handler or cookie changes. `recoveryDestination` stays the only source of a return path, Login never reads `returnTo`: #4 |
| 12 | Tests | Fresh modules per case for the stores; browser checks with `signUp`, roles and message files, no copied text |
| 13 | Browser navigation | `window.location.replace` in a handler of a hook. The topic's table does not list sign-in yet: D-08-21 approves it for the reason the table gives for a session end, and the row is added at acceptance. `reportDashboardSave` calls are unchanged: #1 to #5 |

## Migration

None.

## Decisions

| Decision | Why |
| --- | --- |
| `src/instrumentation-client.ts` with `onRouterTransitionStart` (`01-app/03-api-reference/03-file-conventions/instrumentation-client.md`) | The only place that sees `Link`, `router.push`, Back and Forward at the press. Stable with two arguments; the experimental third one and its flag are not used |
| The note lives in `dashboard-save-store.ts` | It is a value of the count kept there. The read store is internal to `analytics`, and `instrumentation-client.ts` needs a home in `lib` |
| No shared "open a new document" helper | Two calls of two lines, as in the existing redirect hooks |
| No library, no ADR | context → Needs an ADR: none |

## AC → test matrix

Paths under `apps/web/src/` unless they start with `e2e/`; `auth/` = `features/auth/`, `an/` = `features/analytics/`.
`(D)` = fails today by behaviour. `(G)` = guards what the change could break: red only because the new function does
not exist yet, which `tests.md` says.

| # | AC | Level | Test file | Cases |
| --- | --- | --- | --- | --- |
| 1 | AC-1 | browser | `e2e/dashboard-updated.browser-spec.ts` | A signs in again on Login: the time with A's save, no line |
| 2 | AC-1 | browser | same | another user registers, from Login by its link: Welcome, then that user's Dashboard, no line |
| 3 | AC-1 | unit (hook) | update `auth/hooks/use-sign-in-form.spec.tsx` | "goes to the right path after 204 with %s": `location.replace` once (return path in the current language; absent, refused → Dashboard); "does not navigate after a failed sign-in": not called. **New:** guard armed → disarmed at the moment `location.replace` is called (a `beforeunload` inside the spy is not prevented, as in `use-log-out.spec.tsx`) |
| 4 | AC-1 | unit (hook) | update `auth/hooks/use-register-form.spec.tsx` | "sends nothing after a successful registration and stays loading": `location.replace` with `/en/welcome`; `session_not_established`: not called. **New:** guard armed → disarmed, as in row 3 |
| 5 | AC-1 | component | update `auth/components/sign-in-form/index.spec.tsx` | "replaces the URL with %s dashboard on 204 and stays loading" (en, uk): `location.replace` once, busy label, disabled; invalid credentials, a `500`, a network error: not called |
| 6 | AC-1 | component | update `auth/components/register-form/index.spec.tsx` | "replaces the URL with the %s welcome page on 204" (en, uk); "shows "Creating account…" and stays loading after success"; duplicate email and other failures: not called |
| 7 | AC-1 | component | update `auth/components/session-recovery/index.spec.tsx` | `returnTo` in the current language, external `returnTo` → Dashboard, "stays loading after a 204": `location.replace` |
| 8 | UI states: a second submit after a success | unit (hook), existing | `use-sign-in-form.spec.tsx`, `use-register-form.spec.tsx` | "sends nothing after a successful sign-in and stays loading", "sends nothing after a successful registration and stays loading": one request |
| 9 | AC-1: saved before the first open | unit, existing | `an/utils/dashboard-read-store.spec.ts` | "gives none on the first open after a save (AC-3)" |
| 10 | AC-2 | unit | `an/utils/dashboard-read-store.spec.ts` (extend) | (D) late save; (D) pressed, never shown, then Back; (D) first switch to the other period. (G) save before the press; (G) known entry, `push` and `traverse`; (G) Back without a save. Asserts: spec → Tests |
| 11 | AC-2 | unit | `instrumentation-client.spec.ts` (new) | note `null` before any navigation; after a save `push` and `replace` note the count, `traverse` notes `0`. Fresh modules per case. The note gets no spec of its own: this one observes it through its only caller |
| 12 | AC-2 | unit, existing | `an/utils/dashboard-read-store.spec.ts` | "is none after a save before a new entry is opened (AC-1)"; "gives none for equal values and uses the save up (AC-3, AC-4)"; "gives none for a week not shown before and uses the save up (AC-3, AC-4)" |
| 13 | AC-2 | browser | `e2e/dashboard-updated.browser-spec.ts` | (D) a Delete that ends between the press and the first frame: new time and line, without a reload. A second level because only a browser proves that Next.js calls the hook before the read is asked for |
| 14 | AC-2: refused or failed save | unit (hook), existing | `features/contributions/hooks/use-delete-contribution.spec.tsx` | "raises it for %s %i times" |
| 15 | AC-2: the second read fails | component, existing | `an/components/dashboard-gate/dashboard-rereads.spec.tsx` | "is the Load error after a save, which stays unused"; "shows the Load error with no line and no toast, then Try again brings values and line" |
| 16 | AC-2: offline | unit (hook), existing | `an/hooks/use-dashboard-read.spec.tsx`; `components/layout/page-reread-listener/use-page-reread.spec.tsx` | "asks for nothing while offline"; "refreshes once when the connection returns (AC-4)" |
| 17 | AC-3 | unit, existing | `an/utils/week-snapshot.spec.ts` | "another finalization" |
| 18 | AC-3 | browser, existing | `e2e/dashboard.browser-spec.ts` | "Back from the finalized week shows it Finalized, with the same attention (US-08-11-web AC-3)"; "the sidebar leads to the finalized week, its plan and time read-only (US-08-11-web AC-3)" (the status only) |

Rows 3 to 7 keep the levels these specs have. The spec calls the guard and return-path cases "component"; they are hook
cases here, because the hook makes the call and its spec already holds them. No manual check is deferred.

## Checks

- `pnpm db:up` and `pnpm dev` running, then the **whole** suite, not only the changed file:
  `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (Chromium, Firefox, WebKit; display on).
- **Restart of `pnpm dev`**, so that the new `instrumentation-client.ts` is surely picked up: after Change 3 and before
  row 13. Before Change 3 IMPLEMENTATION checks who runs the server (`lsof` on the `APP_ORIGIN` port):
  - nothing listens: it starts `pnpm dev` after Change 3, and at the end stops only what it started;
  - a server it did not start (the human's): it never stops or restarts it. It finishes all changes and every check that
    needs no browser, then returns `BLOCKED` asking the human to restart `pnpm dev` and say so. After the answer it runs
    row 13 and the whole suite. A result from before the restart does not count.
- TEST_FIRST needs no restart: it runs on unchanged code. REVIEW uses the restarted server.
- `pnpm --filter @archipelago/web build`: the new file convention compiles for production.

## Feedback addressed

- **F1:** The A1 decision now has a limit (two ways, 18 runs each) and four explicit outcomes. A marker that is always lost
  drops Changes 4 and 5; one lost in some runs is a question, unless a valid run showed the line.
- **F2:** Checks says who restarts `pnpm dev`. If the human runs the server, IMPLEMENTATION stops and asks.
