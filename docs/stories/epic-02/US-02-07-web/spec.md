---
artifact_type: specification
story: US-02-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T15:30:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-28T15:15:18Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-28T15:22:23Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-07-web — Ask before leaving a changed Create Project form

## Summary

A reusable leave guard (outside `features/*`) asks Stay on Page / Discard Changes before a
user-started exit from Create Project while its values differ from the opening ones, and arms the
browser's `beforeunload` confirmation. Cancel, an unchanged form, a saved form and the
application's own exits stay silent. Create Project is the first consumer; Edit Project
(US-02-08-web) and Goal forms reuse it (D-02-23).

## Acceptance criteria

Story ACs refined by the clarification; AC-6 and AC-7 follow from the Back mechanism (Design → Guard state).

- **AC-1** Given Create Project with values different from the opening ones (raw values, A3), when
  I click an in-app link (the back link, a sidebar link, a link in the mobile nav drawer, the
  header logo) or press browser Back, then the Unsaved Changes dialog opens with **Stay on Page**
  (first, `outline`) and **Discard Changes** (`default`), no Save action; the page, its URL and
  its values stay until I choose. A Ctrl/Cmd/middle-click is not a leave: no dialog.
  _(FR-050 bullet 1; PRJ-AC-043, PRJ-BR-025; D-02-24; R6)_
- **AC-2** Given the dialog, when I choose Stay on Page, press Escape or click outside it, then it
  closes and every value and field error is kept; focus returns to the control that started the
  exit when it is still focusable, otherwise to the page title (`h1`); when I choose Discard
  Changes, the exit I started completes unchanged and the entries are dropped. Initial focus is
  Stay on Page. _(FR-050 bullet 1; PRJ-AC-043; NFR-005; D-02-24; A4)_
- **AC-3** Given the same changed form, when I press the language toggle or Log out, then the same
  dialog opens before the locale cookie is written or the sign-out request is sent; Discard
  then performs the action as delivered (cookie, redirect, session revoke, broadcast); Stay keeps
  the form in the current language and signed in. _(FR-050 bullet 1; FR-004; FR-009; PRJ-AC-043; R8)_
- **AC-4** Given the same changed form, when I close or reload the tab or leave the application (a
  typed URL, an external link), then the browser's own confirmation is shown. _(FR-050 bullet 2;
  PRJ-AC-044; A2)_ Manual at acceptance in a real browser; a unit test proves `beforeunload` is
  prevented only while armed.
- **AC-5** Given Cancel, or values equal to the opening ones (also when changed back), or a
  Project just created (the page goes to Details), or an exit the application starts itself
  (session ended, signed out in another tab), then the page is left with no dialog and no browser
  confirmation, also after Discard Changes → Log out. _(FR-050 bullets 3, 4; PRJ-AC-045,
  PRJ-BR-021; D-02-24; FR-012)_
- **AC-6** Given I leave Create Project by Cancel, a successful create or Discard Changes, when I
  press Back on the page I reached, then the browser goes to the page before Create Project: the
  guard leaves no extra history entry. _(PRJ-BR-021; PRJ-AC-045)_
- **AC-7** Given I changed Create Project and then changed it back to the opening values (once or
  several times), when I press Back once, then the page before Create Project opens with no
  dialog. _(FR-050 bullet 3; PRJ-AC-045)_

AC-6 and AC-7: unit tests assert the history calls; a manual check in a real browser at acceptance.
Exit while submitting: the dialog opens as usual; Discard does not cancel the request (A5; no
toast, D-02-22).

## Out of scope

- Edit Project guard (US-02-08-web); forms in dialogs (BRD §14); the Weekly Focus dialog (FR-030).
- Onboarding Create step (D-01-09, EPIC-06; A1): `CreateProjectForm` arms the guard itself; the
  step may keep or omit it; nothing built for onboarding.
- Sign-out, session and locale-cookie behavior (unchanged, R8); no api or BFF change; no ADR
  (R5); trimmed comparison (raw values only, A3).

## Design — web

### Route

