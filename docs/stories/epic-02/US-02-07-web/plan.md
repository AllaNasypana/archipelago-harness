---
artifact_type: implementation_plan
story: US-02-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T15:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-07-web/spec-review.md, version: 3 }
---

# US-02-07-web — Plan

## Approach

One client `LeaveGuardProvider` in `app/[locale]/layout.tsx` owns the guard state and the one `UnsavedChangesDialog`. Exits consult it: `GuardedLink` (Link `onNavigate`), `useLocaleToggle` and `useLogOut` (`request(...)`), browser Back (`popstate` + one history sentinel), the tab (`beforeunload`). The form arms it with `useUnsavedChangesGuard(isDirty, onDiscard)` from RHF `isDirty` (raw values, A3). App-initiated exits only `disarm()`. No dependency, api, BFF or ADR (R5). The spec's "Guard state" and "Strings" are the detail; this plan does not repeat them. Next.js docs: `01-app/03-api-reference/02-components/link.md` (`onNavigate`: SPA navigation only, not modifier-click); `01-app/01-getting-started/04-linking-and-navigating.md` (Native History API).

## Changes

Paths under `apps/web/src/`. Order: utils → hooks → provider → components → wiring → route.

| # | File | What (signature) | AC |
|---|---|---|---|
| 1 | create `lib/utils/history-sentinel.ts` | `pushSentinel(): void` (keeps existing state keys); `isOnSentinel(): boolean` | 1, 6, 7 |
| 2 | create `lib/utils/leave-listeners.ts` | `attachLeaveListeners({ onBack }): () => void` (`beforeunload`, `popstate`) | 1, 4 |
| 3 | create `lib/utils/restore-focus.ts` | `restoreFocus(origin: HTMLElement \| null): void`; body/removed/disabled → `main h1` | 2 |
| 4 | create `providers/leave-guard-context.ts` | `LeaveGuard` type and `LeaveGuardContext` (null default), spec "Components" | all |
| 5 | create `hooks/use-leave-guard-state.ts` | `useLeaveGuardState(): { guard; dialog }`, spec "Guard state" + D1, D2 | 1, 2, 3, 5, 6, 7 |
| 6 | create `hooks/use-leave-guard.ts` | `useLeaveGuard(): LeaveGuard`; throws without Provider (§5) | all |
| 7 | create `hooks/use-unsaved-changes-guard.ts` | `useUnsavedChangesGuard(isDirty, onDiscard): void`; D3 | 1, 5, 7 |
| 8 | create `hooks/use-guarded-navigate.ts` | `useGuardedNavigate(href): (e: { preventDefault(): void }) => void` | 1, 2 |
| 9 | create `components/ui/unsaved-changes-dialog.tsx` | `UnsavedChangesDialog({ open, onStay, onDiscard, onCloseAutoFocus })` on `ConfirmDialog` | 1, 2 |
| 10 | create `components/ui/guarded-link.tsx` | `GuardedLink` = `Link` + `onNavigate`; `href: string` | 1 |
| 11 | create `providers/leave-guard-provider.tsx` | `LeaveGuardProvider({ children })`: context + dialog | all |
| 12 | modify `components/layout/brand-link.tsx` | `Link` → `GuardedLink` | 1 |
| 13 | modify `components/layout/sidebar-nav.tsx` | `Link` → `GuardedLink`; `onClick={onNavigate}` stays (drawer closes first, A4) | 1 |
| 14 | modify `features/projects/components/project-page-header.tsx` | back `Link` → `GuardedLink` | 1 |
| 15 | modify `features/i18n/hooks/use-locale-toggle.ts` | `handleSelect`: body moves to a local `select(next)`; `request(() => void select(next))` after the same-locale check | 3 |
| 16 | modify `features/auth/hooks/use-log-out.ts` | `handleLogOut`: `request(() => void logOut())`; lock inside the held action | 3, 5 |
| 17 | modify `hooks/use-session-ended-redirect.ts` | `guard.disarm()` before each `replace`; contract unchanged (F7) | 5 |
| 18 | modify `features/auth/hooks/use-signed-out-listener.ts` | `guard.disarm()` before `replace` | 5 |
| 19 | modify `features/projects/hooks/use-create-project-form.ts` | spec "Form wiring"; returns `handleCancel(e): Promise<void>` | 1, 2, 5, 6, 7 |
| 20 | modify `features/projects/components/create-project-form.tsx` | Cancel `ButtonLink` `onNavigate={handleCancel}` (R4) | 5, 6 |
| 21 | modify `features/i18n/messages/en.json`, `uk.json` | `unsavedChanges.{title,description,stay,discard}` per spec "Strings" | 1, 2 |
| 22 | modify `app/[locale]/layout.tsx` | `LeaveGuardProvider` inside `I18nProvider`, around `QueryProvider` and `Toaster` | all |
| 23 | modify `test/render-with-i18n.tsx` | wrap in `LeaveGuardProvider`; export `TestProviders({ locale?, children })` for `renderHook` (F11) | tests |

