---
artifact_type: specification
story: US-00-35-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T09:15:54Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-16T09:15:28Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-00-35-web — Redirect sign-in and session-clear to the application origin

## Summary

Three BFF GET handlers — the Google callback, the failure branch of the Google start and the
session clear — build their absolute redirect on the configured application origin
(`APP_ORIGIN`) instead of on `request.url`, which `next start` behind a reverse proxy reports as
its own host and port (D-06-21). Paths, queries, statuses and headers stay exactly as today. No
UI, no strings, no api contract change.

## Acceptance criteria

- **AC-1** Given `APP_ORIGIN` set to one origin and a Google callback request on a different
  origin, when the callback ends in Welcome (new account), Dashboard (known account), the safe
  return path of Session Expired, any failure (no flow, an `error` param, a missing or invalid
  `code` or `state`, an api failure, a session not established) or the api's `429`, then `location` is the same path and query as today on
  `APP_ORIGIN`, the status is `302`, and `Cache-Control: no-store` and
  `Referrer-Policy: no-referrer` are set. _(D-06-21; ADR-002 §2 callback; FR-047; GOOG-06,
  GOOG-07, GOOG-AC-04, GOOG-AC-08)_
- **AC-2** Given `APP_ORIGIN` set to one origin and a Google start request on a different origin,
  when the flow cannot begin (`beginGoogleFlow` returns `null`), then `location` is today's
  failure path (`/<locale>/<start page>?…&google-error=failed`) on `APP_ORIGIN`, `302`, same two
  headers; when it begins, `location` is still exactly the Google URL `beginGoogleFlow` returned.
  _(D-06-21; ADR-002 §2 start; GOOG-07, GOOG-AC-08)_
- **AC-3** Given `APP_ORIGIN` set to one origin and a session-clear request on a different
  origin, when it ends in Dashboard (session accepted, or outage), Login (no cookie) or Session
  Expired with its `reason` and accepted `returnTo`, then `location` is the same path and query
  as today on `APP_ORIGIN`, status `307`, no header added. _(D-06-21; ADR-010 BFF; FR-003;
  SES-AC-09)_
- **AC-4** Given a request whose origin equals `APP_ORIGIN`, then every outcome of the three
  handlers redirects with the same path, query, status and headers as today: the existing specs
  of the three handlers pass with every expected path, query, status and header unchanged; only
  the setup of the session-clear int spec and the Google start unit spec changes, to make the
  request origin and `APP_ORIGIN` equal (C1). _(D-06-21)_
- **AC-5** The redirect base is read from `APP_ORIGIN` on every call through `parseAppOrigin`,
  with no fallback to the request URL: with `APP_ORIGIN` missing, the helper throws an error that
  names `APP_ORIGIN` and no redirect is built from the request. _(C3; D-06-21)_

## Out of scope

| Item                                                                                                                 | Why                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Redirects of `src/proxy.ts` and `redirect-by-session.ts`                                                             | D-06-21; story Notes (reported unaffected)                                                                          |
| Any change of a path or query (`googleSuccessPath`, `googleFailurePath`, `sessionExpiredPath`, `internalReturnPath`) | story Notes; context R5                                                                                             |
| A check behind the real Caddy                                                                                        | BRD Constraints — infrastructure: the production reverse proxy does not exist yet; first production deployment (C2) |
| Flow cookie, session row, `state` check, revocation, rate limiting itself                                            | unchanged behavior of GOOG-06, ADR-002 §2, ADR-010, FR-003, FR-047; this story changes only the redirect base       |
| NFR-001 (browser holds only opaque cookies)                                                                          | unchanged: no cookie or response body changes                                                                       |
| New env variable, fallback origin, `x-forwarded-host` reading                                                        | R1, R2: `APP_ORIGIN` exists and `instrumentation.ts` refuses to start without it                                    |

Sources met: D-06-21 (AC-1…5), FR-003 and SES-AC-09 (AC-3), FR-047, GOOG-06, GOOG-AC-04
(AC-1), GOOG-07, GOOG-AC-08 (AC-1, AC-2), ADR-002 §2 start and callback (AC-1, AC-2), ADR-010
BFF (AC-3), NFR-004 (BFF and data: the callback still logs nothing), ADR-001 (route handler
tests below).

## Design — web

### Route

