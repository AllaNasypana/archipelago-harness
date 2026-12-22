---
artifact_type: implementation_plan
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:19:07Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/spec-review.md, version: 1 }
---

# US-00-36-web — Plan

## Approach

One key in the shared query client, `mutations: { networkMode: 'always' }` in `QUERY_DEFAULTS`,
makes all 20 `useMutation` hooks run their request at once offline; each request's existing
`catch` returns its failure value and each hook shows the failure it already has (spec Design →
Mechanism, Request audit). Four hooks call `router.refresh()` after an `unexpected` outcome, which
offline becomes a full page load; each gets one inline guard that skips the refresh when
`navigator.onLine` is `false` and settles its own state (spec → "Offline failure without a page
re-read"). Nothing else changes: no route, string, component, request file or helper (the
reviewer's F3 inline-versus-helper choice stays inline, as the spec states).

## Changes

| # | File (modify) | What and why | AC |
| - | ------------- | ------------ | -- |
| 1 | `apps/web/src/providers/query-provider/index.tsx` | `QUERY_DEFAULTS` gains `mutations: { networkMode: 'always' }`; `queries` untouched; the doc comment names reads (D-03-42) and mutations never paused offline (D-06-26) | AC-1…AC-4 |
| 2 | `apps/web/src/features/projects/hooks/use-project-state.ts` | In `run`, after `outcome` and the `session_ended` / visit checks: when `outcome.kind === 'unexpected' && !navigator.onLine`, set `hasArchiveError` (archive) or `showToast` `errors.unexpected` (restore), then `return` before `pending.current` / `startRefresh`; `finally` releases the lock | AC-4 |
| 3 | `apps/web/src/features/goals/hooks/use-goal-state.ts` | Same guard in `run` after the `unexpected` branch sets `hasDialogError` (archive, complete) or the toast (restore, reopen): also `setBusyAction(null)` and `return` before `pending.current` / `startRefresh` | AC-4 |
| 4 | `apps/web/src/features/contributions/hooks/use-restore-contribution-state.ts` | In `run`, after the `session_ended` check: when `result.kind === 'unexpected' && !navigator.onLine`, `showToast` `errors.unexpected` and `return clearCall()` (pending null, lock released); no `outcome.current`, no `startRefresh`; focus stays on the clicked button | AC-4 |
| 5 | `apps/web/src/features/goals/hooks/use-update-progress-form.ts` | In `mutation.onSettled`, the `unexpected` branch calls `reread('settle')` only while `navigator.onLine`; `field_errors` still re-reads; both invalidations still return. `save` is untouched (`hasSaveFailed`, focus on Submit) | AC-1, AC-2 |

No other file changes: `use-plan-form`, `use-contribution-form`, `use-log-out`, the other hooks and all
`requests/*.ts` inherit the default (spec Request audit: each already has a `catch`).

## Impact

- Every `useMutation` (20 hooks) now runs offline instead of pausing; sign-in, register and reset
  forms inherit it (`risk: normal`, no session or cookie change).
- Automatic mutations (R7, review F2): `use-verify-email` on page open and
  `use-unverified-banner` dismiss now end at once offline in `'server_error'` / `'failed'`
  instead of pausing and being sent later. Intended, same default; the manual row records it.
- Existing specs: `navigator.onLine` is `true` in jsdom, so every existing online test keeps its
  expectation; no existing test needs `update`. Specs that build `new QueryClient({ defaultOptions:
  QUERY_DEFAULTS })` now also get mutation `networkMode: 'always'`, which equals online behaviour.
- Pre-existing, unchanged: the return re-read of `usePageReread` on focus offline (spec Open
  points). Online failure keeps today's re-read (four existing tests listed below are kept).
- Promotions at HUMAN_ACCEPTANCE (not edited here, `apps/web/AGENTS.md` and docs are not ours):
  05-context `QueryProvider` line (mutations `networkMode: 'always'`), 13-browser-navigation (page-own
  `router.refresh()` after a failed call skipped while offline); review F4: record the owner's
  option (a) as an epic decision.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 5 | context / providers | `QueryProvider` stays the one client with `QUERY_DEFAULTS`; no new provider or context: #1 |
| 7 | BFF errors | Failure values of every request stay as audited; hooks keep `unexpected` / `failed` handling; no new code or string: #2–#5 |
| 8 | file roles | Only a provider file and four hook files change; no helper, type or util added; the `navigator` read sits in a hook handler: #1–#5 |
| 12 | tests | `vi.mock` for `next/navigation`; toasts dismissed in `afterEach` and awaited with `waitFor`; `navigator.onLine` stubbed as in `network-online.spec.ts` |
| 13 | browser APIs | `window`/`navigator` read only inside a handler, never during render (the read is in `run` / `onSettled`): #2–#5; `router.refresh()` stays the re-read API |

Opened beyond `rules`: `13-browser-navigation.md` (binds #2–#5).

## Migration

None.

## Decisions

- `networkMode: 'always'` (not `'offlineFirst'`, which can still pause in `canContinue`): query-core
  5.107.1 `retryer.ts`; spec Mechanism. TanStack option, no new library, no ADR needed (reads
  unchanged, D-06-26 is the epic decision).
- Inline `!navigator.onLine` in four hooks, no shared helper (spec; `getOnline` belongs to the
  page-reread listener). Revisit only if a fifth caller appears.
- Next.js: `router.refresh()` is only skipped, no API added; cite
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`
  (exists). `experimental.useOffline` rejected by the owner (spec Out of scope).

## AC → test matrix

All unit/component tests use `new QueryClient({ defaultOptions: QUERY_DEFAULTS })`,
`onlineManager.setOnline(false)`, a `navigator.onLine` getter returning `false`, and a `fetch`
stub rejecting with `TypeError` for writes; both restored in `afterEach`. Cases follow spec → Tests.

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-5 | component | apps/web/src/providers/query-provider/index.spec.tsx | `mutations` default matches `{ networkMode: 'always' }`; `queries` still `retry: false`, `refetchOnWindowFocus: false` (existing case kept) |
| AC-1, AC-2, AC-3 | unit | apps/web/src/features/focus/hooks/use-plan-form.spec.tsx | edit mode offline: one PUT, `saveFailed` toast, `isSaving` false, rows keep values, `handleCancel` calls `onCancel` (review F1), online again: no further non-GET `fetch`, second submit sends a second PUT |
| AC-5 | unit | apps/web/src/features/focus/hooks/use-plan-form.spec.tsx | online under `QUERY_DEFAULTS`: changed edit sends one PUT, `onSaved` once |
| AC-1, AC-2, AC-3 | unit | apps/web/src/features/contributions/hooks/use-contribution-form.spec.tsx | one POST, `hasSaveFailed` true, `isBusy` false, values kept, `handleCancel` closes, `handleDismiss` asks (guard armed), online again: no further non-GET |
| AC-1, AC-2, AC-3 | unit | apps/web/src/features/goals/hooks/use-update-progress-form.spec.tsx | one PATCH, `refresh` not called, `hasSaveFailed` true, `isBusy` false, progress and note kept, online again: no further PATCH, second submit sends a second PATCH |
| AC-5 | unit | apps/web/src/features/goals/hooks/use-update-progress-form.spec.tsx | existing "after %s flags the failure, stays open and settles the queries" kept (online still re-reads) |
| AC-4 | unit | apps/web/src/features/projects/hooks/use-project-state.spec.tsx | Archive: one POST, `hasArchiveError` true, `dialogOpen` true, `isBusy` false, `refresh` not called; Restore: toast `errors.unexpected`, `refresh` not called; second call sends a second POST; online again: no further POST |
| AC-5 | unit | apps/web/src/features/projects/hooks/use-project-state.spec.tsx | existing "keeps the dialog open with the alert and re-reads once when the page still shows Active (AC-3)" kept |
| AC-4 | unit | apps/web/src/features/goals/hooks/use-goal-state.spec.tsx | Archive: `hasDialogError` true, dialog open; Reopen: toast `errors.unexpected`; each: one POST, `refresh` not called, `busyAction` null, `isBusy` false, second call sends a second POST, online again: no further POST |
| AC-5 | unit | apps/web/src/features/goals/hooks/use-goal-state.spec.tsx | existing "shows a destructive toast now, re-reads once and does not retry on a failure (AC-3)" kept |
| AC-4 | unit | apps/web/src/features/contributions/hooks/use-restore-contribution-state.spec.tsx | one POST, toast `errors.unexpected` at once, `refresh` not called, `pending` null, focus on clicked button, second call sends a second POST, online again: no further POST |
| AC-5 | unit | apps/web/src/features/contributions/hooks/use-restore-contribution-state.spec.tsx | existing "shows the destructive unexpected toast after the re-read for %s (AC-4)" kept |
| AC-4 | unit | apps/web/src/features/auth/hooks/use-log-out.spec.tsx | one POST, `errors.unexpected` toast, `isPending` false, no `window.location.replace`, online again: no further POST |
| AC-1…AC-4 | manual, deferred | real browser, epic verification pass | DevTools Offline → Save Changes of a plan, Add Contribution, Update Progress, Archive a Project, Restore from a Contribution row, Log out: each fails at once, values kept, no page load; Online → Network panel shows no POST/PUT/PATCH/DELETE (GET allowed). Also record: Verify email and banner dismiss end at once offline (R7); a full page load right after window focus is the pre-existing focus re-read. Evidence: Network panel per action |

Every test file above exists; the offline cases are added to it.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`
- `pnpm --filter @archipelago/web prisma:generate` first if typecheck asks for it.
- `node scripts/pattern-check.mjs --gate`
