---
artifact_type: tests
story: US-00-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-15T16:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/plan.md, version: 1 }
feedback:
  - {
      at: 2026-11-14T23:12:11Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-00/US-00-05-web/implementation.md,
      version: 1,
    }
---

# US-00-05-web — Tests

## Tests

All paths are under `apps/web/`. "(new)" = new file; others are existing files changed as the plan names.

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1 | `src/styles/theme.spec.ts` | `--accent-bright` `#ff5a00` + `--color-accent-bright`; `--primary`/`--ring` `#c2410c`; 11 contrast pairs (`it.each`, 4.5 / 3); logo uses `text-accent-bright`; `accent-bright` used only in theme.css, utilities.css, logo.tsx | unit |
| AC-2 | `src/styles/theme.spec.ts` | `--input` `#868e96` and ≥ 3.32 on card; `field-focus` source (2px, accent-bright, destructive on aria-invalid, group-has button focus, no ring/shadow/outline, left padding only) | unit (css) |
| AC-2 | `src/components/ui/input.spec.tsx` | `field-focus` and no `focus-ring`/ring/shadow classes | component |
| AC-2 | `src/components/ui/password-input.spec.tsx` | wrapper `group`; input `field-focus`; toggle is a plain `button[type=button]` with no ring/hover/bg classes; `pr-10` kept (existing Show/Hide, Tab, Enter/Space, en/uk tests stay) | component |
| AC-3 | `src/components/ui/button.spec.tsx` | `default`/`outline` `shadow-sm`, `ghost`/icon none; `outline` classes | component |
| AC-3 | `src/styles/theme.spec.ts` | `link` utility: `text-primary`, `hover:underline`, `focus-ring`, no hover color | unit (css) |
| AC-3 | `src/features/auth/components/sign-in-form.spec.tsx` | both links have `link`, not `text-primary` | component |
| AC-4 | `src/components/ui/error-toast.spec.tsx` (new) | close button named Close/Закрити; Enter/Space/click dismiss; icon `aria-hidden`; optional description; tone borders; `showErrorToast` in region; never auto-closes (10 min fake timers); `dismissErrorToast(id)` removes only that toast; Close button dismisses | component |
| AC-4 | `src/components/ui/toaster.spec.tsx` (new) | region `Notifications`/`Сповіщення`; top-center (`data-y-position`/`data-x-position`); Close button in accessibility tree | component |
| AC-4 | `src/features/auth/utils/sign-in-toast.spec.ts` (new) | `toastOf` per failure kind (en/uk), `rate_limited` seconds 0/3/30/null, `validation_failed` → null | unit |
| AC-4 | `src/features/auth/components/sign-in-form.spec.tsx` | 401 toast en/uk, password cleared+focused, email kept, no `role=alert`; unexpected (BFF 500, network); new submit dismisses; Close by keyboard; field errors stay text, no toast (client and api) | component |
| AC-4 | `src/features/auth/hooks/use-sign-in-form.spec.tsx` | toast payloads for 401; dismiss previous at submit; dismiss on unmount; no toast for validation failures | hook |
| AC-4, AC-5 | `src/app/[locale]/layout.spec.tsx` | exactly one `Toaster`, after `QueryProvider`, inside `I18nProvider` | component |
| AC-5 | `src/components/ui/toaster.spec.tsx` | polite region named exactly, present before any toast (en/uk); title/description inside region; toast never takes focus | component |
| AC-5 | `src/features/auth/components/sign-in-form.spec.tsx` | region polite before any error; `MutationObserver` probe: two 401s give exactly 2 additions and one active toast; same-tick second answer still adds a node; password focused when toast appears | component |
| AC-5 | `src/features/auth/hooks/use-sign-in-form.spec.tsx` | password has focus when `showErrorToast` is called; previous toast dismissed before next show (call order); distinct ids (error-toast.spec) | hook |
| AC-6 | `src/features/auth/components/sign-in-form.spec.tsx` | 429 `Retry-After: 3`: warning toast with no digits, "Sign In (3s)" countdown, accessible name "Sign In"; Enter during wait sends nothing and leaves the node (no new announcement); enabled at 0 and toast stays; no/0/negative/non-numeric header → fallback description, button enabled; `uk` | component |
| AC-6 | `src/features/auth/hooks/use-sign-in-form.spec.tsx` | warning payload; blocked submit leaves toast; `submitName` only while waiting | hook |
| AC-7 | `src/features/auth/components/sign-in-form.spec.tsx` | edit clears client error and `aria-invalid`, no revalidation on blur; server `max_length` cleared by edit; other field's error stays; no request on invalid submit; toast survives editing | component |
| AC-7 | `src/features/auth/hooks/use-sign-in-form.spec.tsx` | same at hook level (`register(...).onChange`), toast not dismissed by edit | hook |

