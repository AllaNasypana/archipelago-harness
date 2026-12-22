---
artifact_type: context
story: US-00-35-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T09:07:45Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 49a3a34857ae }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-00-35-web — Context

## Story in one line

Three BFF GET handlers (Google callback, the failure branch of Google start, session clear)
build absolute redirects from `request.url`, which `next start` behind Caddy reports as its own
host and port; they must build them on `APP_ORIGIN` instead, with path, query, status and headers
unchanged (D-06-21). No UI, no strings, no NestJS change, no new route.

## Sources

### docs/stories/epic-06/decisions.md

#### D-06-21

> - **Decision:** One web foundation story, US-00-35-web, listed in this backlog: the BFF handlers
>   of the Google callback, the Google start failure branch and the session clear build their
>   redirects on the application origin (`APP_ORIGIN`), not on the origin of the request URL, which
>   `next start` behind the reverse proxy reports as its own host and port (a code review finding,
>   read in the Next.js source, not reproduced behind Caddy). `risk: high` (sessions and sign-in,
>   `story_rules.risk`). It depends on no story, no EPIC-06 story depends on it, and it is delivered
>   before the first production deployment. The `proxy.ts` redirects are out of its scope.

### docs/product/archipelago-business-requirements.md

#### FR-003 — return after re-authentication

>   - Given re-authentication after expiry, then the user returns to the previous internal, still-authorized URL, else `/dashboard`.

#### FR-047 — where Google sign-in lands

>   - Given a known Google identity, then previous sessions are revoked and the user lands on `/dashboard` (or the safe return URL after Session Expired).

#### NFR-001

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### Constraints — infrastructure

> - **Infrastructure (Q8/D8, supersedes S11 §2 for MVP):** local Docker Compose (PostgreSQL + Mailpit); production on a single VPS with Docker Compose + Caddy; email via SMTP provider behind an email port; GitHub Actions CI. AWS (EC2/ECR/S3/SES/CloudWatch/SSM), Terraform and OIDC deferred to a future ADR.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### GOOG-06

> **GOOG-06.** Signing in with Google follows SES-01–SES-05 and LOGIN-02–LOGIN-04 unchanged: it revokes previous sessions; normal sign-in opens Dashboard, a new account opens Welcome, Session Recovery returns to the validated return URL (§6.4) carried through the flow. Rate limiting also applies to the Google callback. Archipelago logout does not sign the user out of Google.

#### GOOG-07

> **GOOG-07.** If the user cancels at Google, Google returns an error, `state`/`nonce` validation fails or `email_verified` is false, the user returns to the page that started the flow (Login, Registration or Session Expired) with **“Couldn't sign in with Google. Try again or use your email.”** Nothing is created or linked.

#### SES-AC-09

> - **SES-AC-09:** Expired/revoked session shows Session Expired.

#### GOOG-AC-04

> - **GOOG-AC-04:** A known Google identity signs in and opens Dashboard (or the safe return URL in Session Recovery).

#### GOOG-AC-08

> - **GOOG-AC-08:** `email_verified = false`, cancel, provider error, invalid `state`/`nonce` or an invalid ID token create and link nothing and show the GOOG-07 message on the starting page.

### docs/adr/ADR-002-google-sign-in.md

#### Decision §2 — the BFF start

>   - `GET /api/auth/google/start?intent=signin|reauth&returnTo=…` — creates `state`, `nonce`
>     and the PKCE verifier and stores them, with browser timezone, locale and the validated
>     `returnTo`, in a short-lived (≤ 10 min), HttpOnly, Secure, `SameSite=Lax` flow cookie
>     (encrypted or bound to a server-side record). Then it redirects to Google.

#### Decision §2 — the BFF callback

>    - `GET /api/auth/google/callback` — checks `state` against the flow cookie, deletes the
>      cookie, and sends `code`, `codeVerifier`, `nonce`, timezone and locale to NestJS (no redirect URI:
>      NestJS holds its own, §7). It then creates the BFF session from the returned credentials exactly like Login or
>      Register. A new account goes to `/welcome`, an existing one to `/dashboard` or the
>      revalidated `returnTo`. On any error it redirects to the start page with an error flag.
>      It never logs `code` or the query string.

### docs/adr/ADR-010-session-generation.md

#### Decision — BFF

> - **BFF:** on `401 session_invalid` the BFF ends its local session (`GET /api/session/clear`,
>   web-patterns §11); NestJS never relies on the BFF to revoke anything.

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

