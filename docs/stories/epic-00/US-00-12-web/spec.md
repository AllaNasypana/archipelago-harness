---
artifact_type: specification
story: US-00-12-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-28T14:33:04Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/clarification.md, version: 1 }
feedback:
  - {
      at: 2026-11-28T14:32:26Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-00/US-00-12-web/spec-review.md,
      version: 1,
    }
---

# US-00-12-web — Show toasts only for errors, gone after 10 seconds

## Summary

Every toast of the product disappears by itself 10 s after it appears; the countdown pauses
while the pointer or keyboard focus is in the toast region and continues with the time left. The
three success notifications (Edit Project Save, Restore, Check Your Inbox Resend) are removed
with their strings and the `success` tone. Because sonner's own timer cannot pause on keyboard
focus together with hover, the lifetime is owned by the product (Design → Components).

## Acceptance criteria

- **AC-1** Given a toast shown by `showErrorToast` (tone `destructive`, `warning` or `info`,
  including Account resend "Your email is already verified."), when 10 000 ms pass without a
  pause, then it is dismissed; Close dismisses it earlier; a new failed attempt still dismisses
  the previous toast of the form and shows a new one with its own full 10 s. The inline Google
  sign-in alert (`ErrorToast` outside sonner) has no lifetime. _(FR-049, PRJ-AC-042, PRJ-BR-024,
  D-02-22, C1)_
- **AC-2** Given one or more toasts are shown, when the pointer is over the toast region or focus
  is inside it (a Close button), then the countdown of every shown toast is paused; when both
  have left, each continues with the time that was left (no restart, C2); a toast never takes
  focus itself. Pointer and focus are independent: leaving with the pointer while focus stays
  inside keeps the pause. When the focused toast is closed while others are shown, the pause from
  focus ends (unless the pointer is still in the region): the other toasts continue with their
  time left, and the pause never stays on after the focus is gone. _(FR-049, PRJ-AC-042, NFR-005, C2, C3)_
- **AC-3** Given Edit Project, when Save succeeds, then the page is replaced with its return
  target (Details, or the list Edit was started from) and no toast is shown; the `archived`
  outcome keeps its `warning` toast `projects.edit.archivedNotSaved`. _(PRJ-AC-019, PRJ-BR-022,
  UF-03 step 4, D-02-20)_
- **AC-4** Given an Archived Project's Details, when Restore succeeds, then the Active state is
  shown, focus is on the Project title and no toast is shown; a failed Restore (`errors.unexpected`)
  and a failed Archive still show their errors. _(PRJ-AC-031, PRJ-BR-023, UF-06 step 3, FR-015)_
- **AC-5** Given Check Your Inbox, when Resend succeeds, then no toast is shown and the restarted
  countdown is the confirmation; field errors, banners, rate-limit and failure
  toasts are unchanged apart from the 10 s lifetime (AC-1); the inline Google alert is unchanged. _(FR-049 bullets 1, 3, 4)_

## Out of scope

- Inline Google sign-in alert, banners, field errors, inline save status: unchanged (FR-049 bullet
  4, R2). Toast position and look of `destructive` / `warning` / `info` (D-02-14, R5).
- Any change to the Account resend flow other than the lifetime (C1); the `success-*` tokens (used
  by badges and `verify-email.tsx`).
- BRD BR-032 is met by removing strings in both files; no new string. Drift in EPIC-02 §10, the
  design README table, PRD (context → Drift): not edited here.
- web-patterns §7 and `12-tests.md` text: promoted at HUMAN_ACCEPTANCE, not in this stage.

## Design — web

### Route

None. No page, route handler, redirect or Next.js file convention changes; no Next.js API is
named, so no Next.js doc is cited. The one `<Toaster />` stays in `[locale]/layout.tsx`.

### Components

