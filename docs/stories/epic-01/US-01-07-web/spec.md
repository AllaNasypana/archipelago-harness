---
artifact_type: specification
story: US-01-07-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-22T21:10:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 26 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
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
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
feedback:
  - {
      at: 2026-11-22T20:59:06Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-07-web/spec-review.md,
      version: 1,
    }
---

# US-01-07-web — Unverified banner on Dashboard

## Summary

Risk: **high** — the story changes the BFF session lifecycle (`createSession`, `endSession`,
`signOutSession`) and adds a cookie set by a BFF route (`stage-map.yaml`
`story_rules.risk.high_when`: "touches authentication, sessions, cookies or the BFF token
boundary"), so HUMAN_PLAN_APPROVAL applies.

An Unverified user sees a quiet reminder on the Dashboard (icon, title, text, one dismiss button).
Dismissing hides it at once and, through a browser-session cookie set by a same-origin BFF POST,
on every Dashboard render until the session ends. Verified users and failed account reads see
nothing. The status comes from the account read the page already makes (`requireAccount`), with no
second NestJS call.

## Acceptance criteria

- **AC-1** Given an Unverified user (the account read succeeds with `emailVerified: false`) opens
  `/<locale>/dashboard` and the dismissal cookie is absent, then one banner with an icon, a title
  and a text saying the email is not verified is shown, with one dismiss (×) button and no other
  button or link. _(EV-AC-08, EV-05, UI-12, C1)_
- **AC-2** Given the banner is shown and the user activates dismiss, then it disappears at once
  (before the BFF answers) and stays absent while the dismissal cookie exists: every fresh server
  render (reload, link navigation to Dashboard) omits it because the server reads the cookie;
  browser Back/Forward reuses the client router cache, where the preserved client
  `isDismissed` state keeps it hidden. The cookie has no `Max-Age`/`Expires`, so a browser
  restart or a new session shows the banner again. _(EV-AC-08, UI-12, D-01-31)_
- **AC-3** Given a Verified user, or an account read that fails (`requireAccount` returns
  `null`), then no banner is rendered, whatever the cookie says. _(EV-05, C4)_
- **AC-4** Given the banner, then its meaning is carried by the icon plus the title and text, not
  by color, and dismiss is a `<button>` reachable by Tab, operated by Enter and Space, with a
  visible focus ring and an accessible name in the page language. After dismiss, keyboard focus
  moves to the page heading instead of being lost. At 360 px the banner has no horizontal scroll.
  _(NFR-005, NFR-006)_
- **AC-5** Given the BFF session ends by sign-out, by `endSession()` (Session Expired, `clear`
  route) or by creating a new session (sign-in, registration), then the dismissal cookie is
  deleted in the same response, so the next session shows the banner again to an Unverified user.
  _(D-01-31, EV-AC-08)_
- **AC-6** Given `POST /api/auth/dismiss-unverified-banner`, then a request with a missing or
  foreign `Origin` is `403 origin_not_allowed` and sets nothing; a request without a session
  cookie is `401 { code: 'session_missing' }`, and a request whose session cookie has no valid
  `bff.session` row is `401 { code: 'session_expired' }`; both answer through
  `sessionFailureResponse`, so `endSession()` clears the session cookie and the dismissal cookie
  in the same response, and the dismissal cookie is never set; a request with a valid session
  is `204` with `Set-Cookie` of the dismissal cookie: no `Max-Age`/`Expires`, `Path=/`,
  `HttpOnly`, `SameSite=Lax`, `Secure` in production, value `1`. _(D-01-31, web-patterns §11)_
- **AC-7** Given the dismiss request fails (network error, `5xx`, or any status other than `204`
  and `401`), then the banner is shown again, an error toast with `errors.unexpected` appears and
  dismiss can be retried; given it answers `401` with `session_missing` or `session_expired`,
  then the page leaves through `useSessionEndedRedirect` like any protected call (`/login` or
  Session Expired). _(D-01-20, web-patterns §7)_

## Out of scope

- "Verify email" button, resend and the Account link (C1): US-01-14-api, US-01-08-web.
- Banner on any page except Dashboard (C3).
- Live update when the email is verified in another tab; the next Dashboard render reflects it (A2).
- Remembering the dismissal per user or across sessions; any `bff` column or migration (D-01-31).
- Any change to the api contract or to `GET /api/v1/account`.

## Design — web

### Route

- Existing page `app/[locale]/(protected)/dashboard/page.tsx`; no new page, no `loading.tsx`, no
  `<Suspense>` around the banner (web-patterns §6 `(protected)` exception: the verdict of
  `requireAccount` comes before any markup, and the account read is request-cached, so the banner
  decision is already resolved and nothing streams in late or flashes).
- The page keeps `await requireAccount(locale)` first (redirect on a session end), then renders
  `<UnverifiedBannerGate locale={locale} />` after the subtitle, as the last child of the page
  (the subtitle is itself `dashboard.placeholder`; there is no other content block). The page
  makes no branch itself (web-patterns §8).
- The dismissal cookie is read on the server with `cookies()` (`next/headers`), which makes
  nothing new dynamic: the page already reads request data and the layout sets `instant = false`.
  Next docs: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md`
  (read), and `…/03-file-conventions/route.md` (Route Handler, `POST`, cookie writes).
- The page `<h1>` gets `tabIndex={-1}` so it can receive focus after dismiss (AC-4).

### Components

```text
lib/auth/
├── constants.ts                  # + UNVERIFIED_BANNER_COOKIE = 'unverified_banner_dismissed'
├── unverified-banner-cookie.ts   # NEW server-only: setBannerDismissed(store), clearBannerDismissed(store), isBannerDismissed(store)
└── session.ts                    # + getSessionState(); createSession, endSession, signOutSession also call clearBannerDismissed(store)
lib/api/
├── errors.ts                     # + sessionMissingFailure, sessionExpiredFailure (moved from live-access-token.ts)
└── live-access-token.ts          # CHANGED: imports the two failures instead of its own constants; no behavior change
app/api/auth/dismiss-unverified-banner/route.ts   # NEW POST, withSameOrigin
features/auth/
├── components/
│   ├── unverified-banner-gate.tsx   # NEW async Server Component: reads account + cookie, renders banner or null
│   └── unverified-banner.tsx        # NEW 'use client' UI, no props; one hook call
├── hooks/use-unverified-banner.ts   # NEW client state: dismissed flag, mutation, focus, toast, session-ended redirect
├── utils/require-account.ts         # CHANGED: returns { fullName, emailVerified } | null
└── index.ts                         # + export UnverifiedBannerGate
app/[locale]/(protected)/dashboard/page.tsx   # CHANGED: renders the gate, h1 tabIndex={-1}
features/i18n/messages/{en,uk}.json           # + auth.unverifiedBanner.*
```

| File | Role and content |
| ---- | ---------------- |
| `lib/auth/unverified-banner-cookie.ts` | Single owner of the cookie, in `lib` because `lib/auth/session.ts` clears it and `lib` never imports a feature (web-patterns §8). Same shape as `session-cookie.ts`: `setBannerDismissed` writes `{ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }` with value `'1'` and no `maxAge`; `clearBannerDismissed` repeats every attribute with `maxAge: 0` and value `''`; `isBannerDismissed(store)` is `store.get(name)?.value === '1'`. Starts with `import 'server-only';`. |
| `lib/auth/session.ts` (state) | New `getSessionState(now?): Promise<'absent' \| 'ended' \| 'active'>`, built on the private `lookupRow`, returning only the state, never the row or a credential (web-patterns §11: credentials stay behind `getSessionCredentials` for `lib/api`). |
| `lib/api/errors.ts` | Exports `sessionMissingFailure` (`401 session_missing`) and `sessionExpiredFailure` (`401 session_expired`) as `ApiFailure`; `live-access-token.ts` uses them in place of its private `sessionMissing` / `localSessionExpired`, so the codes are mapped in one place (web-patterns §7). |
| `lib/auth/session.ts` (cookie) | `createSession`, `endSession` and `signOutSession` (in its `finally`, next to `clearSessionCookie`) call `clearBannerDismissed(store)` with the store they already hold. A new session therefore never inherits a dismissal (D-01-31 "new sign-in"). |
| `require-account.ts` | Return type becomes `{ fullName: string; emailVerified: boolean } \| null`, mapped from the existing `getAccount()` result. `getAccount` already returns both fields; no change to `lib/api`. `ShellProfile` keeps using `fullName` only. |
| `unverified-banner-gate.tsx` | `async function UnverifiedBannerGate({ locale })`: `account = await requireAccount(locale)` (cached, no second NestJS call; the redirect cannot fire here because the page already passed it); returns `null` unless `account?.emailVerified === false` and `!isBannerDismissed(await cookies())`; else `<UnverifiedBanner />`. Passes no data to the client. |
| `unverified-banner.tsx` | UI only: `const { messages } = useI18n(); const { isDismissed, dismiss, buttonRef } = useUnverifiedBanner();` returns `null` when `isDismissed`. |
| `use-unverified-banner.ts` | Client state `isDismissed` (`useState(false)`), `useMutation` whose `mutationFn` returns `'dismissed' \| 'session-ended' \| 'failed'` as a value and never rejects (web-patterns §10a), `useSessionEndedRedirect()`, and `useErrorToast()` (`features/auth/hooks/use-error-toast.ts`: `show(content)` / `clear()`, dismissed on unmount) for the failure toast, with no toast-id handling of its own (web-patterns §7). |

- Reused primitives: `Button` (`variant="ghost" size="icon"`) from `components/ui` for dismiss;
  `useErrorToast` (wraps `components/ui/error-toast`); `useI18n`, `getMessages`; `lucide-react`
  `Mail` (icon) and `X`.
- `UnverifiedBannerGate` is the only `features/auth` export added. The client file imports hooks
  by direct path, never `@/features/auth` (web-patterns §7).

### Form

None. The only input is the dismiss click; the BFF POST has no body and the handler ignores any
body it is sent.

### UI states

| State | Shows |
| ----- | ----- |
| Unverified, cookie absent | Banner: `Mail` icon (`aria-hidden`), `<h2>` title, text, dismiss (×) button |
| Dismiss pending | Banner already hidden (optimistic); the request runs in the background |
| Dismissed, request `204` | Nothing; later renders omit the banner server-side (no flash) |
| Dismiss failed | Banner shown again, `errors.unexpected` error toast, focus on its dismiss button |
| Dismiss answered `401` (`session_missing` / `session_expired`) | Full-page redirect to `/login` / Session Expired by `useSessionEndedRedirect`; the banner is not restored |
| Verified, failed read, or cookie present | No banner, no placeholder space |
| Loading / empty | Not applicable: the banner is rendered by the server with the page, with no skeleton |

### Design

- Mockup: `docs/design/mockups/epic-01-auth/email-verification.png`, panel 3 "Dashboard —
  Unverified Email Banner" (visible state), and its dismissed state below it. Position: under the
  page title and subtitle, as drawn; in the current page it is the last child, since no other
  content exists yet.
- Correction applied (C1): the drawn "Verify Email" button is not built; only the × remains.
- No epic text overrides the mockup beyond that; the app shell is the existing `(protected)`
  layout (BRD D17), untouched.
- Markup: `<section aria-labelledby={titleId}>` (`useId`) with
  `mt-4 flex items-start gap-3 rounded-lg border border-border bg-primary-soft p-4`; icon
  `size-5 shrink-0 text-primary` (decorative, so no pair is added to `theme.spec.ts`, web-patterns
  §9 `status-icon` note); text block `min-w-0 flex-1` with the title `section-title` and the text
  `mt-1 text-sm text-foreground` (foreground on `primary-soft`, no new pair); dismiss button
  `shrink-0`, `X` icon `size-4` `aria-hidden`. Orange is an accent here, never an error color
  (NFR-007). Used by this component only, so classes stay in its JSX (web-patterns §9); no new
  token, utility or CSS class.

### Strings

New namespace `auth.unverifiedBanner` in `en.json` and `uk.json` (parity test applies). Copy is
drafted from the mockup and D-01-18 terms and is approved at `HUMAN_SPEC_APPROVAL` (A1).

| Key | en | uk |
| --- | -- | -- |
| `auth.unverifiedBanner.title` | Verify your email | Підтвердьте електронну адресу |
| `auth.unverifiedBanner.text` | Confirm your email address to keep your account secure. | Підтвердьте адресу електронної пошти, щоб захистити свій акаунт. |
| `auth.unverifiedBanner.dismiss` | Dismiss reminder | Закрити нагадування |

The failure toast reuses `errors.unexpected`. No other key is added.

### BFF and data

| Item | Decision |
| ---- | -------- |
| Status source | `requireAccount` → `getAccount()` → `GET /api/v1/account` (`emailVerified`, US-01-13-api spec, AC-1, AC-3). One call per render through React `cache`. A `401 session_invalid` redirects before the banner (existing behavior); any other failure returns `null` → no banner (C4) |
| Route | `POST /api/auth/dismiss-unverified-banner`, `export const POST = withSameOrigin(…)` (web-patterns §11). It calls `getSessionState()` (BFF row only, no NestJS call, no credential read): `'absent'` → `sessionFailureResponse(sessionMissingFailure)`; `'ended'` → `sessionFailureResponse(sessionExpiredFailure)` (both run `endSession()` first, which also clears the dismissal cookie, web-patterns §7); `'active'` → `setBannerDismissed(await cookies())` and `new Response(null, { status: 204 })`. A thrown storage error answers `bffErrorResponse(unexpectedFailure)` (`500 { code: 'unexpected' }`, as `sign-out/route.ts` does), which the client treats as `'failed'`. No body is read, no log is written |
| Client call | `fetch('/api/auth/dismiss-unverified-banner', { method: 'POST' })`: `204` → `'dismissed'`; `401` → read the JSON body, hand it to `useSessionEndedRedirect()` (it handles both `session_missing` → `/login` and `session_expired` → Session Expired), `'session-ended'` when it redirected, else `'failed'`; anything else or a thrown error → `'failed'` (AC-7) |
| Optimistic hide | `dismiss()` sets `isDismissed = true` synchronously, moves focus to `document.querySelector('main h1')`, then runs the mutation; on `'failed'` it sets `isDismissed = false`, shows the toast and focuses the restored dismiss button (`buttonRef`, in an effect after the re-render). A synchronous `useRef` lock stops a double click |
| Cookie deletion | `clearBannerDismissed` in `createSession`, `endSession`, `signOutSession` (AC-5). The cookie is not tied to a user id: it only lives until one of these runs |
| Session effects | An active session is never changed by the route; an absent or ended one is cleared by `endSession()` before the `401`; no `bff` schema change, no migration, no new NestJS call |
| Security | State-changing route: same-origin check (CSRF), `SameSite=Lax`, `HttpOnly`, requires a live session so a signed-out client cannot plant the cookie; the cookie holds no secret or personal data |

### Accessibility

- Keyboard: Tab reaches dismiss, Enter/Space activates it (native `<button>`); `focus-ring` comes
  with `Button`. Focus after dismiss goes to the `<h1>` (`tabIndex={-1}`), after a failed dismiss
  back to the restored button.
- Name: `<section>` is labelled by its `<h2>`; the icon is `aria-hidden`; the button's
  `aria-label` is `auth.unverifiedBanner.dismiss` (the × has no text).
- Not by color alone: icon + title + text state the status. No live region: the banner is present
  on load and is not an alert (non-intrusive, UI-12).
- 360 px: the row is a wrapping flex with `min-w-0` on the text block; no fixed widths.
- The dismiss target is `size-9` (36 px), above the WCAG 2.2 AA 24 px minimum.

### Tests (for the plan; levels per web-patterns §12 and ADR-001)

| Level | File | Covers |
| ----- | ---- | ------ |
| component | `features/auth/components/unverified-banner.spec.tsx` (`renderWithI18n`) | AC-1 (en and uk text, one button, no link), AC-2 hide at once, AC-4 name, Tab/Enter/Space, focus to `h1`, AC-7 restore + toast + focus, `401` redirect |
| hook | `use-unverified-banner.spec.tsx` | AC-2 optimistic order, AC-7 outcomes, double-click lock |
| component (async) | `unverified-banner-gate.spec.tsx` (mock `requireAccount`, `next/headers`) | AC-1 (Unverified + no cookie), AC-2 fresh render with the cookie, AC-3 (Verified, `null`) |
| component | `unverified-banner.spec.tsx` (rerender keeps state) | AC-2 Back/Forward path: after dismiss, a rerender of the same mounted component stays hidden without any cookie (client state, not the server) |
| page | `dashboard/page.spec.tsx` (extend; the existing "nothing else" assertion is updated, not weakened) | gate rendered with the locale, `h1` `tabIndex={-1}`, AC-3 |
| unit | `lib/auth/unverified-banner-cookie.spec.ts`, `session.spec.ts` (extend) | AC-2 cookie attributes (no `maxAge`), AC-5 for `createSession`, `endSession`, `signOutSession` (also when storage throws); `getSessionState` → `absent` / `ended` (malformed id, missing or lapsed row) / `active` |
| unit | `live-access-token.spec.ts` (existing, unchanged) | the moved failures keep the same codes and statuses |
| unit | `require-account.spec.ts` (extend) | returns `emailVerified`; `null` on a failed read; redirect unchanged |
| route | `app/api/auth/dismiss-unverified-banner/route.spec.ts` | AC-6: `403` sets nothing; no cookie → `401 session_missing`; ended → `401 session_expired`; both with `endSession` run (session and dismissal cookies cleared, dismissal never set); active → `204` + cookie attributes; storage throws → `500 unexpected` |
| unit | `i18n` parity spec (existing) | new keys in both languages |

## Open points

- Deliberate deviation from the clarification Spec checklist: the cookie name lives in
  `lib/auth/constants.ts`, not `features/auth/constants.ts`, because `lib/auth/session.ts` clears
  the cookie and `lib` never imports a feature (web-patterns §8; `SESSION_COOKIE` precedent).
- Risk raised to `high` by this spec (F2); the clarification's "risk stays normal" covered only
  the storage choice (no `bff` column), not `high_when`'s sessions/cookies clause.

- Focus after dismiss uses `document.querySelector('main h1')` to avoid importing the page's
  markup into the feature; the planner may prefer a ref-free alternative if the heading id is
  introduced for another story.
- `Secure` follows `NODE_ENV === 'production'` as `setSidebarCookie` does; the `__Host-` session
  cookie is always `Secure`. Browsers treat `localhost` as secure, so the choice does not affect
  local runs. The planner confirms by test.
- Clearing in `createSession` goes slightly beyond the clarification text ("sign-out and every
  `endSession()`"); it implements D-01-31's "a new sign-in counts as a new session" for the case
  where the session row lapsed but the browser session continued.
- The `h1` programmatic focus may draw the default focus outline; the implementor checks it and
  adds `focus:outline-none` only if it appears.
- Copy (A1) is for the human to approve at the spec gate.

## Feedback addressed

| Finding | Change |
| ------- | ------ |
| F1 (blocking) | Route uses new `getSessionState()` (state only, no credentials) and answers `absent` → `session_missing`, `ended` → `session_expired`, both via `sessionFailureResponse` (runs `endSession()`, which also clears the dismissal cookie). Failures exported from `lib/api/errors.ts` and reused by `live-access-token.ts`. AC-6, AC-7, UI states, BFF client call, route and unit test rows updated. |
| F2 (blocking) | `risk: high` in front matter; `high_when` clause named in Summary and Open points. |
| F3 | Deviation listed in Open points. |
| F4 | Hook uses `useErrorToast()` (`show` / `clear`, dismiss on unmount); primitives list updated. |
| F5 | Gate renders after the subtitle as the last child of the page (Route, Design). |
| F6 | AC-2 names the mechanism per path (fresh render → cookie; Back/Forward → preserved client state); test rows split accordingly. |

