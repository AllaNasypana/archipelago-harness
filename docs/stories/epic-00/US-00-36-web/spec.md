---
artifact_type: specification
story: US-00-36-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-19T22:14:44Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-19T22:11:00Z, from: HUMAN_INPUT, comment: 'a' }
risk: normal
---

# US-00-36-web — Fail a save at once when the browser is offline

## Summary

Today TanStack Query pauses a mutation while the browser is offline and sends it by itself when
the connection returns (NFR-003 cont., ADR-016 §6 broken). One mutation default in the shared
query client makes every `useMutation` run its request at once offline: the request's existing
`catch` turns the network rejection into its failure value, and each form or action shows the
failure it already has (D-06-26). Four hooks that re-read the page with `router.refresh()` after
a failed call skip that re-read while offline (owner, option (a)), so the failure and the
entered values stay on screen. Reads keep their defaults (D-03-42).

`risk: normal`: no session, cookie, BFF route or token handling changes (story Notes).

## Acceptance criteria

- **AC-1** Given the browser is offline, when the user submits a create or edit form or dialog,
  then the request runs at once and fails: the submit leaves its pending state, the form shows
  its existing failure toast (page form) or in-dialog failure `Banner` (form dialog), and Submit
  and Cancel are usable again. _(D-06-26, ADR-016 §6, FR-049; story AC-1)_
- **AC-2** Given that failure, then the form or dialog stays open with the entered values (Update
  Progress included); Cancel leaves without a question, any other exit asks Stay on Page /
  Discard Changes. _(D-06-26, FR-050, EPIC-06 §4.3, §9; story AC-2; owner option (a))_
- **AC-3** Given that failed attempt, when the connection returns, then no write request
  (POST/PUT/PATCH/DELETE) is sent until the user submits again; GET re-reads (D-05-18), the
  revision poll (D-05-24), refetch on reconnect and invalidation stay as they are.
  _(D-06-26, NFR-003 cont., D30, ADR-016 §6, C1; story AC-3)_
- **AC-4** Given the browser is offline, when the user runs any other action that changes data
  (Archive, Restore, Complete, Reopen, Delete, Log out, Resend verification), then it fails at
  once with its existing failure toast or dialog alert, the page is not reloaded, the action can
  be run again, and no write request is sent when the connection returns.
  _(D-06-26, NFR-003 cont., ADR-016 §6, C1; story AC-4; owner option (a))_
- **AC-5** Given a connection, then every save and action behaves as today (the four hooks still
  re-read the page after a failure); queries keep `retry: false` and
  `refetchOnWindowFocus: false`. _(D-03-42; story AC-5)_

## Out of scope

- Reads and their defaults (D-03-42, D-05-18, D-05-24); an offline indicator, a queue, a draft
  store (story Notes, clarification Out of scope).
- New strings, UI states or mockups (story UI/Strings; D-06-26: no offline-specific text).
- The Server Functions `set-sidebar-cookie` and `set-locale-cookie` (context R6).
- BFF route handlers, `lib/api`, the api contract (context R5).
- `experimental.useOffline` (Next.js): not chosen by the owner; experimental and app-wide
  (`next/dist/docs/01-app/02-guides/offline-support.md`, `.../05-config/01-next-config-js/useOffline.md`).
- The return re-read of `usePageReread` on window `focus` / `visibilitychange` / `pageshow`
  while offline (pre-existing, D-05-18): see Open points.
- FR-051, NFR-004…007: nothing they govern is added or changed (context R8).

## Design — web

### Mechanism

