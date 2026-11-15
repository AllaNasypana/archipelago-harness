---
artifact_type: specification
story: US-00-05-web
layer: web
version: 3
status: APPROVED
risk: normal
updated_at: 2026-11-14T22:43:27Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 15 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2fc2c7af086a }
feedback:
  - {
      at: 2026-11-14T22:30:59Z,
      from: SPEC_REVIEW,
      key: clarification_gap,
      path: docs/stories/epic-00/US-00-05-web/spec-review.md,
      version: 1,
    }
  - {
      at: 2026-11-14T22:43:09Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-00/US-00-05-web/spec-review.md,
      version: 2,
    }
---

# US-00-05-web — Refine form styles and error toasts

## Summary

This story introduces two oranges (D-01-19, D-01-21, D-01-22). The bright `#FF5A00` appears only on white, as the
input focus border and the logo mark; `#c2410c` covers everything else, including links and the
one focus ring. Inputs get a resting border that reaches 3:1, a state-colored 2px border instead of
a focus ring, shadowed form buttons, links that underline on hover, persistent top-center `sonner`
toasts for form-level errors announced through a polite live region, and field errors that clear
when the field is edited. The shared pieces live in the tokens and `components/ui`. The sign-in
form is the first adopter. Nothing changes in the BFF, the session or the api.

## Acceptance criteria

- **AC-1** Given `src/styles/theme.css`, then it defines `--accent-bright: #ff5a00`, used only on
  white surfaces (`--card`) for the input focus border and the logo mark. `--primary` and `--ring`
  stay `#c2410c` for button fills, links in every state, the required asterisk, the active nav item
  on `--primary-soft`, accents on the canvas and the sidebar, and the one focus ring of buttons and
  links on every surface. `theme.spec.ts` asserts these exact values and every used pair in the
  Design table against its threshold: 4.5:1 for text, 3:1 for non-text and large text.
  _(story AC-1; D-01-19, D-01-21, D-01-22, C6, C7, NFR-005, NFR-007)_
- **AC-2** Given an `Input` at rest, then its 1px border is `--input: #868e96`, which is 3.32:1 on
  white (`theme.spec.ts` asserts the value and ≥ 3:1). Given it is focused (`:focus-visible`), then
  it has a 2px border in `accent-bright` (`destructive` when `aria-invalid`), no `box-shadow` and no
  ring, and its text does not move. Given the password Show/Hide button is focused, then the button
  has no ring and no hover background of its own, the whole field shows the same 2px border, and
  the button can still be operated from the keyboard under its Show/Hide name. _(story AC-2;
  D-01-19, D-01-22, C7, C8, UI-AC-01, UI-AC-02, NFR-005, WCAG 1.4.11)_
- **AC-3** Given `Button` variants `default` and `outline`, then each carries `shadow-sm`, and
  `ghost` and icon buttons carry none. Given a link styled with the shared `link` utility, then it
  is `text-primary` (`#c2410c`) at rest and on hover, it underlines on hover only (the color does
  not change), and it shows the 2px `#c2410c` focus ring on keyboard focus. _(story AC-2; C2, C6,
  C7, NFR-005)_
- **AC-4** Given a form-level or unexpected server error, then it appears as a toast that stays
  until the user closes it. The close button is keyboard-operable and named "Close" / «Закрити»,
  the toast region is named "Notifications" / «Сповіщення», and toasts appear top-center. A form
  shows at most one error toast: a new error replaces it and a new submit dismisses it. Field
  errors stay as text under their fields. On sign-in, "Invalid email or password." is shown as that
  toast, and so is `errors.unexpected` for an unexpected, network or unreadable answer; in both
  cases the password is still cleared and focused. _(story AC-3; D-01-20, LOGIN-AC-02, UI-AC-03,
  WCAG 2.2.1, C3, C4)_
