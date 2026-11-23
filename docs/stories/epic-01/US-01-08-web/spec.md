---
artifact_type: specification
story: US-01-08-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-23T10:00:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
feedback:
  - {
      at: 2026-11-23T09:50:53Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'Risk high (route sends the session access token and may end the session). F4: hint copy must not promise a rate, use "You can resend in 60 seconds." / uk equivalent. F1: after the 409 refresh move focus to the Email card heading. F3: aria-disabled:opacity-50',
    }
---

# US-01-08-web — Email status on the Account page

## Summary

A signed-in user opens `/<locale>/account` (the sidebar already links it) and sees one Email card:
the address, a Verified or Unverified badge (icon and text), and, for an Unverified user, a
**Resend verification email** button. The button posts through a new same-origin BFF route to
`POST /api/v1/account/verification-email` (US-01-14-api) and counts the server's wait down on the
button. The Dashboard banner and the signed-in expired and invalid/used states of the verify page
gain a link to Account.

Risk is `high` (`story_rules.risk.high_when`, human decision at HUMAN_SPEC_APPROVAL): the new
route sends the session's access token to NestJS (`getLiveAccessToken`, which may renew it) and
can end the session and clear the cookie (`sessionFailureResponse` → `endSession()`). It reuses
these helpers and `withSameOrigin` unchanged and adds no new `bff` session or cookie behavior
(clarification A4).

## Acceptance criteria

- **AC-1** Given a signed-in user opens `/<locale>/account`, then the page shows the heading
  Account and one Email card with the account's address and its status: **Verified** or
  **Unverified**, each as an icon plus text, never color alone. Given the account read fails
  (5xx, timeout, malformed answer), then the card shows a neutral error line, no address, no
  badge and no button, and never a guessed status. _(EV-AC-09, FR-011, NFR-005, D-01-06, A3)_
- **AC-2** Given an Unverified user, then **Resend verification email** is offered. When it is
  pressed, the BFF is called once (a second press while pending sends nothing), the button shows a
  loading state and keeps focus, and:
  - `204` shows the sent state: a polite status line "A new verification link is on its way to
    {email}." while the countdown runs;
  - any unexpected failure (5xx, timeout, network, unreadable answer) shows an error toast and the
    button is usable again at once;
  - `409 email_already_verified` refreshes the page data, so the card shows Verified without the
    button, moves focus to the Email card heading (the button it had is gone), and shows a
    neutral (info) toast "Your email is already verified.".

  _(EV-AC-09, UI-13, FR-011, D-01-20, C3)_

- **AC-3** Given a resend was just accepted (`204`) or refused with `429 rate_limited`, then the
  button is disabled for the wait and shows the remaining whole seconds as "({seconds}s)" /
  "({seconds} с)": 60 after `204`, `Retry-After` after `429`. A `429` also shows a warning toast
  that carries no number. When the wait ends the button is enabled and the sent line is gone. A
  press while waiting sends nothing. A fresh page load shows the button enabled; the server's
  `429` then reveals the wait. _(EV-AC-06, EV-04, UI-13, D-01-20, D-01-32, C1,
  C5)_
- **AC-4** Given a Verified user, then the card shows the Verified badge and the confirmation
  text, and no resend button, hint or status line. _(EV-AC-09, FR-011)_
- **AC-5** Given an Unverified user, then:
  - the Dashboard banner shows a text link **Go to Account** to `/<locale>/account` and keeps its
    × button;
  - on the verify page, a signed-in viewer in the expired and in the invalid/used state has
    **Go to Account** (to `/<locale>/account`) as the one action instead of Continue to App.
    Signed-out viewers still get Go to Login; success and Email Already Verified keep Continue to
    App; the server-error state keeps Try Again.

  _(EV-05, EV-06, EV-AC-09, C2)_

