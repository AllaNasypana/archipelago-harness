---
artifact_type: specification
story: US-00-02-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-13T09:00:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-02-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-02-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 7 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: e417318873ab }
---

# US-00-02-web — BFF session store and cookie

## Summary

`apps/web` gets its server-only session store: a `bff`-schema table (first `bff` migration) that
holds the NestJS credentials under a SHA-256 hash of a random session identifier, and the opaque
`HttpOnly` cookie that carries only that identifier. It also gets the same-origin guard for
state-changing `app/api` route handlers, a route handler that clears a stale cookie, and the
optimistic session redirects in `proxy.ts`. No NestJS call and no UI: later stories
(US-01-01/03/05/11/15-web) call this API from guarded route handlers (C7).

## Acceptance criteria

The five ACs are the story's; lettered items are the separately testable cases of each.

- **AC-1 — Create and rotate** _(story AC-1; SES-05, SES-02, SES-AC-04, §7.1, NFR-001, C3, C4, C5, C7)_
  - **AC-1a** Given credentials NestJS returned (user ID, access credential, refresh credential,
    absolute deadline), when a route handler calls `createSession`, then a new identifier of 256
    bits from a CSPRNG is generated (never the incoming cookie value), one `bff.session` row
    stores the credentials under the lowercase hex SHA-256 of the identifier, the raw identifier
    is stored nowhere, and the response sets the cookie `__Host-session` = identifier with
    `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, and
    `Max-Age = floor((deadline − now) / 1 s)`, where the deadline is the earlier of the given one
    and now + 30 days and is the value stored in the row. If the request carried a session
    cookie, its row (if any) is deleted and the cookie is overwritten.
  - **AC-1b** Given a capped deadline less than 1 s after now, when `createSession` is called,
    then it throws and writes no row and no cookie.
  - **AC-1c** Given an existing valid session, when its credentials are replaced (rotation,
    SES-AC-03), then only the access and refresh credentials of that row change: the deadline,
    user ID and cookie stay unchanged (no `Set-Cookie`); with no valid session the replacement
    reports "signed out" and writes nothing.
- **AC-2 — No credential reaches the browser** _(story AC-2; SES-AC-04, NFR-001, AGENTS.md §3.3)_
  Given any BFF response, rendered page, client props or client cache, then no access or refresh
  credential appears in it: the only `Set-Cookie` the store writes carries the identifier (never a
  credential), the session view returned to UI code has no credential fields, every `lib/auth` /
  `lib/db` module is `server-only`, and the route handler of this story returns no credential.
  This story adds no page, prop or client cache: those surfaces are protected structurally
  (`SessionView` has no credential field; credentials are reachable only through `server-only`
  modules). The first story that renders session data checks its RSC payload.
- **AC-3 — Fail closed, end, clear** _(story AC-3; SES-04)_
  - **AC-3a** Given a request whose session cookie is missing, malformed, unknown (no row for its
    hash), or whose row's deadline is ≤ now, then the lookup returns "signed out" and nothing from
    that row; a malformed cookie causes no database query.
  - **AC-3b** Given a route handler calls `endSession()`, then the row for the cookie's hash (if
    any) is deleted and the cookie is cleared (`Max-Age=0`, same name, `Path=/`, `Secure`,
    `HttpOnly`, `SameSite=Lax`); calling it with no cookie or a stale one does the same and does
    not fail.
  - **AC-3c** Given the database fails during a lookup, then the error propagates (no "signed in"
    result) and the cookie is not cleared.
  - **AC-3d** Given a browser with a stale cookie (AC-3a cases), when it reaches
    `GET /api/session/clear?locale=<locale>`, then the row for that cookie's hash (if any) is
    deleted, the cookie is cleared and the response redirects (307) to `/<locale>/login`, so the
    AC-5 redirects do not loop; given a valid session there, nothing is deleted and it redirects
    (307) to `/<locale>/dashboard`. An unknown or missing `locale` falls back to `en`.
    `requireSession(locale)` sends a page request with no valid session there (Server Components
    cannot delete cookies).
- **AC-4 — Same-origin guard** _(story AC-4; §7.1, C6, C7)_ Given a POST, PUT, PATCH or DELETE
  request to an `app/api` route handler wrapped with `withSameOrigin`, when its `Origin` header is
  missing, `null`, or not exactly the configured app origin, then it gets `403` with body
  `{ "code": "origin_not_allowed" }` and the handler does not run (no effect); when `Origin`
  equals the app origin, the handler runs. This story has no state-changing handler, so the guard
  is verified with a stub handler.
- **AC-5 — Optimistic redirects** _(story AC-5; web-patterns §2, §10, D-01-13, Q7)_ Given a page
  request after the locale redirect, when its locale-stripped path is not public and there is no
  `__Host-session` cookie, then `proxy.ts` redirects (307) to `/<locale>/login`; when the path is
  `/login` or `/register` and the cookie exists, it redirects (307) to `/<locale>/dashboard`;
  otherwise it passes through. The locale prefix is kept; the locale redirect still runs first.

## Out of scope

- Any NestJS call: sign-in, registration, Google, renewal, logout flows (US-01-01/03/11/15/05-web).
- Enforcing SES-02 idle/absolute policy beyond the stored deadline, revocation detection,
  session generation (epic §6.3), Session Expired page (US-01-04-web), `returnTo` (SES-AC-10).
- The pages `/login`, `/register`, `/dashboard` (US-01-01-web, US-01-03-web, US-00-04-web); AC-5
  and AC-3d are tested on the redirect URL only (A2).
- Cleanup of expired rows; encryption of credentials at rest (C5).
- Server Actions (C7): session or account state never changes in a Server Action, so the store's
  writing functions are not called from one and AC-4 does not apply to them. Server Actions are
  for harmless UI preferences only; `features/i18n/actions/set-locale-cookie.ts` (US-00-01-web)
  is unchanged.
- Logging: this story logs nothing (ADR-007 leaves the web log format to the first story that logs).

## Design — web

### Route

| Item                             | Design                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/proxy.ts`                   | After the existing locale redirect (unchanged; it returns early when the path has no locale), strip `/<locale>` (→ `/` for the bare locale). `isPublicPath(path)` = exact match in `PUBLIC_PATHS = ['/', '/login', '/register']`; everything else is protected (fail closed: a new public page adds itself). Not public + no cookie → 307 `/<locale>/login`. `AUTH_PATHS = ['/login', '/register']` + cookie → 307 `/<locale>/dashboard`. Only `request.cookies.has('__Host-session')`; no DB, no NestJS. Query strings are not carried (no `returnTo`). Matcher unchanged. Docs: `01-app/01-getting-started/16-proxy.md`, `01-app/03-api-reference/03-file-conventions/proxy.md` ("Using Cookies"), `01-app/02-guides/authentication.md` ("Optimistic checks with Proxy"). |
| `/<locale>` (home)               | Stays public (it exists today and is not an app page yet); US-00-04-web decides otherwise if needed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `app/api/session/clear/route.ts` | `GET` Route Handler (AC-3d), not localized (web-patterns §10). Uses `getSession()`; valid → redirect `/<locale>/dashboard`; otherwise `endSession()` then redirect `/<locale>/login`. Why an unguarded GET is consistent with C7: it never ends a valid session — it only deletes a row and cookie that already mean "signed out" (AC-3a), so a forged cross-site GET can at most clear a cookie that is already dead; no session or account state that matters changes. `locale` is checked against the supported locales (no open redirect). Docs: `03-api-reference/03-file-conventions/route.md` (cookies in Route Handlers), `04-functions/redirect.md` (`redirect` outside `try`, 307).                                                                               |
| `src/instrumentation.ts`         | `register()` parses the config (below) once at server start when `process.env.NEXT_RUNTIME === 'nodejs'` (`02-guides/instrumentation.md`, `03-api-reference/03-file-conventions/instrumentation.md`), so a bad value stops the server before it serves a request. Whether `register` also runs in `next build` (CI has no `apps/web/.env`) is a PLANNING check (Open points).                                                                                                                                                                                                                                                                                                                                                                                               |

