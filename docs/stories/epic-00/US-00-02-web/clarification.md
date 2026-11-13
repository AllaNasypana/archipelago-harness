---
artifact_type: clarification
story: US-00-02-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-12T19:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-02-web/story.md, version: 3 }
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
feedback:
  - {
      at: 2026-11-12T19:03:39Z,
      from: SPEC_REVIEW,
      comment: 'clarification_gap F1 (spec-review.md v1): AC-4 rejects any state-changing BFF request with a missing or foreign Origin, but Next.js lets a Server Action with no Origin through (next/dist/docs serverActions.md) and set-locale-cookie.ts is a Server Action; guard Server Functions too, or narrow AC-4 to app/api route handlers.',
    }
---

# US-00-02-web — Clarification

## Hypothesis

The story builds the BFF's server-only session store (a `bff`-schema table owned by `apps/web`,
holding the NestJS credentials) and the opaque session cookie around it, plus the optimistic
proxy redirects; the open points are how long the cookie lives, how the stored credentials are
protected at rest, the cookie/CSRF policy, and the route paths the redirects target.

## Questions

### Q1 [bff] — Cookie lifetime

- **Status:** open
- **Question:** Is the session cookie persistent (survives a browser restart, `Max-Age` up to the
  30-day absolute limit) or a browser-session cookie (gone when the browser closes)?
- **Why it matters:** SES-02 allows 30 days / 7 days idle; UI-02 says "No Remember Me". A
  browser-session cookie would sign users out on every restart, well before SES-02 limits.
- **Recommended:** Persistent; `Max-Age` up to the session's 30-day absolute deadline.
- **Answer:** "Persistent, 30 days (Recommended)"
- **Decision:** The cookie is persistent; its `Max-Age` ends no later than the session's absolute
  deadline (30 days from creation, SES-02). Idle expiry and revocation are decided by NestJS and
  end the session server-side; the cookie is then cleared (AC-3).

### Q2 [bff] — Protection of the stored session at rest

- **Status:** open
- **Question:** Is the session identifier stored only as a hash, and are the access/refresh
  credentials stored encrypted or as-is in the `bff` schema?
- **Why it matters:** A leaked `bff` table must not let anyone take over sessions. Hashing the
  identifier is cheap; encrypting the credentials needs a key and key-management decision.
- **Recommended:** Store only a SHA-256 hash of the session identifier; credentials as-is,
  protected by the `bff_user` role and schema isolation.
- **Answer:** "Hash the ID, credentials as-is (Recommended)"
- **Decision:** The `bff` table keys sessions by the SHA-256 hash of the identifier; the raw
  identifier exists only in the cookie. Credentials are stored unencrypted in `bff`, readable
  only by `bff_user`. Encryption at rest is a later ADR if wanted.

### Q3 [bff] — SameSite and CSRF check

- **Status:** open
- **Question:** `SameSite=Lax` plus an Origin / `Sec-Fetch-Site` check on state-changing BFF
  requests, or `SameSite=Strict`?
- **Why it matters:** Strict drops the cookie when the user arrives from an email link
  (verification, reset), so they look signed out on that first page. AC-4 needs a concrete
  mechanism (epic §7.1).
- **Recommended:** `SameSite=Lax`; state-changing BFF route handlers reject requests whose
  `Origin` (or `Sec-Fetch-Site`) is not the app's own origin; Server Actions rely on Next.js's
  built-in Origin check.
- **Answer:** "Lax + Origin check (Recommended)"
- **Decision:** Cookie `SameSite=Lax`, `HttpOnly`, `Secure`, path `/`. A shared same-origin
  check guards every POST/PUT/PATCH/DELETE BFF route handler and rejects a missing or foreign
  `Origin` without effect. No CSRF token. Later BFF routes use this guard (promote to
  web-patterns at acceptance).

### Q4 [navigation] — Route paths for the redirects

- **Status:** open
- **Question:** Which paths do the AC-5 redirects target: sign-in, registration, and the in-app
  landing page?
- **Why it matters:** No route exists yet and no document names them; every later auth story
  (US-01-01/03/04/05-web) links to them, so this is epic-wide.
