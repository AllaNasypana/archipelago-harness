---
artifact_type: context
story: US-00-37-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-21T22:25:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: d906d876fa0e }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: ad76d6fa7c15 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 0445f23993c9 }
---

# US-00-37-web — Context

## Story in one line

Offline, Restore Goal / Restore Project from a Contributions row and Log out from the header
profile menu still load the browser's "No internet" page (EPIC-06 epic review F1, runbook OF-2
`not met`); make both fail in place with their existing toast, as D-06-26 and US-00-36-web AC-4
already require, send nothing after Online, and keep the online behaviour. The cause is not
traced: SPECIFICATION finds it, the tests (unit and, where useful, Playwright offline browser
checks from US-00-38-ops) reproduce it red on today's code.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-003

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### FR-004 — Sign out

> - **Acceptance criteria:** Given a signed-in user, when Log out is selected in the header profile menu (FR-045), then the server session is revoked, other tabs lose access, and Login shows "You have been signed out".

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### NFR-005 — Menus

> - Menus: arrow-key navigation as in FR-045.

#### NFR-005 — How it is verified

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/stories/epic-06/decisions.md

#### D-06-26

> - **Decision:** A mutation started while the browser has no connection is not paused: it fails at
>   once like a network error, the form or dialog shows its own failure toast or message, keeps the
>   entered values (the draft stays), and nothing is sent when the connection returns; the user
>   repeats it (NFR-003 cont., ADR-016 §6). It holds for every `useMutation` of the web app, through
>   the shared query client defaults (`QUERY_DEFAULTS`). No offline-specific text. Reads are
>   unchanged (D-03-42).

#### D-06-39

> - **Decision:** The foundation story ADR-021 Decision 4 asks the next `BACKLOG_SYNC` to propose
>   is sliced in EPIC-06, not EPIC-07: US-00-38-ops (Playwright in Chromium, Firefox and WebKit,
>   `test:browser`, the sign-in helper, one sample check; D65). It comes before US-00-37-web, which
>   names it in `depends_on` and may state its offline checks as browser checks (Decision 3).

#### D-06-40

> - **Decision:** If SPECIFICATION of US-00-37-web finds that the offline page load after Restore
>   Goal, Restore Project or Log out comes from the shared page re-read (`use-page-reread.ts`,
>   D-05-18, D-05-19) and not from the two hooks, the story may change that listener, only as far
>   as its AC-1…AC-3 need. The behaviour of D-05-18 and D-05-19 with a connection is unchanged.
>   **Amends D-05-18 / D-05-19** (EPIC-05, not edited here) by whatever offline rule the spec of
>   US-00-37-web states.

### docs/stories/epic-03/decisions.md

#### D-03-42

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

#### Decision §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 1

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).

#### Decision 3

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

### docs/design/README.md

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### EPIC-04 — Restricted rows

