# 2. `proxy.ts` — optimistic redirects only

`src/proxy.ts` (Next 16 replacement for `middleware.ts`) centralizes redirects:

- no locale prefix → redirect to the same path under `/<cookie locale or en>` (D-01-10); this
  runs first, and the redirects below work on the locale-stripped path and keep the prefix;
- no session cookie on a page outside the public allowlist (`PUBLIC_PATHS` in `features/auth/constants.ts`: `/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`, `/verify-email`, `/forgot-password`, `/reset-password`; non-auth public pages live in the `(public)` route group, which renders them in `AuthLayout` and leaves them out of `AUTH_PATHS` (US-01-03-web, D-01-28)) → redirect to `/<locale>/login`;
  everything else is protected, so a new public page adds itself to the list;
- session cookie on `/login` or `/register` (`AUTH_PATHS`) → redirect to `/<locale>/dashboard`.
- `/session-expired` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session cookie, and a request with one is sent to Dashboard with the query dropped. Every route into Session Expired must end the session (delete the cookie) first, or the user bounces to Dashboard. (US-01-04-web, C4, D-01-26)
- `/forgot-password` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session cookie, and a request with one is sent to Dashboard. (US-01-09-web, D-01-13)
- `/reset-password` is in `PUBLIC_PATHS` only (not `AUTH_PATHS`): it renders with or without a session cookie and carries `Referrer-Policy: no-referrer` from `next.config.ts` `headers()`, like `/verify-email`. (US-01-10-web, D-01-13)

The session redirects live in `redirectBySession(request, locale)`
(`features/auth/utils/redirect-by-session.ts`, exported from `@/features/auth/server`); `proxy.ts`
only runs the locale redirect and then calls it. Proxy logic goes into feature utils, not into
`proxy.ts`.

Rules:

- Proxy checks only that the opaque session cookie **exists**. No database, no NestJS call, no
  token handling — it runs on every matched request.
- On a page it passes through, the proxy forwards the request header `x-return-to` (`RETURN_TO_HEADER` in `features/auth/constants.ts`) = `pathname + search` via `NextResponse.next({ request: { headers } })`, always overwriting a browser-sent value and never echoing it to the client. A present cookie may belong to an ended session; the BFF, not the proxy, tells them apart. (US-01-15-web)
- Proxy is not a security boundary. The server-only session lookup in `lib/auth` runs wherever
  protected data is loaded, and NestJS authorizes every resource.
- Do not put auth checks in `layout.tsx`: layouts do not re-render on navigation and do not stop
  child segments from rendering.
- Limit the `matcher` to page routes; exclude `api`, `_next/*` and static files.
- Per-page security response headers live in `next.config.ts` `headers()` (e.g. `Referrer-Policy: no-referrer` for `/:locale/verify-email`), tested in `apps/web/next.config.spec.ts` (included in the unit Vitest config). (US-01-06-web)

Docs: `01-getting-started/16-proxy.md`, `02-guides/authentication.md` ("Optimistic checks with
Proxy", "Layouts and auth checks").
