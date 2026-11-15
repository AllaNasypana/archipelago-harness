---
artifact_type: specification
story: US-01-15-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-15T09:52:48Z
produced_by: spec-writer
feedback:
  - {
      at: 2026-11-15T09:37:56Z,
      from: SPEC_REVIEW,
      key: clarification_gap,
      path: docs/stories/epic-01/US-01-15-web/spec-review.md,
      version: 1,
    }
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-15-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 19 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 67528c7c4569 }
---

# US-01-15-web — Renew and end sessions in the BFF

## Summary

The BFF now keeps the 15-minute access JWT alive. Before a NestJS call it renews the credentials
through `POST /api/v1/auth/refresh` when fewer than 30 s remain, one renewal per session at a time
(row lock in `bff.session`). A session ends when NestJS refuses it (`401 session_invalid` or
`401 session_expired`), or when the request carries the session cookie but the BFF has no valid row
for it (missing, malformed, or past the 30-day cap). The cookie now outlives the row by 7 days so
that case can be told apart from "no cookie" (C6). An ended session deletes the row and cookie. A
page then redirects to Session Expired with a reason and `returnTo`. A route handler answers
`401 { code }`, and a client helper redirects the same way. Only a request with no session cookie
goes to Login. Outages (5xx, network, the new 5 s timeout) end nothing. There is no new UI.

## Acceptance criteria

- **AC-1** Given a valid BFF session whose `access_token_expires_at` is null or fewer than 30 s
  ahead (`expiresAt − now < 30 000 ms`), when a page load or a BFF route handler needs a NestJS
  call, then the BFF first calls `POST /api/v1/auth/refresh` with the stored refresh token. It
  stores the returned `accessToken`, `refreshToken` and `accessTokenExpiresAt` in the row. The
  NestJS call is then made with the **new** access token and succeeds. At exactly 30 000 ms left, no
  refresh is made. At 29 999 ms left, one is made. _(story AC-1, SES-05, SES-AC-03, C1)_
- **AC-2** Given NestJS answers the refresh or the protected call with `401 session_invalid` or
  `401 session_expired`, then the `bff.session` row is deleted and the cookie is cleared (`Max-Age=0`
  with the `__Host-` attributes). No protected content is returned. A `401` after a renewal is final:
  there is no second refresh and no retry. _(story AC-2, SES-AC-08, §6.3, C1, C5, D-01-24)_
- **AC-3** Given the refresh or the protected call fails with a 5xx, an unexpected `4xx` code, a
  network error or no answer within 5 s, then the row and the cookie are kept unchanged. A page
  renders its neutral state (`requireAccount` → `null`). A route handler answers
  `500 { code: 'unexpected' }`. The clear route redirects to `/<locale>/dashboard` with nothing
  deleted. Every `lib/api` call to NestJS (sign-in, account, refresh) aborts after 5 000 ms.
  _(story AC-2, C3, C5, D-01-25, web-patterns §11)_
- **AC-4** Given a page request whose session has ended, then it ends with a 307 to
  `/<locale>/session-expired?reason=<r>&returnTo=<p>`, after the row is deleted and the cookie
  cleared. The session has ended when either:
  - NestJS refuses it; or
  - the request carries the session cookie (any value, including an empty or malformed one) but has
    no valid local row (no row, or `expires_at <= now`).

  `r` is `replaced` for `session_invalid`. It is `expired` for `session_expired` and for the
  local case. `p` is the page's internal path plus query (URL-encoded). The reason comes from the
  server's own lookup and probe, never from a query flag. A `returnTo` that is not an internal
  locale-prefixed path is left out. Only a request **without** the session cookie goes to
  `/<locale>/login`, with no reason or `returnTo`. _(story AC-3, SES-04, FR-003, UF-03, epic §6.4,
  web-patterns §10, C4, C6, D-01-13, D-01-25)_