> A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
> Project** button in the row (Project first when both are archived; it also restores a Goal archived
> together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

### docs/runbooks/keyboard-verification.md

#### OF-2

> | OF-2 | B | 1280 | Open Delta's Archive dialog (lines shown), then Offline, Archive Project; Offline: Restore Goal from a CL row (P-9), Log out; Online | each fails at once, no reload, can run again; no write after Online |

#### OF-4

> | OF-4 | B | 1280 | US-00-36-web, Pre-existing: Offline, focus the window with no dialog or changed form open | a full page load may happen (the focus re-read, out of scope); record apart, no defect |

### docs/stories/epic-06/epic-review.md

#### F1 — dev mode

> - **The pass ran in dev mode** (`https://localhost:3000`). The F1 story should reproduce OF-2 under `next start` too.

### docs/stories/epic-00/US-00-36-web/spec.md

#### AC-4

> - **AC-4** Given the browser is offline, when the user runs any other action that changes data
>   (Archive, Restore, Complete, Reopen, Delete, Log out, Resend verification), then it fails at
>   once with its existing failure toast or dialog alert, the page is not reloaded, the action can
>   be run again, and no write request is sent when the connection returns.

## Existing code

| What                                              | Where                                                                                                                 | Note                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Restore from a Contributions row                  | `features/contributions/hooks/use-restore-contribution-state.ts`                                                      | `useMutation`; offline guard: `unexpected` + `!navigator.onLine` → toast `errors.unexpected`, no `router.refresh()`; online: `onSettled` invalidates 3 queries, then `useRefreshTransition` + `router.refresh()`                                                                                                                                                     |
| Restore button                                    | `features/contributions/components/contribution-list/contribution-restore-action.tsx`                                 | calls `restore(row, target, event)` when `pending === null`                                                                                                                                                                                                                                                                                                          |
| Restore requests                                  | `features/contributions/requests/post-restore-goal.ts`, `post-restore-project.ts`                                     | `fetch` rejection → `{ kind: 'unexpected' }`; never rejects; 401 → `useSessionEndedRedirect` (`window.location.replace`)                                                                                                                                                                                                                                             |
| Log out                                           | `features/auth/hooks/use-log-out.ts`                                                                                  | `useLeaveGuard().request` → `mutateAsync(postSignOut)`; `window.location.replace(signedOutPath)` only on `signed-out`; else toast `errors.unexpected`, lock released                                                                                                                                                                                                 |
| Sign-out request                                  | `features/auth/requests/post-sign-out.ts`                                                                             | 204 or ≥ 500 → `signed-out` (BFF clears the cookie first); `fetch` rejection → `failed`                                                                                                                                                                                                                                                                              |
| Menu                                              | `features/auth/components/shell-profile-menu/index.tsx` → `components/layout/profile-menu/index.tsx`                  | `DropdownMenuItem onChoose={onLogOut}`; not a link or form                                                                                                                                                                                                                                                                                                           |
| Query defaults                                    | `providers/query-provider/index.tsx` `QUERY_DEFAULTS`                                                                 | `mutations: { networkMode: 'always' }` (D-06-26), queries `retry: false`, `refetchOnWindowFocus: false`                                                                                                                                                                                                                                                              |
| Page re-read (shared by every `(protected)` page) | `components/layout/page-reread-listener/use-page-reread.ts`                                                           | `focus` / `visibilitychange` / `online` / `pageshow` / revision poll → `startReread`; its `router.refresh()` waits while `isMutating > 0` or a hold, then runs once (D-05-19). **Lead, not a diagnosis:** a re-read made due by the click (window focus after toggling DevTools Offline) or by the poll may run its refresh offline right after the mutation settles |
| Earlier tests of the same ACs                     | `use-restore-contribution-state.spec.tsx`, `use-log-out.spec.tsx`, `shell-profile-menu/index.spec.tsx`                | US-00-36-web unit tests pass on today's code: they do not reach the path that loads the page                                                                                                                                                                                                                                                                         |
| US-00-36-web                                      | `docs/stories/epic-00/US-00-36-web/spec.md`                                                                           | Tests: line "A full page load right after a window focus with no dialog or changed form open is the pre-existing focus re-read: record it apart" (= OF-4)                                                                                                                                                                                                            |
| Browser checks (dependency US-00-38-ops, `DONE`)  | `apps/web/playwright.config.ts`, `apps/web/e2e/sign-up.ts`, `e2e/no-horizontal-scroll.browser-spec.ts`; `12-tests.md` | `test:browser`; `chromium`/`firefox`/`webkit`; `retries: 0`; trace/video/screenshot off; `baseURL = APP_ORIGIN` against `pnpm dev` (no `webServer`, no `next start`, spec C4); `signUp(page)`: a fresh user per test, no `storageState`, seed or table write. Offline in Playwright: `BrowserContext.setOffline` (library, `node_modules/@playwright/test`)          |
| BFF mutating handlers                             | `src/lib/auth/same-origin.ts` (`withSameOrigin`)                                                                      | a check that prepares data through BFF `POST`s from the page must pass it                                                                                                                                                                                                                                                                                            |

## Answered by the repository

| #   | Question                                                  | Answer                                                                              | Source                                 |
| --- | --------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------- |
| R1  | New UI text or offline wording?                           | None; the existing `errors.unexpected` toast of both actions                        | D-06-26, story "Strings: none"         |
| R2  | Is the mutation paused offline?                           | No: `networkMode: 'always'` already set                                             | `QUERY_DEFAULTS`, D-06-26              |
| R3  | After Online, may the app resend the restore or sign-out? | Never; the user repeats it                                                          | NFR-003 cont., ADR-016 §6              |
| R4  | Is a repeated Restore of an already restored Goal safe?   | Yes, a `200` no-op                                                                  | ADR-016 §4                             |
| R5  | Restore Project before Restore Goal when both archived    | Yes; unchanged by this story                                                        | BR-011, design EPIC-04 Restricted rows |
| R6  | Mockups, layout, `en`/`uk` keys, NFR-006 browser row?     | None: no page or dialog changes (ADR-021 Decision 2 not triggered; story Notes)     | story                                  |
| R7  | Commit trailers                                           | `Story: US-00-36-web`, `Defect: escaped`, no `Missed-by` (orchestrator writes them) | AGENTS.md §8, story Notes              |
| R8  | Does a browser check replace the deferred row?            | Yes for the AC it covers; the rest stays a deferred row run by US-06-27-ops         | ADR-021 Decision 3, story Notes        |
| R9  | Where do browser checks live and how do they sign in?     | `apps/web/e2e/*.browser-spec.ts`, `signUp(page)`                                    | ADR-021 Decision 1, `12-tests.md`      |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** If SPECIFICATION shows that the page load comes from the shared page re-read
  (`use-page-reread.ts`, D-05-18; its `router.refresh()` is held until the mutation ends,
  D-05-19) rather than from the two hooks, what does this story deliver? (a) It may change the
  shared listener used by every `(protected)` page, and that change of D-05-18/D-05-19 is
  recorded as an epic decision at CLARIFICATION; (b) the owner decides then, since OF-4 and the
  US-00-36-web spec already waive "a full page load right after a window focus".
- **Why it matters:** AC-1/AC-2 require no page load after the action; a fix inside the two hooks
  cannot stop a refresh the listener runs, and a fix in the listener changes owner decisions on
  every page. No fix is prescribed here (story Notes).
- **Recommended:** (a), with the online behaviour of D-05-18/D-05-19 unchanged and the scope
  limited to what AC-1…AC-3 need; a split only if the two actions have different causes (story
  Notes).

### Q2 [acceptance] — blocking

- **Question:** AC-3 says "no page is loaded until I act again" after the connection returns.
  D-05-18 re-reads on `online` (`router.refresh()` in a transition plus GET queries). Does that
  soft re-read break AC-3?
- **Why it matters:** read literally, AC-3 would forbid D-05-18 on every page; the tests need a
  precise observable.
- **Recommended:** No. AC-3 means no full document load or navigation and no non-GET request
  (restore, sign-out); the D-05-18 re-read on `online` (GETs and a soft refresh) stays, as
  D-06-26 "Reads are unchanged" says.

### Q3 [dependencies] — non-blocking

- **Question:** Browser checks run against `pnpm dev` only (US-00-38-ops C4), while F1 asks to
  reproduce OF-2 under `next start` too. How is `next start` covered?
- **Why it matters:** the defect may differ between dev and production builds; the deferred row
  and the drop of US-06-27-ops depend on it. Also for SPECIFICATION to settle: a check that only
  calls `setOffline` may not raise the window `focus` (or other trigger) that toggling DevTools
  Offline raised in the manual pass, so each check must state the trigger it recreates to be red
  on today's code (story Notes).
- **Recommended:** Playwright offline checks for AC-1…AC-3 in all three projects against
  `pnpm dev`; SPECIFICATION reproduces under `next start` by hand once and records it; the
  `next start` re-run of OF-2 (Chrome, Firefox, Network panel) stays a deferred manual row for
  US-06-27-ops.

### Q4 [dependencies] — non-blocking

- **Question:** A Restore browser check needs an archived Goal (and Project) with a Contribution
  row for a fresh `signUp` user. Prepared through the UI, or through same-origin BFF calls made
  from the page (`page.evaluate(fetch)`, cookie and `Origin` sent by the browser)?
- **Why it matters:** `12-tests.md` forbids seeds and table writes; UI setup is long and fragile
  across three browsers.
- **Recommended:** BFF calls from the page (create Project, Goal, Contribution; archive), through
  one helper in `e2e/`; the action under test is pressed in the UI.

## Needs an ADR

None.

## Drift

None between product sources. Note: OF-4 (runbook) and the US-00-36-web spec call the
focus-triggered full load "pre-existing, out of scope"; this story's AC-1/AC-2 demand no page
load after the action (Q1).

## Mockups (web)

None (story: no new state, no mockup).