Unchanged and expected to stay green: `sign-in-schema.spec.ts`, `field.spec.tsx`, i18n `messages.spec.ts`, the three submit-guard hook tests, `useRetryCountdown`. Existing sign-in-form cases rewritten from alert to toast: AC-1 region test, invalid credentials, the whole rate-limit block, case (c) unexpected, AC-5 layout (alert `flex-wrap` assertion dropped with `SignInAlert`); `alertRegion` and `announcedText` helpers removed.

## Stubs

Only so the tests compile or resolve; IMPLEMENTATION replaces them (plan rows 7, 8, 9). Each throws `not implemented`:

- `apps/web/src/components/ui/error-toast.tsx` (`ErrorToast`, `showErrorToast`, `dismissErrorToast`, types `ErrorToastContent`, `ToastId`). Does not import `sonner`.
- `apps/web/src/components/ui/toaster.tsx` (`Toaster`). Does not import `sonner`.
- `apps/web/src/features/auth/utils/sign-in-toast.ts` (`toastOf`).

Lint reports 5 `no-unused-vars` warnings on the stub parameters (0 errors); they disappear when the stubs are filled.

## Dependency not installed (environment note)

`sonner` is NOT installed. The test-writer Skill allows only throw-stubs, not dependency changes, and the plan assigns the install to IMPLEMENTATION (plan row 1: `pnpm --filter @archipelago/web add sonner@2.0.8 --save-exact`). So `package.json` and `pnpm-lock.yaml` are untouched. Consequence: the three spec files that import `sonner` directly (`error-toast.spec.tsx`, `toaster.spec.tsx`, `sign-in-form.spec.tsx`, for `toast.dismiss()` / `toast.getToasts()` cleanup per plan D6) fail at import with `Failed to resolve import "sonner"`. This is the missing-dependency red, not a behavior red, and those three files (about 30 of the new/changed cases, including the announcement probe) were **not executed against a real `sonner`**; their selectors (`region`, `data-sonner-toaster`, `data-y-position`) come from the 2.0.8 `dist/index.mjs` read in the scratchpad. After installing, the implementor must run them and, if a selector differs from the real DOM, report `test_gap` rather than edit them.

## Red run

Command: `pnpm exec vitest run src/styles src/components/ui src/features/auth src/features/i18n "src/app/[locale]"` in `apps/web` (hook spec re-run alone after a final edit). Exit code: 1.
Result: 10 files failed, 21 passed; 31 tests failed, 235 passed before the final hook edit; the hook spec then showed 9 failed, 12 passed (+2 over the first run).

Failing for the right reason (behavior missing):

- `theme.spec.ts` (11): `token --accent-bright not found`, `--input` is `#d1d5db`, `@utility field-focus`/`link` not found, logo lacks `text-accent-bright`.
- `input.spec`, `password-input.spec` (2), `button.spec` (2): classes `field-focus`, `group`, `shadow-sm`, `outline` variant absent.
- `layout.spec` (1): no `Toaster` in the layout tree.
- `sign-in-toast.spec` (10): stub throws `not implemented`.
- `use-sign-in-form.spec` (9): `showErrorToast`/`dismissErrorToast` never called, `submitName` undefined, errors not cleared on edit.

Failing for the missing dependency (see note above): `error-toast.spec.tsx`, `toaster.spec.tsx`, `sign-in-form.spec.tsx` (file-level `Failed to resolve import "sonner"`).

`pnpm exec tsc --noEmit`: errors only for the missing `sonner` module, the missing `outline` variant and the missing `submitName` (all from absent production code).

## Green on entry

New tests that pass today because they guard "must not happen" behavior, which the current code also satisfies; they protect against regressions once the toast exists (all in `use-sign-in-form.spec.tsx`):

- "shows no toast for a validation failure and focuses the first invalid field" (no toast exists yet; the focus half is existing behavior).
- "shows no toast and sends no request for a client validation failure".
- "leaves the toast alone for a submit blocked by the countdown" (no toast exists yet).
- "does not dismiss a visible toast when a field is edited" (no toast exists yet).

Three existing submit-guard tests are also unchanged and green.

Re-entry v2: the eight tests fixed above pass on entry to IMPLEMENTATION's code, because the production behavior they check (toast region, constant button name with visible countdown, one announcement per failed submit, dismiss before the next toast, toast removal on submit and on Close) is implemented; they failed only from the test defects listed under "Re-entry v2".

## Re-entry v2 (test_gap from IMPLEMENTATION v1)

Each of the five reported groups was checked against spec v3. All five are test defects; none hides a production defect. Only these test files changed: `src/app/[locale]/layout.spec.tsx`, `src/features/auth/components/sign-in-form.spec.tsx`, `src/features/auth/hooks/use-sign-in-form.spec.tsx`. No production code, no other tests.