- **AC-5** Given an error toast is shown, then its title and description, if any, are placed in a
  live region with `aria-live="polite"`. The region is in the DOM before the toast appears and has
  the accessible name "Notifications" / «Сповіщення». Every failed submit announces its message
  exactly once, even when it is identical to the previous one (for example, two wrong passwords in
  a row give two announcements), and a replaced or re-shown toast never produces a duplicate
  announcement. The toast is shown only after the form has moved focus (to the password field or
  the first invalid field); focus stays there, so the toast never takes focus.
  _(F3, F9, F10; US-01-01-web AC-1, NFR-005, WCAG 4.1.3, C4)_
- **AC-6** Given sign-in answers `429` with `Retry-After: N`, then "Too many sign-in attempts." is
  a warning toast, and the disabled Sign In button shows the remaining seconds counting down until
  0, when it is enabled again. The toast text carries no number, and the button's accessible name
  stays "Sign In" / «Увійти». A submit blocked by the countdown (for example, Enter in a field)
  sends no request and leaves the toast as it is. Given `429` without a usable `Retry-After`, then
  the same toast also shows "Please wait a moment before trying again." and the button stays
  enabled. _(story AC-4; D-01-20, LOGIN-AC-05, UI-02, C5, F6)_
- **AC-7** Given a field shows an error (a client error or a server `fieldErrors` error), when the
  user edits that field, then its message and `aria-invalid` clear at once, and nothing is
  validated until the next submit. Given a submit with invalid fields, then no request is sent.
  _(story AC-5; D-01-20, UI-AC-03, UI-AC-04, C5)_

Story AC-2 is split here into AC-2 (inputs) and AC-3 (buttons and links), and AC-5 is the
announcement requirement from F3. The story Notes record the size exception (spec-review F7
accepted it).

## Out of scope

- The email syntax check: it moves to the registration and reset forms (D-01-11).
- Other forms: each adopts D-01-19, D-01-20 and D-01-22 in its own story.
- Dark mode (story Out of scope).
- Any BFF, session, cookie or token code.

## Design — web

### Route

No new route. `src/app/[locale]/layout.tsx` is a Server Component that only composes. It mounts
one `<Toaster />` Client Component after `{children}` inside `I18nProvider`, so the toaster can
read messages and comes last in the tab order. A Server Component may render a Client Component
that wraps a client-only third-party library; see
`node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`
("third-party components"). There is no change to a Next.js file convention, a config flag or
`proxy.ts`.

### Components

Each file's home follows web-patterns §8/§9. `components/ui` imports only `@/features/i18n`.
No hook contains JSX (§8): the toast's JSX lives in `components/ui/error-toast.tsx`, and the
sign-in hook only calls the plain functions exported there.