No `useMemo`/`useCallback` (§1). Nothing for onboarding (A1).

## Decisions

- **D1 order of `leave()` (F13).** `disarm()`; on the sentinel: `history.back()`, resolve after `popstate` plus `nextMacrotask()` (Next's own `popstate` handler runs first; the held push/replace is then the final URL). Fallback: resolve after 500 ms without `popstate`, so Discard never hangs. A unit test fixes the call order.
- **D2 arm during a pending `leave` (F8).** The state hook keeps the pending `leave` promise and a version bumped by `arm` and `disarm`. `arm` waits for it and runs only if no `disarm` came in between (Cancel → Create again, F6).
- **D3 effect inputs and stale sentinel (F9).** The effect depends on `isDirty` only; `onDiscard` goes through a ref (01-react-compiler). The clean branch runs `leave()` on mount too, which pops a sentinel left after a confirmed reload.
- **D4 focus (F10).** `origin` is `document.activeElement` at `request`; `body` or null → `main h1`.
- **D5 session-ended Back (F12).** The spec row "no extra entry" overstates. Armed history is [prev, Create, sentinel]; `replace` overwrites only the sentinel, so Back from Session Expired / Login returns to Create's entry. Accepted: AC-5 holds, one extra Back step; IMPLEMENTATION notes it, manual M2 covers it.
- **D6 Back stays in this story.** M2 checks that `history.back()` from the sentinel neither reloads nor remounts. If unreliable, the human decides the split in spec "Open points"; the plan does not.
- No new dependency; the §13 row (`popstate`, one sentinel, `beforeunload`) is promoted at acceptance.

## Impact

- `useLeaveGuard` throws without the Provider. Specs of every consumer need `TestProviders` or `renderWithI18n` (item 23): `useSessionEndedRedirect` users (`use-resend-verification`, `use-unverified-banner`, `use-project-state`, `use-edit-project-form`, `use-create-project-form`), `useSignedOutListener`, `useLogOut`, `useLocaleToggle`, `ProjectPageHeader`, `SidebarNav`, `NavDrawer`, `BrandLink`, `AppShell`, `AppHeader`, `ProfileMenu`, `ShellProfile`. Specs using `I18nProvider` directly change only where their subject needs it; TEST_FIRST runs `pnpm --filter @archipelago/web test` and fixes the failing ones. Test wiring, not behavior.
- Must not change: sign-out, locale cookie + push, create success navigation, Cancel target, Edit and Details pages (unarmed `GuardedLink` is a plain Link), drafts kept by Activity when not discarded.
- Promote at acceptance: §13 row; §5 / §8 line for the guard, `GuardedLink`, `useGuardedNavigate`.

## Migration

None (no Prisma, no `bff` change).

## AC → test matrix

Vitest + Testing Library (jsdom); history and `beforeunload` asserted on spies and dispatched events. Specs sit next to their file.

| AC | Level | Test file (under `src/`) | Cases |
|---|---|---|---|
| 1, 6, 7 | unit | `lib/utils/history-sentinel.spec.ts` | marks, keeps keys; true/false; no second push |
| 4 | unit | `lib/utils/leave-listeners.spec.ts` | prevented while attached; not after remove; `popstate` → `onBack` |
| 2 | unit | `lib/utils/restore-focus.spec.ts` | origin; removed → h1; body/null → h1; disabled → h1 |
| 1, 2, 3, 5, 6, 7 | unit | `hooks/use-leave-guard-state.spec.tsx` | unarmed runs action |
|  |  |  | armed holds action, opens dialog |
|  |  |  | Stay, Esc, outside: dropped, focus back, no history call |
|  |  |  | Discard order: `onDiscard`, `leave`, macrotask, action (D1) |
|  |  |  | `arm`: one sentinel; re-arm on sentinel none |
|  |  |  | leave off sentinel at once; 500 ms fallback |
|  |  |  | Back: dialog; Stay re-pushes; Discard only `history.back()` |
|  |  |  | `disarm` sync, idempotent, no history call; arm during leave (D2) |
| 1, 5, 7 | unit | `hooks/use-unsaved-changes-guard.spec.tsx` | dirty arms; changed back → one `leave`; hide only disarms |
|  |  |  | clean mount on stale sentinel pops it; new closure no re-arm |
| 1, 2 | unit | `hooks/use-guarded-navigate.spec.tsx` | unarmed nothing; armed held until Discard; Stay never pushes |
| all | unit | `hooks/use-leave-guard.spec.tsx` | throws without Provider; returns value inside |
| 1, 2 | component | `components/ui/unsaved-changes-dialog.spec.tsx` | en and uk texts; Stay first, focused, outline; Discard default |
|  |  |  | no Save; Esc and outside → `onStay` |
| 1 | component | `components/ui/guarded-link.spec.tsx` | unarmed navigates; armed → dialog; Ctrl/Cmd/middle-click none |
| 1, 2, 3 | component | `providers/leave-guard-provider.spec.tsx` | one dialog; Stay and Discard with a probe |
| 1 | component | `components/layout/brand-link.spec.tsx`, `sidebar-nav.spec.tsx`, `nav-drawer.spec.tsx` | armed → dialog; drawer closes first, stays closed on Stay (A4) |
| 1 | component | `features/projects/components/project-page-header.spec.tsx` | back link armed → dialog; unarmed plain |
| 3 | unit | `features/i18n/hooks/use-locale-toggle.spec.tsx` (new), `components/locale-toggle.spec.tsx` | armed: no cookie before Discard; Stay: none; Discard: cookie, push |
| 3, 5 | unit | `features/auth/hooks/use-log-out.spec.tsx` | armed: no `postSignOut` before Discard; Stay: none |
|  |  |  | Discard: disarm before `replace`, broadcast; failure toast (F4) |
| 5 | unit | `hooks/use-session-ended-redirect.spec.tsx`, `features/auth/hooks/use-signed-out-listener.spec.tsx` | `disarm` before `replace`; returns unchanged; no dialog |
| 1, 2, 5, 6, 7 | unit | `features/projects/hooks/use-create-project-form.spec.tsx` | typing arms; back to opening values disarms |
|  |  |  | success: `leave` before navigation; Cancel: `leave`, push |
|  |  |  | Discard resets form on hide; plain draft kept |
|  |  |  | Cancel → Create → arms after `leave` (F6); submit in flight (A5) |
| 1, 2, 3, 5 | component | `features/projects/components/create-project-form.spec.tsx` | changed + back/sidebar/toggle/Log out → dialog; Cancel, untouched: none |
|  |  |  | Stay keeps values and errors; Log out → Stay: h1, page usable (F5) |
| 1, 2 | unit | `features/i18n/messages/success-toast-strings.spec.ts` (existing parity) | `unsavedChanges` keys in `en` and `uk` |
| all | unit | `app/[locale]/layout.spec.tsx` | Provider mounted inside `I18nProvider` |
| 4 | manual M1 | `tests.md` | Chrome, Safari, dirty: close, reload, typed URL, external link → prompt; clean, Cancel, created → none |
| 1, 5, 6, 7 | manual M2 | `tests.md` | dirty → Back → dialog → Stay → Back → Discard → previous page |
|  |  |  | dirty → clean → Back once → previous page, no dialog |
|  |  |  | Cancel, create, Discard → Back → page before Create |
|  |  |  | Cancel → Create → Back → dialog (F6); reload dirty, then Back (F9) |
|  |  |  | session ended while dirty, then Back (D5); no reload or remount (D6) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `typecheck`, `lint`, `test` for `@archipelago/web`; `pnpm format:check`; `pnpm build` (layout and client boundary change).
- `grep -rn "popstate\|beforeunload\|history\.\(push\|back\)" apps/web/src` outside specs: only `lib/utils/history-sentinel.ts`, `leave-listeners.ts` and `hooks/use-leave-guard-state.ts` (§13).
- Files in `hooks`, `components/ui`, `providers`, `lib` import no `@/features/*` except `@/features/i18n` (§8).
