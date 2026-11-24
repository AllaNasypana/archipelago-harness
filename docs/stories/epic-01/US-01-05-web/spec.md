---
artifact_type: specification
story: US-01-05-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-18T11:55:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2f4ec3030619 }
feedback:
  - {
      at: 2026-11-18T11:48:47Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-05-web/spec-review.md,
      version: 1,
    }
---

# US-01-05-web — Log out from the profile menu

## Summary

The profile menu gets one **Log out** action. It posts to a new same-origin BFF route. That route
locks and deletes the `bff.session` row, clears the cookie, and then revokes the NestJS session
with the refresh token it held (`POST /api/v1/auth/sign-out`, US-01-05-api). The tab opens
`/<locale>/login?signed-out=1`, and Login shows "You have been signed out." Other protected tabs
of the browser follow through a BroadcastChannel. Logout fails closed: the browser is signed out
even when NestJS or the BFF database fails (SES-03, FR-004, UF-04).

## Acceptance criteria

- **AC-1** Given a signed-in user on a protected page, when the profile menu opens, then the
  panel shows the existing name + "Personal Workspace" header, a divider and one **Log out**
  button with a log-out icon in the destructive color. No other action is rendered. The button
  is reachable with Tab from the profile button and works with Enter/Space; Escape still closes
  the panel. Log out also renders when the name is unknown (`requireAccount` → `null`, or the
  Suspense fallback). _(FR-045, FR-004, UF-04 step 1, D-01-07, C6)_
- **AC-2** Given a signed-in user, when Log out is selected, then `POST /api/auth/sign-out`
  (1) locks the `bff.session` row, reads its refresh token and deletes the row in one
  transaction, (2) clears the session cookie, (3) after commit calls NestJS
  `POST /api/v1/auth/sign-out` with `{ refreshToken }` and (4) answers `204`. The tab posts
  `signed-out` on the BroadcastChannel and replaces the page with `/<locale>/login?signed-out=1`.
  _(SES-AC-05, SES-AC-07, SES-03, UF-04 steps 2 and 4, C1, C2, C7)_
- **AC-3** Given a credential renewal that holds the row lock for the same session, when logout
  starts, then logout waits for the lock, and the refresh token it sends to NestJS is the
  **rotated** one that the renewal saved. A renewal that starts after the logout commits finds no
  row, makes **no** NestJS refresh call, and `getLiveAccessToken` reports the session as `ended`.
  _(SES-03, US-01-05-api review F1, C1)_
- **AC-4** Given logout, when NestJS answers `400` or `5xx`, times out (5 s) or cannot be reached,
  then the route still answers `204` with the cookie cleared and the row gone. When the row
  lock or delete throws, the route clears the cookie anyway, does not call NestJS and answers
  `500 { code: 'unexpected' }`. With no session cookie, or a malformed one, the route clears the
  cookie and answers `204` without calling NestJS. The tab treats both `204` and any `5xx` as
  signed out (AC-2 navigation and broadcast). _(UF-04, fail closed, D-01-25, C4, C7)_
- **AC-5** Given Log out was selected, while the request is pending, then the button is disabled
  with `aria-busy="true"` and its label does not change, and a second click sends nothing. When
  the fetch gets no response (network error), or gets a status that is neither `204` nor `5xx`
  (e.g. `403 origin_not_allowed`), then the tab stays on the page, shows the `errors.unexpected`
  error toast and enables Log out again. _(C4, D-01-20, web-patterns §7)_
- **AC-6** Given other tabs of the same browser show a protected page (`(protected)` or
  `(onboarding)`), when one tab signs out, then each of them receives the `signed-out` message
  and replaces itself with its own `/<its locale>/login?signed-out=1`. Auth pages do not listen.
  If the message never arrives, the tab's next protected request or navigation is refused,
  because the cookie is gone (`session_missing` → `/<locale>/login`, no notice). _(SES-AC-06,
  epic §7.7, UF-04 step 3, C3)_
- **AC-7** Given `/<locale>/login?signed-out=1`, then a green success notice "You have been
  signed out." (`role="status"`) shows above the email field. With no `signed-out` param, or any
  other value (`0`, `true`, repeated), no notice shows. Login still ignores `returnTo` and opens
  Dashboard after sign-in. _(SES-AC-07, UI-02 "signed-out confirmation", UI-04, C2, D-01-26)_