| File                                               | Role and change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/theme.css`                             | Add `--accent-bright: #ff5a00` and `--color-accent-bright` in `@theme inline`. Change `--input` from `#d1d5db` to `#868e96` (C8). `--primary`, `--ring` and `--accent*` stay as they are. Update the header comment ("one orange accent" → two oranges, D-01-19/21/22) and the `--ring` comment (one ring on every surface, C7).                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/styles/utilities.css`                         | Add `@utility field-focus`. It gives a 2px border in `accent-bright` on the input's `:focus-visible`, and on the input when a button in its `group` has `:focus-visible` (`group-has-[button:focus-visible]:`). With `aria-invalid` it uses `destructive` instead. It adds no ring, no outline and no shadow. On those same two conditions only the **left** padding drops by 1px (`pl-[calc(0.75rem-1px)]`), so left-aligned text does not move. Right padding is left alone, so `PasswordInput`'s `pr-10` keeps working and `tailwind-merge` has nothing to drop (F5). Also add `@utility link` (`text-primary rounded-sm underline-offset-4 hover:underline focus-ring`).                                                                                                                 |
| `src/components/ui/input.tsx`                      | Replace `focus-ring` with `field-focus`. Keep `border border-input bg-card px-3 aria-invalid:border-destructive` and the fluid width. Inputs always sit on `bg-card`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/components/ui/password-input.tsx`             | The wrapper gets `group`. The Show/Hide control becomes a plain `<button type="button">` instead of `Button`: positioned absolute right, `size-10`, `text-muted-foreground`, `outline-none`, no hover or ring classes, and the same `aria-label` keys. The field border comes from `field-focus`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/components/ui/button.tsx`                     | `default` gains `shadow-sm`. A new `outline` variant has `border border-input bg-card text-foreground shadow-sm`; its border inherits the darker `--input`, which is ≥ 3:1. `ghost` and icon variants stay unchanged, with no shadow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/components/ui/toaster.tsx` (new, Client)      | `sonner` `Toaster`, `position="top-center"`, with the region label `messages.toast.region`. It provides the polite region of AC-5. Toast chrome comes from `ErrorToast`, so no `sonner` default text reaches the UI (C4).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/components/ui/error-toast.tsx` (new, Client)  | **`ErrorToast`** renders one toast from `ErrorToastContent` = `{ tone: 'destructive' \| 'warning', title, description? }` plus `onDismiss`. It shows an icon (`CircleAlert` / `Clock`, `aria-hidden`), the title, the optional description and a close icon button with `aria-label={messages.toast.dismiss}`. The tone classes are those of today's `SignInAlert`, and the width is `w-[min(calc(100vw-2rem),24rem)]`. **`showErrorToast(id, content)`** calls `toast.custom((t) => <ErrorToast {...content} onDismiss={() => toast.dismiss(t)} />, { id, duration: Infinity })`, so the same id replaces the earlier toast (C3). **`dismissErrorToast(id)`** calls `toast.dismiss(id)`. The file exports `ErrorToastContent` (§8: a ui component may export the argument type next to it). |
| `src/components/layout/logo.tsx`                   | The mark changes from `text-primary` to `text-accent-bright` (an icon on the white header or card).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `features/auth/utils/sign-in-toast.ts` (new, pure) | `toastOf(failure, messages)` returns `ErrorToastContent \| null`. `invalid_credentials` and `unexpected` give a destructive toast with `messages.errors[kind]`. `rate_limited` gives a warning toast with title `signIn.rateLimitedTitle`, and `description = signIn.rateLimitedWaitUnknown` only when `seconds === null`. `validation_failed` gives `null`, because only field errors are shown.                                                                                                                                                                                                                                                                                                                                                                                            |
| `features/auth/hooks/use-sign-in-form.ts`          | Drop `notice`/`noticeOf`. Use one `useId()` as the form's toast id, and dismiss it in an unmount effect. Call `useForm({ reValidateMode: 'onSubmit' })`. Expose `register` wrapped so each field's `onChange` calls `clearErrors(name)` (AC-7). After the submit guards, call `dismissErrorToast(id)`; on failure, first reset and focus the field as in the Form table, then call `showErrorToast(id, toastOf(…))` when the result is not null. The planner may change how the id is chosen (for example, one per attempt) to meet AC-5's repeated-error announcement, as long as the form shows at most one error toast. `submitLabel` stays unchanged. Add `submitName` (`signIn.submit` while waiting, otherwise `undefined`). No JSX.                                                   |
| `features/auth/components/sign-in-form.tsx`        | Remove `<SignInAlert>`. The submit `Button` gets `aria-label={submitName}`. The two `Link`s use `className="link …"`: layout classes are kept and `text-primary` is removed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `features/auth/components/sign-in-alert.tsx`       | Deleted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `features/auth/types.ts`                           | Remove `SignInNotice`. The view model is now `ErrorToastContent` from `@/components/ui/error-toast`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

There is no `src/hooks/use-error-toast.ts`. Sign-in is the only adopter, and §8 moves a hook to
`src/hooks` only when two or more features use it (F4).