| Route                           | File                                        | Change                                                                                                                           |
| ------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/auth/google/callback` | `src/app/api/auth/google/callback/route.ts` | `redirectTo(path)` builds `appUrl(path)` instead of `new URL(path, request.url)`; covers every outcome, `flow === null` included |
| `GET /api/auth/google/start`    | `src/app/api/auth/google/start/route.ts`    | failure branch only: `redirectTo(appUrl(failure))`; the success branch keeps `redirectTo(googleUrl)` and never calls `appUrl`    |
| `GET /api/session/clear`        | `src/app/api/session/clear/route.ts`        | `redirectTo(path)` builds `appUrl(path)`; status stays `307`                                                                     |

- Route handlers only, no page, no new route, no route segment config
  (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`).
- `NextResponse.redirect(url, status)` accepts any absolute `URL`
  (`…/03-api-reference/04-functions/next-response.md` §`redirect()`); no other Next.js API is used.
- Defect evidence: `…/05-config/01-next-config-js/serverActions.md` (a proxy that does not forward
  the public host makes the server report `localhost:3000`).
- `request` stays a parameter of the three handlers (query, headers, cookies); only its URL stops
  being a redirect base.

### Components

| File                                         | Role (§8)                       | Content                                                                                                                                                                                                                           |
| -------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/auth/app-origin.ts` (existing)      | server-only helper (`lib/auth`) | add `export function appUrl(path: string): URL` — `new URL(path, parseAppOrigin(process.env))`, reads `process.env` on every call (as `withSameOrigin`), no `request` parameter, no fallback; keeps `import 'server-only';` first |
| `src/lib/auth/app-origin.spec.ts` (existing) | unit spec                       | new `appUrl` cases (Tests)                                                                                                                                                                                                        |

No feature file, component, hook, type or constant is added; `lib` imports no feature (§8).

### Form / UI states / Design / Strings / Accessibility

None: no screen, form, dialog, mockup or string (story: "UI: no visible change. Strings: none").
§10 applies only in that the locale prefix of every path stays as today.

### BFF and data

| Outcome                                                                            | Status | `location` (today's path and query, new base)                                         | Headers                   |
| ---------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------- | ------------------------- |
| callback: new account                                                              | 302    | `APP_ORIGIN` + `googleSuccessPath(flow, true)` (`/<locale>/welcome`)                  | `no-store`, `no-referrer` |
| callback: known account                                                            | 302    | `APP_ORIGIN` + `googleSuccessPath(flow, false)` (Dashboard or revalidated `returnTo`) | `no-store`, `no-referrer` |
| callback: no flow, `error` param, missing or invalid `code`/`state`, api failure, session not established | 302    | `APP_ORIGIN` + `googleFailurePath(flow, 'failed', cookieLocale)`                      | `no-store`, `no-referrer` |
| callback: api `429`                                                                | 302    | `APP_ORIGIN` + `googleFailurePath(flow, 'rate-limited', cookieLocale)`                | `no-store`, `no-referrer` |
| start: flow begins                                                                 | 302    | the Google URL from `beginGoogleFlow`, unchanged                                      | `no-store`, `no-referrer` |
| start: flow cannot begin                                                           | 302    | `APP_ORIGIN` + `googleFailurePath(…, 'failed', query.locale)`                         | `no-store`, `no-referrer` |
| clear: account ok, or 5xx / network / timeout                                      | 307    | `APP_ORIGIN` + `/<locale>/dashboard`                                                  | none added                |
| clear: `session_missing`                                                           | 307    | `APP_ORIGIN` + `/<locale>/login`                                                      | none added                |
| clear: `session_invalid` / `session_expired`                                       | 307    | `APP_ORIGIN` + `sessionExpiredPath(locale, code, returnTo)`                           | none added                |

- No NestJS call, session effect or cookie changes; `endSession()`, `takeGoogleFlow`,
  `establishSession`, `signInWithGoogle` are called exactly as today.
- The callback logs nothing (NFR-004, ADR-002 §2, §11): existing test "logs nothing, so the code,
  state and query string never reach a log (AC-6)" in `callback/route.int-spec.ts` stays green.
- Every path passed to `appUrl` is a relative path built by the existing helpers above, which
  start with `/<locale>` and validate `returnTo` (`internalReturnPath`), so the base cannot be
  replaced by the path; this is unchanged from today's `request.url` base.

### Tests (ADR-001, §12)

| AC   | Spec file                                            | Cases                                                                                                                                                                                                                                                                    |
| ---- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | `src/app/api/auth/google/callback/route.int-spec.ts` | new: request on `http://localhost:3000`, `vi.stubEnv('APP_ORIGIN', 'https://app.example.test')`; new account, known account, Session Expired `returnTo`; `it.each` failures: no flow cookie, `error=access_denied`, `code` missing, `state` differs, api `500`, api `200` whose access token has no UUID subject (session not established), api `429` → `location` on `https://app.example.test` with today's path and query, 302, both headers |
| AC-2 | `src/app/api/auth/google/start/route.spec.ts`        | new: same two origins; flow cannot begin → failure path on `https://app.example.test`, 302, both headers; flow begins → `location` exactly `GOOGLE_URL`                                                                                                                  |
| AC-3 | `src/app/api/session/clear/route.int-spec.ts`        | new: same two origins; no cookie → Login, NestJS accepts → Dashboard, account call answers `500` (outage) → Dashboard, `session_invalid` with `returnTo` → Session Expired; each on `https://app.example.test`, 307                                                                                                       |
| AC-4 | the three specs above, existing cases                | unchanged expectations; setup repairs below                                                                                                                                                                                                                              |
| AC-5 | `src/lib/auth/app-origin.spec.ts`                    | new: `appUrl('/en/login?google-error=failed')` with `APP_ORIGIN` stubbed → origin is `APP_ORIGIN`, pathname and query kept; `APP_ORIGIN` stubbed empty → throws naming `APP_ORIGIN`                                                                                      |

