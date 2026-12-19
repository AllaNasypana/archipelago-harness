---
artifact_type: context
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:01:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 9c02676bb09e }
  - { path: apps/web/docs/patterns/05-context.md, commit: ebd7a4510479 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-00-36-web — Context

## Story in one line

A mutation started while the browser is offline must not be paused by TanStack Query: it runs,
fails at once like a network error through each request's existing failure value, the form or
action shows its existing failure, and nothing is sent by itself when the connection returns
(D-06-26, NFR-003 cont./D30, ADR-016 §6). One change in the shared query client defaults reaches
every `useMutation`; reads keep D-03-42.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D30

> - **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §9 API validation/server error

> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### §4.3 unsaved edits

> - Unsaved edits are UI-only. Attempting to navigate away, switch weeks, or otherwise discard an edited draft prompts **Stay on Page** / **Discard Changes**.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-06/decisions.md

#### D-06-26

> - **Decision:** A mutation started while the browser has no connection is not paused: it fails at
>   once like a network error, the form or dialog shows its own failure toast or message, keeps the
>   entered values (the draft stays), and nothing is sent when the connection returns; the user
>   repeats it (NFR-003 cont., ADR-016 §6). It holds for every `useMutation` of the web app, through
>   the shared query client defaults (`QUERY_DEFAULTS`). No offline-specific text. Reads are
>   unchanged (D-03-42).

### docs/stories/epic-03/decisions.md

#### D-03-42

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

### docs/design/README.md

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `QUERY_DEFAULTS` (`DefaultOptions`, `queries` only: `retry: false`, `refetchOnWindowFocus: false`) and `QueryProvider` | `apps/web/src/providers/query-provider/index.tsx` (+ `index.spec.tsx`, which asserts the query defaults) | the one place to change; the spec gains the mutation default |
| TanStack Query `@tanstack/react-query` 5.107.1; `canFetch` defaults `networkMode` to `'online'` and then requires `onlineManager.isOnline()` | `apps/web/package.json`; `node_modules/.pnpm/@tanstack+query-core@5.107.1/.../src/retryer.ts:96–98, 185–188`; `MutationOptions.networkMode` in `src/types.ts:1964` | why a mutation pauses offline today; the mechanism is SPECIFICATION's choice |
| 20 hooks with `useMutation`: auth (`use-sign-in-form`, `use-register-form`, `use-reset-password-form`, `use-password-reset-request`, `use-log-out`, `use-resend-verification`, `use-verify-email`, `use-unverified-banner`), projects (`use-create-project-form`, `use-edit-project-form`, `use-project-state`), goals (`use-create-goal-form`, `use-edit-goal-form`, `use-update-progress-form`, `use-goal-state`), contributions (`use-contribution-form`, `use-edit-contribution-form`, `use-delete-contribution-state`, `use-restore-contribution-state`), focus (`use-plan-form`) | `apps/web/src/features/*/hooks/` | none sets `networkMode` or `retry`; all inherit the default |
| Every non-GET `requests/*.ts` wraps `fetch` in `try … catch` and returns a failure value (e.g. `putSavePlan` → `{ kind: 'failed' }`, `postSignIn` → `{ ok: false, kind: 'unexpected' }`, `postSignOut` → `'failed'`) | `apps/web/src/features/{auth,projects,goals,contributions,focus}/requests/`; pattern §7 ("the `mutationFn` returns failures as values … and never rejects") | a network rejection already reaches each hook's existing failure branch; SPECIFICATION confirms per request |
| No write `fetch` outside `features/*/requests/`, `lib/` and `app/api/`; the only Server Functions are `set-sidebar-cookie` and `set-locale-cookie` (UI preference cookies, not product data, not `useMutation`) | `apps/web/src/features/{app-shell,i18n}/actions/` | outside AC-4 (see R6) |
| Failure toast lifecycle `useErrorToast()` | `apps/web/src/hooks/use-error-toast.ts`; pattern §7 | unchanged; AC-1/AC-4 reuse it |
| Leave guard (Unsaved Changes, Cancel without a question) | `providers/leave-guard-provider`, `hooks/use-unsaved-changes-guard`, `hooks/use-leave-guard` (module map, "Shared by every create and edit page form") | unchanged; AC-2 relies on it once the submit is no longer pending |
| Page re-read: `usePageReread` listens to `window` `online` (and `focus`, `visibilitychange`) and re-reads queries and server parts, skipped while `useIsMutating() > 0`; `useRevisionPoll` polls `GET /api/workspace/revision` only while online | `apps/web/src/components/layout/page-reread-listener/use-page-reread.ts:89–96`, `use-revision-poll.ts`, `network-online.ts` (D-05-18, D-05-24) | GET requests are sent when the connection returns (see Q1) |
| Test `QueryClient`s: ~60 specs and `src/test/*-harness.tsx` build `new QueryClient()` **without** `QUERY_DEFAULTS` (e.g. `use-plan-form.spec.tsx`, `use-create-project-form.spec.tsx`, `contribution-form-harness.tsx`); ~11 read-hook specs use `QUERY_DEFAULTS` | `apps/web/src/**/*.spec.tsx`, `apps/web/src/test/` | a test of AC-1…4 must use `QUERY_DEFAULTS`, else it tests TanStack's pausing default |
| `onlineManager` is a module singleton (`setOnline`) | `@tanstack/react-query` | a spec that sets it offline restores it in `afterEach` |
| Pattern §5 line: "mutations unchanged, so they do not retry" | `apps/web/docs/patterns/05-context.md:10` | becomes incomplete; promote the mutation default at HUMAN_ACCEPTANCE |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Per-hook change or one default? | One default in `QUERY_DEFAULTS` (mutations); no hook changes unless a request does not return a network failure as a value | D-06-26; story Notes |
| R2 | New strings, new UI state, mockup? | None; each form/action keeps its existing failure toast or in-dialog message | story UI/Strings; D-06-26; README Foundations → Messages |
| R3 | Do reads change? | No: queries keep `retry: false`, `refetchOnWindowFocus: false` and their network mode | D-03-42; AC-5 |
| R4 | Does a failed offline save retry when back online? | Never; mutations already have no retry (TanStack default `retry: 0` for mutations, ADR-016 §6); the pause/resume of `networkMode: 'online'` is the only automatic send today | ADR-016 §6; `retryer.ts` |
| R5 | Does the BFF or the api change? | No; no route handler, session, cookie or OpenAPI change (`risk: normal`) | story Notes |
| R6 | Are the sidebar and locale cookie Server Functions in scope of AC-4? | No: they store UI preferences, change no product data and do not use `useMutation` | D-06-26 ("every `useMutation`"); code |
| R7 | Automatic mutations (`use-verify-email` on page open, banner dismiss)? | They inherit the default: offline they end in their existing failure state at once (`'server_error'` / `'failed'`) | D-06-26; `post-verify-email.ts`, `post-dismiss-unverified-banner.ts` |
| R8 | Cross-cutting rows: FR-051, NFR-005, NFR-006, NFR-007, NFR-004 | Not quoted: no field, key handling, dialog, visible element or log line is added or changed | context-builder cross-cutting table |
| R9 | The real-browser check (DevTools Offline → online, network panel) | A deferred manual row in `tests.md` for the epic's verification pass | story Notes; stage contract → Manual checks |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-3 and AC-4 say "no request is sent until I submit again" / "nothing is sent when
  the connection returns", and the manual row expects "network panel shows no request". When the
  connection returns, the page re-read (`usePageReread` on `online`, D-05-18), the revision poll
  (`GET /api/workspace/revision`, D-05-24), TanStack's default `refetchOnReconnect` and the
  invalidation after an ambiguous failure (ADR-016 §6) all send **GET** requests. Is the rule "no
  write request (POST/PUT/PATCH/DELETE) is sent", with reads unchanged?
- **Why it matters:** decides what TEST_FIRST asserts for AC-3/AC-4 (no further call of the
  request function / no non-GET `fetch`, versus no `fetch` at all) and the expected result of the
  deferred manual row; the literal reading would require changing D-03-42, D-05-18 and D-05-24.
- **Recommended:** "No write request is sent until the user repeats the action; reads keep their
  defaults (D-03-42, D-05-18, D-05-24)." That is what D-06-26 and NFR-003 (cont.) protect: a change
  is never repeated on its own.

### Q2 [acceptance] — not blocking

- **Question:** At which level are AC-1…AC-4 proven across 20 mutation hooks: the default once
  (`query-provider` spec) plus one representative per kind under `QUERY_DEFAULTS` and
  `onlineManager.setOnline(false)` — a page form (Save Changes of `use-plan-form` or Create
  Project), a dialog form (Add Contribution), a transition action (Archive or Restore), an auth
  action (Log out) — or one test per hook?
- **Why it matters:** sizes TEST_FIRST and PLANNING; existing harnesses do not use
  `QUERY_DEFAULTS` (Existing code), so each covered hook needs its client switched.
- **Recommended:** the default test plus the representative set; the other hooks inherit the
  same default and the deferred manual row covers the real browser.

## Needs an ADR

None. ADR-016 §6 and D-06-26 decide the behaviour; the mechanism is a query-client default.

## Drift

None.

## Mockups (web)

None required (story: "no new state, no mockup"). For reference only, the existing failure state:
`docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` → state "Save failed".