New dependency: `sonner`, pinned to an exact version in `apps/web/package.json` (workspace
convention, web-patterns §3) that is at least two weeks old. The planner picks the version and
reads its docs from `node_modules` after install. It is not installed yet, so its API is not cited
here. No ADR is needed (clarification "Needs an ADR": none).

### Form

The sign-in fields and the Zod schema stay unchanged (`sign-in-schema.ts`); the api rules and
shared vectors are not touched. Only the behavior changes:

| Event                         | Result                                                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Submit starts (guards passed) | The error toast is dismissed before validation.                                                                                                                                       |
| Submit blocked by guards      | During the countdown or while pending: nothing is sent and the toast stays (AC-6).                                                                                                    |
| Client validation fails       | Field errors appear under the fields. No request is sent and no toast is shown.                                                                                                       |
| Field `onChange`              | `clearErrors(field)` removes the message and `aria-invalid`. The field is revalidated on the next submit only (`reValidateMode: 'onSubmit'`). Editing does not close a visible toast. |
| `validation_failed` from BFF  | `setError(field, { type: 'server', message: code })` per field, and the first field is focused (as today). No toast. The password is reset as today.                                  |
| `401 invalid_credentials`     | The email is kept, and the password is cleared and focused (as today); then the toast is shown. A repeat of the same error is announced again (AC-5).                                 |
| `429`                         | Password cleared and focused; then the warning toast is shown, with the countdown on the button (`useRetryCountdown`, unchanged).                                                     |
| Unexpected / network          | The password is cleared and focused; then the destructive toast `errors.unexpected` is shown.                                                                                         |
| Success                       | The toast was already dismissed at submit. The form unmounts on redirect, and the hook cleanup dismisses it again.                                                                    |

### UI states

| State           | Shows                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idle / focused  | At rest, the input has a 1px `--input` (`#868e96`) border. Focused, the border is 2px `accent-bright`; invalid and focused, it is 2px `destructive`.                             |
| Field error     | Text under the field (`text-destructive`), `aria-invalid`, and a resting 1px `destructive` border. All of it clears on edit.                                                     |
| Submitting      | The button shows `isLoading` (as today).                                                                                                                                         |
| Error toast     | Top-center white card with a `destructive` border, icon, text and close button. It stays until closed, replaced, or the next submit.                                             |
| Rate-limited    | A warning toast (amber, clock icon). The button is disabled and counts down "Sign In (Ns)" / «Увійти (N с)». At 0 the button is enabled again, and the toast stays until closed. |
| Disabled button | Unchanged `opacity-60`.                                                                                                                                                          |

### Design

- There is no new mockup. The accent on `docs/design/mockups/general/` and `epic-01-auth/` follows
  D-01-19, D-01-21 and D-01-22 instead of D-01-14 (story UI note). The app shell stays as in
  `general/` (BRD D17).
- `accent-bright` is used only on white surfaces: the input focus border, the Show/Hide field focus
  border and the logo mark. Everything else stays `#c2410c`: primary buttons, links in every state
  (C6), the required asterisk, the active nav item on `--primary-soft`, the avatar and badges, and
  the one focus ring of buttons and links on every surface (C7). The ring needs no per-surface
  switching.
- The resting input border `--input` moves from `#d1d5db` (1.47:1) to `#868e96` (3.32:1 on white,
  C8). `border-input` is used only by `Input` and the new `outline` button.
- New tokens and classes: `--accent-bright` / `bg|border|text-accent-bright`, `field-focus`,
  `link` and `Button variant="outline"`. Nothing else is added.

Clarification Spec checklist items that later decisions replaced: "`--ring` follows the surface
rule" is replaced by C7 (one `#c2410c` ring), and "links: accent on white" is replaced by C6
(links stay `#c2410c`). "Announcement politeness" is settled as polite in AC-5 (see
Accessibility).

These contrast pairs are asserted in `theme.spec.ts` (ratios recomputed on 2026-11-15):

