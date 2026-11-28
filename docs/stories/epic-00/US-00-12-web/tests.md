---
artifact_type: test_report
story: US-00-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T14:50:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/plan.md, version: 1 }
---

# US-00-12-web — Tests

Paths under `apps/web/src`. Fake timers: `vi.useFakeTimers({ shouldAdvanceTime: true })` in the sonner specs, because sonner removes the node a real animation frame after the dismissal (a "gone" check advances 300 ms then `waitFor`s); plain fake timers in the hook specs (exact 9 999 / 10 000 ms).

## Tests

| AC | Test file | Test name (short) | Level |
| -- | --------- | ----------------- | ----- |
| AC-1 | hooks/use-toast-lifetime.spec.tsx | 10 000 ms constant; once at 10 000, not at 9 999; none after unmount; identity change keeps time left; throws without a Toaster | hook |
| AC-1 | components/ui/error-toast.spec.tsx | destructive/warning/info toast gone after 10 s, present at 9 s; Close earlier, no timer left; replacing toast has its own 10 s (via `useErrorToast`); form unmount removes it; inline `ErrorToast` never self-dismisses; success tone cases removed | component |
| AC-2 | hooks/use-toast-lifetime.spec.tsx | starts paused; pause 30 s resumes with time left (4 s + 6 s); several pauses add up | hook |
| AC-2 | hooks/use-toast-pause.spec.tsx | not paused at first; pointer; focus in/out; focus between controls; pointer leaves, focus stays; focus leaves, pointer stays; focused control removed without blur; hidden tab; listener removed on unmount | hook (harness) |
| AC-2 | components/ui/toaster.spec.tsx | hover at 4 s then resume (6 s left); Tab to Close pauses, blur resumes; pointer leaves while focus stays; two toasts pause/resume together; Close on the focused one, the other continues with its time left; hidden tab; no focus move on show/expire | component |
| AC-2 | lib/utils/document-hidden.spec.ts | getter follows `document.hidden`; server snapshot `false`; subscribe/unsubscribe | unit |
| AC-3 | features/projects/hooks/use-edit-project-form.spec.tsx | `updated` replaces to Details (en, uk) and to each return target, `showErrorToast` not called (`archived` warning, double submit: unchanged tests) | hook |
| AC-3 | features/projects/components/edit-project-form.spec.tsx | Save lands on Details (en, uk), no toast in the region (not in the plan matrix: it asserted the success toast) | component |
| AC-4 | features/projects/hooks/use-project-state.spec.tsx | Restore success: title focused after the re-read, no toast (failed Restore/Archive: unchanged tests) | hook |
| AC-4 | features/projects/components/project-state-actions.spec.tsx | Restore success (en, uk): Active actions, title focused, no toast (failure toast: unchanged test) | component |
| AC-5 | features/auth/hooks/use-check-inbox.spec.tsx | Resend 204: no toast, countdown 60 (429 and 500 toasts: unchanged tests) | hook |
| AC-5 | features/auth/components/forgot-password.spec.tsx | Resend after 60 s: no toast, button disabled with "Resend (60s)" (failure toasts: unchanged tests) | component |
| AC-3–5 | features/i18n/messages/success-toast-strings.spec.ts | the three keys absent in `en` and `uk`; the four kept keys still present in both | unit |

Deviations from the plan matrix: the `use-error-toast.spec.ts` row (replace and unmount with the real lifetime) is in `error-toast.spec.tsx` through a form that calls `useErrorToast`, because `use-error-toast.spec.ts` mocks `error-toast` for the whole file; `edit-project-form.spec.tsx` and the strings spec are additions. `use-resend-verification.spec.tsx` is not changed: the full web suite showed no spec that fails when the lifetime exists (see Impact check).

Impact check: with a throwaway implementation of the plan (removed again; production files are as on entry except the stubs), the whole web suite ran 3 859 tests green after the changes listed above, so no other spec crosses 10 s and asserts a toast. IMPLEMENTATION must still re-run it.

## Stubs

