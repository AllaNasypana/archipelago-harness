---
artifact_type: implementation_report
story: US-02-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T16:23:02Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-07-web/tests.md, version: 1 }
feedback:
  - { at: 2026-11-28T16:00:57Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-11-28T16:23:02Z, from: HUMAN_ACCEPTANCE, key: STALE_INPUT }
---

# US-02-07-web — Implementation

Paths under `apps/web/src/`. All `tests.md` stubs replaced.

## Changes

| File | Change | AC |
|---|---|---|
| `lib/utils/history-sentinel.ts` | `pushSentinel` (keeps Next's state keys), `isOnSentinel` | 1, 6, 7 |
| `lib/utils/leave-listeners.ts` | `beforeunload` + `popstate`, returns the remover | 1, 4 |
| `lib/utils/restore-focus.ts` | origin if connected and focusable, else `main h1` | 2 |
| `lib/utils/is-modified-click.ts` (new, see Deviations) | click the browser handles itself (new tab, download) | 1 |
| `hooks/use-leave-guard-state.ts` | guard state, one sentinel, `leave()` with D1 order + 500 ms fallback, D2 version check, Stay/Discard/Back; `LeaveGuard` built once (lazy `useState`) | 1-3, 5-7 |
| `hooks/use-leave-guard.ts` | `use(LeaveGuardContext)`, throws without Provider | all |
| `hooks/use-unsaved-changes-guard.ts` | layout effect on `[isDirty, arm, disarm, leave]`; `onDiscard` through a ref (D3) | 1, 5, 7 |
| `hooks/use-guarded-navigate.ts` | unarmed nothing; armed `preventDefault` + `request(router.push)` | 1, 2 |
| `components/ui/unsaved-changes-dialog.tsx` | `ConfirmDialog`; Stay `outline` first, Discard default | 1, 2 |
| `components/ui/guarded-link.tsx` | `Link` + guarded `onClick` | 1 |
| `providers/leave-guard-provider.tsx` | context value + the one dialog | all |
| `components/layout/brand-link.tsx`, `sidebar-nav.tsx`, `features/projects/components/project-page-header.tsx` | `Link` → `GuardedLink` | 1 |
| `features/i18n/hooks/use-locale-toggle.ts` | `handleSelect` asks via `request` after the same-locale check | 3 |
| `features/auth/hooks/use-log-out.ts` | `handleLogOut` = `request(() => void logOut())`; lock inside the held action | 3, 5 |
| `hooks/use-session-ended-redirect.ts`, `features/auth/hooks/use-signed-out-listener.ts` | `disarm()` before each `window.location.replace` | 5 |
| `features/projects/hooks/use-create-project-form.ts` | arms the guard; `handleCancel`; `leave()` before success navigation; Activity cleanup also resets after Discard | 1, 2, 5-7 |
| `features/projects/components/create-project-form.tsx` | Cancel `onClick` → `handleCancel` (modified click excluded) | 5, 6 |
| `features/i18n/messages/en.json`, `uk.json` | `unsavedChanges.{title,description,stay,discard}` | 1, 2 |
| `app/[locale]/layout.tsx` | `LeaveGuardProvider` inside `I18nProvider`, around `QueryProvider` and `Toaster` | all |

`app/global-error.tsx`, `global-not-found.tsx`: no guard consumer, no crash without the Provider.

## Deviations from the plan

- **D-impl-1 `onClick`, not `onNavigate`** (plan rows 10, 20; spec Route). In `next/dist/client/app-dir/link.js` the click handler runs the caller's `onClick`, then `if (!router) return;` before `linkClicked`, which is where `onNavigate` is called. Without the App Router context, as in every jsdom spec of this story, `onNavigate` never fires, so the hashed tests (guarded-link, brand-link, sidebar-nav, nav-drawer, provider, create-project-form) cannot reach their assertions. `onClick` gives the same behavior in the browser: Next returns on `e.defaultPrevented`. Doc: `01-app/03-api-reference/02-components/link.md` ("`onClick` executes for all click events, `onNavigate` only during client-side navigation"). The reason the spec chose `onNavigate` (a modified click is not a leave) is kept by an explicit filter, `isModifiedClick` (target other than `_self`, `download`, button ≠ 0, meta/ctrl/shift/alt), as Next's own `isModifiedEvent`. `GuardedLink` calls the caller's `onClick` first (sidebar: drawer closes before the dialog, A4), then skips a prevented or modified click, then `useGuardedNavigate`. The Cancel `ButtonLink` uses the same filter in `create-project-form.tsx`; `handleCancel` keeps the `{ preventDefault }` signature the hook spec calls.
- **D-impl-2 changes detected by `useWatch`, not RHF `isDirty`** (spec Form wiring: "`isDirty` raw values vs `defaultValues`"). RHF reads an unchecked Priority radio as `null`, the default is absent, so `isDirty` stayed true after the name was cleared (AC-5, AC-7 test red). The hook now watches `name`, `priority`, `description`: changed = any is non-empty. Same meaning (raw, untrimmed, A3), no new field or Zod change.

## Green run

| Command | Result |
|---|---|
| `pnpm --filter @archipelago/web test` | exit 0; 274 files, 3962 passed, 0 failed |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 2 warnings (pre-existing: `edit-project.spec.tsx` `_project`, `priority-field.tsx` aria-invalid) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm format:check` | exit 0 |
| `pnpm --filter @archipelago/web build` | exit 0 (round 1; not rerun) |
| `grep popstate\|beforeunload\|history.(push\|back)` outside specs | only `history-sentinel.ts`, `leave-listeners.ts`, `use-leave-guard-state.ts` (§13) |

Manual M1, M2 (`tests.md`): not made, no real browser here; status stays `not met` for the human at acceptance.

## Test repairs

| File | What changed | Why technical |
|---|---|---|
| `features/projects/components/project-load-error.spec.tsx`, `project-not-found.spec.tsx` (not in the hash list) | added `vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))` | `ProjectPageHeader` now renders `GuardedLink`, whose hook calls `useRouter`; missing mock, assertions untouched |
| `components/ui/unsaved-changes-dialog.spec.tsx` | `beforeEach` awaits one macrotask before the mock reset | the previous test's open dialog is unmounted by cleanup and reports `onCloseAutoFocus` in a timeout, which landed in the next test's count (got 2); isolation only, expectation (1 call) unchanged |
| `features/projects/components/create-project-form.spec.tsx` | in "asks before %s leaves...", the input is captured before the dialog opens and the last assertion uses it | an open modal dialog sets `aria-hidden` on the page, so `getByRole('textbox')` cannot find the field; same assertion (`toHaveValue('A')`) |

Only these two listed hashes differ from `tests.md`.

## Notes for review

- §8/§13 promotion: `onClick` + `isModifiedClick`, not `onNavigate`.
- Plan D5 holds: after a session-ended replace, one extra Back returns to Create's own entry.
- No `eslint-disable` in the story's code; guard functions are stable by construction, not memo (§1).
- `GuardedLink` is for in-app paths only.

## Feedback addressed

| Finding | What changed |
|---|---|
| STALE_INPUT: review.md listed under `inputs` | Removed; `inputs` are the five input artifacts. The review round stays under `feedback` only. Code unchanged; re-check found no defect. |