No new route. `app/[locale]/layout.tsx` mounts the client `LeaveGuardProvider` (`src/providers`)
inside `I18nProvider` (the dialog reads `useI18n`), around `children`, next to `QueryProvider`
(§5: cross-cutting client state, as `QueryProvider`). Every page, shell, auth layout and the
session-redirect hooks share one guard and one dialog. `create/page.tsx` is unchanged.
Next.js docs: `01-app/03-api-reference/02-components/link.md` → `onNavigate` (cancels SPA
navigations only; not fired for modifier-click; `router.push` and Back are not covered);
`01-app/01-getting-started/04-linking-and-navigating.md` → Native History API (`pushState`
integrates with the router; Next copies its own state keys into ours and keeps our keys).

### Components

By file role (§8); only new or changed files.

- `src/providers/leave-guard-context.ts` — `LeaveGuard` type; `LeaveGuardContext = createContext<LeaveGuard | null>(null)` (no default guard)
- `src/providers/leave-guard-provider.tsx` — Provider: calls `useLeaveGuardState`, renders `LeaveGuardContext` + `UnsavedChangesDialog`
- `src/hooks/use-leave-guard-state.ts` — All guard state and listeners (Guard state); returns the `LeaveGuard` value and the dialog props
- `src/hooks/use-leave-guard.ts` — `useLeaveGuard(): LeaveGuard` = `use(LeaveGuardContext)`; throws `useLeaveGuard needs a LeaveGuardProvider above it` when `null` (§5)
- `src/hooks/use-unsaved-changes-guard.ts` — `useUnsavedChangesGuard(isDirty: boolean, onDiscard: () => void): void` (Guard state → hook)
- `src/hooks/use-guarded-navigate.ts` — `useGuardedNavigate(href: string): (event: { preventDefault(): void }) => void` — not armed: nothing; armed: `preventDefault()`, `request(() => router.push(href))`
- `src/components/ui/guarded-link.tsx` — `GuardedLink(props: Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string })` = `Link` + `onNavigate={useGuardedNavigate(href)}`; UI only
- `src/components/ui/unsaved-changes-dialog.tsx` — `UnsavedChangesDialog({ open, onStay, onDiscard, onCloseAutoFocus })` on `ConfirmDialog` (`isBusy={false}`); Stay `outline` first, Discard default; `useI18n` texts
- `src/lib/utils/restore-focus.ts` — `restoreFocus(origin: HTMLElement | null): void` — `origin` if connected and focusable, else `main h1` (`tabIndex={-1}`, set by `ProjectPageHeader`)
- `src/lib/utils/leave-listeners.ts` — `attachLeaveListeners({ onBack }): () => void` — `beforeunload` (`preventDefault`) + `popstate`; returns the remover (§13)
- `src/lib/utils/history-sentinel.ts` — `pushSentinel(): void` (`history.pushState({ leaveGuardSentinel: true }, '', location.href)`); `isOnSentinel(): boolean` (reads `history.state`)
- `components/layout/brand-link.tsx`, `sidebar-nav.tsx` — `Link` → `GuardedLink`; the drawer's close stays on `onClick` and runs before the dialog (A4)
- `features/projects/components/project-page-header.tsx` — back `Link` → `GuardedLink`
- `features/projects/components/create-project-form.tsx` — Cancel `ButtonLink` gets `onNavigate={handleCancel}` (exempt by control, R4)
- `features/projects/hooks/use-create-project-form.ts` — arms the guard; `handleCancel`; success path (Form wiring)
- `features/i18n/hooks/use-locale-toggle.ts` — `handleSelect` body wrapped in `request(...)` before `setLocaleCookie`
- `features/auth/hooks/use-log-out.ts` — `handleLogOut` body wrapped in `request(...)` before the lock and `mutateAsync`
- `hooks/use-session-ended-redirect.ts`, `features/auth/hooks/use-signed-out-listener.ts` — synchronous `disarm()` immediately before each `window.location.replace` (silent app exits); the handler stays `(body) => boolean`, returns `true` at once as today; no `leave()`, no `await`
- `app/[locale]/layout.tsx` — mounts `LeaveGuardProvider` (Route)
- `features/i18n/messages/en.json`, `uk.json` — `unsavedChanges` namespace

