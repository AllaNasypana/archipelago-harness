---
artifact_type: implementation
story: US-00-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-15T16:00:00Z
produced_by: next-implementor
verdict: PASS
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-05-web/tests.md, version: 2 }
---

# US-00-05-web — Implementation

Result: PASS. All production code of plan rows 1-17 is in place; after the TEST_FIRST re-entry (tests.md v2) all story tests and package checks pass. No test file was edited in this run.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/web/package.json`, `pnpm-lock.yaml` | `sonner` 2.0.8 exact, via `pnpm --filter @archipelago/web add sonner@2.0.8 --save-exact` | AC-4, AC-5 |
| `src/styles/theme.css` | `--accent-bright` + `--color-accent-bright`; `--input` `#868e96`; header and `--ring` comments | AC-1, AC-2 |
| `src/styles/utilities.css` | `@utility field-focus`, `@utility link` | AC-2, AC-3 |
| `src/features/i18n/messages/{en,uk}.json` | `toast.dismiss`, `toast.region`; removed `rateLimitedWait` | AC-4..6 |
| `src/features/auth/types.ts` | removed `SignInNotice` | AC-4 |
| `src/features/auth/utils/sign-in-toast.ts` | `toastOf` (stub replaced) | AC-4, AC-6 |
| `src/components/ui/error-toast.tsx` | `ErrorToast`, `showErrorToast` (new id per call), `dismissErrorToast` (stub replaced) | AC-4..6 |
| `src/components/ui/toaster.tsx` | sonner `Toaster`, top-center, `customAriaLabel` (stub replaced) | AC-4, AC-5 |
| `src/components/ui/{button,input,password-input}.tsx`, `components/layout/logo.tsx` | outline variant and shadow; `field-focus`; `group` + plain toggle button; `text-accent-bright` | AC-1..3 |
| `src/features/auth/hooks/use-sign-in-form.ts` | toast ref, clear at submit/unmount, `reValidateMode: 'onSubmit'`, `register` that clears the field error on change, `submitName`; focus first, then toast | AC-4..7 |
| `src/features/auth/components/sign-in-form.tsx` | no alert, `aria-label={submitName}`, `link` class | AC-3, AC-6 |
| `src/features/auth/components/sign-in-alert.tsx` | deleted | AC-4 |
| `src/app/[locale]/layout.tsx` | `<Toaster />` after `QueryProvider` | AC-4, AC-5 |

## Deviations from the plan

- `Button`: `shadow-sm` is a `compoundVariants` entry (`variant: default` + `size: default`), not on the `default` variant, because `button.spec` requires the icon button (default variant) to have no shadow.
- `showErrorToast` passes `dismissible: false`: sonner's `onPointerDown` calls `setPointerCapture`, which jsdom lacks, giving an unhandled error that fails the vitest run. Only the Close button, replacement or submit dismisses (matches AC-4); swipe-to-dismiss is dropped.
- Hook: after `setFocus`, `await nextMacrotask()` before showing the toast, because react-hook-form 7's `setFocus` focuses in a `setTimeout`. Without it the toast would appear before focus (AC-5; the hook test asserts this).

## Green run

All in `apps/web` via `pnpm --filter @archipelago/web <cmd>` from the repo root.

- `pnpm install --frozen-lockfile`: exit 0 (lockfile up to date, sonner 2.0.8).
- `prisma:generate`: exit 0 (Prisma Client 7.10.1).
- `lint`: exit 0, no output.
- `typecheck`: exit 0 (`next typegen && tsc --noEmit`).
- `test`: exit 0. 63 files passed, 682/682 tests passed (jsdom "navigation to another Document" notices only).
- `build`: exit 0; `/en/login`, `/uk/login`, `/api/auth/sign-in`, `/api/session/clear` listed.

## Notes for review

- Extra Tab stop: each sonner `<li>` has `tabIndex=0` (plan D2).
- New toast per attempt, old one dismissed first (plan D3) is a candidate for web-patterns §7/§10a.
- The deleted `sign-in-alert.tsx` is unstaged; nothing was committed.