- **File:** `apps/web/src/providers/query-provider/index.tsx`
- **Change:** `QUERY_DEFAULTS` gains `mutations: { networkMode: 'always' }`; `queries` unchanged
- **Doc comment:** names both: reads (D-03-42) and mutations never paused offline (D-06-26)
- **Why it works:** `retryer.ts` `canFetch`: `networkMode` `'online'` (default) needs `onlineManager.isOnline()`; `mutation.ts` sets `isPaused = !retryer.canStart()`; with `'always'` `canStart` is true, so `mutationFn` runs (query-core 5.107.1)
- **Not `'offlineFirst'`:** `retryer.ts` `canContinue` still requires `'always'` or online, so it can pause
- **No resend:** `mutationCache.ts` `resumePausedMutations` continues only `state.isPaused` mutations; none is paused any more. No `retry` key added (mutations already do not retry, context R4)
- **`onSettled` awaits:** hooks that await `invalidateQueries` in `onSettled` still settle at once offline: `queryClient.ts` `refetchQueries` does not wait for a fetch that starts paused (`fetchStatus === 'paused'`)
- **Hooks:** no hook sets `networkMode` or `retry` (context, Existing code); all 20 inherit it

### Request audit (every non-GET `requests/*.ts` a hook calls)

Each wraps `fetch` in `try … catch` and returns its failure value (pattern §7, §8 request row);
none is in scope for repair.

- **auth:** `postSignIn`, `postRegister`, `postPasswordReset`, `postConfirmPasswordReset` → `{ ok: false, kind: 'unexpected' }`; `postSignOut` → `'failed'` (not `'signed-out'`); `postResendVerification` → `{ kind: 'unexpected' }`; `postVerifyEmail` → `'server_error'`; `postDismissUnverifiedBanner` → `'failed'`
- **projects:** `postCreateProject`, `patchUpdateProject`, `postProjectTransition` → `{ kind: 'unexpected' }`
- **goals:** `postCreateGoal`, `patchUpdateGoal`, `patchUpdateGoalProgress`, `postGoalTransition` → `{ kind: 'unexpected' }`
- **contributions:** `postCreateContribution`, `patchUpdateContribution`, `deleteRemoveContribution`, `postRestoreGoal`, `postRestoreProject` → `{ kind: 'unexpected' }`
- **focus:** `postConfirmPlan`, `putSavePlan` → `{ kind: 'failed' }`

### Offline failure without a page re-read (owner option (a))

Why: offline, `router.refresh()` becomes a full page load in Next.js 16.4.5 with
`experimental.useOffline` off (`next.config.ts`): `fetchServerResponse` falls back to browser
navigation on a rejected fetch (`router-reducer/fetch-server-response.js`) →
`completeHardNavigation` (`app-router-state.js`) → `location.assign`; the failure message and
the values are lost. Only these four mutation hooks refresh after a failed call; the other
`router.refresh()` callers (`use-contribution-form` on a Goal refusal, `use-stale-edit` on
`409`, `use-resend-verification` on `already_verified`, `use-weekly-plan-edit` / `-create` after a
save) run only on a server answer.

Rule, for each hook: when the call's outcome is `unexpected` and `navigator.onLine` is `false`,
read in the call's own handler after the outcome arrives (pattern §13: a `window` read in a hook,
never during render), the hook does not call `router.refresh()` and settles at once as the
re-read edge would against the page as shown (unchanged). Any other outcome, and every outcome
online, keeps today's re-read (AC-5). Inline `navigator.onLine`, no new helper (the
`getOnline` of `components/layout/page-reread-listener` is that component's own file, §8).

- `use-project-state` (`run`): Archive: `hasArchiveError` true, dialog stays open, focus stays in it. Restore: toast `errors.unexpected`, no focus move. Both: `pending.current` not set, lock released, `isBusy` false, a new call is accepted
- `use-goal-state` (`run`): Archive / Complete: `hasDialogError` true, dialog stays open. Restore / Reopen: toast `errors.unexpected`, no focus move. All: `pending.current` not set, `busyAction` set to `null` in `run`, lock released, `isBusy` false, a new call is accepted
- `use-restore-contribution-state` (`run`): toast `errors.unexpected` shown at once (`showErrorToast`), `clearCall()` (`pending` null, lock released), focus stays on the clicked button, a new call is accepted
- `use-update-progress-form` (`onSettled`): `reread('settle')` is not called; `save` sets `hasSaveFailed` (in-dialog `Banner`) and focuses Submit as today; `kind` stays `null`, so `isBusy` is false once the mutation settles; values and the armed guard stay (no refresh, so no sentinel re-mark is needed)