No pages, layouts or Server Components are added.

### Components (file roles, web-patterns §8)

The store is `lib/` plumbing (AGENTS.md `lib/auth`, `lib/db`): every file under `lib/auth` and
`lib/db` starts with `import 'server-only'`. What `proxy.ts` needs (cookie name, path lists) lives
in `features/auth` and is imported through its `index.ts`, as `proxy.ts` already imports
`features/i18n`; `lib/auth` imports the cookie name from there too (one home). Why not a constants
file under `lib/auth`: `apps/web/AGENTS.md` makes all of `lib/auth` server-only, and `proxy.ts`
cannot import a `server-only` module, so the shared name needs a non-server-only home; the only
dependency direction it adds is `lib/auth` → `features/auth` constants (no runtime logic).

```text
apps/web/
├── prisma/schema.prisma                # bff only; first model
├── prisma/migrations/<ts>_bff_session/ # first bff migration
├── prisma.config.ts                    # Prisma CLI config (like apps/api)
├── .env.example                        # DATABASE_URL (bff_user, schema bff), APP_ORIGIN — placeholders
└── src/
    ├── instrumentation.ts              # register(): fail-fast config parse
    ├── proxy.ts                        # + session redirects (AC-5)
    ├── app/api/session/clear/route.ts  # GET (AC-3d)
    ├── features/auth/
    │   ├── index.ts                    # SESSION_COOKIE, isPublicPath, isAuthPath
    │   ├── constants.ts                # SESSION_COOKIE = '__Host-session', PUBLIC_PATHS, AUTH_PATHS
    │   └── utils/session-paths.ts      # isPublicPath, isAuthPath — pure
    └── lib/
        ├── db/
        │   ├── database-config.ts      # parseDatabaseConfig(env)
        │   ├── prisma.ts               # singleton client for schema bff
        │   └── session-repository.ts   # insert / findByHash / updateCredentials / deleteByHash
        └── auth/
            ├── constants.ts            # MAX_SESSION_SECONDS = 2_592_000 (30 days)
            ├── session-id.ts           # newSessionId(), hashSessionId(id), isWellFormedSessionId(v) — node:crypto
            ├── session-cookie.ts       # sessionCookieOptions(maxAge), cookie set / clear
            ├── session.ts              # public store API (below)
            ├── app-origin.ts           # parseAppOrigin(env)
            ├── same-origin.ts          # withSameOrigin(handler) (AC-4)
            └── types.ts                # SessionView, NewSession, SessionCredentials
```

