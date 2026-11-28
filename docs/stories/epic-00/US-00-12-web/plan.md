---
artifact_type: implementation_plan
story: US-00-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T14:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/spec-review.md, version: 2 }
---

# US-00-12-web — Plan

## Approach

`showErrorToast` keeps `duration: Infinity`; the 10 s lifetime moves into the product. A private
`TimedErrorToast` calls `useToastLifetime(onExpire)`, which counts down unless a shared pause flag
is on. The flag comes from `useToastPause` in `Toaster` (pointer in region, focus in region, hidden
tab) and reaches each toast through a small context, because sonner's own timer cannot pause on
keyboard focus (spec Summary). The three success toasts, their strings and the `success` tone are
deleted. Simplest: no dependency, no per-toast listeners, one pause source. Paths are under
`apps/web/src`.

## Changes

Order: utils, context, hooks, components, features, strings.

- 1 | `lib/utils/document-hidden.ts` (create) | `subscribeDocumentHidden(onChange): () => void`, `getDocumentHidden(): boolean`, `getServerDocumentHidden(): false` — `useSyncExternalStore` arguments over `visibilitychange` (08). | AC-2
- 2 | `components/ui/toast-pause-context.ts` (create) | `ToastPauseContext = createContext<boolean \| null>(null)`; `useIsToastPaused(): boolean` reads with `use()`, throws when `null` (05). Reader name differs from the owner (spec-review F8). | AC-2
- 3 | `hooks/use-toast-pause.ts` (create) | `useToastPause(): { isPaused; ref: RefCallback<HTMLElement>; handlers: { onMouseEnter, onMouseLeave, onFocus, onBlur } }`. `isPaused` = pointer OR focus OR hidden tab. `onBlur` clears focus only if `relatedTarget` is outside `currentTarget`. A `MutationObserver` (childList, subtree) on the `ref` element re-sets focus to `el.contains(document.activeElement)`. | AC-2
- 4 | `hooks/use-toast-lifetime.ts` (create) | `TOAST_LIFETIME_MS = 10_000`; `useToastLifetime(onExpire: () => void): void`. Reads `useIsToastPaused()`. A ref holds the time left; effect on `[isPaused, onExpire]`: unless paused, stamp `Date.now()` and `setTimeout(onExpire, left)`; cleanup clears it and subtracts the elapsed time. Imports nothing from `error-toast.tsx`. | AC-1, AC-2
- 5 | `components/ui/error-toast.tsx` (modify) | Tones `destructive \| warning \| info`; remove the `success` entry and `CircleCheck`. Private `TimedErrorToast({ id, ...content }: { id: ToastId } & ErrorToastContent)`: `dismiss = () => toast.dismiss(id)`, `useToastLifetime(dismiss)`, renders `ErrorToast … onDismiss={dismiss}`. `showErrorToast` renders it; options unchanged. | AC-1, AC-5
- 6 | `components/ui/toaster.tsx` (modify) | Call `useToastPause()`; render `<ToastPauseContext value={isPaused}><div ref={ref} {...handlers}><Sonner …/></div></ToastPauseContext>`. The `div` has no class or style (D-02-14 position kept). | AC-2
- 7 | `features/projects/hooks/use-edit-project-form.ts` (modify) | `leaveFor(href, title)` (drop `tone`) is used by `archived` only. `updated`: `hasLeft.current = true; router.replace(returnHref)`, no toast. | AC-3
- 8 | `features/projects/hooks/use-project-state.ts` (modify) | Restore success branch: remove the `showToast` line, keep `focusProjectTitle()`. | AC-4
- 9 | `features/auth/hooks/use-check-inbox.ts` (modify) | `outcome.ok`: `countdown.start(RESEND_COOLDOWN_SECONDS); return;`; drop the `errorToast.show` line. | AC-5
- 10 | `features/i18n/messages/en.json`, `uk.json` (modify) | Remove `projects.edit.saved`, `projects.details.restored`, `auth.forgotPassword.inbox.resendSent` in both (spec Strings). No key added. | AC-3–5
- 11 | Specs (create / modify) | Per the AC → test matrix; TEST_FIRST owns them. | all

## Impact

- Every `showErrorToast` toast gets the 10 s lifetime and needs a `Toaster` ancestor:
  `useIsToastPaused` throws without it. Sonner renders toasts inside `<Toaster>` today, so none
  breaks; specs that mock `showErrorToast` are unaffected (signature unchanged).
- Inline `ErrorToast` (Google alert) is unchanged and has no lifetime (AC-1).
- Specs that cross 10 s with fake timers and then assert a toast (`resend-verification.spec.tsx`
  Retry-After, sign-in, register, forgot-password) assert before 10 s or accept removal; re-run
  first, change only what fails for that reason.