`LeaveGuard`: `arm(onDiscard: () => void): void`; `disarm(): void`; `leave(): Promise<void>`;
`request(action: () => void): void`; `isArmed(): boolean`. No `useMemo`/`useCallback` (§1).
`components/ui`, `src/hooks` and `lib/utils` import no feature (§8); features import the hooks
from `@/hooks/*`. Specs that render the changed shell, toggle, log-out or redirect hooks wrap
them in the real `LeaveGuardProvider` (the hook throws without it).

### Guard state (`use-leave-guard-state.ts`)

Sentinel invariant: **at most one** sentinel entry, and only directly on top of the guarded
page's own entry; it is pushed only by `arm` and by Stay after Back, and removed only by `leave()`
or by browser Back.

- `isArmed` is a ref (read synchronously); the open dialog and its pending `{ action, origin,
fromBack }` are state; `origin` = `document.activeElement` at `request` time.
- `arm(onDiscard)`: stores `onDiscard`, sets armed, attaches the listeners (once); if
  `!isOnSentinel()`, `pushSentinel()`. Re-arming on the sentinel pushes nothing.
- `disarm()`: idempotent; removes the listeners, clears armed; never touches the history (it also
  runs when the page is already hidden).
- `leave(): Promise<void>`: `disarm()`; if `isOnSentinel()`, `history.back()` and resolve on the
  next `popstate` (once); else resolve at once. Runs before every router exit the guard lets through; full-document app exits only `disarm()` (disarm-path table).
- `request(action)`: not armed → `action()`. Armed → store the pending request, open the dialog.
- Stay (also Escape, outside click via `onOpenChange(false)`): close, drop the request;
  `onCloseAutoFocus` → `preventDefault()` + `restoreFocus(origin)`. After Back (`fromBack`):
  also `pushSentinel()`.
- Discard: close; `onDiscard()`; `await leave()` (after Back the sentinel is already gone, so it
  only disarms); then `action()`. `onCloseAutoFocus` only `preventDefault()`.
- `onBack` (`popstate` while armed; the browser already left the sentinel): open the dialog with
  `action = () => history.back()`, `origin = null` (focus → page title, D-02-24), `fromBack`.

Every disarm path and its history effect:

- Dirty → clean on the page (changed back, AC-7): `leave()` → sentinel popped; the next Back leaves the page
- Cancel, success, Discard (link, toggle, Log out): `await leave()`, then the exit → sentinel popped before the navigation (AC-6)
- Session ended, signed out in another tab: `disarm()` (sync), then `window.location.replace` → the replace overwrites the sentinel entry; no extra entry left, Back returns to Create's own entry (AC-5)
- Discard after Back: `leave()` (disarm only), then `history.back()` → sentinel already gone
- Activity hide or unmount (page already left): `disarm()` → untouched: the guarded exit already ran `leave()`

`useUnsavedChangesGuard` (`useLayoutEffect` on `isDirty`): dirty → `arm(onDiscard)`, cleanup
`disarm()`; not dirty → `void leave()` (no-op when not on the sentinel). Activity hide runs only
the cleanup, so a hidden page never moves the history.

### Form wiring (`use-create-project-form.ts`)

- `isDirty = form.formState.isDirty` (raw values vs `defaultValues`, A3);
  `useUnsavedChangesGuard(isDirty, () => { isDiscarded.current = true })`.
- The Activity cleanup resets form and mutation when `hasSucceeded.current || isDiscarded.current`
  (today `hasSucceeded` only), then clears both refs; an undiscarded draft is still kept.
- Success: `await leave()` before `onCreated` / `router.replace` (silent, AC-5, AC-6).
- `handleCancel(event)`: `event.preventDefault()`; `await leave()`;
  `router.push(`/${locale}/projects`)`. Not armed → plain navigation.