- **AC-6** Given `POST /api/account/verification-email`, then the BFF:
  - answers `403 { code: 'origin_not_allowed' }` and does not run when `Origin` is missing or
    foreign;
  - calls NestJS once with the session's access token, a body rebuilt as `{ locale }` (only `en` or
    `uk` is kept, anything else becomes `en`; no other browser field is forwarded) and
    `X-Client-Ip` from the rightmost `X-Forwarded-For` entry (a browser-sent `X-Client-Ip` is never
    forwarded; omitted when there is none);
  - maps NestJS `204` → `204`, `409 email_already_verified` → `409 { code }`, `429 rate_limited` →
    `429 { code: 'rate_limited' }` with `Retry-After` copied verbatim, and every other answer, a
    5 s timeout, a network failure or an unreadable answer → `500 { code: 'unexpected' }`;
  - answers `401 { code: 'session_missing' | 'session_expired' | 'session_invalid' }` without
    calling NestJS (no cookie, or a cookie without a valid session) or from NestJS, after
    `endSession()` has run, and the client then replaces the page with
    `/<locale>/session-expired?reason=…&returnTo=<account path>` (or `/<locale>/login` for
    `session_missing`).

  _(D-01-16, D-01-24, D-01-25, EV-AC-12, C6)_

Every AC is observable at the level the plan names (component, route handler, adapter, util). Test
design belongs to `plan.md`.

## Out of scope

- Every other Account/Settings section (Full Name, Change Password, Delete Account, timezone,
  language, "Signed in with Google" for Google accounts): EPIC-09 (D-01-06, A9, FR-011 Google
  part). No tabs, avatar (D5) or timezone row from the mockup.
- Showing the remaining cooldown when the page opens: it needs an api field the api story did not
  add (C1). No api change.
- Persisting the countdown across reloads or tabs (A2).
- A resend from the verify page, Check Your Inbox or any signed-out state (EV-07).
- Plural-aware wording of the wait (C5); no ADR.
- Real-time status change (another tab verifying); a reload or `409` refreshes it.

## Design — web

### Route

| Item             | Choice                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page             | `src/app/[locale]/(protected)/account/page.tsx`, Server Component (`01-app/03-api-reference/03-file-conventions/page.md`). `generateMetadata` gives the localized title (`01-app/03-api-reference/04-functions/generate-metadata.md`, same as Dashboard).                                                                                                                                                   |
| Access           | `/account` is in neither `PUBLIC_PATHS` nor `AUTH_PATHS`: the proxy sends a request without a session cookie to Login (web-patterns §2). The page runs `await requireAccount(locale)` before any markup, which redirects an ended session to `/api/session/clear` (§11). No `loading.tsx`, no `<Suspense>` (§6, `(protected)`).                                                                             |
| Sidebar          | The `account` item (`components/layout/nav-items.ts`, `/account`, `User` icon, Workspace group) already exists; no change. The page `h1` has `tabIndex={-1}` like Dashboard.                                                                                                                                                                                                                                |
| Server/Client    | Page and `AccountEmail` are Server Components. `ResendVerification` is the only Client Component of the page. The account data comes from the request-cached `requireAccount` read; no second NestJS call (C7).                                                                                                                                                                                             |
| Route handler    | `src/app/api/account/verification-email/route.ts`, `POST` (`01-app/03-api-reference/03-file-conventions/route.md`). Not localized (§10); the proxy matcher already excludes `api`.                                                                                                                                                                                                                          |
| `router.refresh` | After `409`, `router.refresh()` from `next/navigation` re-renders the Server Components of the route (`01-app/03-api-reference/04-functions/use-router.md`). Not `refresh()` from `next/cache` (`04-functions/refresh.md`): that one works only inside a Server Action, and this mutation is a BFF `fetch`. The `cache` of `requireAccount` is per render, so the refreshed render reads the account again. |

`page.tsx`, composition only:

```tsx
const locale = await resolveLocale(params);
const account = await requireAccount(locale); // verdict before markup
const { account: text } = getMessages(locale);
return (
  <>
    <h1 className="page-title" tabIndex={-1}>
      {text.heading}
    </h1>
    <p className="page-subtitle">{text.subtitle}</p>
    <AccountEmail locale={locale} account={account} />
  </>
);
```