- Specs changed because FR-049 changed the requirement: `error-toast.spec.tsx` (success tone, "stays
  until Close"), `use-project-state.spec.tsx`, `project-state-actions.spec.tsx`,
  `use-edit-project-form.spec.tsx`, `use-check-inbox.spec.tsx`, `forgot-password.spec.tsx`.
- `styles/theme.spec.ts`, `app/api/auth/sign-in/route.int-spec.ts` match `success` in other
  meanings (tokens, outcomes): re-run, unchanged. `success-*` tokens stay.
- Unchanged: toast position and look, `useErrorToast`, banners, field errors, Account resend
  `already_verified` info toast (C1).

## Migration

None: no Prisma, `bff` schema, route handler or api-client change.

## Decisions

- **Lifetime owner:** product code (`useToastLifetime`), sonner `duration: Infinity`. Sonner 2.0.8
  pauses on hover and hidden tab, not on keyboard focus; two timers would race.
- **Pause reaches toasts by context** from `Toaster`: sonner renders toasts inside it, so no
  module-level store is needed. 05 allows a Provider for cross-cutting UI state; one reader hook
  throws when it is missing.
- **Closing the focused toast (AC-2):** a `MutationObserver` on the wrapper re-checks
  `contains(document.activeElement)`. `blur` is not reliable when a focused node is removed
  (jsdom, browsers), and sonner removes the node after its exit animation.
- **Hidden tab:** `useSyncExternalStore` over `document.hidden` (spec A1); server snapshot `false`.
- **No memoization** (01); refs are written only in effects and handlers. `Date.now()` in the
  effect is a browser timer, so 12's `now` parameter does not apply.
- **`TimedErrorToast` stays in `error-toast.tsx`:** moved out, it and `showErrorToast` would import
  each other. `src/hooks` importing `components/ui/toast-pause-context` is allowed (08).
- **Next.js API:** none used, so no Next.js doc is cited. **New dependency:** none.

## AC → test matrix

Specs sit next to the file. Use `vi.useFakeTimers()`, advance with `act(() => vi.advanceTimersByTimeAsync(ms))`,
and advance before switching back (12). Specs render `<Toaster />` inside `I18nProvider`.

- AC-1 | hook | `hooks/use-toast-lifetime.spec.tsx` | Not called at 9 999 ms, once at 10 000 ms; no call after unmount; `onExpire` identity change keeps time left.
- AC-1 | component | `components/ui/error-toast.spec.tsx` | Via real `Toaster`: present at 9 999 ms, gone at 10 000 ms for `destructive`, `warning`, `info`; Close dismisses earlier; a replacing toast has its own full 10 s and the first one's timer does not touch it; inline `ErrorToast` never dismisses itself after 60 s; success cases of the old spec removed.
- AC-1 | hook | `hooks/use-error-toast.spec.ts` | `show` twice: second alive at 9 s after its own show, gone at 10 s; dismissed on unmount.
- AC-2 | hook | `hooks/use-toast-pause.spec.tsx` | Initially not paused; mouseenter/leave; focus in/out; blur to inside keeps pause; pointer leaves while focus stays: paused; focus leaves while pointer stays: paused; `visibilitychange` hidden/visible; unmount removes listener and observer.
- AC-2 | component | `components/ui/toaster.spec.tsx` | Hover at 4 s, leave after 30 s: present at 5 999 ms more, gone at 6 000; Tab to Close pauses, blur outside resumes with time left; two toasts pause and resume together; two toasts, Close on the focused one, advance past the ~200 ms exit (no fake `blur`): the other is dismissed after its time left (F9); hidden tab pauses; a shown toast takes no focus (kept).
- AC-2 | unit | `lib/utils/document-hidden.spec.ts` | Getter follows `document.hidden`; subscribe fires on `visibilitychange`, unsubscribe stops it; server snapshot `false`.
- AC-3 | hook | `features/projects/hooks/use-edit-project-form.spec.tsx` | `updated` → `router.replace` to Details and to the list origin, `showErrorToast` not called; `archived` → warning toast `archivedNotSaved` and replace to Details; double submit still locked.
- AC-4 | hook | `features/projects/hooks/use-project-state.spec.tsx` | Restore success: Active, title focused, no toast; failed Restore: `errors.unexpected` toast; failed Archive: dialog alert.
- AC-4 | component | `features/projects/components/project-state-actions.spec.tsx` | Restore click: no toast in the region, title focused; failure toast shown.
- AC-5 | hook | `features/auth/hooks/use-check-inbox.spec.tsx` | Resend ok: countdown restarts at `RESEND_COOLDOWN_SECONDS`, no toast; rate-limited with seconds: toast and countdown; failure: destructive toast.
- AC-5 | component | `features/auth/components/forgot-password.spec.tsx` | Resend success: no toast, button disabled with countdown text; failure toast present before 10 s.
- AC-1 | hook | `features/auth/hooks/use-resend-verification.spec.tsx` | `already_verified` still shows the `info` toast (C1); Retry-After case asserts before 10 s.
- AC-3–5 | typecheck | `features/i18n/messages/{en,uk}.json` | The three keys absent in both; message type fails on a stale use.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test` for
  `@archipelago/web`; `pnpm format:check`.
- `grep -rn "resendSent\|edit.saved\|details.restored\|tone: 'success'" apps/web/src` has no hit.
- Manual, non-blocking (Before accepting): in a browser, trigger a failed sign-in; the toast is
  gone after 10 s; hover, or Tab to Close, keeps it; leaving resumes. Note the result per step.
