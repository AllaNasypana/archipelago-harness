---
artifact_type: context
story: US-05-16-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-14T19:03:24Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/epic-context.md, version: 3 }
  - { path: docs/stories/epic-05/decisions.md, version: 17 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: ebd7a4510479 }
feedback:
  - { at: 2026-12-14T19:03:05Z, from: CONTEXT, key: rework }
---

# US-05-16-web — Context

## Story in one line

While a `(protected)` tab is visible and online, poll the caller's Workspace revision through a
new BFF `GET` (US-05-13-api's `GET /api/v1/workspace/revision`) and, when it differs from the last
value the tab saw, run the existing return re-read of US-05-15-web (queries at once, the
`router.refresh()` under the D-05-19 hold) — D-05-18 (2), D-05-19, D-05-20, D-05-24.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### FR-049 — failure

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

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
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-20

> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

#### D-05-24 (OPEN)

> - **Question:** How often is the Workspace revision polled? Proposal: 5 s, paused while the tab
>   is hidden or offline.

#### D-05-24 — decision

> - **Decision:** Every 5 seconds while the tab is visible and online; no poll while the tab is
>   hidden or offline. On return to the tab no extra immediate poll: the return re-read
>   (US-05-15-web) already runs, and the next poll follows 5 s later.

#### D-05-28

> - **Decision:** A failed poll: no redirect, no toast, nothing on the page changes, polling goes on.
>   The BFF route still answers `401 { code }` as D-03-41 prescribes; only the client reaction
>   differs. The next user read or mutation meets the ended session and redirects as today. An
>   exception to D-03-41's client reaction for this background read only, like D-04-28 (pattern 07):
>   a background poll never drops typed input.

### docs/stories/epic-03/decisions.md

#### D-03-41

> - **Decision:** Settles the first ADR-019 open detail. A BFF `GET` read route that meets
>   `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
>   session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
>   with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
>   session, ends it only when NestJS or the session row says so, and redirects (Login, Session
>   Expired or back). `useSessionEndedRedirect` stays for mutations, whose routes already ended the
>   session.

#### D-03-42

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

## Existing code

Dependency contract (US-05-13-api `spec.md`, read it whole): `GET /api/v1/workspace/revision`,
operation `getWorkspaceRevision`, no path/query/body parameter, `200 { revision }` with
`Cache-Control: no-store`; `revision` is a decimal string (`^[0-9]+$`), opaque, compared for
equality only; errors `401 session_invalid` / `session_expired`, `500 internal_error`. It changes
at the commit of any write of the Workspace, the tab's own writes included. No vector set (no
input). Mutation responses do not carry the revision (its Out of scope).

| What                                                                      | Where (`apps/web/src/…` unless stated)                                                            | Use                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GetWorkspaceRevisionData`, `WorkspaceRevisionResponseDto` (generated)    | `packages/api-client/src/generated/types.gen.ts`                                                  | Type-only import in the adapter; path `satisfies GetWorkspaceRevisionData['url']`                                                                                                                                                                                                                                                                 |
| `PageRereadListener`, `usePageReread`                                     | `components/layout/page-reread-listener/` (rendered in `app/[locale]/(protected)/layout.tsx`)     | Extend: the poll is one more trigger of `onTrigger` (module map: "US-05-16-web adds the revision poll to it"). `onTrigger` drops a trigger while `phase !== 'idle'` (a re-read already due or running): what a revision change during a running re-read does, and how the baseline moves then, is for SPECIFICATION                               |
| `markActiveQueries`, `page-reread-store` (holds, marks)                   | `components/layout/page-reread-listener/mark-active-queries.ts`, `lib/utils/page-reread-store.ts` | Reuse unchanged: the same hold (AC-1) and the background-failure marks (D-05-22)                                                                                                                                                                                                                                                                  |
| `useRereadHold`, `useRefreshTransition`, `useBackgroundFailure`           | `hooks/`                                                                                          | Reuse; a failed background re-read keeps data shown (pattern 13)                                                                                                                                                                                                                                                                                  |
| `subscribeDocumentHidden`, `getDocumentHidden`, `getServerDocumentHidden` | `lib/utils/document-hidden.ts`                                                                    | Reuse for "hidden" (AC-2). No `navigator.onLine` helper exists yet; the listener only subscribes `online`                                                                                                                                                                                                                                         |
| `GET /api/weeks/today` route + `getToday` adapter                         | `app/api/weeks/today/route.ts`, `lib/api/get-today.ts`                                            | Template for the new route `app/api/workspace/revision/route.ts` and adapter `lib/api/get-workspace-revision.ts`: `getLiveAccessToken`, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure` with the two `401` codes, 200 body shape-checked, `bffErrorResponse` (never `sessionFailureResponse`), `Cache-Control: no-store` |
| `route.spec.ts`, `route.int-spec.ts` of `weeks/today`                     | `app/api/weeks/today/`                                                                            | Test template (pattern 12: int spec stubs `fetch`, seeds `createSession`)                                                                                                                                                                                                                                                                         |
| `useSessionClearRedirect`                                                 | `hooks/use-session-clear-redirect.ts`                                                             | The D-03-41 client reaction; it `disarm()`s the leave guard and replaces the page (see Q2)                                                                                                                                                                                                                                                        |
| `QueryProvider` defaults `retry: false`, `refetchOnWindowFocus: false`    | `providers/query-provider/index.tsx`                                                              | Unchanged (D-05-18, D-03-42)                                                                                                                                                                                                                                                                                                                      |
| Mutations                                                                 | every non-auth mutation is a `useMutation` (`features/goals`, `projects`, `contributions` hooks)  | The mutation cache sees the tab's own writes (input for the "no doubled re-read" design)                                                                                                                                                                                                                                                          |

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                   | Source                                                  |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| R1  | Where does the poll live?                                      | In the existing `(protected)` listener, one per tab; no new feature (`workspaces` web feature is an EPIC-09 candidate)                                                   | module map → Web features, shared re-read line; D-05-18 |
| R2  | What does a revision change re-read?                           | Exactly what the return re-read does: every query invalidated at once, one `router.refresh()` in a transition after the hold ends                                        | story AC-1; D-05-18; D-05-19; pattern 13                |
| R3  | Does the BFF route take a Workspace ID or any parameter?       | No; the api resolves the Workspace from the session                                                                                                                      | ADR-011 Resolution; US-05-13-api spec → Request DTO     |
| R4  | How does the route answer an ended session?                    | `401 { code }` through `bffErrorResponse`, no session or cookie change; renewal of the access token allowed                                                              | D-03-41; pattern 07, 11                                 |
| R5  | Does a failed poll or a failed revision re-read show a toast?  | No toast; the data shown stays (background re-read)                                                                                                                      | story AC-3; D-05-22; FR-049                             |
| R6  | How is `revision` compared?                                    | As an opaque string for equality, never as a number                                                                                                                      | US-05-13-api spec → Response DTO                        |
| R7  | How is the tab's own write kept from causing a second re-read? | Settled at SPECIFICATION (story Notes); the api returns no revision with a mutation (US-05-13-api Out of scope), so the web must infer it (e.g. from the mutation cache) | story Notes; US-05-13-api spec                          |
| R8  | New strings?                                                   | None expected; a new one gets `en` + `uk` (then pattern 10 applies)                                                                                                      | story; AGENTS.md §1                                     |
| R9  | Next.js API for the route                                      | Route Handler `GET` export: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`, `…/03-api-reference/03-file-conventions/route.md`     | contract → Web                                          |
| R10 | Cross-window checks                                            | Deferred to US-05-20-ops (Deferred manual checks of `tests.md`)                                                                                                          | story Notes; stage contract → Manual checks             |

## Questions for the human

### Q1 [states] — blocking

- **Question:** D-05-24 is OPEN: how often is the revision polled while the tab is visible and
  online, and is it read at once when the tab turns visible/online again?
- **Why it matters:** AC-2 says polling resumes "at the interval D-05-24 decides"; the timer, its
  tests (fake timers) and the US-05-20-ops checks depend on the number.
- **Recommended:** 5 s (D-05-18 (2) "about every 5 seconds"), no poll while `document.hidden` or
  offline; on return no extra immediate poll, since the return re-read of US-05-15-web already runs
  and the next tick follows 5 s later (see Q3).

### Q2 [bff] — blocking

- **Question:** When a poll answers `401 session_invalid | session_expired | session_missing`,
  does the tab redirect through `/api/session/clear` (D-03-41, as every BFF `GET` read) or is it a
  failed poll that "changes nothing on the page" (AC-3)?
- **Why it matters:** `useSessionClearRedirect` disarms the leave guard and replaces the page, so a
  background poll would drop typed input with no user action; pattern 07 already has the exception
  "a background hint read inside an open form dialog never redirects" (D-04-28).
- **Recommended:** a failed poll: no redirect, no toast, nothing changes; polling continues. The
  next user read or mutation meets the ended session and redirects as today (D-03-41,
  `useSessionEndedRedirect`). Keeps AC-3 literal and the typed input safe.

### Q3 [states] — non-blocking

- **Question:** Which revision is the baseline: the first poll after the page loads, and after a
  return re-read (US-05-15-web) the next poll's value, adopted without a re-read?
- **Why it matters:** a change made while the tab was hidden is already shown by the return
  re-read; without resetting the baseline the first poll after return re-reads a second time.
- **Recommended:** yes to both: the first value read after load and after each return trigger is
  adopted silently; only a later difference re-reads. The same idea is the candidate for the tab's
  own writes (R7), settled at SPECIFICATION.

## Needs an ADR

None. D-05-18 and D-05-20 are the owner's decisions; the BFF route follows patterns 07 and 11.

## Drift

- `docs/adr/ADR-011-workspace-scoping.md` has no revision amendment yet, though D-05-20 (Owned by
  US-05-13-api) assigns it to that story's acceptance; the module map already lists the revision.
  Not blocking: D-05-20 is the owner's approval and this story only reads the revision.
- D-05-18 amends D-03-42 without editing EPIC-03's file; D-05-18 wins for the re-read only.

## Mockups (web)

None: no new screen and no mockup state (story).

## Feedback addressed

| Re-entry                                    | Change                                                                                                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REWORK — FR-049 "failure and success" quote | The two bullets are not adjacent in the BRD (the 10-second bullet sits between them); split into `FR-049 — failure` and `FR-049 — success`, each copied verbatim |