| Pair (foreground on background)                | Use                                | Threshold | Ratio  |
| ---------------------------------------------- | ---------------------------------- | --------- | ------ |
| `primary-foreground` on `primary`              | button label                       | 4.5       | 5.18   |
| `primary` on `card`                            | links, required asterisk           | 4.5       | 5.18   |
| `primary` on `primary-soft`                    | active nav item text and icon      | 4.5       | 4.69   |
| `primary` on `background`                      | accent on the canvas               | 4.5       | 4.87   |
| `destructive` on `card`                        | field error text, invalid border   | 4.5       | 4.83   |
| `muted-foreground` on `card`                   | Show/Hide icon                     | 3         | 4.83   |
| `input` on `card`                              | resting input border               | 3         | 3.32   |
| `accent-bright` on `card`                      | focus border, logo mark (non-text) | 3         | 3.13   |
| `ring` on `card`, `background`, `primary-soft` | focus ring                         | 3         | ≥ 4.69 |

The test also asserts the exact values `--accent-bright` `#ff5a00`, `--primary` and `--ring`
`#c2410c`, and `--input` `#868e96`.

### Strings

There is a new namespace `toast` in `src/features/i18n/messages/en.json` and
`src/features/i18n/messages/uk.json`, and the parity test must stay green:

| Key             | en            | uk         |
| --------------- | ------------- | ---------- |
| `toast.dismiss` | Close         | Закрити    |
| `toast.region`  | Notifications | Сповіщення |

These keys are reused unchanged: `errors.invalid_credentials`, `errors.unexpected`,
`auth.signIn.rateLimitedTitle`, `rateLimitedWaitUnknown`, `submit` and `submitWaiting`.
`auth.signIn.rateLimitedWait` is removed from both files, because nothing uses it after the change.

### BFF and data

There is no route handler, api client or session change. `POST /api/auth/sign-in` and its mapping
(`toSignInFailure`) stay as they are. The BFF error `code` still maps to `errors.<code>`
(web-patterns §7). Only the display moves: `invalid_credentials` and `unexpected` go to a toast,
`rate_limited` goes to a toast plus the button countdown, and `validation_failed` goes to field
errors.

### Accessibility

- **Announcement (AC-5):** the toast text is announced through a **polite** live region that exists
  before the toast appears. Today's `SignInAlert` was assertive; polite is chosen for two reasons.
  First, a failed submit also moves focus to the password field (or the first invalid field). A
  polite message is read after that focus announcement, while an assertive one could cut it off or
  be cut off. Second, the toast stays until closed, so it is not time-critical. WCAG 4.1.3 accepts
  status messages through a polite region. If `sonner`'s own container does not meet AC-5 (it is not
  mounted before the first toast, it is not polite, or its name is not exactly the localized label),
  then `toaster.tsx` adds an always-mounted `sr-only` `aria-live="polite"` region. To avoid a double
  announcement, the fallback either switches off `sonner`'s own live region or hides only the
  duplicated title and description from assistive technology. It never puts `aria-hidden` on the
  whole toast: the Close button must stay in the accessibility tree with its name (AC-4).
- **Repeated errors (AC-5):** a second failed submit with the same message must be announced again.
  With one fixed toast id, dismiss-at-submit followed by show-on-failure can update the still-exiting
  toast in place and add nothing new to the live region. The planner picks the mechanism (for
  example, a new toast id per attempt while the form still shows at most one toast, waiting for the
  dismissal, or re-inserting the text into the fallback region) and proves it with the
  two-consecutive-`401`s test.
- **Order (AC-5):** on failure the hook resets and focuses the password field (or the first invalid
  field) first, and only then shows the toast, so the polite text is queued after the focus change.
- The close button is a native `<button>`, reachable by Tab because the toaster renders after the
  page content, and operable with Enter or Space. Its accessible name is localized.
