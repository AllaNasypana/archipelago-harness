---
artifact_type: context
story: US-05-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T16:57:20Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: f14f8d6a3b0d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 3bd01bc80b2e }
---

# US-05-15-web — Context

## Story in one line

One client listener in the `(protected)` layout re-reads the page when the user returns to the
tab (`visibilitychange` → visible, `focus`, `online`, `pageshow`): it invalidates the TanStack
queries at once and runs `router.refresh()` in a transition, but holds that refresh while the
leave guard is armed, a modal dialog is open or the page's own mutation or re-read is pending
(D-05-18 (1), D-05-19); a clean Edit form remounts with the fresh `version` and keeps the
focus where D-05-23 decides; a paged list or the Goal Details Contributions section keeps its
rows when a background re-read fails (D-05-22). No new screen, no mockup, no new endpoint.

## Sources

### docs/stories/epic-05/decisions.md

#### D-05-18 — Decision

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

#### D-05-18 — Promote

> - **Promote at US-05-15-web HUMAN_ACCEPTANCE:** web pattern 13 (and the D-03-42 rule where it is
>   promoted) gets the rule.

#### D-05-19 — Decision

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-21 — item 1

> 1. The re-read (feedback story 3) is two web stories: the return to the tab with the hold rule
>    (US-05-15-web) and the revision poll (US-05-16-web, after the api endpoint). The hold rides
>    with the first re-read so that no story ships a refresh that loses typed input.

#### D-05-22 — Question (OPEN)

> - **Question:** A failed background re-read keeps the data already shown instead of replacing it
>   with the error block (`hooks/use-paged-list.ts`,
>   `features/contributions/hooks/use-goal-contributions.ts`). Does that also apply to the re-read
>   after the tab's own mutation (a save or delete in this tab), or does that one show the error
>   block as today?

#### D-05-23 — Question (OPEN)

> - **Question:** A clean Edit Goal or Edit Project form remounts with fresh values after a
>   re-read (D-05-19). Where does the keyboard focus go? Proposal: the same field it was on.

### docs/stories/epic-03/decisions.md

#### D-03-41 — Decision