- Every differing-origin case stubs `APP_ORIGIN` explicitly; none relies on `apps/web/.env`
  (the int config falls back to `http://localhost:3000` without it).
- A spec that stubs env restores it with `vi.unstubAllEnvs()` in `afterEach`: the callback int
  spec already does; the session-clear int spec, the start unit spec and `app-origin.spec.ts`
  add it.
- Setup repairs (C1), listed in `tests.md`, no expected value changed:
  - `session/clear/route.int-spec.ts`: `const origin = process.env.APP_ORIGIN as string;` (as the
    callback int spec).
  - `google/start/route.spec.ts`: `vi.stubEnv('APP_ORIGIN', 'http://localhost:3000')` in
    `beforeEach`, the origin its `call` and `target` already use.
- `server-only.spec.ts` keeps passing: `app-origin.ts` already starts with `import 'server-only';`.

### Deferred manual check (C2) — epic verification pass (US-06-16-ops)

| Step | Action                                                                                                                                                                              | Expected                                                                                                                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `pnpm db:up`; `pnpm --filter @archipelago/web build`; run `next start` in `apps/web` on port 3000 with `apps/web/.env` and `APP_ORIGIN=https://app.example.test` overriding it      | server starts                                                                                                                       |
| 2    | `curl -s -o /dev/null -D - http://localhost:3000/api/session/clear` (no cookie)                                                                                                     | `307`, `location: https://app.example.test/en/login`                                                                                |
| 3    | `curl -s -o /dev/null -D - http://localhost:3000/api/auth/google/callback` (no flow cookie)                                                                                         | `302`, `location: https://app.example.test/en/login?google-error=failed`, `cache-control: no-store`, `referrer-policy: no-referrer` |
| 4    | with valid `GOOGLE_*` env, stop PostgreSQL (`pnpm db:down`), then `curl -s -o /dev/null -D - 'http://localhost:3000/api/auth/google/start?from=login&locale=en'`; then `pnpm db:up` | `302`, `location: https://app.example.test/en/login?google-error=failed`                                                            |

Evidence: the status line and `location` header of steps 2–4. Missing `GOOGLE_*` env gives a 500
in step 4 (`parseGoogleConfig` runs before the database write), so the env must be valid.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (blocking) | AC-1 keeps "any failure" and names the same five failure outcomes as the BFF table row (no flow, `error` param, missing or invalid `code`/`state`, api failure, session not established) plus `429`. Tests AC-1 has a differing-origin `it.each` case for each, reusing the triggers of the existing failure cases. AC-3 keeps "outage" (story AC-3 "Dashboard" includes it, `clear/route.ts` doc comment); Tests AC-3 adds the account-call `500` case. |
| F2 (non-blocking) | Kept step 4 as written: it is the only live check of the start failure branch (story AC-2); the env and restart it needs are stated. |

## Open points

- The plan decides how the new cases share each spec's helpers (`destination()`, `location()`,
  `parts()`), provided the differing-origin assertions check the full origin, not only the path.
- `appUrl` throwing on a missing `APP_ORIGIN` answers the Next.js default 500; on a started server
  this cannot happen (`instrumentation.ts`), so no handler catches it.