## Out of scope

- Profile menu items other than Log out: Account Settings, Security, Email, Preferences
  (D-01-07, EPIC-09).
- Signing out of Google (GOOG-06). "Log out everywhere" or a `sessionGeneration` bump
  (ADR-010, US-01-10-api).
- Any change to the NestJS contract (US-01-05-api is DONE and frozen).
- BFF logging: ADR-007 leaves the BFF log format undecided until the BFF first logs. The route,
  the adapter and the session store write no log line.

## Design — web

### Route

| Path                                   | Kind                       | Change                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/api/auth/sign-out/route.ts`       | Route Handler, `POST` only | New. `export const POST = withSameOrigin(…)`. Not localized (web-patterns §10). Docs: `03-api-reference/03-file-conventions/route.md`; cookies are set only in Route Handlers or Server Functions, `03-api-reference/04-functions/cookies.md` ("Good to know")                                                                                                                   |
| `app/[locale]/(auth)/login/page.tsx`   | Server Component           | Takes `searchParams` and passes the **unawaited** promise to `<Suspense fallback={null}><SignedOutNotice query={searchParams} /></Suspense>`, between the subtitle block and `<SignInForm />`. The page never awaits it (web-patterns §6, as in `session-expired/page.tsx`). Docs: `03-api-reference/03-file-conventions/page.md` (`searchParams`, `use()` in Client Components) |
| `app/[locale]/(protected)/layout.tsx`  | Server Component           | Renders `<SignedOutListener />` (inside `AppShell`, outside the profile `<Suspense>`). Passes `logOut={<LogOutButton />}` to `ProfileMenu` in **both** the `ShellProfile` path and the Suspense fallback                                                                                                                                                                         |
| `app/[locale]/(onboarding)/layout.tsx` | Server Component           | Renders `<SignedOutListener />` next to `children` inside `AuthLayout`. Welcome is a protected path (web-patterns §6), so it listens (C3)                                                                                                                                                                                                                                        |

- No redirect changes. After logout the cookie is gone, so the proxy lets `/login` render and
  does not bounce the tab to Dashboard (web-patterns §2, `AUTH_PATHS`).
- Deliberate deviation, from C2: web-patterns §11 says "Login … never reads `searchParams`".
  Login now reads **only** the `signed-out` flag, inside the Suspense-wrapped client component.
  It still never reads `returnTo`. This is a promote candidate (see Open points).

### Components (file roles, web-patterns §8)

```text
features/auth/
├── index.ts                         # + export LogOutButton, SignedOutListener, SignedOutNotice
├── constants.ts                     # + SIGNED_OUT_CHANNEL = 'archipelago-session', SIGNED_OUT_MESSAGE = 'signed-out'
├── components/
│   ├── log-out-button.tsx           # 'use client'; UI only: the menu row button
│   ├── signed-out-listener.tsx      # 'use client'; calls useSignedOutListener(), renders null
│   ├── signed-out-notice.tsx        # 'use client'; { query } → useSignedOutNotice → notice or null
│   └── shell-profile.tsx            # changed: <ProfileMenu fullName=… logOut={<LogOutButton />} />
├── hooks/
│   ├── use-log-out.ts               # mutation, pending guard, broadcast + navigation, toast
│   ├── use-signed-out-listener.ts   # BroadcastChannel subscription → location.replace
│   └── use-signed-out-notice.ts     # use(query) + loginQuerySchema.parse → boolean
├── schemas/
│   └── login-query-schema.ts        # z.object({ 'signed-out': z.literal('1').optional().catch(undefined) })
└── utils/
    └── signed-out-path.ts           # signedOutPath(locale) → `/${locale}/login?signed-out=1`