Throw `not implemented` (lint: two unused-parameter warnings, `_onExpire`, `_onChange`); IMPLEMENTATION fills them.

- `components/ui/toast-pause-context.ts` (`ToastPauseContext` is real; `useIsToastPaused` throws)
- `hooks/use-toast-pause.ts`, `hooks/use-toast-lifetime.ts` (`TOAST_LIFETIME_MS` is real)
- `lib/utils/document-hidden.ts`

Not stubbed: `error-toast.tsx`, `toaster.tsx` (modified by IMPLEMENTATION; their tests fail on missing behavior).

## Red run

`pnpm exec vitest run <12 changed or new spec files>` in `apps/web`: exit 1, 47 failed, 177 passed. `tsc --noEmit` clean.

- `use-toast-lifetime.spec` (6 tests), `use-toast-pause.spec` (9), `document-hidden.spec` (3): `not implemented` from the stubs.
- `error-toast.spec` (4: three tones, replacing toast), `toaster.spec` (7): toast still in the DOM after 10 s, so no lifetime.
- `use-edit-project-form.spec` (5), `edit-project-form.spec` (2): a success toast is still shown.
- `use-project-state.spec` (1), `project-state-actions.spec` (2): a success toast is still shown.
- `use-check-inbox.spec` (1), `forgot-password.spec` (1): the info toast is still shown.
- `success-toast-strings.spec` (6): the three keys still exist in `en` and `uk`.

Also run against the throwaway implementation: all 224 green (proof the tests can pass; the focus-removal tests fail when the observer is disabled).

## Green on entry

Guards that pass today, kept on purpose: inline `ErrorToast` never self-dismisses; Close dismisses earlier and leaves no timer; form unmount removes its toast; the four kept string keys; `archived` warning toast and failure toasts (unchanged tests).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/web/src/components/ui/error-toast.spec.tsx | f900640c1e2a76bd2168562cd3c9ba3d150b2cf0899a5427c5923a32c1abcc12 |
| apps/web/src/components/ui/toaster.spec.tsx | c2ae1302e962dc4950f0513d51bc5ace46343294f3075045010a6ced1212d4b5 |
| apps/web/src/features/auth/components/forgot-password.spec.tsx | c0806443c1610dc7aab891d421d9f90faf814f875040a9583f941df9b8c968f8 |
| apps/web/src/features/auth/hooks/use-check-inbox.spec.tsx | 77fc0fde457ee70c92f5ecc12db7f7de4597b5e0a18433cbc58958e7cf52dfc5 |
| apps/web/src/features/projects/components/edit-project-form.spec.tsx | a75fdeb76cd7c5c1aff32bb88de084aac9e3232a87091c687776a486bc36c20b |
| apps/web/src/features/projects/components/project-state-actions.spec.tsx | 53013047c34c057a4ddcda77136edf4cc7d8a192c16a1155518e63ee8a592088 |
| apps/web/src/features/projects/hooks/use-edit-project-form.spec.tsx | 052559d67d8093fb0100fd74b39fe02c4e0b6870d7f4767d1abd8dbe01a4226a |
| apps/web/src/features/projects/hooks/use-project-state.spec.tsx | 62156e93ac58e1624792b87da6d43e6f80fe3cd7ef7ca94cfa232e4e2b4f2d4f |
| apps/web/src/features/i18n/messages/success-toast-strings.spec.ts | b66dedc2e245343df2ddea7fe7f0286acedc64f3efd9b1a12843f8269bf09e6c |
| apps/web/src/hooks/use-toast-lifetime.spec.tsx | 53ea367fa0213593b1b734aebdd43cd4dc2e8d1735fe07f1c939a38e02d6a97b |
| apps/web/src/hooks/use-toast-pause.spec.tsx | ab96af060b4c88519cdb0a3b436ae6fa1b7b2aaa128fd244c9a0819debe62d44 |
| apps/web/src/lib/utils/document-hidden.spec.ts | 25f1d13585a79dc390d01fcd9f867f94b4a2171c08590ebb64de7f36b6900f98 |