- **Recommended:** `/login`, `/register`, `/dashboard` under the locale prefix, following the
  epic's screen names.
- **Answer:** "/login, /register, /dashboard (Recommended)"
- **Decision:** D-01-13: `/<locale>/login`, `/<locale>/register`, `/<locale>/dashboard`; other
  auth pages kebab-case, confirmed by their owning stories.

### Q5 [data] — Database access for the `bff` schema

- **Status:** answered-from-repo
- **Answer:** `apps/web/AGENTS.md` Structure lists `prisma/ # BFF session schema/migrations only`;
  `infra/docker/initdb/01-schemas-and-roles.sh` creates `bff_user` (owner of schema `bff`,
  `search_path = bff`, `CREATEDB`, no access to `app`). AGENTS.md §3.4: separate credentials and
  migration ownership.
- **Decision:** Prisma in `apps/web` against schema `bff` as `bff_user`; this story adds the
  first `bff` migration. Exact packages and versions at PLANNING.

### Q6 [scope] — What this story does not do

- **Status:** answered-from-repo
- **Answer:** story.md Notes and SES-05: no NestJS call; sign-in, registration, renewal, logout
  and Google are US-01-01/03/15/05/11-web. Session lifetime (SES-02), rotation and revocation
  are decided by NestJS (US-01-04-api) and applied by US-01-15-web.
- **Decision:** This story provides the store and cookie API those stories call; it does not
  enforce SES-02 itself.

### Q7 [navigation] — Proxy order and depth

- **Status:** answered-from-repo
- **Answer:** web-patterns §2, §10 and the comment in `src/proxy.ts`: the locale redirect runs
  first; session redirects check only that the cookie exists, work on the locale-stripped path
  and keep the prefix; no database or NestJS call in proxy.
- **Decision:** AC-5 stands as written.

### Q8 [nfr] — Logging and ID format

- **Status:** answered-from-repo
- **Answer:** NFR-004, AGENTS.md §7 and ADR-007's never-logged list: the session identifier and
  credentials are never logged. ADR-005 covers `app` IDs only; the session identifier is a
  separate secret (ADR-005 Decision, last bullet).
- **Decision:** The session identifier is a random secret, not a UUIDv7.

### Q9 [bff] — Origin check for Server Actions (re-entry, spec-review F1)

- **Status:** open
- **Question:** Q3 assumed Next.js's built-in Origin check covers Server Actions; the installed
  docs (`serverActions.md`) say a request with no `Origin` passes with only a warning. Guard
  Server Functions too, or narrow AC-4 to `app/api` route handlers?
- **Why it matters:** Story AC-4 as approved is not met by the spec. Guarding Server Functions
  touches `features/i18n/actions/set-locale-cookie.ts` from the DONE story US-00-01-web.
- **Recommended:** Narrow AC-4 to `app/api` route handlers; rule: session or account state
  changes only through guarded route handlers, never Server Actions; `setLocaleCookie` unchanged.
- **Answer:** "Narrow AC-4 + rule (Recommended)"
- **Decision:** AC-4 covers POST/PUT/PATCH/DELETE route handlers under `app/api`. Any change of
  session or account state goes through such a guarded handler, never a Server Action (promote to
  web-patterns at acceptance). Server Actions are allowed only for harmless UI preferences
  (`setLocaleCookie`); a forged no-`Origin` call can at worst switch the language. Supersedes the
  Server Action premise of Q3.

## Decisions

- C1 (Q5): Prisma in `apps/web`, schema `bff`, role `bff_user`; first `bff` migration here.
- C2 (Q6): Store + cookie API only; no NestJS call; SES-02 enforcement is not here.
- C3 (Q8): Session identifier is a random secret, never logged.
- C4 (Q1): Persistent cookie; `Max-Age` never beyond the 30-day absolute deadline.
- C5 (Q2): Sessions keyed by SHA-256 of the identifier; credentials unencrypted in `bff`
  (role-isolated); encryption at rest deferred to a possible ADR.
- C6 (Q3): `SameSite=Lax` + a shared same-origin guard on state-changing BFF route handlers; no
  CSRF token.