components/layout/profile-menu.tsx   # changed: prop `logOut: ReactNode`, divider + slot after the header
lib/auth/session.ts                  # + signOutSession()
lib/db/session-repository.ts         # + deleteLockedSession(hash)
lib/api/sign-out.ts                  # new adapter
```

- `ProfileMenu` stays in `components/layout` and imports no feature (web-patterns §8). It gets a
  `logOut: ReactNode` slot. The feature supplies the client `LogOutButton`, and the route passes
  it in, the same way `onCollapsedChange` is passed to the sidebar.
- `LogOutButton`, `SignedOutListener` and `SignedOutNotice` are `'use client'` files. They import
  their hooks and utils by direct path, never `@/features/auth` (web-patterns §7, US-01-15-web).
  `app/` layouts and pages import them through `index.ts`.
- `LogOutButton` is a plain `<button type="button">` styled as a menu row, not `Button`. The
  `Button` `isLoading` state adds a spinner and a "Loading" text, and C4 asks for no changed
  label. Markup: `LogOut` icon from `lucide-react` (`aria-hidden`) + `appShell.logOut`;
  `disabled={isPending}`, `aria-busy={isPending ? 'true' : undefined}`,
  `onClick={handleLogOut}`.
- **Session store** (`lib/auth/session.ts`, server-only):
  `signOutSession(): Promise<string | null>`. It reads the cookie hash (`currentHash`). If there
  is a hash, it calls `deleteLockedSession(hash)`. In a `finally` it always runs
  `clearSessionCookie(store)`. It returns the refresh token, or `null` when there was no cookie,
  a malformed cookie, or no row. It re-throws a storage error after the cookie is cleared.
- **Repository** (`lib/db/session-repository.ts`):
  `deleteLockedSession(hash): Promise<string | null>`. It runs one
  `$transaction(…, { maxWait: 5_000, timeout: 15_000 })` (the same options as
  `withLockedSession`) that does `lockSessionRow(tx, hash)`, then `findUnique`, then `delete`
  when found, and returns `row.refreshToken`. It does **not** reuse `withLockedSession`, because
  that drops rows past `expiresAt` and logout must delete every row. A lapsed row is deleted too,
  and its token is still sent to NestJS: NestJS answers `204` and changes nothing for an expired
  session (US-01-05-api AC-3). This keeps one path with no expiry branch.
- **Route handler** `POST /api/auth/sign-out`:
  1. `refreshToken = await signOutSession()`. If it throws, answer
     `bffErrorResponse(unexpectedFailure)` (`500 { code: 'unexpected' }`). The cookie is already
     cleared and NestJS is not called.
  2. If `refreshToken !== null`, `await signOut(refreshToken)`. The call runs after the commit
     and outside the transaction (C1).
  3. Answer `new Response(null, { status: 204 })`.
     The request body is ignored: nothing is read from it.
- **Adapter** `lib/api/sign-out.ts` (server-only):
  `signOut(refreshToken: string): Promise<void>`. It makes one native `fetch` to
  `${parseApiBaseUrl(process.env)}/api/v1/auth/sign-out` (path typed with
  `satisfies SignOutData['url']` from `@archipelago/api-client`). It uses `method: 'POST'`,
  `Content-Type: application/json`, body `JSON.stringify({ refreshToken })`,
  `cache: 'no-store'` and `signal: AbortSignal.timeout(API_TIMEOUT_MS)`. It sends no
  `Authorization` and no `X-Client-Ip` (not rate-limited, api spec "Auth: none"). It never
  throws, never retries and never logs. Every outcome (`204`, `400`, `5xx`, abort, network) is
  "done" (C7). It returns `void` rather than `Result`, because no caller branches on the outcome.
- **Client hook** `useLogOut()` → `{ isPending, handleLogOut }`:
  - `useMutation({ mutationFn: postSignOut })`. `postSignOut` returns
    `'signed-out' | 'failed'` and never rejects: `204` or `status >= 500` → `'signed-out'`, any
    other status or a thrown `fetch` → `'failed'`. The 403 case means the handler did not run,
    so the cookie is still set (C4 "any BFF response (`204` or `5xx`)").
  - Guard: a `useRef` lock set synchronously in `handleLogOut` (web-patterns §10a), and
    `isPending` stays `true` from click until navigation after `'signed-out'`
    (`mutation.isPending || mutation.data === 'signed-out'`).
  - `'signed-out'`: post `SIGNED_OUT_MESSAGE` on a `new BroadcastChannel(SIGNED_OUT_CHANNEL)`,
    close it, then `window.location.replace(signedOutPath(locale))`. A full-page replace drops
    the client caches (TanStack Query) of the signed-out user. If `BroadcastChannel` is
    undefined, only the broadcast is skipped.
  - `'failed'`: dismiss the previous toast id, then `showErrorToast({ tone: 'destructive',
title: messages.errors.unexpected })`, and release the lock. The toast is dismissed on
    unmount (web-patterns §7).
- **Listener hook** `useSignedOutListener()`: in a `useEffect`, if `BroadcastChannel` exists,
  open the channel and on `message` with `data === SIGNED_OUT_MESSAGE` call
  `window.location.replace(signedOutPath(locale))`. Other data is ignored. It closes the channel on
  cleanup. The sending tab's own listener also receives the message, so it replaces to the same
  URL as the sender. That duplicate is accepted, because one more channel instance would be extra
  code for no visible effect.
- **Notice hook** `useSignedOutNotice(query)` → `boolean`:
  `loginQuerySchema.parse(use(query))['signed-out'] === '1'`. A repeated param (array) or any
  other value fails the literal and is caught (`.catch(undefined)`, web-patterns §4).

### Form

None. Log out is a single button and has no fields. No validation rule is mirrored, so there is
no shared vector set (ADR-004; the api spec has none either).

### UI states

| Element        | State                             | Shows                                                                                                            |
| -------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Log out button | idle                              | Icon + "Log out" in `text-destructive` on `card`; hover underlines the label, background unchanged               |
| Log out button | pending (click → navigation)      | Same label and icon, `disabled`, `aria-busy="true"`, reduced opacity (`disabled:opacity-50`); panel stays open   |
| Log out button | failed (no response, non-204/5xx) | Enabled again; `errors.unexpected` destructive toast (stays until dismissed, D-01-20); focus stays on the button |
| Tab            | signed out (`204` / `5xx`)        | Full-page replace to `/<locale>/login?signed-out=1`                                                              |
| Login          | `signed-out=1`                    | Success notice above the email field, then the normal sign-in form                                               |
| Login          | no / invalid flag                 | Unchanged Login                                                                                                  |
| Other tabs     | message received                  | Full-page replace to their own `/<locale>/login?signed-out=1`                                                    |

There are no loading, empty or error states on Login beyond the existing ones.

### Design

- **Profile panel:** `docs/design/mockups/general/alignment-dashboard-profile-menu.png`. Keep the
  existing header (avatar, name, "Personal Workspace"). Below it, a divider
  (`my-2 border-t border-border`), then the Log out row: `LogOut` icon + text. Row classes:
  `flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-destructive`
  `underline-offset-4 hover:underline focus-ring disabled:opacity-50`.
  Correction applied: Account Settings, Security, Email and Preferences are not drawn
  (D-01-07, design README "Profile dropdown"). The app shell comes from `general/` only (BRD D17).
  - Hover is an underline, not a background (the same cue as the `link` utility). The row's text
    therefore only ever sits on the panel's `bg-card`: `destructive` on `card` is 4.83:1, and that
    pair is already asserted in `theme.spec.ts`. `hover:bg-muted` is not used: `#dc2626` on
    `--muted` `#f3f4f6` is 4.39:1, below WCAG AA 4.5:1 (NFR-005). `bg-background` (4.54:1) and
    `bg-primary-soft` (4.37:1) were also rejected (too close to, or below, the limit). No new token.
  - The pending row at `disabled:opacity-50` is an inactive control, which WCAG 1.4.3 exempts
    from the contrast minimum.