Cross-cutting rows checked: no screen, form, dialog, table or notification (NFR-005/006/007,
FR-049/050/051 do not apply); no api data change (NFR-002/003 do not apply); NFR-004 applies
(the callback logs nothing). Nothing in EPIC-06 itself binds this story beyond D-06-21.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Callback redirect `new URL(path, request.url)`, 302 + `Cache-Control: no-store` + `Referrer-Policy: no-referrer` on every outcome | `apps/web/src/app/api/auth/google/callback/route.ts:20` | change the base only |
| Start failure redirect `new URL(failure, request.url)`; success redirect is the absolute Google URL (unchanged); same 302 + headers | `apps/web/src/app/api/auth/google/start/route.ts:35` | change the failure base only |
| Session clear redirect `new URL(path, request.url)`, 307, no extra headers | `apps/web/src/app/api/session/clear/route.ts:18` | change the base only |
| `parseAppOrigin(env)` → `parseOrigin(env, 'APP_ORIGIN')`: throws on missing/invalid; returns a bare origin (no path, no trailing slash) | `apps/web/src/lib/auth/app-origin.ts`, `src/lib/utils/parse-origin.ts` | reuse; `new URL(path, origin)` is safe |
| `withSameOrigin` reads `parseAppOrigin(process.env)` per request | `apps/web/src/lib/auth/same-origin.ts` | precedent for per-request reading |
| Startup check `parseAppOrigin(process.env)` in `register()` | `apps/web/src/instrumentation.ts:9` | a running server always has a valid `APP_ORIGIN` |
| Paths (relative, already locale-prefixed and validated): `googleSuccessPath`, `googleFailurePath` | `apps/web/src/features/auth/utils/google-callback-destination.ts` | unchanged |
| `sessionExpiredPath`, `internalReturnPath` | `apps/web/src/lib/utils/` | unchanged |
| Callback int spec: request and expected origin both `process.env.APP_ORIGIN`; `destination()` asserts `url.origin === origin` | `apps/web/src/app/api/auth/google/callback/route.int-spec.ts:18,72-78` | already matches AC-4 |
| Start unit spec: requests on `http://localhost:3000`, no `vi.stubEnv('APP_ORIGIN')`; failure cases (lines 75-104) assert pathname + params | `apps/web/src/app/api/auth/google/start/route.spec.ts` | see Q1 |
| Start int spec: requests on `http://localhost:3000`; no failure-branch case | `apps/web/src/app/api/auth/google/start/route.int-spec.ts:43` | unaffected |
| Session clear int spec: `const origin = 'http://localhost:3000'` for request and every expected `location` | `apps/web/src/app/api/session/clear/route.int-spec.ts:19,35,120…305` | see Q1 |
| Int config: `APP_ORIGIN: env.APP_ORIGIN ?? 'http://localhost:3000'` after loading `apps/web/.env`; `.env` and `.env.example` set `https://localhost:3000` | `apps/web/vitest.config.integration.ts:26` | integration runs see `https` |
| Unit config: no `APP_ORIGIN`; route specs stub it (`vi.stubEnv('APP_ORIGIN', …)`) | `apps/web/vitest.config.ts`; e.g. `src/app/api/goals/route.spec.ts:64` | precedent for a unit spec |
| Precedent: a spec switched from hard-coded `http` to `APP_ORIGIN` after the dev server moved to HTTPS | commit `8d1d39e` (verification-email int spec) | precedent for Q1 |
| Next.js `NextResponse.redirect(url)` takes any absolute `URL` | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-response.md` (§`redirect()`) | no API change |
| Next.js: behind a proxy that does not forward the public host, "the server reports something like `localhost:3000`" | `…/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/serverActions.md:40` | evidence for the defect |
| Auth feature, BFF routes | module map → web features `auth` (delivered, EPIC-01) | no new feature |
| Production reverse proxy | none in the repository (`infra/docker/docker-compose.yml` is local only) | see Q2 |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does the application origin come from? | `parseAppOrigin(process.env)`, read per request as `withSameOrigin` does; no new env var | `lib/auth/app-origin.ts`, `same-origin.ts`, story Notes |
| R2 | What if `APP_ORIGIN` is missing at request time? | Cannot happen on a started server: `instrumentation.ts` fails start; no new fallback to `request.url` | `instrumentation.ts:9` |
| R3 | Do statuses or headers change? | No: Google routes 302 with `no-store` + `no-referrer`; session clear 307 with no added header | route files; pattern §11; story AC-1…3 |
| R4 | Does the Google success redirect of start change? | No, it is the absolute Google URL from `beginGoogleFlow` | `start/route.ts:24`; story AC-2 |
| R5 | Do paths or queries change? | No; `googleSuccessPath`, `googleFailurePath`, `sessionExpiredPath`, `internalReturnPath` stay as they are | story Notes (out of scope) |
| R6 | Are `proxy.ts` and `redirect-by-session.ts` in scope? | No | D-06-21; story Notes |
| R7 | Does the callback start logging anything? | No; it keeps logging nothing | NFR-004; ADR-002 §2; pattern §11 |
| R8 | Is a test with a request origin different from `APP_ORIGIN` possible without a proxy? | Yes: build the `NextRequest` on another origin (e.g. `http://localhost:3000` or an internal host) while `APP_ORIGIN` is a different value | story Notes; route specs build `NextRequest` directly |
| R9 | Is `APP_ORIGIN` a new security boundary or config? | No; existing server-only config, already the CSRF origin | pattern §11; `.env.example` |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-4 says the existing tests of the three handlers "pass with the expectations
  they have" when the request origin equals `APP_ORIGIN`. Two of them do not run on that
  condition today: `session/clear/route.int-spec.ts:19` hard-codes `origin =
  'http://localhost:3000'` for both the request and every expected `location`, while the
  integration config loads `APP_ORIGIN=https://localhost:3000` from `apps/web/.env`; and
  `google/start/route.spec.ts` stubs no `APP_ORIGIN`, so after the change `parseAppOrigin` throws
  "APP_ORIGIN is missing" on the failure cases (lines 75-104). Without a test change, the clear
  int spec's `toBe(\`${origin}/…\`)` assertions fail and the start failure cases answer 500.
  May TEST_FIRST change only the setup of these two specs — the clear int spec's `origin`
  constant reads `process.env.APP_ORIGIN` (as the callback int spec does), and the start unit
  spec stubs `APP_ORIGIN` with `vi.stubEnv` — while every expected path, query, status and
  header stays as it is?