| Where                                              | Change                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/ui/error-toast.tsx`                    | `ErrorToastContent.tone` is `'destructive' \| 'warning' \| 'info'`; the `success` entry of `TONES` and the `CircleCheck` import are removed. `ErrorToast` (the look) is unchanged. `showErrorToast` keeps `duration: Infinity`, `dismissible: false`, and renders `TimedErrorToast` (below) instead of `ErrorToast`.                                                                                                                    |
| `components/ui/error-toast.tsx` `TimedErrorToast`  | Private component: `({ id } & ErrorToastContent)`; `dismiss = () => toast.dismiss(id)`; calls `useToastLifetime(dismiss)`, renders `<ErrorToast … onDismiss={dismiss} />`. `id` reaches it because `toast.custom` passes it to the render function. Stays here: moved out, it and `showErrorToast` would import each other (a cycle); recorded at promotion (07/08).                                                                    |
| `components/ui/toast-pause-context.ts`             | `ToastPauseContext` (boolean, default none) and `useToastPaused()` which throws when the provider is missing (05).                                                                                                                                                                                                                                                                                                                      |
| `components/ui/toaster.tsx`                        | Calls `useToastPause()`; renders `<ToastPauseContext value={isPaused}><div {...handlers}><Sonner … /></div></ToastPauseContext>`. The `div` has no style: sonner's list is `position: fixed`, so layout and D-02-14 offsets stay. Sonner is a descendant of the provider, so toast elements read the context like they read i18n today.                                                                                                 |
| `hooks/use-toast-pause.ts` (new, `src/hooks`)      | `useToastPause(): { isPaused; handlers: { onMouseEnter, onMouseLeave, onFocus, onBlur } }`. `isPaused` = `isPointerIn` OR `isFocusIn` OR `isHidden`. `onBlur` clears `isFocusIn` only when `relatedTarget` is outside `currentTarget`; closing the focused toast also clears it (AC-2; planning picks how, e.g. re-check `contains(document.activeElement)`). `isHidden` = `document.hidden` via `useSyncExternalStore` (A1).           |
| `lib/utils/document-hidden.ts` (new)               | `subscribeDocumentHidden(cb)`, `getDocumentHidden()`, `getServerDocumentHidden()` (`false`): the three `useSyncExternalStore` arguments (`visibilitychange`).                                                                                                                                                                                                                                                                           |
| `hooks/use-toast-lifetime.ts` (new, `src/hooks`)   | `TOAST_LIFETIME_MS = 10_000`; `useToastLifetime(onExpire: () => void): void`. Imports only `useToastPaused`, nothing from `error-toast.tsx` (no cycle, §6). A ref holds the time left. Effect on `[isPaused, onExpire]`: unless paused, record `Date.now()` and time out after the time left to `onExpire()`; cleanup clears it and subtracts the elapsed time. So a pause resumes with the time left (C2) and unmount leaves no timer. |
| `features/projects/hooks/use-edit-project-form.ts` | `leaveFor(href, title)` → only the `archived` branch uses it (warning toast, then `router.replace`); the `updated` case sets `hasLeft.current = true` and calls `router.replace(returnHref)` without a toast. Parameter `tone` is dropped (always `warning`).                                                                                                                                                                           |
| `features/projects/hooks/use-project-state.ts`     | Restore success branch: `showToast(...)` removed, `focusProjectTitle()` stays. `showToast` / `clearToast` / `toastId` stay for the error toasts.                                                                                                                                                                                                                                                                                        |
| `features/auth/hooks/use-check-inbox.ts`           | `outcome.ok` → `countdown.start(RESEND_COOLDOWN_SECONDS)` and `return`; the `errorToast.show` line goes.                                                                                                                                                                                                                                                                                                                                |

Reused unchanged: `useErrorToast`, `buttonVariants`, `useI18n`, `dismissErrorToast`. The timer uses
`Date.now()` inside an effect (a browser timer, not a "current time" function), so 12's `now`
parameter does not apply; Vitest fake timers drive `Date` and `setTimeout`.

### Form

None. Edit Project's form, schema and submit lock are unchanged.

### UI states

| State                                             | Shows                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Error toast, countdown running                    | The toast as today; gone 10 s after it appears (sonner exit animation follows `toast.dismiss`).                 |
| Pointer in the region, or focus on a Close button | Toast stays; countdown of all toasts frozen. No visual progress indicator (none in the mockups; not invented).  |
| Pointer and focus left                            | The countdown continues with the time left.                                                                     |
| Edit Project Save succeeds                        | The form stays loading (`isLoading`, kind `updated`) until the route changes; then the return target; no toast. |
| Restore succeeds                                  | Active badge and actions, focus on the title, no toast.                                                         |
| Check Your Inbox Resend succeeds                  | Button disabled with the restarted countdown text; no toast.                                                    |
| Resend and Restore failures, Archive error        | Unchanged toasts / dialog alert, now with the 10 s lifetime.                                                    |

### Design

- No mockup change. `03-project-details.html` "Save success" and "Restore → success" and the
  `foundations/index.html` "Success (toast tone)" sample are overridden by the design README
  Foundations "Messages" correction; the "Error (toast tone)" sample stays the reference look.
- No new token or class. `border-success`, `bg-success-soft`, `text-success` stay in `theme.css`.
- App shell not touched (BRD D17 N/A).

### Strings

Removed in both `features/i18n/messages/en.json` and `uk.json`; no key is added.

| Key                                    | `en` (removed)      | `uk` (removed)               |
| -------------------------------------- | ------------------- | ---------------------------- |
| `projects.edit.saved`                  | Changes saved       | Зміни збережено              |
| `projects.details.restored`            | Project restored    | Проєкт відновлено            |
| `auth.forgotPassword.inbox.resendSent` | We sent a new link. | Ми надіслали нове посилання. |

Kept: `toast.dismiss`, `toast.region`, `projects.edit.archivedNotSaved`, `account.resend.alreadyVerified`.
The message type and the `en`/`uk` key-parity check follow the files, so a stale use fails
`typecheck`. `grep` finds no remaining use of the three keys.

### BFF and data

None: no route handler, api-client call or session effect. Every failure keeps its current
mapping (`apps/web/docs/patterns/07-bff-errors.md`); only the lifetime of its toast changes.

### Accessibility

- Close stays a native `button` with `toast.dismiss` as name; the toast never takes focus; the
  region stays polite, named `toast.region` (NFR-005, 07).
- Keyboard path: Tab to Close pauses the countdown (WCAG 2.2.1 compensation chosen in D-02-22);
  Enter/Space dismisses; Tab away resumes.
- Status is by text and icon as before, not by color alone. 360 px: width rule
  `min(calc(100vw-2rem),24rem)` unchanged.

## Test notes (for plan and TEST_FIRST)

- New specs: `use-toast-lifetime.spec.ts` / `toaster.spec.tsx` / `error-toast.spec.tsx` with fake
  timers: dismissed at 10 000 ms and not at 9 999 ms (AC-1); Close earlier (AC-1); a replaced toast
  has no timer left (AC-1); hover pause then resume with remaining time, e.g. hover at 4 s, leave
  after 30 s, gone 6 s later (AC-2); focus on Close pauses, blur to outside resumes (AC-2); pointer
  leaves while focus stays inside: still paused (AC-2); two stacked toasts pause together (AC-2);
  two stacked toasts, Close on the focused one: the other is dismissed after its time left (AC-2);
  hidden tab pauses (A1); no focus moves into the toast when shown (AC-2); inline `ErrorToast`
  never dismisses itself (AC-1).
- Changed because FR-049 changed the requirement, not to hide a defect: `error-toast.spec.tsx`
  (success tone, "stays until Close"), `use-project-state.spec.tsx`,
  `project-state-actions.spec.tsx`, `use-edit-project-form.spec.tsx` (AC-3: no toast, replace
  with the return target), `use-check-inbox.spec.tsx`, `forgot-password.spec.tsx` (AC-5).
- Changed where fake timers cross 10 s and then assert a toast (FR-049 changed the requirement):
  e.g. the Retry-After tests of `resend-verification.spec.tsx` and the sign-in, register and
  forgot-password specs; each asserts the toast before 10 s or re-checks it after.
- Re-run, expected unchanged: the other auth, banner and `resend-outcome` specs;
  `google-sign-in-alert` spec.
- Specs that spied `showErrorToast` with a mock keep working: its signature is unchanged.

## Open points

- **A1 changed mechanism:** the hidden-tab pause is no longer sonner's; the spec rebuilds it
  (`isHidden`) so the behavior the human accepted stays.
- **Promotion at acceptance:** `07-bff-errors.md` toast bullet (lifetime owned by
  `showErrorToast` via `TimedErrorToast` in the same file, pause set, tones `destructive`/`warning`/`info`, no success toast) and one line
  in `12-tests.md` (fake timers drive the toast countdown; advance before switching back).

## Feedback addressed

| Finding | Change                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------ |
| F1      | `useToastLifetime(onExpire)` imports nothing from `error-toast.tsx`; `TimedErrorToast` passes `() => toast.dismiss(id)`. |
| F2      | AC-2 holds the outcome of closing the focused toast; the hook row and Test notes carry it; the open point is gone.       |
| F3      | Test notes list the fake-timer specs that change where they cross 10 s.                                                  |
| F4      | Lint open point dropped.                                                                                                 |
| F5      | AC-5 says "unchanged apart from the 10 s lifetime (AC-1)".                                                               |
| F6      | No change; the A1 open point stays for the human.                                                                        |
| F7      | `TimedErrorToast` kept in `error-toast.tsx` (moving it creates a cycle); recorded at promotion.                          |