### Components

```text
src/
├── app/
│   ├── [locale]/(protected)/account/page.tsx            # new
│   └── api/account/verification-email/route.ts          # new BFF route
├── components/ui/error-toast.tsx                        # changed: `info` tone
├── features/auth/
│   ├── index.ts                                         # + AccountEmail, parseResendVerificationBody
│   ├── constants.ts                                     # + RESEND_COOLDOWN_SECONDS = 60, ACCOUNT_EMAIL_HEADING_ID
│   ├── types.ts                                         # + ResendOutcome
│   ├── components/
│   │   ├── account-email.tsx                            # new, Server Component, UI only
│   │   ├── resend-verification.tsx                      # new, Client Component, UI only
│   │   ├── unverified-banner.tsx                        # changed: Go to Account link
│   │   └── verify-email.tsx                             # changed: `account` action
│   ├── hooks/use-resend-verification.ts                 # new
│   ├── schemas/resend-verification-body-schema.ts       # new
│   └── utils/
│       ├── parse-resend-verification-body.ts            # new
│       ├── resend-outcome.ts                            # new: toResendOutcome, toResendToast
│       ├── require-account.ts                           # changed: also returns `email`
│       └── verify-email-view.ts                         # changed: `account` action
└── lib/api/
    ├── get-account.ts                                   # changed: also returns `email`; exports `Account`
    └── request-verification-email.ts                    # new adapter
```