- Toast status does not rely on color alone: it has an icon plus text (NFR-005). Orange is not an
  error color (NFR-007); errors use `destructive`.
- The countdown is visible text on a disabled button whose `aria-label` keeps the name constant.
  "Sign In" is contained in the visible label (WCAG 2.5.3; web-patterns §10a, F3), so the button
  is not re-announced each second. The 429 toast text has no number.
- After a failed submit, focus stays on the password (or the first invalid field), and a toast
  never takes focus.
- Focus indicators: inputs get a 2px border (`#ff5a00`, 3.13:1 on white). Buttons and links get a
  2px `#c2410c` ring on every surface (≥ 4.69:1). The resting input border is 3.32:1 (WCAG 1.4.11).
- At 360 px (BRD D9, NFR-006) the toast is `min(100vw - 2rem, 24rem)` wide and causes no
  horizontal scroll.

## Tests that change with the behavior (not to hide a defect)

| Test file                                        | Change                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `features/auth/components/sign-in-form.spec.tsx` | The "always-mounted alert region" test (US-01-01 AC-1) becomes the polite toast-region test (AC-5). The alert-text assertions in AC-3/AC-4 become toast assertions (render a `Toaster`). The countdown is asserted on the button, plus a blocked submit that leaves the toast in place. Two `401`s in a row → the message is announced twice, once per submit, with no duplicate (AC-5). |
| `features/auth/hooks/use-sign-in-form.spec.tsx`  | Guards stay unchanged. Add dismiss-on-submit, clear-on-edit, and the call order on failure: focus the password, then show the toast (AC-5).                                                                                                                                                                                                                                              |
| `components/ui/input.spec.tsx`                   | The invalid style and the focus classes (`field-focus`, no `focus-ring`).                                                                                                                                                                                                                                                                                                                |
| `components/ui/password-input.spec.tsx`          | The toggle is a plain button with no ring or hover style; the group shows the focus border.                                                                                                                                                                                                                                                                                              |
| `components/ui/button.spec.tsx`                  | Add the shadow per variant, including `outline`.                                                                                                                                                                                                                                                                                                                                         |
| `styles/theme.spec.ts`                           | The pair table and the exact values above (`--input` included).                                                                                                                                                                                                                                                                                                                          |
| `app/[locale]/layout.spec.tsx`                   | A `Toaster` is present inside `I18nProvider`.                                                                                                                                                                                                                                                                                                                                            |

New unit tests:

- `sign-in-toast.spec.ts`
- `error-toast.spec.tsx`: the close name in `en`/`uk`; `showErrorToast` with the same id replaces the earlier toast; `dismissErrorToast` removes it.
- `toaster.spec.tsx`: the region's exact accessible name in `en`/`uk`, `aria-live="polite"`, and that the region is present before any toast.

## Open points

- `#c2410c` on `#fff1ea` is 4.69:1, as D-01-21 states (clarification Q1's 4.72 is superseded).
- The planner checks the `sonner` API against the installed package:
  - the region label prop, and whether `sonner` adds hotkey text such as "alt+T" to the region name (AC-5 needs the name to be exactly the localized label);
  - the politeness of the region, and whether it is mounted before the first toast;
  - whether `toast.custom` with the same id replaces the earlier toast, and whether re-showing an id that is still being dismissed adds new text to the live region (AC-5 repeated errors);
  - how Escape is handled.

  Where `sonner` falls short, use the `toaster.tsx` fallback described under Accessibility. If AC-4 or AC-5 still cannot be met, report back instead of adding a second toast library.

- Promotions at HUMAN_ACCEPTANCE (story Notes):
  - web-patterns §9: two oranges (D-01-19/21/22), `field-focus`, `link`, and the `--input` 3:1 rule;
  - web-patterns §7: a toast instead of the form-level alert, in two places, with a polite announcement;
  - web-patterns §10a: the countdown on the button, and clear-on-edit.