- **Signed-out notice:** `docs/design/mockups/epic-01-auth/sign-in-states.png`, panel "Signed out
  confirmation". It sits between the subtitle and the email field, with a check icon and text,
  `rounded-md bg-success-soft p-3 text-sm`, with no border (the mockup draws a fill only).
  - Contrast deviation from the mockup: the drawn green text (`--success` `#16a34a` on
    `--success-soft` `#eaf7ee`) is 2.99:1 and fails WCAG AA 4.5:1 (NFR-005). The text is
    therefore `text-foreground`. The `CircleCheck` icon is `text-success` and `aria-hidden`
    (decorative: the text carries the meaning, so color is not the only signal, epic §7.12).
  - Add the pair `['foreground', 'success-soft', 4.5]` to `src/styles/theme.spec.ts`.
  - No new token or class. The notice is one-off Tailwind in `signed-out-notice.tsx`.
- No orange is used for Log out or the notice (web-patterns §9).

### Strings

| Key                     | `en`                      | `uk`                 |
| ----------------------- | ------------------------- | -------------------- |
| `appShell.logOut`       | Log out                   | Вийти                |
| `auth.signIn.signedOut` | You have been signed out. | Ви вийшли з системи. |

The failure toast reuses the existing `errors.unexpected`. Both keys are added to
`messages/en.json` and `messages/uk.json` in the same change, so the parity test stays green
(web-patterns §10, C5).