- **AC-5** Given a BFF route handler whose session has ended (AC-4's two cases), then the handler
  answers `401 { code }` after deleting any row and clearing the cookie. `code` is the NestJS code,
  or `session_expired` for the local case, which makes no NestJS call. A handler request with no
  session cookie makes no NestJS call. It answers `401 { code: 'session_missing' }`. This is a
  BFF-only code (ADR-008 lets stories add codes), and it means exactly "the request has no session
  cookie".

  On the client, `useSessionEndedRedirect` reacts with a full-page navigation:
  - `session_invalid` or `session_expired`: to the AC-4 URL, with the current
    `location.pathname + location.search` as `returnTo`;
  - `session_missing`: to `/<locale>/login`;
  - any other body: left to the caller.

  _(story AC-3, web-patterns §7, C4, C6, D-01-25)_

- **AC-6** Given two requests of one session that both need renewal at the same time, then NestJS
  receives exactly one refresh. The second request waits on the row lock, re-reads the renewed
  credentials, and calls NestJS with them. Both succeed, and the session stays signed in. If the
  locked re-read finds no row, or a row with `expires_at <= now` (e.g. a concurrent `endSession`),
  then no refresh is sent, nothing is saved, and the request is ended as AC-4/AC-5's local case
  (`session_expired`). _(story AC-4, story AC-3, epic §10 multiple tabs, NFR-003, C2, C6)_
- **AC-7** Given a sign-in, then the row's `expires_at` is the 30-day cap as today. The cookie's
  `Max-Age` is `floor((expires_at − now) / 1000) + 604 800` s (cap + 7 days). The existing
  "deadline at least 1 s ahead" guard still applies to `expires_at`. Neither value changes on a
  refresh, and no other path sets the cookie again. Given a sign-in or a refresh, then
  `bff.session.access_token_expires_at` holds the NestJS `accessTokenExpiresAt`. A value that does
  not parse as a date is treated as `unexpected`, and nothing is written. Rows created before this
  story (`access_token_expires_at` null) are renewed on their first use. _(C1, C5, C6, Q6)_

## Out of scope

- The Session Expired page, its texts, its `PUBLIC_PATHS` entry and re-authentication with
  `returnTo` (US-01-04-web). Logout and cross-tab notification (US-01-05-web, UF-04).
- Any NestJS change. The api contract is US-01-04-api's, used unchanged.
- A protected BFF route handler, or a client component, that consumes AC-5. None exists yet. The
  helpers are tested on their own, and the first consumer (e.g. logout, US-01-05-web) uses them.
- Retrying a refused call, a grace window, and refreshing in `proxy.ts`. The proxy stays
  cookie-presence only (web-patterns §2).
- Where the clear route sends a session NestJS still accepts. It stays `/<locale>/dashboard`, as
  today.
- Re-issuing the cookie of sessions created before this story (see Open points).

## Design — web

Paths are relative to `apps/web/src` unless they start with `prisma/`.

### Route

No new page. Changed request paths:

| Path                                 | Kind                      | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| every page (`proxy.ts` matcher)      | Proxy                     | `redirectBySession` passes the request on with `NextResponse.next({ request: { headers } })`. The headers carry `x-return-to: <pathname + search>`, which always overwrites a value the browser sent (docs: `01-app/03-api-reference/03-file-conventions/proxy.md` "Setting Headers"; use `request:`, not `headers:`, so the value is not sent to the client). Proxy sees the normalized destination URL for client navigations too, so the search holds no `_rsc` (docs: `01-app/03-api-reference/05-config/01-next-config-js/skipProxyUrlNormalize.md` "Reference"; the flag stays off). No database, no NestJS (web-patterns §2). |
| `(protected)` / `(onboarding)` pages | Server Components         | `requireAccount(locale)` redirects on `session_invalid`, `session_expired` and `session_missing` to `/api/session/clear?locale=<l>&returnTo=<encoded x-return-to>`. It reads `headers()` (docs: `01-app/03-api-reference/04-functions/headers.md`) only on that branch, outside React `cache`. `redirect()` stays outside `try` (docs: `01-app/03-api-reference/04-functions/redirect.md`).                                                                                                                                                                                                                                          |
| `GET /api/session/clear`             | Route handler (`app/api`) | New flow, below. Remains the only GET that ends a session (web-patterns §11).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `POST /api/auth/sign-in`             | Route handler             | Also stores `accessTokenExpiresAt`; the cookie gets the AC-7 `Max-Age`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**`GET /api/session/clear` flow** (`?locale`, `?returnTo`; no flag decides anything). It makes one
probe, `getAccount()`, which reads the session lookup first and goes through the renewal entry
point. So no NestJS call happens without a valid row.

1. `locale` = query value if `isLocale`, else `defaultLocale` (unchanged).
2. `getAccount()`:
   - `session_missing` (no cookie) → `endSession()` → 307 `/<locale>/login`.
   - `session_invalid` / `session_expired` (NestJS, or the local "cookie but no valid row" case,
     including a row that vanished under the lock) → `endSession()` → 307
     `sessionExpiredPath(locale, code, internalReturnPath(returnTo))` (AC-2, AC-4, AC-6).
   - `ok`, or any other failure → 307 `/<locale>/dashboard`. Nothing is deleted (AC-3).

The re-probe gives the same code the page saw:

- A refused refresh token is refused again with the same code (US-01-04-api AC-3…AC-5).
- The row lock rules out a lost race (C2).
- A cookie with no valid row still has no valid row.

If the browser lost the cookie in between (e.g. a logout response in another tab), the clear route
sees `session_missing` and goes to Login.

Hop for a stale cookie on an auth path. The user has a cookie whose row has expired and opens
`/login`:

1. The proxy rule "cookie on an `AUTH_PATHS` page" sends them to `/dashboard` (unchanged, §2).
2. `requireAccount` gets `session_expired` and redirects to the clear route.
3. The clear route ends the session and sends them to Session Expired `expired`.

There is no loop: `endSession` clears the cookie.

### Components (file roles, web-patterns §8)

No UI component. Every file below is server-only (`import 'server-only'`) except where marked
**client** or **shared**. Dependency direction stays `app/api, features → lib/api → lib/auth →
lib/db`. `lib/auth` never imports `lib/api`; renewal is injected as a callback.

| File                                                                   | Role / change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prisma/schema.prisma`                                                 | `Session.accessTokenExpiresAt DateTime? @map("access_token_expires_at") @db.Timestamptz(3)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `prisma/migrations/<ts>_session_access_token_expires_at/migration.sql` | `ALTER TABLE "session" ADD COLUMN "access_token_expires_at" TIMESTAMPTZ(3);` Additive and nullable, no backfill. Generated by `prisma migrate dev`; reviewed per AGENTS.md §7.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `lib/db/database-config.ts`                                            | Exports the existing `BFF_DB_SCHEMA` (`'bff'`, already enforced by `parseDatabaseConfig`), so raw SQL can name the schema instead of relying on `search_path`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `lib/db/session-repository.ts`                                         | `SessionRow` gains `accessTokenExpiresAt: Date \| null`. `insertSession` writes the new column. The unused `updateSessionCredentials` is removed.<br>New `lockSessionRow(tx, hash)` runs `` tx.$queryRaw`SELECT 1 FROM ${table} WHERE "id_hash" = ${hash} FOR UPDATE` ``. `table` is `Prisma.raw` of the quoted, schema-qualified `"bff"."session"`, built from `BFF_DB_SCHEMA`; the hash stays a bound parameter. The function is exported for the integration test.<br>New `withLockedSession(hash, now, fn)` runs one `getPrisma().$transaction(async (tx) => …, { maxWait: 5_000, timeout: 15_000 })`. Inside it: `lockSessionRow`, then `tx.session.findUnique`. A row that is missing or has `expiresAt <= now` is passed to `fn` as `null`. `fn(row, save)` gets `save(credentials)`, which runs `tx.session.update` of `accessToken`, `refreshToken` and `accessTokenExpiresAt` only (never `expiresAt`).                                                                                                                                                                                                                                           |
| `lib/auth/constants.ts`                                                | `COOKIE_GRACE_SECONDS = 604_800` (7 days, C6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `lib/auth/renewal.ts`                                                  | `RENEW_BEFORE_MS = 30_000`; pure `needsRenewal(accessTokenExpiresAt: Date \| null, now: Date): boolean` → `null` or `expiresAt − now < RENEW_BEFORE_MS` (AC-1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `lib/auth/types.ts`                                                    | `NewSession` gains `accessTokenExpiresAt: Date`. `SessionCredentials` gains `accessTokenExpiresAt: Date \| null`. New `RenewedCredentials = { accessToken; refreshToken; accessTokenExpiresAt: Date }`. New `SessionLookup = { state: 'absent' } \| { state: 'ended' } \| { state: 'active'; credentials: SessionCredentials }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `lib/auth/session.ts`                                                  | `createSession` stores `accessTokenExpiresAt` and sets the cookie with `maxAge + COOKIE_GRACE_SECONDS` (AC-7). The row deadline and the `< 1 s` guard are unchanged.<br>`getSessionCredentials(now?)` now returns `SessionLookup`:<br>• `absent`: `!store.has(SESSION_COOKIE)`, the same presence test the proxy uses;<br>• `ended`: the cookie is present, but its value is malformed, or there is no row, or `expires_at <= now`;<br>• `active`: otherwise.<br>`now` is read after the cookie and database reads (web-patterns §12).<br>New `renewSessionCredentials(renew, now?)` runs `withLockedSession` and returns `null`, `SessionCredentials` or the `renew` failure. It returns `null` when the cookie hash is missing, or the locked row is `null` (AC-6 vanished row; no `renew` call). It returns the row's credentials when `!needsRenewal` (AC-6 waiter). Otherwise it awaits `renew(row.refreshToken)`: on `ok` it calls `save` and returns the new credentials; on failure it returns the failure and saves nothing.<br>`replaceSessionCredentials` is removed (no caller). `getSession`, `endSession` and `requireSession` are unchanged. |
| `lib/api/config.ts`                                                    | `API_TIMEOUT_MS = 5_000` (C3, D-01-25).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `lib/api/sign-in.ts`, `lib/api/get-account.ts`                         | `fetch(…, { signal: AbortSignal.timeout(API_TIMEOUT_MS) })`; the existing `catch` turns an abort into `unexpectedFailure` (AC-3). `get-account` takes its token only from `getLiveAccessToken()`, makes exactly one `fetch`, and adds `[401, 'session_expired']` to `expected`. Its synthetic `sessionInvalid` is removed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `lib/api/refresh-session.ts` (new)                                     | `refreshSession(refreshToken): Promise<Result<RenewedCredentials>>`. Path `'/api/v1/auth/refresh' satisfies RefreshSessionData['url']`, `POST`, JSON `{ refreshToken }`, `cache: 'no-store'`, timeout. No `X-Client-Ip` (not rate-limited, US-01-04-api). `200` body is shape-checked like `isSignInResponse`; an `accessTokenExpiresAt` that is not a date → `unexpectedFailure`. `expected: [[401,'session_invalid'],[401,'session_expired']]`, `fields: []`. Never throws, retries or logs. Imports nothing from `lib/auth`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `lib/api/live-access-token.ts` (new)                                   | `getLiveAccessToken(now?): Promise<Result<string>>` is the single renewal entry point for every authenticated adapter. It maps `getSessionCredentials()`:<br>• `absent` → `sessionMissing` = `{ ok: false, status: 401, error: { code: 'session_missing' } }`;<br>• `ended` → `localSessionExpired` = `{ ok: false, status: 401, error: { code: 'session_expired' } }` (C6);<br>• `active` with `!needsRenewal` → `ok(accessToken)`, with no lock.<br>Otherwise it calls `renewSessionCredentials(refreshSession, now)` once: `null` → `localSessionExpired`; a failure → that failure; ok → `ok(new accessToken)`. `now ?? new Date()` is read only after the lookup (web-patterns §12).                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `lib/api/errors.ts`                                                    | `isSessionEnded(failure: ApiFailure): boolean` (code test via `isSessionEndedCode`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `lib/api/session-failure-response.ts` (new)                            | `sessionFailureResponse(failure): Promise<Response>`, used by protected route handlers. When `isSessionEnded` or the code is `session_missing`, it first runs `await endSession()`, which deletes nothing when there is no row and clears the cookie. Then it returns `bffErrorResponse(failure)` (`401 { code }`, AC-5). Otherwise it returns `bffErrorResponse(failure)` only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `lib/utils/session-ended.ts` (new, **shared**)                         | `SESSION_ENDED_CODES = ['session_invalid', 'session_expired'] as const`, `isSessionEndedCode(code: unknown)`, `SESSION_MISSING_CODE = 'session_missing'`. It has no `server-only`, so `lib/api` and the client hook share one home (§8: `lib` never imports a feature).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `app/api/auth/sign-in/route.ts`                                        | Parses `accessTokenExpiresAt` like `sessionExpiresAt` (NaN → `unexpected`) and passes it to `createSession`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `app/api/session/clear/route.ts`                                       | Flow above.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `features/auth/constants.ts`                                           | `RETURN_TO_HEADER = 'x-return-to'`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `features/auth/utils/redirect-by-session.ts`                           | On pass-through, returns `NextResponse.next({ request: { headers } })` with `RETURN_TO_HEADER` set from `nextUrl.pathname + nextUrl.search`. The redirects are unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `features/auth/utils/internal-return-path.ts` (new, pure, **shared**)  | `internalReturnPath(value: string \| null): string \| null` (epic §6.4, web-patterns §10). It accepts only a value that:<br>• starts with one `/` (not `//` or `/\`);<br>• has no control characters;<br>• keeps a fixed dummy base's origin when resolved against it;<br>• has a first segment that passes `isLocale`.<br>It returns `pathname + search`, else `null`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `features/auth/utils/session-expired-path.ts` (new, pure, **shared**)  | `sessionExpiredReason(code)`: `session_expired` → `'expired'`, `session_invalid` → `'replaced'`. `sessionExpiredPath(locale, code, returnTo: string \| null)` → `/<locale>/session-expired?reason=…` with `&returnTo=…` only when non-null (`URLSearchParams` encoding).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `features/auth/utils/require-account.ts`                               | Redirects on `isSessionEndedCode(result.error.code)` or `session_missing` to `/api/session/clear?locale=…&returnTo=…`. The URL is built with `URLSearchParams` from the `x-return-to` header, and `returnTo` is omitted when the header is absent. The clear route decides the destination.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `features/auth/hooks/use-session-ended-redirect.ts` (new, **client**)  | `useSessionEndedRedirect(): (body: unknown) => boolean`.<br>• `body.code` is session-ended: calls `window.location.replace(sessionExpiredPath(locale, code, internalReturnPath(location.pathname + location.search)))` and returns `true`.<br>• `session_missing`: calls `window.location.replace('/<locale>/login')` and returns `true`.<br>• Else: returns `false`.<br>Locale comes from `useI18n()`. A full navigation drops all client state, including the TanStack cache (§7 "clear client state").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `features/auth/index.ts`                                               | Adds `sessionExpiredPath` and `internalReturnPath`, both for the clear route (server). It does **not** export `useSessionEndedRedirect` (see "Client import rule" below).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**Client import rule (spec-review F3).** `features/auth/index.ts` re-exports server-only modules
(`requireAccount`, and `redirectBySession` via `lib/auth/constants`). A side-effect
`import 'server-only'` is not tree-shaken, so a `'use client'` file must never import
`@/features/auth`. Today none does. `useSessionEndedRedirect` has no consumer in this story, and §8
says `index.ts` exports only what other modules use, so it stays off the barrel. Its client
consumers (e.g. a logout button in US-01-05-web) live inside `features/auth` and import it directly.
Server Components render them through `index.ts`, as `SignInForm` and its hooks work today. A
future client consumer outside `features/auth` needs a client-safe entry point. That is a §8 change
for that story to propose, not for this one.

Route handlers answer an outage with the existing `500 { code: 'unexpected' }`
(`unexpectedFailure`). Clarification Q5's "`503`-style per §7" is read as §7's existing mapping,
which is `500`. No new status is added.

Reused unchanged: `endSession`, `clearSessionCookie` / `sessionCookieOptions`, `bffErrorResponse`,
`apiFailure`, `unexpectedFailure`, `withSameOrigin` (protected POST handlers keep it).

### Form

None.

### UI states

| State                         | Shows                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Renewal succeeds              | The page as usual; the user notices nothing (AC-1).                                                                                                          |
| Session ended (page)          | No page markup. 307 via the clear route to Session Expired; this includes a cookie with no valid row (AC-4).                                                 |
| Session ended (route handler) | `401 { code }`; the client hook navigates to Session Expired (AC-5).                                                                                         |
| Outage / timeout              | The page renders with a neutral profile (`fullName: null`); a route handler gives `500 unexpected` → the caller's existing `errors.unexpected` toast (AC-3). |
| No session cookie             | Page: the proxy sends the user to Login, as today (AC-4). Route handler: `401 session_missing` → the hook opens Login (AC-5).                                |

### Design

No mockup applies. The Session Expired copy per reason (design README "Session Expired copy",
UI-03) belongs to US-01-04-web; this story only supplies `reason`. No tokens or classes.

### Strings

No new keys. `errors.unexpected` (existing) covers AC-3. `session_invalid`, `session_expired` and
`session_missing` are never shown as toasts; they navigate.

### BFF and data

| Call (generated client types)                                              | When                                     | Outcome → BFF behavior                                                                                                     |
| -------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/v1/auth/refresh` (`RefreshSessionData`, `SignInResponse` shape) | `needsRenewal` true, inside the row lock | `200` → store `accessToken`, `refreshToken`, `accessTokenExpiresAt` (`sessionExpiresAt` ignored: the cap is unchanged, C5) |
|                                                                            |                                          | `401 session_invalid` / `session_expired` → session ended (AC-2), no save                                                  |
|                                                                            |                                          | `400`, `5xx`, other body, network, timeout → `unexpected`, no save, nothing ended (AC-3)                                   |
| `GET /api/v1/account` (`GetAccountData`)                                   | `requireAccount`, clear route            | `200` → `{ fullName }`; both `401` codes → session ended; else `unexpected`                                                |
| `POST /api/v1/auth/sign-in`                                                | sign-in route                            | unchanged codes; also stores `accessTokenExpiresAt`; cookie `Max-Age` per AC-7                                             |

Session effects:

- Renewal writes only the `bff.session` row (credentials and their expiry), never a cookie, so it
  can run while a Server Component renders. This **changes binding web-patterns §11** ("Session or
  account state changes only in `app/api` route handlers"), per story AC-1 ("when a page loads") and
  C1. It is named for approval at HUMAN_SPEC_APPROVAL (Open points). Cookies and row deletion still
  happen only in route handlers.
- Lock: the unlocked lookup decides first, so a fresh session takes no lock. The lock is held for
  at most one NestJS call (≤ 5 s, C2/C3). `timeout: 15_000` covers waiting on the lock (≤ ~5 s),
  one own refresh (≤ 5 s) and the queries. `maxWait: 5_000` covers getting a pool connection.
- The lock statement names `"bff"."session"` explicitly, so it does not depend on the pool's
  `search_path` (spec-review F6).
- Logging: no new log line. Tokens, the session id or its hash are never logged (AGENTS.md §7,
  ADR-007, NFR-004).

### Accessibility

No UI. Navigation is a full-page replace, so focus starts at the top of the Session Expired page
(US-01-04-web owns its heading and focus).

### Tests (levels per ADR-001, web-patterns §12)

| Level       | File (suggested)                                                                   | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | `lib/auth/renewal.spec.ts`                                                         | `null`; 30 000 ms → false; 29 999 ms → true; past expiry → true (AC-1)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| unit        | `lib/auth/session.spec.ts` (extend, fake cookies)                                  | `createSession` sets `Max-Age` = deadline seconds + 604 800 and keeps the `< 1 s` guard. The lookup returns `absent` with no cookie, `ended` for an empty value, a malformed value, no row or an expired row, and `active` otherwise (AC-4, AC-7)                                                                                                                                                                                                                                                                                                                                                                                                           |
| unit        | `lib/api/refresh-session.spec.ts` (mock `fetch`)                                   | Request: body, path, `no-store`, no `X-Client-Ip`, `signal` passed. Responses: `200` mapping; both `401` codes; `400`, `500`, a bad body, a bad date, a network error and an abort → `unexpected` (AC-1–AC-3, AC-7)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| unit        | `lib/api/live-access-token.spec.ts` (mock `lib/auth/session`)                      | `absent` → `session_missing`; `ended` → `session_expired`; neither calls renewal. Fresh → no renewal. Stale or null → `renewSessionCredentials(refreshSession)` called exactly once. Renewal `null` → `session_expired`. Failures are passed through (AC-1–AC-3, AC-5, AC-6)                                                                                                                                                                                                                                                                                                                                                                                |
| unit        | `lib/api/get-account.spec.ts` (extend, mock `getLiveAccessToken` and `fetch`)      | **F4:**<br>• after a renewal (`getLiveAccessToken` returns the new token), the one `fetch` sends `Authorization: Bearer <new token>` (AC-1);<br>• a `401 session_invalid` / `session_expired` answer after a renewal → that failure, with exactly one `fetch` and one `getLiveAccessToken` call, so no second refresh and no retry (AC-2).<br>Also: a `getLiveAccessToken` failure → returned with no `fetch`; the timeout signal; `session_expired` expected. The old "no credentials → `session_invalid`" case now expects `session_missing` / `session_expired` per the lookup state, a contract change by AC-5 and C6, not a hidden defect (AC-3, AC-5) |
| unit        | `lib/api/sign-in.spec.ts` (extend)                                                 | timeout signal (AC-3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| unit        | `lib/api/session-failure-response.spec.ts` (fake cookies)                          | both codes and `session_missing` → `endSession` + `401 { code }`; other failure → no `endSession` (AC-2, AC-5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| unit        | `features/auth/utils/session-expired-path.spec.ts`, `internal-return-path.spec.ts` | Reason mapping, encoding, and `returnTo` left out when null. Rejects `//x`, `/\x`, `https://x`, `javascript:`, a path without a locale, and control characters. Keeps the query (AC-4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| unit        | `features/auth/utils/require-account.spec.ts` (extend)                             | Both codes and `session_missing` redirect to the clear route, with `returnTo` from the header. Any other failure → `null` (AC-3, AC-4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| unit        | `features/auth/utils/redirect-by-session.spec.ts`                                  | pass-through sets `x-return-to`, overwriting a sent value; redirects unchanged (AC-4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| hook        | `features/auth/hooks/use-session-ended-redirect.spec.tsx` (`renderHook`)           | Both codes → `location.replace` with the reason and `returnTo`. `session_missing` → `/<locale>/login`. Other codes or bodies → `false`, with no navigation (AC-5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| integration | `lib/auth/session.int-spec.ts` (extend, `archipelago_bff_test`)                    | • `createSession` stores the access-token expiry.<br>• Renewal saves the pair and the expiry, and leaves `expires_at` unchanged.<br>• A failed renewal saves nothing.<br>• **Two concurrent `renewSessionCredentials` → `renew` is called once, and both get the new access token** (AC-6). This proves the raw `FOR UPDATE` serializes.<br>• A row deleted, or moved past `expires_at`, before the locked re-read → `null` and no `renew` call (AC-6, F5).<br>(AC-6, AC-7)                                                                                                                                                                                 |
| integration | `lib/db/session-repository.int-spec.ts` (new)                                      | Covers `lockSessionRow` (F6). Inside a `$transaction` that first runs `SET LOCAL search_path TO public`, `lockSessionRow` still locks the `bff.session` row. A second transaction's `lockSessionRow` on the same hash completes only after the first commits, which the test shows by recording the order of events (AC-6)                                                                                                                                                                                                                                                                                                                                  |
| integration | `app/api/session/clear/route.int-spec.ts` (extend)                                 | Asserts `Location` plus the row and cookie state for each case:<br>• no cookie → login;<br>• malformed cookie → `reason=expired`;<br>• cookie but no row → `reason=expired`;<br>• row past `expires_at` → `reason=expired`, with the row deleted and the cookie cleared;<br>• `session_expired` from NestJS → `reason=expired`;<br>• `session_invalid` → `reason=replaced`;<br>• an invalid `returnTo` is dropped;<br>• a valid `returnTo` is kept;<br>• 500 or timeout → dashboard, with the row kept.<br>The old "no row → login" case changes by C6 (AC-2–AC-4)                                                                                          |
| integration | `app/api/auth/sign-in/route.int-spec.ts` (extend)                                  | The stored `access_token_expires_at`. The cookie's `Max-Age` = cap seconds + 604 800. A bad date → `500 unexpected` with no row (AC-7)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| integration | migration                                                                          | the migrated test database's `bff` schema has the nullable column (the global setup migrates it)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

AC-4 is asserted on the clear route's `Location` header, not on where the browser ends up (see
Open points).

## Open points

- **Pattern change for HUMAN_SPEC_APPROVAL (spec-review F2).** Renewal writes `bff.session`
  during a Server Component render. This changes binding web-patterns §11 ("Session or account
  state changes only in `app/api` route handlers") to "only route handlers change cookies or delete
  sessions; credential renewal (row update only) may run during render". Approving the spec
  approves this change.
- **Interim landing.** `/session-expired` is not in `PUBLIC_PATHS` yet, and the cookie is already
  cleared. So until US-01-04-web adds the page and its `PUBLIC_PATHS` entry, `redirectBySession`
  sends the user on to `/<locale>/login`, and `url.search = ''` drops `reason`/`returnTo`.
- **Existing sessions.** A session created before this story keeps its old cookie `Max-Age` (equal
  to the cap). So its absolute expiry still reaches the BFF as "no cookie" and lands on Login. This
  ends within 30 days of deploy, and nothing re-issues those cookies.
- **Local reason under a race.** A waiter that finds the row deleted under the lock reports
  `expired` (AC-6). It does so even when the deletion came from another request seeing
  `session_invalid` (true cause `replaced`). The other request already showed the right reason,
  so only that second tab shows `expired` instead.
- **Accepted risk: lost rotation.** NestJS may rotate and then the BFF may not save: the response
  is lost, the 5 s timeout fires, or the transaction fails. The BFF then keeps the used token, and
  the next renewal gets `session_invalid` → Session Expired `replaced`. This is the same accepted
  risk as US-01-04-api Open points "Lost credentials after commit" (C3, no grace window).
- **`session_missing` outcome.** Kept, and limited to "the request has no session cookie". Any
  cookie without a valid row is `session_expired` (C6).
- **Promote at HUMAN_ACCEPTANCE (D-01-25, clarification checklist):**
  - **web-patterns §11:**
    - The session-store list becomes `createSession`, `getSession`, `getSessionCredentials` (now
      returns `SessionLookup`: `absent` / `ended` / `active`), `renewSessionCredentials`,
      `endSession` and `requireSession(locale)`. `replaceSessionCredentials` is removed.
    - Add the renewal-during-render rule (above).
    - Add the row lock (`withLockedSession` / `lockSessionRow`, schema-qualified raw SQL).
    - Add the cookie `Max-Age` = cap + 7 days.
    - The clear route's flow becomes: `session_missing` → Login; ended → Session Expired with the
      reason; anything else → dashboard.
    - `requireAccount` redirects on all three codes, with `x-return-to`.
  - **web-patterns §7:**
    - Drop "No timeout is set until one is decided" and add the 5 s `API_TIMEOUT_MS`.
    - "A `null` result returns `session_invalid`" becomes: `getLiveAccessToken` is the one
      credential source. `absent` → `session_missing` (BFF-only, → Login); `ended` →
      `session_expired`.
    - "Redirect to login" on a session-ended code becomes "redirect to Session Expired with the
      reason and `returnTo`".
    - Add `sessionFailureResponse` and `useSessionEndedRedirect`.
    - Add the client import rule: no `'use client'` file imports `@/features/auth`.
  - **web-patterns §2:**
    - The proxy sets `x-return-to`.
    - A present cookie may be an ended session; the BFF, not the proxy, tells them apart.

## Spec checklist trace (clarification)

| Checklist item                                                                                                                                                    | Where                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bff` column `access_token_expires_at`, written at sign-in and refresh, null = expired, §7 review                                                                 | Components (schema, migration, `createSession`, `withLockedSession`); AC-1, AC-7                                                                                           |
| `lib/api` refresh call via generated types; 5 s timeout everywhere; codes vs 5xx/network/timeout                                                                  | `refresh-session.ts`, `config.ts`, `sign-in.ts`/`get-account.ts`; AC-2, AC-3                                                                                               |
| `lib/auth` one entry point, `FOR UPDATE`, re-read, renew < 30 s, `expires_at` unchanged                                                                           | `renewSessionCredentials` + `withLockedSession` + `lockSessionRow`, entry point `getLiveAccessToken` (in `lib/api` to keep `lib/api → lib/auth` one-way); AC-1, AC-6, AC-7 |
| Cookie lifetime per C6: `Max-Age` = cap + 7 d; cookie without valid row = ended `expired`, distinct from no cookie; malformed = missing row; proxy presence-based | `COOKIE_GRACE_SECONDS`, `createSession`, `SessionLookup`, clear route flow; AC-4, AC-5, AC-7                                                                               |
| Session-ended handling: row + cookie, page redirect (reason, `returnTo` internal), route handler `401 { code }`, client redirect, `requireAccount` + clear route  | Route; `session-failure-response.ts`; `use-session-ended-redirect.ts`; AC-2, AC-4, AC-5                                                                                    |
| No new UI or strings                                                                                                                                              | Strings, UI states                                                                                                                                                         |
| Tests: threshold ±1 ms, reason mapping, `returnTo`, route handlers, int row lock + migration                                                                      | Tests                                                                                                                                                                      |
| Promote web-patterns §7/§11                                                                                                                                       | Open points                                                                                                                                                                |