1. **layout.spec "wraps the children in a QueryProvider…" (AC-2)**: test defect. Spec places `<Toaster />` as a sibling after `QueryProvider`, so `I18nProvider`'s children are an array; the `findElement` helper returned `undefined` for arrays. Fix: the helper now searches arrays of siblings depth-first. Assertions unchanged.
2. **sign-in-form.spec rate limit, en and uk (AC-6)**: test defect. Spec AC-6 ("the button's accessible name stays "Sign In" / «Увійти»") and the a11y note ("The countdown is visible text on a disabled button whose `aria-label` keeps the name constant") make the accessible name `Sign In` / `Увійти`, so looking the button up by the name `Sign In (3s)` contradicts the spec. Fix: the button is found by its constant name (exact match) and the countdown is asserted as visible text (`toHaveTextContent('Sign In (3s)')`, `(2s)`, `(1s)`, `Увійти (3 с)`).
3. **sign-in-form.spec "announces two wrong passwords…" and "announces again… same tick" (AC-5)**: test defect. `mockResolvedValue(bff(…))` handed the same `Response` to both calls; its body was already read, so the second attempt became `unexpected`. Fix: `wrong()` uses `mockImplementation(() => Promise.resolve(bff(…)))`, a fresh `Response` per call.
4. **use-sign-in-form.spec "dismisses the previous toast at submit and again before showing the next" (AC-4, AC-5)**: test defect. The spec's Form table clears the password after a `401`; the test then submitted an empty password, which failed client validation. Fix: the password is typed again (`register('password').onChange`) before the second submit.
5. **sign-in-form.spec "dismisses the toast when a new submit starts" and "closes the toast… by keyboard" (AC-4)**: test isolation defect, traced. jsdom 31 drives animation frames and focus fix-up from one `setInterval` loop (`scheduleRenderingUpdate` in `jsdom/browser/Window.js`), created with the global `setInterval`. In "enables Sign In at 0…" a focus fix-up started that loop under fake timers; `vi.useRealTimers()` dropped the fake interval while jsdom still believed it was running, so no later `requestAnimationFrame` callback ever ran. sonner 2.0.8 dismisses a toast in an animation frame, so in later tests the toast left the store (`toast.getToasts()` empty) but stayed in the DOM. Verified: with a logging wrapper, `requestAnimationFrame` was requested and never run; with the fix removed the two tests fail again. Fix: the rate-limit `describe` gets an `afterEach` that advances fake time by 50 ms (`act(() => vi.advanceTimersByTimeAsync(50))`) before the shared `afterEach` restores real timers, so jsdom's loop runs and stops itself.

Implementor deviations, as far as tests are concerned: `showErrorToast(content)` with a new id per call (allowed by spec's planner clause, plan D3), `dismissible: false` (the Close button, replacement and submit still dismiss, as AC-4 asks) and the macrotask before the toast (AC-5 focus order) need no test change; the existing tests cover them and pass.

## Green run (v2)

Command: `pnpm --filter @archipelago/web test` (repository root). Exit code 0. Test Files 63 passed (63); Tests 682 passed (682). No unhandled errors.
Also: `pnpm exec eslint` on the three changed spec files: no output; `pnpm exec tsc --noEmit` in `apps/web`: exit 0; `prettier --check`/`--write` only on the changed files.

## Test file hashes

Re-recorded after the v2 green run, prettier-formatted. Changed in v2: `layout.spec.tsx`, `sign-in-form.spec.tsx`, `use-sign-in-form.spec.tsx`.

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/styles/theme.spec.ts` | `7d21c8972e77e79f0702ac9a75fdb8add0ed1fec9f694e3a8ba4ce91e7cb07e0` |
| `apps/web/src/components/ui/button.spec.tsx` | `038299958ee03bcd34c0863a9f4e42b85a77bf95a06b2fce658c9c58a8093436` |
| `apps/web/src/components/ui/input.spec.tsx` | `be6ed90f7437c3d5a65b7556d2fc1169175dee85da387ae5193e0946df491244` |
| `apps/web/src/components/ui/password-input.spec.tsx` | `ceea71a59e59569bde91b86e8331542e5224f1b775e3d495917ad824bf606674` |
| `apps/web/src/components/ui/error-toast.spec.tsx` | `01ea79ec4088bd5e3bb56ad47240d3f397167f3b5f06de0ddf39e970b6d50f73` |
| `apps/web/src/components/ui/toaster.spec.tsx` | `88f5219363c6d33ece8822e10d609163beec97eafc840497c85279cdf0729943` |
| `apps/web/src/app/[locale]/layout.spec.tsx` | `c6e55f2536036f011bc01e6e39f7b121e081d1bfc4c0940f5a480c2b3f54d403` |
| `apps/web/src/features/auth/components/sign-in-form.spec.tsx` | `2c460a8bfc5785454706cc39c1421e0f11b44e63d2943c9e20d71963981ac77d` |
| `apps/web/src/features/auth/hooks/use-sign-in-form.spec.tsx` | `816716c7fe5c18a6afb14c6153a78cc82d30fa0626bef9664f93a47f221ea101` |
| `apps/web/src/features/auth/utils/sign-in-toast.spec.ts` | `d6b29e8d8d3aac71b347bf9b5fb43498a5fdbab87b7fd0b1b5fccfe7dff62aa3` |