> - **Decision:** Settles the first ADR-019 open detail. A BFF `GET` read route that meets
>   `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
>   session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
>   with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
>   session, ends it only when NestJS or the session row says so, and redirects (Login, Session
>   Expired or back). `useSessionEndedRedirect` stays for mutations, whose routes already ended the
>   session.

#### D-03-42 — Decision (amended by D-05-18)

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

### docs/product/archipelago-business-requirements.md

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-005 — Forms, Dialogs

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### FR-049 — failure, success, inline status

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

NFR-006 and NFR-007 are not quoted: the story adds no screen and no visible element.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §3.3 Concurrent Update Conflict

> - If another tab/session changed the Goal after the dialog opened, reject the stale Save; do not silently overwrite.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Dialogs (focus)

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms (leave)

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### EPIC-03 — Load More failure

> While loading, the rows stay usable and only
>   the button is pending; on a failure the rows stay, one error line appears under the table and
>   the button becomes Try again.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `(protected)` layout: async Server Component; renders `AppShell` with `<SignedOutListener />` (a client leaf that renders `null`) before `children` | `app/[locale]/(protected)/layout.tsx`; `features/auth/components/signed-out-listener`, `hooks/use-signed-out-listener.ts` | precedent for the one listener leaf (D-05-18 "one listener in the (protected) layout") |
| `QueryProvider` (`QUERY_DEFAULTS`: `retry: false`, `refetchOnWindowFocus: false`) and `LeaveGuardProvider` mounted in the root locale layout, above `(protected)` | `providers/query-provider/index.tsx`, `app/[locale]/layout.tsx` | `refetchOnWindowFocus` stays `false` (AC-1); the listener sits under both |
| `LeaveGuard` context: `arm`, `disarm`, `isArmed()` (reads a ref: not reactive, no subscription), `remarkSentinel()` | `providers/leave-guard-context.ts`, `providers/leave-guard-provider/use-leave-guard-state.ts` | "guard armed" for the hold; nothing signals today when it disarms |
| `router.refresh()` replaces the history entry's state and strips the guard's sentinel marker; `remarkSentinel()` puts it back (used by `use-progress-reread`) | `use-leave-guard-state.ts` `remarkSentinel`; `features/goals/hooks/use-progress-reread.ts` | a refresh that runs while a dialog form is armed must remark, or the hold must prevent it |
| Modal dialogs: every one is a Radix `Dialog` — `FormDialog` (open state local per dialog, `useFormDialogState`), `ConfirmDialog` (also `UnsavedChangesDialog`), `Sheet` (mobile navigation) | `components/ui/form-dialog`, `confirm-dialog`, `unsaved-changes-dialog`, `sheet`, `dialog-overlay` | no registry of open dialogs exists; the hold needs one signal |
| `useMutation` call sites: `goals` (goal state, create, edit, update progress), `projects` (state, create, edit), `contributions` (add, edit, delete, restore), `auth` (sign in, register, log out, resend, verify, banner); none sets a `mutationKey` | `features/*/hooks/use-*.ts` | `useIsMutating()` without a filter counts all of them (see Q3) |
| Page-own re-reads, each a local `useTransition` around `router.refresh()`: `use-progress-reread`, `use-goal-state`, `use-update-progress-form`, `use-project-state`, `use-restore-contribution-state`, `use-contribution-form`, `use-stale-edit`, `use-retry-load` | `features/goals/hooks`, `features/projects/hooks`, `features/contributions/hooks`, `hooks/` | none is observable outside its hook; the hold's "a hook's own re-read is pending" needs a shared signal |
| Edit pages: the form is keyed by `version` (`key={goal.version}` / `key={project.version}`); `useStaleEdit` lives above it and survives the remount | `features/goals/components/edit-goal-gate/edit-goal.tsx`, `features/projects/components/edit-project-gate/edit-project.tsx`, `hooks/use-stale-edit.ts` | AC-3: a newer `version` remounts the form with fresh values |
| Edit form focus on mount: `useMountEffect(() => { if (isStale) setFocus('name') })`; otherwise nothing is focused, so a clean remount drops the focus to `body` | `features/goals/hooks/use-edit-goal-form.ts`, `features/projects/hooks/use-edit-project-form.ts`, `hooks/use-mount-effect.ts` | AC-3 / D-05-23: the remount destroys the DOM node, so a kept focus is identified by field name |
| Edit forms under Activity reset in a layout-effect cleanup when hidden | the two edit form hooks; pattern 10a → Forms under Activity | unchanged; a refresh is not a hide |
| `usePagedList.view()`: with data shown, a failed refetch (not a next-page failure) returns `'error'` (the state block replaces the rows) | `hooks/use-paged-list.ts`; callers `use-goal-list`, `use-project-list`, `use-contribution-list`, `use-goal-progress-history` | AC-4 changes this branch for a background re-read |
| Goal Details Contributions section: a failed read is **data** (`{ kind: 'failed' }`), so a failed refetch overwrites the good data and shows Error | `features/contributions/hooks/use-goal-contributions.ts`, `utils/latest-contributions-query.ts`, `utils/contribution-total-query.ts` | AC-4 must keep the last good data |
| `useSessionClearRedirect`: a read meeting `session_*` disarms the guard and `window.location.replace`s to the session clear route (D-03-41) | `hooks/use-session-clear-redirect.ts` | an invalidated query on return can end the page with a dirty form (Q6) |
| `router.refresh()` re-fetches Server Components and merges the payload "without losing unaffected client-side React (e.g. `useState`)"; `refresh` from `next/cache` is Server Actions only | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`, `.../04-functions/refresh.md` | use `useRouter().refresh()` from `next/navigation` (pattern 13) |
| `cacheComponents: true` (Activity keeps hidden pages mounted) | `apps/web/next.config.ts`; `01-app/02-guides/preserving-ui-state.md` | a refresh affects the current route only |
| Range total on the Contributions List (`useContributionRangeTotal`) is a TanStack read but not a paged list | `features/contributions/hooks/use-contribution-range-total.ts` | outside AC-4's wording (Q5) |

No BFF route, no OpenAPI change and no `dependency_spec` (`depends_on: null`). The revision poll
is US-05-16-web.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does the listener live? | A client leaf in `(protected)/layout.tsx`, beside `SignedOutListener`; the layout stays a Server Component | D-05-18; `layout.tsx`; pattern 08 |
| R2 | Does `refetchOnWindowFocus` change? | No, it stays `false`; the listener invalidates instead | D-05-18, AC-1 |
| R3 | Which API refreshes the server-read parts? | `useRouter().refresh()` from `next/navigation`, in `startTransition` | pattern 13 row "Re-read server data"; `use-router.md` |
| R4 | Are pages outside `(protected)` covered? | No: `(auth)`, `(onboarding)`, `(public)` keep today's behavior | story AC-1 |
| R5 | Are queries held too? | No: TanStack queries are invalidated at once; only `router.refresh()` waits | D-05-19, AC-2 |
| R6 | What happens to a clean Edit page with a newer `version`? | The `key={version}` form remounts with the fresh values; `useStaleEdit` state survives | D-05-19; `edit-goal.tsx`, `edit-project.tsx` |
| R7 | Is a held refresh repeated per trigger? | No: it runs once when every hold has ended | D-05-19 "it runs once" |
| R8 | Is a failed re-read retried on its own? | No: D-03-42 `retry: false` stays; the next trigger re-reads | D-03-42, D-05-18 |
| R9 | Do the Update Progress dialog's own re-read and the stale Save path change? | No: the dialog holds the refresh while open; its 409 re-read stays its own (ADR-012 Web) | D-05-19; ADR-012; EPIC-05 §3.3 |
| R10 | New strings? | None expected; any new one gets `en` + `uk` (pattern 10 then joins the rules) | story; AGENTS.md §1 |
| R11 | Where is the D-03-42 rule promoted today? | `apps/web/docs/patterns/05-context.md` line 10 (`QueryClient` bullet); D-05-18's Promote touches it and pattern 13 at HUMAN_ACCEPTANCE | `05-context.md`; D-05-18 Promote |
| R12 | Cross-browser checks? | Deferred to US-05-20-ops (`tests.md` → Deferred manual checks) | story Notes; stage contract → Manual checks |

## Questions for the human

### Q1 [states] — blocking (D-05-22)

- **Question:** A failed **background** re-read (return to the tab) keeps the rows shown (AC-4).
  Does a failed re-read **after the tab's own mutation** (a save, delete or restore in this tab)
  also keep the rows, or does it show the error block as today?
- **Why it matters:** `usePagedList.view()` and `useGoalContributions` cannot tell the two
  re-reads apart today; (b) needs the listener's invalidation marked as background, (a) changes
  one branch for every refetch. It decides tests for 4 lists and the Contributions section.
- **Recommended:** (b) the error block as today after the own mutation. The tab knows its rows
  are out of date: FR-049 makes "the closed dialog with refreshed data" the confirmation and
  ADR-016 §6 invalidates "so the user sees the authoritative state"; keeping old rows would
  show a stale list as that confirmation. A background re-read keeps the rows because they may
  still be current. Alternative (a): one rule for every failed refetch, simpler code. Either
  way a failed background re-read shows no toast: it is not the user's action (FR-049).

### Q2 [a11y] — blocking (D-05-23)

- **Question:** When a re-read remounts a clean Edit Goal or Edit Project form, where does the
  keyboard focus go?
- **Why it matters:** the remount destroys the focused input; without a rule the focus falls to
  `body` (NFR-005 visible focus, keyboard operation). Today only the stale path focuses Name.
- **Recommended:** the same field it was on, found by its field name (`setFocus(name)`), only
  when the focus was inside the form before the refresh; focus elsewhere (back link, sidebar) is
  left alone. No announcement and no new string: the form is clean, nothing typed is lost.

### Q3 [scope] — non-blocking

- **Question:** "A mutation is pending" (D-05-19): any pending TanStack mutation, or only those
  of `goals`, `projects` and `contributions` (story Notes)?
- **Why it matters:** only the second needs new `mutationKey`s on about 11 hooks.
- **Recommended:** any pending mutation (`useIsMutating()` with no filter): the auth mutations
  end in a navigation or reload anyway, and no key has to be added.

### Q4 [scope] — non-blocking

- **Question:** Does every open Radix modal hold the refresh — `FormDialog`, `ConfirmDialog`,
  `UnsavedChangesDialog` and the mobile navigation `Sheet` — while menus and popovers
  (`DropdownMenu`, `Select`, `DatePicker`, `Tooltip`) do not?
- **Why it matters:** decides where the "dialog open" signal is raised (the shared primitives).
- **Recommended:** yes: every Radix `Dialog` holds (one place: the shared primitives); popovers
  and menus do not, as a clean form loses nothing and a dirty one is held by the guard.

### Q5 [acceptance] — non-blocking

- **Question:** AC-1 "re-reads its data once": `visibilitychange` and `focus` (and `pageshow`)
  usually fire together on return. Do triggers that arrive while a re-read is due or running
  merge into that one re-read, with no time throttle beyond it? And is the Contributions List
  range total (a TanStack read, not a paged list) under AC-4?
- **Why it matters:** the test of AC-1 counts invalidations and refreshes; AC-4's scope.
- **Recommended:** yes, merge; no extra throttle. The range total keeps today's behavior (AC-4
  names only paged lists and the Contributions section).

### Q6 [states] — non-blocking

- **Question:** Queries are not held (D-05-19). On return with an ended session and a changed
  form, the invalidated query meets `session_*` and D-03-41 replaces the page (the guard is
  disarmed first), so the typed input is lost. Is that accepted?
- **Recommended:** accept: the session is gone, so the save would fail too; D-03-41 stays the
  rule and this story does not change it.

## Needs an ADR

None. D-05-18 amends D-03-42 within the epic decisions; no project-wide convention is open.

## Drift

- D-03-42 "A failed read shows its failure at once" and README → Messages "a state block …
  replaces the content for … load Error" vs story AC-4 (a failed background re-read keeps the
  rows): the later epic decision governs this story (D-05-18, D-05-22); the Promote of D-05-18
  at HUMAN_ACCEPTANCE should carry the AC-4 rule into pattern 05/13 with it. README → EPIC-03 →
  Load More already keeps the rows on a Load More failure.

## Mockups (web)

None: the pages look as they do; no state is added (story "UI").