### BFF and data

| Call                                  | From                             | Request                                         | Outcome → handling                                                                                                               |
| ------------------------------------- | -------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/sign-out` (BFF)       | `useLogOut`, same-origin `fetch` | no body; cookie sent by browser                 | `204` → signed out; `500 { code: 'unexpected' }` → signed out (cookie already cleared); `403 origin_not_allowed` / other → toast |
| `POST /api/v1/auth/sign-out` (NestJS) | `lib/api/sign-out.ts`            | `{ refreshToken }` (`RefreshSessionRequestDto`) | `204` / `400 validation_failed` / `500` / timeout / network → all ignored; the route answers `204` (api spec AC-1…AC-5)          |

- **Session effects:** the `bff.session` row is deleted under the row lock, and the `__Host-session`
  cookie is cleared with every attribute (`clearSessionCookie`, `Max-Age=0`) on every path that
  reaches the handler. NestJS revokes its row (api AC-1), and later uses of the old access or
  refresh token get `401 session_invalid`.
- **Lock order (C1, closes US-01-05-api review F1):** renewal holds
  `SELECT … FOR UPDATE` on the row while it calls NestJS refresh and saves the rotated pair.
  Logout's `lockSessionRow` waits, then reads the saved (rotated) token. A renewal that starts
  after logout commits re-reads no row and returns `null`, so `getLiveAccessToken` reports the
  session as `ended`.
- **Security:** `withSameOrigin` guards against CSRF (web-patterns §11). No token reaches the
  browser: the route answers `204` with no body, or the ADR-008 `{ code }`. The refresh token is
  held only in server memory for the NestJS call. Nothing is logged (AGENTS.md §7, ADR-007).

### Accessibility

- Keyboard: Tab from the profile button reaches Log out (the disclosure panel follows the button
  in DOM order). Enter/Space activates it. Escape closes the panel and returns focus to the
  profile button (existing `useProfileMenu`).
- Visible focus: `focus-ring` on the Log out row.
- Pending: `disabled` + `aria-busy="true"` without a label change, so it is not re-announced (C4).
  On failure, focus stays on the re-enabled button, and the toast never takes focus
  (web-patterns §7).
- Notice: `role="status"`, text plus icon, so color is not the only signal (epic §7.12).
- 360 px: the panel (`min-w-56`, right-aligned under the header) and the notice (full form width)
  fit at 360 px with no horizontal scroll (BRD D9 applies to the app shell and auth pages).

### Tests (levels per ADR-001, web-patterns §12)

| AC   | Level | Where / what                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit  | `components/layout/profile-menu.spec.tsx`: the panel renders the header, a divider and the `logOut` slot as its only action; Tab reaches it; Escape closes. `features/auth/components/log-out-button.spec.tsx`: name "Log out" / «Вийти», icon hidden; the row has `text-destructive` and `hover:underline` and no `hover:bg-*` class, so its only text pair is `destructive`/`card`. `shell-profile.spec.tsx` and `(protected)/layout.spec.tsx`: Log out is passed in both the account and the `null`/fallback paths |
| AC-2 | int   | `app/api/auth/sign-out/route.int-spec.ts` (real `bff` DB, NestJS `fetch` mocked): live session → row deleted, `Set-Cookie` clears `__Host-session`, NestJS called once with the row's refresh token, `204`                                                                                                                                                                                                                                                                                                            |
| AC-2 | unit  | `lib/api/sign-out.spec.ts`: URL, method, body `{ refreshToken }`, no `Authorization`, `cache: 'no-store'`, timeout signal. `hooks/use-log-out.spec.tsx`: `204` → message posted on the channel, then `location.replace('/en/login?signed-out=1')`                                                                                                                                                                                                                                                                     |
| AC-3 | int   | `lib/db/session-repository.int-spec.ts` (or `lib/auth/session.int-spec.ts`): a renewal holding the lock (`withLockedSession` whose `renew` resolves late and `save`s a rotated token) and a concurrent `deleteLockedSession` → the delete returns the **rotated** token, and the row is gone. A renewal after the delete finds no row                                                                                                                                                                                 |
| AC-4 | int   | route: NestJS `400`, `500`, timeout (abort) and network error → still `204`, row deleted, cookie cleared; no cookie and a malformed cookie → `204`, NestJS not called, cookie cleared; repository throwing → `500 { code: 'unexpected' }`, cookie cleared, NestJS not called. A foreign `Origin` → `403`, nothing deleted                                                                                                                                                                                             |
| AC-4 | unit  | `lib/api/sign-out.spec.ts`: `fetch` rejects or aborts → resolves, never throws. `lib/auth/session.spec.ts`: `signOutSession` clears the cookie when the repository throws, and re-throws. `use-log-out.spec.tsx`: `500` → signed-out path                                                                                                                                                                                                                                                                             |
| AC-5 | unit  | `use-log-out.spec.tsx` + `log-out-button.spec.tsx`: pending → `disabled` + `aria-busy`, same label; two clicks → one `fetch`; `fetch` rejects or `403` → one `errors.unexpected` toast, no navigation, button enabled again; toast dismissed on unmount                                                                                                                                                                                                                                                               |
| AC-6 | unit  | `hooks/use-signed-out-listener.spec.tsx` (BroadcastChannel stubbed): `signed-out` message → `location.replace('/uk/login?signed-out=1')` for a `uk` tab; other data ignored; channel closed on unmount. `(protected)/layout.spec.tsx` and `(onboarding)/layout.spec.tsx` render the listener; `(auth)` does not. The fallback (`session_missing` → `/login`) is already covered by `use-session-ended-redirect.spec.tsx` and `api/session/clear` (no new test)                                                        |
| AC-7 | unit  | `schemas/login-query-schema.spec.ts`: `'1'` → `'1'`; absent, `'0'`, `'true'`, `['1','1']` → `undefined`. `login/page.spec.tsx` / `signed-out-notice.spec.tsx`: notice with `role="status"` and the `en`/`uk` text only for `signed-out=1`; `returnTo` present → still no recovery behavior (form opens Dashboard)                                                                                                                                                                                                     |
| —    | unit  | `src/styles/theme.spec.ts`: add `['foreground', 'success-soft', 4.5]` (notice); keep the existing `['destructive', 'card', 4.5]` (Log out row, idle and hover). `messages.spec.ts` parity passes with the new keys. `lib/auth/server-only.spec.ts` covers the new `lib/api/sign-out.ts`                                                                                                                                                                                                                               |

## Open points

- **Promote at HUMAN_ACCEPTANCE (A1):**
  - web-patterns §11: "Login … never reads `searchParams`" narrows to "never reads `returnTo`;
    it reads only the `signed-out` flag" (C2).
  - The logout order goes into §11: lock → read token → delete → clear cookie (in `finally`) →
    NestJS after commit, with every `5xx`/`204` read as signed out by the client (C1, C4).
  - The BroadcastChannel name and message (`SIGNED_OUT_CHANNEL`) also go into §11.
- **Known, accepted limits (C4, C7, epic §7.7):**
  - When the BFF database step fails, NestJS is not called. The NestJS session stays valid
    until its idle or absolute limit, but no browser holds its tokens any more.
  - When the NestJS call fails, the BFF row and its tokens are already gone, so the user is
    still signed out (fail closed).
  - A `5xx` that the handler never produced (Caddy `502`/`504`, or a Next.js crash before the
    handler runs) is still read as signed out (C4). The cookie is then still set, so the tab's
    replace to `/login?signed-out=1` is bounced by the proxy (`AUTH_PATHS`) to Dashboard, with
    no notice and no toast; other tabs do the same after the broadcast. The user stays signed in
    and is not told otherwise, so this is not a security gap. Accepted, not a defect.
- **Deliberate deviation from web-patterns §7** ("adapters return a result instead of
  throwing"): `signOut` returns `void`. It still never throws; no caller branches on the
  outcome (C7). Promote candidate for §7 together with the §11 items above, so §7 stays accurate.
- **Contrast:** the notice uses `text-foreground` instead of the mockup's green text (2.99:1).
  If the owner wants green text, that needs a new darker success token, which is a design
  decision like D-01-19/21. It is not taken here.
- **Duplicate replace:** the sending tab's listener also receives its own broadcast and replaces
  to the same URL. This is harmless and accepted for simplicity. Planning may keep it.
- Planning picks the AC-3 test home (`session-repository.int-spec.ts` vs `session.int-spec.ts`)
  and how to hold the lock deterministically (a deferred promise inside `renew`).
