---
artifact_type: review
story: US-00-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T14:54:04Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-12-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-12-web — Review

## Verdict

PASS — all checks green, every AC covered by a passing test, test files unchanged since TEST_FIRST, no blocking finding; one manual browser check is left for the human.

## Checks

Base `d5c51b7`, branch `epic/02-projects-management`.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 1 505 tests, web 263 files / 3 859 tests; web lint 2 warnings in files the story did not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 257 tests |
| `grep -rn "resendSent\|edit.saved\|details.restored\|tone: 'success'" apps/web/src` (plan Checks) | — | only the key list in `success-toast-strings.spec.ts` |
| SHA-256 of the 12 test files vs `tests.md` | — | all 12 match; no test repair |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `hooks/use-toast-lifetime.spec.tsx` (9 999 / 10 000 ms, unmount, identity change); `components/ui/error-toast.spec.tsx` "toast lifetime" (three tones, Close earlier, replacing toast's own 10 s, form unmount, inline `ErrorToast` never self-dismisses) | yes |
| AC-2 | `components/ui/toaster.spec.tsx` "countdown pause" (hover 4 s + 6 s left, Tab to Close / blur, pointer leaves while focus stays, two toasts together, focused toast closed, hidden tab, no focus move); `hooks/use-toast-pause.spec.tsx`; `lib/utils/document-hidden.spec.ts` | yes |
| AC-3 | `use-edit-project-form.spec.tsx` (`updated` replaces to every return target, no `showErrorToast`; `archived` warning unchanged); `edit-project-form.spec.tsx` | yes |
| AC-4 | `use-project-state.spec.tsx` (title focused after re-read, no toast; failures unchanged); `project-state-actions.spec.tsx` | yes |
| AC-5 | `use-check-inbox.spec.tsx` (204: no toast, countdown 60); `forgot-password.spec.tsx` (no toast, "Resend (60s)", disabled) | yes |
| AC-3–5 strings | `features/i18n/messages/success-toast-strings.spec.ts` + typecheck of the message type | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| N1 | non-blocking | Patterns (08) | `components/ui/error-toast.tsx:63` | The file now declares two components (`ErrorToast`, private `TimedErrorToast`); 08's exception covers only the imperative API. Justified in spec (F7) and plan (moving it creates an import cycle). | Widen the 08 exception at promotion (P3). |
| N2 | non-blocking | Correctness | `hooks/use-toast-pause.ts:57` | On touch devices a tap on a toast can leave the emulated `mouseenter` without a `mouseleave` until the user taps elsewhere, so the countdown may stay paused. Not covered by the ACs (pointer = hover); Close still works. | Human: observe in the manual check on a phone; a follow-up only if it matters. |
| N3 | non-blocking | Spec drift | `components/ui/toast-pause-context.ts:5` | Reader is `useIsToastPaused` (spec wrote `useToastPaused`), and `useToastPause` returns an extra `ref`; both decided in the plan (F8, MutationObserver). | None. |
| N4 | non-blocking | Manual check | plan Checks | Browser check of lifetime / hover / focus pause not made (no browser in IMPLEMENTATION); automated tests cover AC-1 and AC-2. | Human makes it (Before accepting). |

Security: no BFF route, cookie, session, api-client or logging change; nothing in AGENTS.md §7 is touched. Boundaries: `src/hooks` imports only `components/ui/toast-pause-context` and `lib/utils`, no feature (08). React Compiler (01): no `useMemo`/`useCallback`; refs written only in effects. Context (05): `use()`, reader throws without the Provider. Styles (09): wrapper `div` has no class or style; no new token. Localization (10): three keys removed from both `en` and `uk`, no new string. Framework: no Next.js API used.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`, "Error toasts" bullet. Replace the sentence "A toast stays until its Close button (`toast.dismiss` key), the next submit or its replacement." with:
  "A toast is shown only for a failure; a success shows none (FR-049, D-02-22). It disappears 10 s after it appears (`useToastLifetime`, `src/hooks`; sonner keeps `duration: Infinity`), Close, the next submit or its replacement dismiss it earlier. The countdown of every shown toast pauses while the pointer or the keyboard focus is in the region or the tab is hidden (`useToastPause` in `Toaster`, read through `ToastPauseContext`) and continues with the time left. An inline `ErrorToast` outside sonner has no lifetime. (US-00-12-web)"
  and replace "`ErrorToastContent.tone` is `destructive`, `warning`, `info` or `success`; `success` (`border-success bg-success-soft`, `CircleCheck` icon) confirms the result of an action (Save, Restore) and stays until Close like the other tones; `info`" with "`ErrorToastContent.tone` is `destructive`, `warning` or `info`; `info`". Index line unchanged.
- **P2** — `apps/web/docs/patterns/12-tests.md`, end of the `sonner` bullet, append: "A spec that waits for a toast to expire renders the real `<Toaster />` and uses `vi.useFakeTimers({ shouldAdvanceTime: true })`, advancing past 10 s and then 300 ms before `waitFor` its removal; a spec that crosses 10 s asserts its toast before then. (US-00-12-web)" Index line unchanged.
- **P3** — `apps/web/docs/patterns/08-file-roles.md`, the exception sentence: replace "stays in its file." with "stays in its file, together with the private component it renders (`TimedErrorToast`), which would otherwise import it back. (US-00-12-web)"

## For the human

**Before accepting** (plan Checks, manual, not yet made):

1. `pnpm db:up`, start api and web, open `/en/sign-in`, submit a wrong password.
2. The error toast appears top right; without touching it, it is gone about 10 s later.
3. Trigger it again, hover it for 20 s: it stays; move away: it is gone within the remaining time.
4. Trigger it again, Tab to its Close button: it stays while focused; Tab away: it continues and disappears.
5. Optional (N2): on a phone-width touch device, tap the toast body once and check it still disappears.
6. Edit a Project and Save, Restore an archived Project, Resend on Check Your Inbox: no toast appears.

Look at: `hooks/use-toast-pause.ts` (MutationObserver re-reads focus when a focused Close is removed) and `hooks/use-toast-lifetime.ts` (time left kept in a ref across pauses).

Residual risk: sonner's internal timer is unused (`duration: Infinity`); a sonner upgrade that changes how `toast.custom` mounts the element (remount per render) would reset the 10 s. Follow-up: the drift listed in `context.md` (EPIC-02 §10 rows, design README table, PRD "success") is still to be cleaned in the product documents.