- C7 (Q9): The guard covers `app/api` route handlers; session or account state never changes in
  a Server Action; Server Actions only for harmless UI preferences (`setLocaleCookie` unchanged).
- D-01-13 (Q4): Routes `/<locale>/login`, `/<locale>/register`, `/<locale>/dashboard` —
  recorded in the epic's decisions.md.

## Assumptions

- A1: The store's session lifecycle is proven by integration tests against a real `bff` schema
  in a separate test database, mirroring api-patterns §3 (AGENTS.md §6 requires integration tests
  for session lifecycle; ADR-001 has no database level yet). Exact setup at PLANNING; the
  convention is promoted to web-patterns at acceptance.
- A2: `/dashboard` and the auth pages do not exist yet; AC-5 is tested on the redirect URL only
  (US-00-04-web and US-01-01/03-web add the pages).
- A3: The cookie is `Secure` in every environment; browsers accept `Secure` cookies on
  `http://localhost`. If a supported dev browser does not, PLANNING raises it.

## Out of scope

- Session renewal, expiry enforcement, logout and Session Expired UX (US-01-15-web, US-01-04-web,
  US-01-05-web).
- Cleanup of expired session rows.

## Needs an ADR

- None so far.

## Spec checklist

- `bff` Prisma schema and first migration: session table (hashed identifier, user ID, access and
  refresh credentials, created / absolute-expiry timestamps per ADR-006), owned by `bff_user`; no
  access to `app`.
- `lib/db` (server-only) and `lib/auth` (server-only) API used by later stories: create session
  (new random identifier, ≥ 128 bits from a CSPRNG), look up by cookie, replace credentials,
  delete; the cookie set / clear helpers and their exact attributes (name, `HttpOnly`, `Secure`,
  `SameSite=Lax`, `Path=/`, `Max-Age` ≤ absolute deadline).
- Fail-closed lookup: unknown, deleted or past-deadline record → signed out, cookie cleared.
- Same-origin guard for state-changing BFF route handlers: inputs (`Origin`, `Sec-Fetch-Site`),
  allowed origin source (config), rejection status and BFF error body (web-patterns §7).
- `proxy.ts` session redirects after the locale redirect: protected → `/<locale>/login`;
  `/<locale>/login` or `/<locale>/register` with a cookie → `/<locale>/dashboard`; how a route is
  known to be protected.
- Proof that no credential reaches the browser (AC-2): what is checked (responses, props,
  serialized RSC payload) and how.
- Configuration: `bff` database URL, fail-fast on missing/invalid values without echoing secrets.
- Tests: unit (cookie attributes, guard, proxy redirects), integration against a real `bff`
  schema (A1).

## Story changes

Edits to story.md, applied after confirmation (human: "yes", 2026-11-12; story.md v2; AC-4 and Notes re-confirmed after Q9, story.md v3):

- AC-1 changed to: Given the BFF establishes a session from credentials NestJS returned, then the
  credentials are stored server-side in the `bff` schema under a SHA-256 hash of a new random
  session identifier, and the browser receives only that identifier in a `Secure`, `HttpOnly`,
  `SameSite=Lax`, `Path=/` cookie whose `Max-Age` ends no later than the session's 30-day
  absolute deadline; any previous session cookie of that browser is replaced. _(SES-05,
  SES-AC-04, SES-02, §7.1, NFR-001, C4, C5)_
- AC-4 changed to: Given a state-changing BFF route handler request (POST, PUT, PATCH, DELETE
  under `app/api`) whose `Origin` is missing or is not the application's own origin, then it is
  rejected with no effect. _(§7.1, C6, C7)_
- AC-5 changed to: Given no session cookie on a protected page, then the user is redirected to
  `/<locale>/login`; given a session cookie on `/<locale>/login` or `/<locale>/register`, then to
  `/<locale>/dashboard`; the locale prefix is kept. _(web-patterns §2, §10, D-01-13)_
- Notes: add: Routes per D-01-13; cookie and CSRF policy per clarification C4–C7; no
  encryption at rest (C5). Session or account state never changes in a Server Action (C7).