- A submit in flight is not touched (A5).

### Form

No field or Zod change. Opening values `{ name: '', description: '' }`, Priority unset (UF-01 step 2).

### UI states

- **Form not dirty / saved**: No guard, no listeners, no sentinel
- **Dialog open**: `ConfirmDialog` over the dimmed page; focus on Stay; page and values untouched
- **After Stay**: Dialog closed, values and field errors kept, focus per AC-2
- **After Discard**: The held exit runs; no toast (D-02-22); the hidden form resets on its cleanup

### Design

No mockup (R2). Foundations "Templates" Confirmation: centered `max-w-md` over `DialogOverlay`
(in `ConfirmDialog`); Actions: one `default` (Discard), Stay `outline` (precedent
`ArchiveProjectDialog`). No new token, class or `components.css` entry; `GuardedLink` passes
`className` through.

### Strings

New namespace `unsavedChanges` (D-02-24, BR-032), read by the dialog through `useI18n`.

| Key                          | en                                                                              | uk                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `unsavedChanges.title`       | Unsaved changes                                                                 | Незбережені зміни                                                           |
| `unsavedChanges.description` | You have changes that are not saved. If you leave this page, they will be lost. | Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде втрачено. |
| `unsavedChanges.stay`        | Stay on Page                                                                    | Залишитися на сторінці                                                      |
| `unsavedChanges.discard`     | Discard Changes                                                                 | Відхилити зміни                                                             |

### BFF and data

None. Discard → Log out reuses `postSignOut`, `broadcastSignedOut`, `window.location.replace`;
Discard → toggle reuses `setLocaleCookie` + `router.push`. Nothing logged or stored.

### Accessibility

- Keyboard: Enter on a link or button → dialog, focus on Stay, Tab cycles Stay / Discard (Radix
  trap), Escape = Stay, focus returns per AC-2. The drawer closes before the dialog (A4): one trap.
- Title and description via `ConfirmDialog`; actions named by text, not color (NFR-005).
- 360 px: `ConfirmDialog` is `w-[calc(100vw-2rem)]`, actions stack (`flex-col-reverse`).

## Open points

- **Back (sentinel).** jsdom shows no real traversal: Back, AC-6, AC-7 are unit-tested on the
  history calls plus a manual check (Chrome and Safari: Back with a changed form; changed back
  then Back; Cancel, create, Discard then Back). The plan checks that `history.back()` from the
  sentinel neither reloads nor remounts the page. If unreliable, it proposes splitting Back off
  (story Notes): AC-1 loses Back, AC-6 keeps Cancel and create, AC-7 is dropped.
- **For the human (F4).** After Discard, a failed Log out shows the existing "unexpected" error
  toast; the values stay visible and the guard stays off on that page until it is reopened or the
  values return to the opening ones and change again.
- **Plan (F5).** Log out → Stay: the menu item unmounts, so focus falls to the `h1`; test that the
  page stays usable after the DropdownMenu → Dialog handoff (no pointer-events lock).
- **Plan (F6).** Cancel keeps the draft; Create again re-arms in `useLayoutEffect`, after the
  router's own history push. Test Cancel → Create → Back: one Back opens the dialog, Discard
  then leaves Create.
- Promote at acceptance: a §13 row (`popstate` + one sentinel, `beforeunload`), and a §5 / §8
  line for the leave guard, `GuardedLink` and `useGuardedNavigate`.

## Feedback addressed

- **F7** `useSessionEndedRedirect` and `useSignedOutListener` call `disarm()` only (synchronous), then `window.location.replace`; the handler keeps its `(body) => boolean` contract for `post-create-project.ts`, `post-resend-verification.ts`, `post-dismiss-unverified-banner.ts`. Order and history effect in the disarm-path table; `leave()` scope narrowed to router exits
- **F8–F11** Non-blocking; left to the plan as the review suggests (race on `arm` during a pending `leave()`, refresh dropping the marker, `body` as `origin` → `h1`, shared Provider test wrapper)
