---
artifact_type: implementation_report
story: US-00-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T15:10:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/tests.md, version: 1 }
---

# US-00-12-web — Implementation

Paths under `apps/web/src`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `lib/utils/document-hidden.ts` | stub filled: `visibilitychange` subscribe, `document.hidden` getter, server `false` | AC-2 |
| `components/ui/toast-pause-context.ts` | `useIsToastPaused` reads with `use()`, throws without a Toaster | AC-2 |
| `hooks/use-toast-pause.ts` | pointer, focus (blur to inside keeps it), hidden tab; `MutationObserver` on the region re-reads focus | AC-2 |
| `hooks/use-toast-lifetime.ts` | 10 s timer, paused by context, time left kept in a ref | AC-1, AC-2 |
| `components/ui/error-toast.tsx` | `success` tone removed; private `TimedErrorToast`; `showErrorToast` renders it | AC-1, AC-5 |
| `components/ui/toaster.tsx` | wraps Sonner in `ToastPauseContext` + unstyled `div` with the pause handlers | AC-2 |
| `features/projects/hooks/use-edit-project-form.ts` | `updated` replaces without a toast; `leaveFor(href)`; `archived` shows its warning first | AC-3 |
| `features/projects/hooks/use-project-state.ts` | Restore success: no toast, focus kept | AC-4 |
| `features/auth/hooks/use-check-inbox.ts` | resend ok: countdown only; unused `forgotPassword` destructure removed | AC-5 |
| `features/i18n/messages/{en,uk}.json` | `resendSent`, `projects.edit.saved`, `projects.details.restored` removed | AC-3–5 |

## Deviations from the plan

- `useToastPause` returns `ref: setRegion` (state setter) and a `useEffect` on `[region]` owns the
  observer, instead of a ref callback that creates it. An inline ref callback has a new identity per
  render, so React detached and re-attached it on the rerender that removes the focused control and
  `disconnect()` dropped the pending mutation record (the "focused control removed" test failed). The
  return type is unchanged.

## Green run

- `pnpm --filter @archipelago/web lint`: exit 0, 0 errors, 2 warnings (existing: `edit-project.spec.tsx`, `priority-field.tsx`).
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `pnpm --filter @archipelago/web test`: exit 0, 263 files, 3 859 passed, 0 failed (the 12 story spec files included; no other spec crossed 10 s).
- `pnpm format:check`: exit 0.
- `grep -rn "resendSent|edit.saved|details.restored|tone: 'success'" apps/web/src`: only the strings spec's key list.
- Not run: `pnpm build`, the manual browser check (plan Checks; no browser here, left `not met` for HUMAN_ACCEPTANCE).

## Test repairs

None.

## Notes for review

- `TimedErrorToast` lives in `error-toast.tsx` (plan Decisions); inline `ErrorToast` has no lifetime.
- `Toaster` wrapper `div` has no class or style; position is Sonner's (D-02-14).
- Next.js API: none used. No new dependency.
- Manual, Before accepting: failed sign-in toast gone after 10 s; hover or Tab to Close keeps it; leaving resumes.