| File                                 | Role and content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account-email.tsx` (`AccountEmail`) | Sync Server Component, props `{ locale: Locale; account: Account \| null }`. Reads `getMessages(locale)`. A `.card` section labelled by its `h2` "Email" (`aria-labelledby`); the `h2` has `id={ACCOUNT_EMAIL_HEADING_ID}` and `tabIndex={-1}` and is rendered at the same place in every state, so after a refresh React keeps the same DOM node (focus target after `409`, AC-2). With an account: the address (`break-all`, so 360 px has no horizontal scroll), the status badge, one helper line, and for Unverified `<ResendVerification email={account.email} />`. With `null`: the load-error line only (AC-1).                                                                                                         |
| Status badge                         | `<span className="badge border border-border text-foreground">` with a decorative `aria-hidden` icon and the status text. Verified: `CircleCheck` in `text-success`. Unverified: `Clock` in `text-warning`. The text, not the icon color, carries the state (NFR-005); text is `foreground` on `card`, so no `badge-success`/`badge-warning` text pair (those fail 4.5:1) is used. Existing `badge` utility only; no new class.                                                                                                                                                                                                                                                                                                 |
| `resend-verification.tsx`            | Client. `useI18n()` + `useResendVerification()`. A plain `<button type="button">` styled with `buttonVariants()` (default variant, white text on `#c2410c`, shadow per §9), `aria-disabled` and `aria-busy` instead of `disabled` so it keeps focus (web-patterns §10a, the Log out pattern), `aria-disabled:pointer-events-none aria-disabled:opacity-50` (web-patterns §10a). While pending a `LoaderCircle` spinner (`aria-hidden`) and `sr-only` `common.loading`; the label does not change. While waiting the label is `resend.waiting` and `aria-label` stays `resend.label`. Below: the hint (`aria-describedby` of the button) and an always-mounted `<p role="status">` that holds the sent text only while `isSent`. |
| `use-resend-verification.ts`         | See Form. State, mutation, countdown, toasts, `router.refresh()`. Returns `{ isPending, isWaiting, isSent, seconds, handleResend }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `resend-outcome.ts`                  | Pure. `toResendOutcome(body, retryAfter)` maps by `code`, never by status (§7); `toResendToast(outcome, messages)` returns the `ErrorToastContent` or `null`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `require-account.ts`                 | Returns `Account \| null` (`{ fullName, email, emailVerified }`); callers that need less (`ShellProfile`, `UnverifiedBannerGate`, `isUnverifiedBannerShown`) keep using their fields.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `error-toast.tsx`                    | `ErrorToastContent.tone` gains `'info'`: `border-info bg-info-soft text-foreground`, `Info` icon in `text-info`. Everything else (persistent, Close button, `aria` region) unchanged. See Open points 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

Reused primitives: `.card`, `.section-title`, `.badge`, `.page-title`, `.page-subtitle`, `link`
utility, `buttonVariants`, `showErrorToast`, `useErrorToast`, `useRetryCountdown`,
`remainingSeconds`, `parseRetryAfter`, `useSessionEndedRedirect`, `formatMessage`, `getMessages`.
No new token, class or `components/ui` primitive.

### Form

No form fields, no Zod form schema: the action is one button. The only validated input is the BFF
body.

| Item                            | Behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Body schema                     | `resendVerificationBodySchema = z.object({ locale: z.enum(locales) }).catch({ locale: defaultLocale })`. `parseResendVerificationBody(json: unknown): { locale: Locale }`. Mirrors the api: a locale is never rejected, anything else is `en` (US-01-14-api "Request DTO"). Shared vectors: none (the api spec lists none; no validation rule is mirrored).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mutationFn`                    | `postResend(locale, redirectIfEnded)`: `fetch('/api/account/verification-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locale }) })`. Never rejects. `401` → `redirectIfEnded(body)` true → `{ kind: 'session_ended' }`; any other `401`, a thrown fetch, an unreadable body → `unexpected`. `204` → `sent`. Otherwise `toResendOutcome(body, response.headers.get('Retry-After'))`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `ResendOutcome` (in `types.ts`) | `{ kind: 'sent' } \| { kind: 'already_verified' } \| { kind: 'rate_limited'; seconds: number \| null } \| { kind: 'session_ended' } \| { kind: 'unexpected' }`. `seconds` from `parseRetryAfter`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Double-submit guard             | A `useRef` flag set synchronously in `handleResend`; also returns early while `countdown.remaining > 0`. The flag is released after every outcome except `session_ended` (page replaced) and `already_verified` (the page is refreshed and the button leaves); `isPending = mutation.isPending`. Same pattern as `useLogOut` (§10a).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `handleResend` per outcome      | `sent` → `setIsSent(true)`, `countdown.start(RESEND_COOLDOWN_SECONDS)`. `rate_limited` with seconds → `setIsSent(false)`, `countdown.start(seconds)`, warning toast `resend.rateLimitedTitle` (no number). `rate_limited` without a usable `Retry-After` → warning toast with the `rateLimitedWaitUnknown` description, no countdown (defensive: the api always sends `Retry-After` ≥ 1; precedent `toastOf` of sign-in, web-patterns §10a). `already_verified` → focus `document.getElementById(ACCOUNT_EMAIL_HEADING_ID)` (the Email card `h2`, `tabIndex={-1}`), then `router.refresh()`, then the info toast through `showErrorToast` **directly**, not `useErrorToast`: that hook dismisses its toast on unmount, and the refreshed page drops this component. `unexpected` → destructive toast `errors.unexpected` via `useErrorToast.show`. `session_ended` → nothing (the redirect already replaced the page). `useErrorToast.clear()` runs at the start of each press. |
| Derived state                   | `isWaiting = countdown.remaining > 0`; `isSent = hasSent && isWaiting`, so the line disappears with the wait. The countdown is client state only; a reload or leaving drops it (A2, C1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Label                           | `isWaiting ? formatMessage(resend.waiting, { seconds }) : resend.label`; `aria-label` is `resend.label` while waiting, else omitted. The label is not re-announced each second.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Focus                           | The button stays focused through pending and waiting (`aria-disabled`). The one move is `409`: the button is about to leave, so focus goes to the Email card `h2` before `router.refresh()`; the `h2` survives the refresh, so focus never falls to `<body>` (WCAG 2.4.3). Toasts never take focus (§7). The `role="status"` line is announced politely.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

### BFF and data

**Account read.** `lib/api/get-account.ts` `isAccountBody` also checks `email` is a string and
returns `Account = Pick<AccountResponseDto, 'fullName' | 'email' | 'emailVerified'>` (exported
type); the request-cached `requireAccount` passes it on (C7). `readVerifyViewer` and the banner gate
still use only `emailVerified`.

**Adapter** `lib/api/request-verification-email.ts` (server-only, first line `import 'server-only';`
as `server-only.spec.ts` demands):

```ts
requestVerificationEmail(locale: Locale, clientIp: string | null): Promise<Result<null>>
```

- Token only from `getLiveAccessToken()`; a failed token result is returned as is
  (`session_missing`, `session_expired`, `unexpected`), without calling NestJS (§7).
- `POST ${API_BASE_URL}/api/v1/account/verification-email` (`satisfies RequestVerificationEmailData['url']`,
  type `RequestVerificationEmailDto` from `@archipelago/api-client`), headers `Authorization:
Bearer`, `Content-Type: application/json`, `X-Client-Ip` when not `null`; body `{ locale }`;
  `cache: 'no-store'`; `signal: AbortSignal.timeout(API_TIMEOUT_MS)`. Never throws, retries or
  logs; the locale is the only data sent.
- `204` → `{ ok: true, data: null }`. Otherwise `apiFailure(response, { expected: [[401,
'session_invalid'], [401, 'session_expired'], [409, 'email_already_verified'], [429,
'rate_limited']], fields: [] })`. A `400` (cannot happen with a rebuilt body) and any unlisted
  status or code → `unexpected`. `retryAfter` is copied by `apiFailure` for `429`.

**Route** `app/api/account/verification-email/route.ts`:

```ts
export const POST = withSameOrigin(async (request) => {
  try {
    const { locale } = parseResendVerificationBody(await request.json().catch(() => undefined));
    const result = await requestVerificationEmail(locale, clientIpFrom(request.headers));
    return result.ok ? new Response(null, { status: 204 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
```

`sessionFailureResponse` runs `endSession()` for `session_invalid`, `session_expired` and
`session_missing`, then answers `bffErrorResponse` (copies `Retry-After`). The try/catch covers a
storage error in `endSession`, as in `dismiss-unverified-banner`. The browser-sent body is parsed,
never forwarded raw.

**How each api error is shown** (US-01-14-api "Errors"):

| NestJS                                                | BFF answer                                | UI                                                                |
| ----------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| `204`                                                 | `204`                                     | Sent line, 60 s countdown (AC-2, AC-3)                            |
| `409 email_already_verified`                          | `409 { code }`                            | `router.refresh()`, info toast (AC-2)                             |
| `429 rate_limited` + `Retry-After`                    | `429 { code }` + `Retry-After`            | Countdown from `Retry-After`, warning toast without number (AC-3) |
| `401 session_expired` / `session_invalid`             | `401 { code }`, session ended             | Redirect to Session Expired with `returnTo` (AC-6, D-01-25)       |
| no cookie / cookie without valid row (no NestJS call) | `401 session_missing` / `session_expired` | Redirect to Login / Session Expired                               |
| `400`, other, timeout, network, malformed             | `500 { code: 'unexpected' }`              | Destructive toast `errors.unexpected`; button usable again        |
| (client) unreadable answer or thrown `fetch`          | -                                         | `unexpected`                                                      |

**Session effects:** none beyond the existing `endSession()` on an ended session. The route stores
nothing and sets no cookie.

**Dashboard banner** (`unverified-banner.tsx`): under the text, `<Link href={`/${locale}/account`}
className="link mt-2 inline-block text-sm">{goToAccount}</Link>` (`next/link`, `link` utility:
primary text, underline on hover, `focus-ring`); the × button stays. `locale` from `useI18n()`.

**Verify page** (`verify-email-view.ts`, `verify-email.tsx`): `VerifyEmailAction` gains
`'account'`. In `verifyEmailView`, the final return is `action: viewer.isSignedIn ? 'account' :
'login'` for `expired` and `invalid`; `verified`, `already_verified`, `server_error` and `ready`
are unchanged. `verify-email.tsx` replaces its two-way link ternary with a small
`ACTION_LINKS = { continue: ['dashboard', 'continueToApp'], login: ['login', 'goToLogin'], account:
['account', 'goToAccount'] }` map; `verify`/`retry` still render the `Button`.

### UI states

| State                    | Shows                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading                  | None of its own: the page waits for `requireAccount` (no `loading.tsx`, §6).                                                                                                     |
| Verified                 | Address, Verified badge (`CircleCheck`), "Your email address is confirmed." No button (AC-4).                                                                                    |
| Unverified, idle         | Address, Unverified badge (`Clock`), "Verify your email address to keep your account secure.", enabled button, hint "You can resend in 60 seconds."                              |
| Sending                  | Button `aria-disabled`/`aria-busy`, spinner, same label, still focused. Further presses do nothing.                                                                              |
| Sent + waiting           | Button `aria-disabled`, label "Resend verification email (42s)", `aria-label` constant; status line "A new verification link is on its way to {email}." Ends with the countdown. |
| Waiting after `429`      | As above without the sent line; warning toast (stays until Close).                                                                                                               |
| Unexpected failure       | Destructive toast; button enabled again; no status line change.                                                                                                                  |
| Already verified (`409`) | Focus on the Email card heading; page data refreshed to the Verified state; info toast stays until Close.                                                                        |
| Session ended            | Full-page redirect to Session Expired (or Login).                                                                                                                                |
| Account read failed      | Email card with the heading and "We couldn't load your email status. Reload the page to try again." No address, badge or button, no error styling beyond plain text (neutral).   |

### Design

- Mockup: `email-verification.png` panel 4 "Settings — Email Status" (Unverified: address, "Not
  verified" pill, hint, Resend button with hint; Verified: address, "Verified" pill, "Your email
  address is confirmed."), and the content area of `account-settings-profile.png`, which shows
  the card and spacing only. The app shell comes only from `general/` (BRD D17); the sidebar and
  header already exist.
- Corrections applied (design README): no avatar (D5); no timezone row, language row or Save
  Changes (timezone and language belong to Settings, A9); no tabs (page title Account «Акаунт»,
  D-01-06, D-01-18, clarification Q4); the panel's pill reads **Unverified**, not "Not
  verified" (epic and story wording); the mockup's "Resend Verification Email" is sentence case,
  and its hint "You can resend in 60 seconds." is kept as is (human decision at HUMAN_SPEC_APPROVAL): it states the wait after a send and promises no rate, since the server also rate-limits beyond 60 s.
- Epic text over mockup: the Dashboard banner's mockup button "Verify Email" stays out; the
  clarified text link **Go to Account** is used (C2). The verify-page mockup shows Send New Link
  for expired and invalid states; the epic does not allow an unauthenticated or link-based
  resend (EV-07, EV-AC-12), so the signed-in action is Go to Account.
- Tokens and classes reused as listed in Components; the primary button fill is `--primary`
  `#c2410c` under white text (D-01-19, 5.18:1); focus ring `focus-ring` from `buttonVariants`; no
  `accent-bright`. New: one toast tone `info` in the existing `error-toast.tsx` (uses
  `--info`/`--info-soft`, existing tokens). `theme.spec.ts` gains the pairs `foreground` on
  `info-soft` ≥ 4.5:1 and `info` on `info-soft` ≥ 3:1 for the icon (`#2563eb` on `#eef4ff` is 4.68:1).
- Card layout: the address and badge in one wrapping row (`flex flex-wrap items-center gap-x-3
gap-y-2`); the button is `w-full` below `sm` and auto width from `sm`. No horizontal scroll at
  360 px (BRD D9 requires that for every screen).

### Strings

New namespace `account` and additions to `auth.unverifiedBanner` and `auth.verifyEmail`. Both
`messages/en.json` and `messages/uk.json` get every key in the same change; the parity test then
passes. Terms follow D-01-18. Placeholders go through `formatMessage`; no plural forms.

| Key                                     | en                                                                | uk                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `account.pageTitle`                     | Account · Archipelago                                             | Акаунт · Archipelago                                                                         |
| `account.heading`                       | Account                                                           | Акаунт                                                                                       |
| `account.subtitle`                      | Your sign-in email and its verification status.                   | Ваша адреса для входу та статус її підтвердження.                                            |
| `account.email.title`                   | Email                                                             | Електронна пошта                                                                             |
| `account.email.verified`                | Verified                                                          | Підтверджено                                                                                 |
| `account.email.unverified`              | Unverified                                                        | Не підтверджено                                                                              |
| `account.email.verifiedText`            | Your email address is confirmed.                                  | Вашу електронну адресу підтверджено.                                                         |
| `account.email.unverifiedText`          | Verify your email address to keep your account secure.            | Підтвердьте електронну адресу, щоб захистити свій акаунт.                                    |
| `account.email.loadError`               | We couldn't load your email status. Reload the page to try again. | Не вдалося завантажити статус електронної пошти. Перезавантажте сторінку й спробуйте ще раз. |
| `account.resend.label`                  | Resend verification email                                         | Надіслати лист для підтвердження ще раз                                                      |
| `account.resend.waiting`                | Resend verification email ({seconds}s)                            | Надіслати лист для підтвердження ще раз ({seconds} с)                                        |
| `account.resend.hint`                   | You can resend in 60 seconds.                                     | Надіслати повторно можна через 60 секунд.                                                    |
| `account.resend.sent`                   | A new verification link is on its way to {email}.                 | Нове посилання для підтвердження вже надсилається на {email}.                                |
| `account.resend.rateLimitedTitle`       | Please wait before requesting another email.                      | Зачекайте, перш ніж запитувати ще один лист.                                                 |
| `account.resend.rateLimitedWaitUnknown` | Please wait a moment before trying again.                         | Зачекайте трохи і спробуйте знову.                                                           |
| `account.resend.alreadyVerified`        | Your email is already verified.                                   | Вашу електронну адресу вже підтверджено.                                                     |
| `auth.unverifiedBanner.goToAccount`     | Go to Account                                                     | Перейти до акаунта                                                                           |
| `auth.verifyEmail.goToAccount`          | Go to Account                                                     | Перейти до акаунта                                                                           |

Existing keys reused: `common.loading`, `errors.unexpected`, `toast.dismiss`, `appShell.nav.account`.
No Zod message keys (no form). The api error code `email_already_verified` and `rate_limited` are
mapped to dedicated toast strings above, not to `errors.<code>`.

### Accessibility

- Keyboard: the page tab order is sidebar, header, then the resend button; Enter or Space presses
  it. The `focus-ring` of `buttonVariants` shows on focus, also while `aria-disabled`.
- The card is a `section` named by its `h2`; the address is plain text; the badge text names the
  state and the icon is `aria-hidden` (NFR-005, not color alone).
- The hint is `aria-describedby` of the button. The sent line is a `role="status"` region mounted
  before it has text, so it is announced. The countdown text is on the button, but `aria-label`
  keeps the constant name, so a screen reader does not hear every second; the warning toast carries
  no number (web-patterns §10a, D-01-20).
- `aria-busy` while pending; the spinner is decorative and `sr-only` "Loading…" is read.
- After `409` focus moves to the Email card `h2` (`tabIndex={-1}`), which stays in the refreshed
  Verified card; focus never falls to `<body>` (WCAG 2.4.3).
- Toasts never take focus; they stay until Close (WCAG 2.2.1).
- 360 px: the card wraps, the address breaks anywhere, the button is full width below `sm`; no
  horizontal page scroll (BRD D9).
- `uk` text is real Ukrainian copy for every key, and the helper/hint texts avoid plural forms.

## Spec checklist coverage (clarification)

| Item                                                                                     | Where                                                    |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Route, metadata en/uk, reuse of the sidebar item                                         | Route; Strings `account.pageTitle`                       |
| `requireAccount` returns `email`; Email card; badge icon + text; 360 px                  | BFF and data (Account read); Components; Accessibility   |
| Resend client component, `useMutation`, sync guard, states, constant `aria-label`, focus | Components; Form; UI states; Accessibility               |
| BFF route, adapter, `withSameOrigin`, `X-Client-Ip`, `{ locale }`, D-01-25               | BFF and data; AC-6                                       |
| `409` refresh + toast; `429` toast + countdown; unexpected toast                         | Form (`handleResend`); AC-2, AC-3                        |
| Banner link and verify-page action                                                       | BFF and data (Dashboard banner, Verify page); AC-5       |
| en/uk strings (A1), D-01-18 terms                                                        | Strings                                                  |
| Tests per AC                                                                             | `plan.md` AC → test matrix (below lists what must exist) |

Tests the plan must cover (spec-level, not the matrix): `AccountEmail` (Verified, Unverified,
`null`); `ResendVerification` with fake timers (idle, pending, sent + countdown, `429` with and
without `Retry-After`, `409` focus on the Email card heading + refresh + info toast surviving unmount, `aria-disabled:opacity-50` class, unexpected, session ended,
double press, press while waiting, constant `aria-label`); `toResendOutcome`/`toResendToast`;
`parseResendVerificationBody`; `requestVerificationEmail` (headers, body, each status, timeout,
token failure); the route (same-origin 403, header forwarding, body rebuilding, each status, `endSession` on
ended codes); `getAccount` and `requireAccount` with `email`; the Account page (redirect on ended
session, heading, props); banner link; `verifyEmailView` table and `VerifyEmail` actions;
`ErrorToast` info tone; `theme.spec.ts` pairs; `server-only.spec.ts` (new `lib/api` file); en/uk
parity; existing specs that build an account fixture gain `email`.

## Open points

1. **`ErrorToast` carries a non-error.** The `409` message is not an error, and `ErrorToast`'s tones
   are `destructive` and `warning`. This spec adds an `info` tone to the one toast component
   (smallest change that gives "neutral"). To promote at HUMAN_ACCEPTANCE: web-patterns §7 says
   "Error toasts"; add that the toast also has an `info` tone for notices, and that a notice shown
   right before a navigation or refresh uses `showErrorToast` directly, not `useErrorToast`.
2. **Third `aria-disabled` + spinner button.** `LogOutButton` and `ResendVerification` both avoid
   `disabled` to keep focus; `Button`'s `isLoading` sets `disabled` and cannot pass `aria-busy`
   through. Two uses do not justify a primitive (AGENTS.md §5). If a third arrives, move it into
   `Button` (e.g. a `keepFocus` option).
3. **Sent wording.** `204` means the request is queued (outbox, D-01-12), so the line says "is on
   its way", not "was sent" (A1 drafted "We sent…"). Copy is approved at the spec gate.
4. **Hint number.** "60 seconds" is written in the string ("You can resend in 60 seconds.", human-approved copy) as BR-004 fixes it; `RESEND_COOLDOWN_SECONDS`
   in code is only the countdown start after `204`. Both change together if BR-004 ever does.
5. **`409` toast after navigation.** The info toast is not dismissed when the user leaves Account
   (it is not tied to the unmounted component); it stays until Close, like other persistent toasts
   (D-01-20).
6. **Touches DONE code** of US-01-06-web (`verify-email-view.ts`, `verify-email.tsx` and their
   specs), US-01-07-web (`unverified-banner.tsx` and its spec) and US-00-04-web/US-01-15-web
   (`get-account.ts`, `require-account.ts`: a new field only). No behavior change beyond AC-5.
7. **Google accounts.** FR-011 also says Google-registered accounts show "Signed in with Google";
   that arrives with US-01-11-web/EPIC-09 and is out of scope here.