- **Why it matters:** the stage contract forbids changing what a test expects; without a decision
  TEST_FIRST or IMPLEMENTATION must stop with `test_gap`, and REVIEW cannot tell a repair from a
  loosened test.
- **Recommended:** Yes. Treat both as technical setup repairs (precedent: commit `8d1d39e`,
  "use APP_ORIGIN in BFF route specs"), listed in `tests.md`; reword AC-4 to "every outcome
  redirects with the same path, query, status and headers as today, on the application origin;
  the existing tests pass with their path, query, status and header expectations, their request
  origin and `APP_ORIGIN` set equal".

### Q2 [scope] — non-blocking

- **Question:** The story defers a live check "behind the reverse proxy" to the epic's
  verification pass (US-06-16-ops; backlog row D-06-21). The repository has no Caddy or
  production compose configuration yet. How should that row be run?
- **Why it matters:** the deferred row in `tests.md` needs exact steps and evidence; a row the
  pass cannot run is not a check.
- **Recommended:** run `pnpm --filter @archipelago/web build` + `next start` on port 3000 with
  `APP_ORIGIN` set to a different origin (e.g. `https://app.example.test`), then
  `curl -sI http://localhost:3000/api/session/clear` and a Google start that cannot begin;
  evidence: the `location` header starts with `APP_ORIGIN`. A check behind the real Caddy stays
  with the first production deployment (EPIC-10), not with this epic.

### Q3 [bff] — non-blocking

- **Question:** One small helper for the three handlers (e.g. a server-only `appUrl(path)` in
  `lib/auth/` built on `parseAppOrigin`), or `new URL(path, parseAppOrigin(process.env))` inline
  at each site?
- **Why it matters:** file roles (§8) and DRY; a helper gets its own unit test and the
  `server-only` first-line check (`lib/auth/server-only.spec.ts`).
- **Recommended:** one helper in `lib/auth/app-origin.ts` beside `parseAppOrigin`, since three
  handlers share it; SPECIFICATION may settle it without the human if Q1 is answered.

## Needs an ADR

None. `APP_ORIGIN` is existing configuration; the change touches no boundary, module ownership or
deployment topology.

## Drift

None.

## Mockups (web)

None: no visible change, no strings.