`lib/auth` public API (used by later stories). Writing functions are called only from `app/api`
route handlers — mutating ones wrapped in `withSameOrigin` — never from a Server Action (C7).

| Function                                                                       | Context                                                | Behavior                                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createSession(input: NewSession, now = new Date()): Promise<void>`            | `app/api` route handler (guarded)                      | AC-1a/1b. `NewSession = { userId, accessToken, refreshToken, expiresAt: Date }`. Throws, writing nothing, if the capped deadline is less than 1 s after `now`. |
| `getSession(now = new Date()): Promise<SessionView \| null>`                   | any server context (read-only)                         | AC-3a lookup. `SessionView = { userId, expiresAt }` — no credential fields (AC-2). Malformed cookie → `null` without a DB query. DB error rejects (AC-3c).     |
| `getSessionCredentials(now = new Date()): Promise<SessionCredentials \| null>` | server only, for `lib/api`                             | Same lookup; `SessionCredentials = { accessToken, refreshToken }`. Never passed to props, Context or responses (AC-2).                                         |
| `replaceSessionCredentials(credentials, now = new Date()): Promise<boolean>`   | `app/api` route handler (guarded)                      | AC-1c. Updates only the two credential columns of the current valid row; `false` = signed out, nothing written.                                                |
| `endSession(): Promise<void>`                                                  | `app/api` route handler (guarded, or the clear route)  | AC-3b. Deletes the row for the cookie's hash (if any), clears the cookie. Idempotent.                                                                          |
| `requireSession(locale): Promise<SessionView>`                                 | Server Components of protected pages (US-00-04-web on) | `getSession()`; `null` → `redirect('/api/session/clear?locale=<locale>')` (never resolves `null`; `04-functions/cookies.md` "Good to know").                   |
| `withSameOrigin(handler)`                                                      | POST/PUT/PATCH/DELETE `app/api` route handlers         | AC-4.                                                                                                                                                          |

`now` is a default parameter so tests control time: the web equivalent of ADR-006's "Now" /
api `Clock` port (promote at acceptance). Cookie writes use `cookies()` from `next/headers`, which
Next.js allows in Route Handlers and Server Functions (`03-api-reference/04-functions/cookies.md`);
this store uses them in route handlers only (C7). A reader of `getSession` in a page must sit
inside `<Suspense>` (`cacheComponents: true`; `02-guides/authentication-with-cache-components.md`
Step 2) — the consuming story's concern.

### Persistence (`bff` schema, owned by `apps/web`, C1, AGENTS.md §3.4)

`prisma/schema.prisma`, datasource as `bff_user` with `?schema=bff`; no `app` model ever.

| Column          | Prisma                                                                     | Notes                                                                            |
| --------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `id_hash`       | `idHash String @id @map("id_hash") @db.Char(64)`                           | lowercase hex SHA-256 of the identifier (C5); the raw identifier is never stored |
| `user_id`       | `userId String @map("user_id") @db.Uuid`                                   | NestJS user ID (ADR-005 wire format)                                             |
| `access_token`  | `accessToken String @map("access_token")`                                  | unencrypted, readable only by `bff_user` (C5)                                    |
| `refresh_token` | `refreshToken String @map("refresh_token")`                                | same                                                                             |
| `expires_at`    | `expiresAt DateTime @map("expires_at") @db.Timestamptz(3)`                 | absolute deadline (ADR-006 instant); never changed after insert (AC-1c)          |
| `created_at`    | `createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)` | audit (ADR-006 allows DB `now()` for audit)                                      |

Model `Session` `@@map("session")`. No other index. Migration: one additive `CREATE TABLE`; run as
`bff_user` (owner of `bff`). Identifier: 32 bytes `crypto.randomBytes` → base64url without padding
(43 chars, `^[A-Za-z0-9_-]{43}$`); hash with `node:crypto` `createHash('sha256')`. It is a secret,
not an ADR-005 ID (C3).

### Same-origin guard (AC-4, C6, C7)

- Scope: POST/PUT/PATCH/DELETE route handlers under `app/api` (C7). Server Actions are not
  guarded: Next.js lets a Server Action with no `Origin` through with a warning
  (`03-api-reference/05-config/01-next-config-js/serverActions.md`, `allowedOrigins`), which is
  why C7 keeps session and account state out of Server Actions.
- Input: the `Origin` header only. `Sec-Fetch-Site` is not used: a missing `Origin` is rejected
  anyway, so it would add nothing.
- Allowed origin: `APP_ORIGIN` from config, compared by exact string equality with the header.
- Rejection: `Response.json({ code: 'origin_not_allowed' }, { status: 403 })` (BffError,
  web-patterns §7); the wrapped handler is not called. GET/HEAD/OPTIONS are not wrapped.
- Promotion at acceptance (C6, C7), to web-patterns: every POST/PUT/PATCH/DELETE `app/api` route
  handler is wrapped with `withSameOrigin`; session or account state changes only there, never in
  a Server Action.

### Configuration (fail fast, AGENTS.md §7)

| Variable       | Rule                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | present; a valid URL; user `bff_user`; `schema=bff` (mirrors `apps/api` `parseDatabaseConfig`). Read from `apps/web/.env`. |
| `APP_ORIGIN`   | present; parses as an `http:`/`https:` URL whose `.origin` equals the value (no path, query or trailing slash).            |

Errors name the variable and the failed rule, never the value (no URL or password echoed).
`.env.example` uses placeholders only.

### Form

None — no form in this story.

### UI states

None — no UI. The only visible behavior is redirects (AC-3d, AC-5).

### Design

None — no screen; no mockup, token or class used.

### Strings

None — no new UI string. `origin_not_allowed` becomes an `errors.<code>` key only when a UI first
shows it (web-patterns §7; unknown codes → `errors.unexpected`).

### BFF and data

- No NestJS call and no `lib/api` adapter (C2). `getSessionCredentials` is the future hand-off to
  `lib/api`.
- Session effects: `createSession` (new cookie, old row deleted), `replaceSessionCredentials` (row
  only), `endSession` (row deleted, cookie cleared) — all from route handlers (C7).
- Errors: DB failures throw (500 via Next.js), never signed-in, never cookie-clearing (AC-3c); no
  logging (Out of scope).

### Accessibility

None — no UI. Redirects keep the locale so the target page renders in the user's language.

### Test levels (AGENTS.md §6, ADR-001, clarification A1)

| AC    | Level                                                                                                                                                                                  |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1a | unit: id length/alphabet/uniqueness, hash vector, cookie options, Max-Age rounding, 30-day cap; integration (real `bff` schema): row stored under hash, old row deleted                |
| AC-1b | unit: deadline < 1 s ahead (and in the past) throws; no repository call, no cookie set                                                                                                 |
| AC-1c | integration: credentials change, `expires_at`/`user_id` unchanged, no `Set-Cookie`; signed out → `false`, nothing written                                                              |
| AC-2  | unit: `Set-Cookie` value equals the identifier and ≠ any credential; `SessionView` keys; each `lib/auth`/`lib/db` module imports `server-only`; clear route response has no credential |
| AC-3a | unit: malformed → `null` without DB; integration: unknown, deleted, expired (`now` = deadline) → `null`                                                                                |
| AC-3b | integration: end deletes row and clears cookie (attributes); no cookie / stale cookie → no error, cookie cleared                                                                       |
| AC-3c | unit: repository rejects → lookup rejects, no cookie write                                                                                                                             |
| AC-3d | route handler test: stale → row deleted, cookie cleared, 307 to login; valid → 307 to dashboard, nothing deleted; bad `locale` → `/en`; unit: `requireSession` redirect / view         |
| AC-4  | unit (node env): missing / `null` / foreign / different port or scheme → 403 + body, stub handler not called; exact origin → handler runs; config parse cases                          |
| AC-5  | unit with `next/experimental/testing/server` (as `src/proxy.spec.ts`): protected/no cookie, `/login` + `/register` with cookie, public pass-through, `/uk` kept, locale-first order    |

## Spec-review v1 findings addressed

| Finding                       | Change in v2                                                                                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1 (blocking, Server Actions) | Resolved by clarification C7 (story v3 AC-4): AC-4 covers `app/api` route handlers; "Route Handler or Server Function" removed from AC-1/AC-3 and the API table; Out of scope states the C7 rule; `setLocaleCookie` unchanged; the clear-route GET justified against C7. |
| F2 (7 ACs)                    | ACs regrouped under the 5 story ACs; old AC-7 → AC-1c, old AC-6 → AC-3d; error cases split out (AC-1b, AC-3c).                                                                                                                                                           |
| F3 (RSC / client cache)       | AC-2 states the structural protection and that the first story rendering session data checks its RSC payload.                                                                                                                                                            |
| F4 (sync signatures)          | All API signatures return `Promise<…>`; `requireSession` → `Promise<SessionView>`.                                                                                                                                                                                       |
| F5 (untestable rule in AC-4)  | "Every mutating handler is wrapped" moved to the promotion note under Same-origin guard; AC-4 keeps the testable stub-handler behavior.                                                                                                                                  |
| F6 (`lib` → `features`)       | Kept; reason stated under Components.                                                                                                                                                                                                                                    |
| F7 (`now` vs `Clock`)         | One line added: default `now` is the web equivalent of the `Clock` port, promoted at acceptance.                                                                                                                                                                         |

## Open points

- **Integration test database (A1):** the api's `archipelago_test` is created by `app_user` and
  `bff_user` has no CONNECT on it nor a `bff` schema there. PLANNING picks the web test database
  (e.g. one created by `bff_user`, which has `CREATEDB`) and its setup; promote at acceptance.
- **Packages (C1):** Prisma client/CLI and adapter for `apps/web`, versions pinned like `apps/api`;
  how `server-only` is resolved under Vitest (it throws outside the `react-server` condition).
- **`Secure` / `__Host-` on `http://localhost` (A3):** Chromium and Firefox accept them; Safari
  may not. If a supported dev browser rejects them, PLANNING raises it — the attributes do not change.
- **Promotions at acceptance:** the guard rule and C7 rule (Same-origin guard), the `now`
  parameter convention, and the web integration-test setup (A1).
- **Deadline source:** `expiresAt` comes from the NestJS sign-in/registration response
  (US-01-01-api / US-01-03-api); the 30-day cap still guarantees C4 if that value lies more than 30 days ahead.
- **Config check during build:** confirm whether `instrumentation.ts` `register()` runs in
  `next build` / prerender workers; if it does, PLANNING keeps `pnpm build` passing without
  `apps/web/.env` (e.g. parse lazily on first use) without weakening the server-start check.
- **Migration deploy:** how the `bff` migration runs in production (as `bff_user`) is deployment
  work, not this story (AGENTS.md §7).