ADR-016 §6 (authoritative state after an ambiguous failure) is still met: `onSettled` keeps its
invalidations, and the server-rendered part arrives with the `online` re-read of
`usePageReread` (D-05-18), which waits while a hold is left — a modal open, the leave guard
armed, a mutation or a page-own refresh pending (pattern §13).

### Existing failure per representative (C2; unchanged code)

- **Page form: Save Changes, `use-plan-form` (edit)** → `failed`: `errorToast.show` `focus.plan.form.saveFailed` / `saveFailedText`; `isSaving` false, lock released, `handleCancel` works (`usePlanForm` `onSubmit`)
- **Dialog form: Add Contribution, `use-contribution-form`** → `unexpected`: `hasSaveFailed` true (in-dialog `Banner`), focus on submit; `isBusy` false; guard armed by `useUnsavedChangesGuard(hasChanges, close, 'dialog')`; `onSettled` invalidates `CONTRIBUTIONS_QUERY_KEY` (a read)
- **Transition: Archive, `use-project-state`** → `unexpected`: per the table above
- **Auth action: Log out, `use-log-out`** → `'failed'`: `showErrorToast` `errors.unexpected`; lock released; no `window.location.replace`

The leave guard (`useUnsavedChangesGuard`, `useLeaveGuard`) is unchanged; AC-2 holds because
the submit is no longer pending once the failure value arrives.

### Route, Components, Form, Strings, Design, Accessibility

No route, component, form field, schema, string key, mockup, token or focus rule changes; each
form and action keeps its existing failure state and focus target (story UI/Strings; README
Foundations → Messages, Forms). No Next.js API is added (`router.refresh()` is only skipped:
`next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).

### BFF and data

No route handler or session effect changes. After the failure, existing hooks invalidate their
queries; offline those queries pause under their own (unchanged) `networkMode` and refetch
when the connection returns — reads, allowed by C1.

## Tests

Every offline hook test uses `new QueryClient({ defaultOptions: QUERY_DEFAULTS })`, sets
`onlineManager.setOnline(false)` and `navigator.onLine` to `false` (`Object.defineProperty`
configurable getter, as `network-online.spec.ts` does), restores both in `afterEach`
(`setOnline(true)`, `Reflect.deleteProperty(navigator, 'onLine')`), and stubs `fetch` to reject
with `TypeError` for writes. "Online again" = `setOnline(true)`, the getter back to `true`,
a flush. The last two cases follow the table (too long for a row).

| Case                            | Level                                            | The test asserts                                                                                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mechanism, AC-5                 | component (`query-provider/index.spec.tsx`)      | `getDefaultOptions().mutations` matches `{ networkMode: 'always' }`; `queries` still matches (existing "reads never retry on their own and never refetch on window focus …" kept)                                                            |
| AC-1, AC-2, AC-3: page form     | unit (`use-plan-form.spec.tsx`, edit mode)       | one PUT; the `saveFailed` toast; `isSaving` false; rows keep the edited values; online again: no further non-GET `fetch`; a second submit sends a second PUT                                                                                 |
| AC-1, AC-2, AC-3: dialog form   | unit (`use-contribution-form.spec.tsx`)          | one POST; `hasSaveFailed` true; `isBusy` false; values unchanged; `handleCancel` closes; `handleDismiss` asks (guard armed); online again: no further non-GET `fetch`                                                                        |
| AC-1, AC-2: Update Progress     | unit (`use-update-progress-form.spec.tsx`)       | one PATCH; `refresh` not called; `hasSaveFailed` true; `isBusy` false; progress and note kept; online again: no further PATCH; a second submit sends a second PATCH                                                                          |
| AC-4: Project Archive / Restore | unit (`use-project-state.spec.tsx`)              | Archive: one POST, `hasArchiveError` true at once, `dialogOpen` true, `isBusy` false, `refresh` not called. Restore: toast `errors.unexpected`, `refresh` not called. Each: a second call sends a second POST; online again: no further POST |
| AC-4: Goal Archive / Reopen     | unit (`use-goal-state.spec.tsx`)                 | Archive: `hasDialogError` true, dialog open; Reopen: toast `errors.unexpected`. Each: one POST, `refresh` not called, `busyAction` null, `isBusy` false, a second call sends a second POST; online again: no further POST                    |
| AC-4: Restore Goal from a row   | unit (`use-restore-contribution-state.spec.tsx`) | one POST; toast `errors.unexpected` at once; `refresh` not called; `pending` null; focus on the clicked button; a second call sends a second POST; online again: no further POST                                                             |
| AC-4: auth                      | unit (`use-log-out.spec.tsx`)                    | one POST; `errors.unexpected` toast; `isPending` false; no `window.location.replace`; online again: no further POST                                                                                                                          |
| AC-5 online save                | unit (`use-plan-form.spec.tsx`)                  | under `QUERY_DEFAULTS`, online, a changed edit sends one PUT and calls `onSaved` once                                                                                                                                                        |

AC-5, online failure still re-reads — existing unit tests, kept: `use-project-state.spec.tsx` "keeps the dialog open with the alert and re-reads once when the page still shows Active (AC-3)"; `use-goal-state.spec.tsx` "shows a destructive toast now, re-reads once and does not retry on a failure (AC-3)"; `use-restore-contribution-state.spec.tsx` "shows the destructive unexpected toast after the re-read for %s (AC-4)"; `use-update-progress-form.spec.tsx` "after %s flags the failure, stays open and settles the queries".

Real browser, AC-1…AC-4 — manual, deferred: DevTools Offline → Save Changes of a plan, Add Contribution, Update Progress, Archive a Project, Restore from a Contribution row, Log out → each shows its failure at once, values kept, no page load → Online → Network panel shows no POST/PUT/PATCH/DELETE; GETs allowed. A full page load right after a window focus with no dialog or changed form open is the pre-existing focus re-read: record it apart. Evidence: Network panel per action.

## Open points

- Pre-existing, not in scope (owner chose (a) knowing it): offline, `usePageReread` starts a
  re-read on window `focus`, `visibilitychange` and `pageshow` with no online check; with no hold
  left (§13) its `router.refresh()` also becomes a full page load. Before this story a paused
  mutation held it; now nothing is paused. A dialog or a changed form holds it, so AC-1/AC-2
  values are safe; a Log out or a row Restore tried after a window focus may meet it. Candidate
  for a follow-up story.
- An `unexpected` caused by a network failure while `navigator.onLine` is `true` (flaky link)
  keeps today's re-read; not changed by this story.
- Promotion at HUMAN_ACCEPTANCE: `apps/web/docs/patterns/05-context.md`, the `QueryProvider` line
  "mutations unchanged, so they do not retry" → mutations `networkMode: 'always'`, never paused
  offline (D-06-26); `apps/web/docs/patterns/13-browser-navigation.md`: a page-own
  `router.refresh()` after a failed call is skipped while `navigator.onLine` is `false`.
- The other hooks are covered by the inherited default and the deferred manual row (C2).

## Feedback addressed

- **B1 (HUMAN_INPUT, answer "a")** → option (a) taken: Design → "Offline failure without a page
  re-read" (rule and per-hook outcome for the four hooks), AC-2/AC-4/AC-5 refined, Tests rows for
  `use-update-progress-form`, `use-project-state`, `use-goal-state`,
  `use-restore-contribution-state` plus the existing online failure specs kept, manual row widened;
  options (b) and (c) and the BLOCKED status removed; the focus re-read stays a non-blocking Open
  point; §13 added to the promotion.
