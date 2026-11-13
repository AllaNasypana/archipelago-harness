---
artifact_type: review
story: US-00-02-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T13:10:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-02-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-02-web/implementation.md, version: 2 }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: e417318873ab }
---

# US-00-02-web — Review

Diff reviewed: `git diff 923a5aa` plus untracked files (story base commit `923a5aa`; the
out-of-story favicon commit `e63d170` is excluded). `dependency_spec`: none (`depends_on: null`).
Input staleness: none. The three rule files still have the recorded commits, and every story
artifact is at the version the later ones read.

Review v2 follows the HUMAN_ACCEPTANCE rejection of 2026-11-13T11:37:55Z ("move
`redirectBySession` out of `src/proxy.ts` into `apps/web/src/features/auth/utils`"; F4 accepted as
is). `implementation.md` is now v2. All checks were run again from scratch (turbo `--force`, no
cache).

## Verdict

PASS. Every check passes on a fresh run, every spec AC (AC-1a…AC-5) has a passing test, all 13
test-file hashes still match `tests.md`, the requested move is done as asked, and no finding is
blocking.

## Checks

Run from the repository root on 2026-11-13 with local Docker (PostgreSQL + Mailpit).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` (plan check 1) | 0 | Prisma Client 7.10.1 → `src/generated/prisma` |
| `pnpm turbo run lint typecheck test build --force` | 0 | 12/12 tasks, **0 cached**. web: lint clean, typecheck passed, **17 files / 206 tests passed**, build passed (`ƒ /api/session/clear`, `ƒ Proxy (Middleware)`). api: lint 0 warnings / 0 errors, **13 files / 93 tests passed**, build passed. |
| `pnpm --filter @archipelago/api test:e2e` | — | Not run: web story with no api HTTP change. |
| `pnpm --filter @archipelago/web test:int` (plan check 2) | 0 | **2 files / 26 tests passed** against `archipelago_bff_test` |
| `pnpm --filter @archipelago/web build` with `apps/web/.env` moved aside (plan check 3) | 0 | Build passed with no env; the file was restored afterwards. |
| `prisma migrate status` in `apps/web` (plan check 4) | 0 | "Database schema is up to date!" Migration SQL unchanged since v1 (one `CREATE TABLE "session"` in `bff`, no `DROP`). |
| `git check-ignore apps/web/.env.example`; `git status` for `src/generated` (plan check 5) | 1 / — | Prints nothing (not ignored); no generated file is listed |
| `pnpm --filter @archipelago/api test` (plan check 6) | 0 | Covered by the turbo run: 93 passed |
| `npx prettier --check apps/web/src/proxy.ts apps/web/src/features/auth` | 0 | All files use Prettier style |
| `shasum -a 256 -c` on the 13 files in `tests.md` → Test file hashes | 0 | All 13 OK |
| Instrumentation start-up with a bad `APP_ORIGIN` | — | Not re-run: `instrumentation.ts` unchanged since v1, and F4 was accepted by the human. |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1a | `lib/auth/session-id.spec.ts` (43-char base64url, uniqueness, SHA-256 vector, well-formed check); `session-cookie.spec.ts` (exact options, no `domain`, `secure` under every `NODE_ENV`); `session.spec.ts` (Max-Age 864000 / 30-day cap / floor; hash stored, raw id never; incoming cookie never reused, old hash replaced); `session.int-spec.ts` (row under SHA-256, raw id nowhere, capped deadline, prior row replaced, 6 columns); `db/database-config.spec.ts` | yes |
| AC-1b | `session.spec.ts` (999 ms / now / past reject with no insert and no cookie, after a control call; 1000 ms accepted); `session.int-spec.ts` (old row kept) | yes |
| AC-1c | `session.int-spec.ts` (credentials replaced while deadline, user, created_at and cookie stay unchanged; no / malformed / unknown / expired → `false` with rows unchanged); `session.spec.ts` (malformed → no repository call) | yes |
| AC-2 | `session.spec.ts` (view keys exactly `expiresAt`, `userId`; credentials absent from `Set-Cookie`); `server-only.spec.ts` (every `lib/auth`, `lib/db` file starts with `import 'server-only'`); `route.int-spec.ts` (empty body, no credential or hash in headers or cookie writes) | yes |
| AC-3a | `session.spec.ts` (missing / empty / 42 / 44 / bad char → `null` with no DB call; deadline = now and past → `null`); `session.int-spec.ts` (unknown, deleted, `now` = deadline → `null`; deadline − 1 ms → view) | yes |
| AC-3b | `session-cookie.spec.ts` (clear attribute set, `maxAge: 0`); `session.spec.ts` (malformed → no delete, cleared); `session.int-spec.ts` (row deleted and cleared; no / malformed / unknown resolves, other rows intact) | yes |
| AC-3c | `session.spec.ts` (repository rejects → `getSession`, `getSessionCredentials`, `requireSession` reject; no cookie write, no redirect) | yes |
| AC-3d | `route.int-spec.ts` (stale / unknown → deleted, cleared, 307 login; valid → 307 dashboard, row kept, no `set`; missing / `fr` / `UK` / `//evil.com` → `/en`); `session.spec.ts` (`requireSession('uk')` → `/api/session/clear?locale=uk`; valid → view) | yes |
| AC-4 | `same-origin.spec.ts` (POST/PUT/PATCH/DELETE × missing, `null`, foreign, port, scheme, trailing slash → 403 `origin_not_allowed` with the handler not called; exact origin → handler runs); `app-origin.spec.ts` | yes |
| AC-5 | `features/auth/utils/session-paths.spec.ts`; `proxy.spec.ts` (protected + no cookie → 307 login with `/uk` kept and the query dropped; `/login`, `/register` + cookie → dashboard; public and cookie pass-through; locale redirect first; wrong-name cookie = no session). `redirectBySession` now lives in `features/auth/utils/redirect-by-session.ts` and is exercised through `proxy` (see F8). | yes |

### The v2 change

- `src/features/auth/utils/redirect-by-session.ts` (new): the session branch, body unchanged from
  v1 `proxy.ts`. It imports `SESSION_COOKIE` from `../constants` and the path helpers from
  `./session-paths` directly, as web-patterns §8 requires inside a feature.
- `src/features/auth/index.ts`: exports `SESSION_COOKIE` and `redirectBySession`. `isPublicPath` and
  `isAuthPath` are no longer exported; a grep finds no importer outside the feature, so §8 ("export
  only what other modules use") holds.
- `src/proxy.ts`: imports `redirectBySession` from `@/features/auth` (the public index, the path §8
  names for `proxy.ts`) and calls it on the locale branch. It contains no session logic.
- Behavior is unchanged: the 13 hashed test files did not change, and `proxy.spec.ts` passes.
- `features/auth/index.ts` now pulls `next/server` into the graph of `lib/auth/session.ts` and
  `session-cookie.ts`. Both are `server-only`, the build passes, and `proxy.ts` already imported
  `next/server`. Harmless.
- `utils/` holds "pure functions; server helpers" (§8). `redirectBySession` is a pure function of
  the request and fits that role.

Code against spec, boundaries, security and framework: unchanged since v1 apart from the move above.
No credential reaches a response, a cookie or `SessionView`, nothing is logged, `lib/db` reaches only
`bff`, and the unguarded `GET /api/session/clear` never ends a valid session (C7). Every cited
Next.js doc path still exists under `apps/web/node_modules/next/dist/docs/01-app/`.

## Findings

The previous version (v1) had no blocking findings. Each earlier finding has been checked again:

| # | Severity | Part | File:line | Finding | Fix | Status |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/web/src/lib/auth/types.ts:3,11,16`, `lib/auth/session-cookie.ts:4`, `lib/db/database-config.ts:7,13`, `lib/db/session-repository.ts:4` | Every new type is an `interface`, though web-patterns §8 "Naming" and `apps/web/AGENTS.md` say `type` by default. | Use `type X = { … }`. | still open |
| F2 | non-blocking | Readability / File roles | `lib/auth/session-cookie.ts:4` (`CookieStore`), `lib/db/session-repository.ts` (`SessionRow`, `NewSessionRow`), `lib/db/database-config.ts:7,13` | Exported types live outside a `types.ts` (§8 states the rule for features, not for `lib/`). `SessionRow` duplicates the generated Prisma `Session` type by hand. | Move them to `types.ts` files or derive from the generated model. Human decides whether §8 covers `lib/`. | still open |
| F3 | non-blocking | Readability | `apps/web/prisma.config.ts:1` | Comment copied from the api says the app reads `DATABASE_URL` "through @nestjs/config". This is false in web, which goes against AGENTS.md §5. | "Prisma CLI config only; the app reads DATABASE_URL in `src/lib/db/database-config.ts`." | still open |
| F4 | non-blocking | Correctness | `apps/web/src/instrumentation.ts:3-7` | Under `next start`, a bad config leaves the server answering 500 instead of stopping it, as spec and plan D4 describe. | — | resolved (accepted as is by the human, 2026-11-13T11:37:55Z) |
| F5 | non-blocking | Readability | `apps/web/src/features/auth/utils/redirect-by-session.ts:11-16` (was `proxy.ts:21-26`) | Nested ternary picks the redirect target; it moved with the function. | Two early `if`s returning `redirectTo('login')` / `redirectTo('dashboard')`, then `NextResponse.next()`. | still open |
| F6 | non-blocking | Readability | `apps/web/vitest.config.ts:6-13`, `apps/web/vitest.config.integration.ts:11-19` | The `server-only` `resolve` alias block is duplicated in both configs. | Share one `resolve` object or use `mergeConfig`. | still open |
| F7 | non-blocking | Correctness | `apps/web/src/lib/auth/session.ts:35-36` | `Invalid Date` → `maxAge` `NaN`; `NaN < 1` is false, so the 1 s guard is skipped (Prisma then rejects the insert; nothing unsafe happens). | `if (!(maxAge >= 1)) throw …`. | still open |
| F8 | non-blocking | Readability / Tests | `apps/web/src/features/auth/utils/redirect-by-session.ts` | New in v2. §8 says "Tests sit next to the file they test", but the moved util has no `redirect-by-session.spec.ts`. It is fully covered through `proxy.spec.ts` (AC-5 cases), and the hashed tests rightly stayed unchanged in this re-entry. | A follow-up may move the AC-5 session cases into a co-located spec. No change needed for this story. | new |

## Promote

Unchanged from v1 except P4, which now names where `redirectBySession` lives.

- **P1** — `apps/web/docs/web-patterns.md`: append a new section at the end of the file:

  ```markdown
  ## 11. BFF session and state-changing route handlers

  Settled in US-00-02-web (clarification C6, C7).

  - The session store is `src/lib/auth/session.ts` (server-only): `createSession`, `getSession`,
    `getSessionCredentials`, `replaceSessionCredentials`, `endSession`, `requireSession(locale)`.
    UI code sees only `SessionView` (no credential field); credentials are read only through
    `getSessionCredentials` by `lib/api`.
  - Session or account state changes only in `app/api` route handlers, never in a Server Action.
    Server Actions are for harmless UI preferences only (e.g. `setLocaleCookie`).
  - Every POST, PUT, PATCH and DELETE `app/api` route handler is wrapped with `withSameOrigin`
    (`lib/auth/same-origin.ts`): a missing, `null` or foreign `Origin` gets
    `403 { code: 'origin_not_allowed' }` and the handler does not run.
  - GET route handlers change no session or account state, with one exception:
    `GET /api/session/clear` deletes only a session row and cookie that already mean "signed out"
    and never ends a valid session.
  - A protected page's Server Component calls `requireSession(locale)`; with no valid session it
    redirects to `/api/session/clear?locale=<locale>`, because Server Components cannot delete
    cookies.
  ```

- **P2** — `apps/web/docs/web-patterns.md`: append after P1:

  ```markdown
  ## 12. Tests

  - Time: a function that reads the current time takes `now: Date = new Date()` as its last
    parameter, and tests pass a fixed instant (the web counterpart of the api `Clock` port, ADR-006).
  - `server-only`: both Vitest configs alias `server-only` to `src/test/server-only.ts` (the package
    throws outside the `react-server` condition); `src/lib/auth/server-only.spec.ts` checks that
    every `lib/auth` and `lib/db` file starts with `import 'server-only';`.
  - `next/headers` and `next/navigation` are mocked with `vi.mock` (cookie jar:
    `src/test/fake-cookies.ts`); no ports or DI for them.
  - Integration tests (`*.int-spec.ts`) run with `pnpm --filter @archipelago/web test:int` against
    `archipelago_bff_test`, which Vitest global setup creates and migrates as `bff_user` from
    `apps/web/.env` `DATABASE_URL`; they need `pnpm db:up`.
  ```

- **P3** — `AGENTS.md` §6 commands table: insert after the row
  `| API integration tests (`*.int-spec.ts`, needs DB) | ... |`:

  ```markdown
  | Web integration tests (`*.int-spec.ts`, needs DB + `apps/web/.env`) | `pnpm --filter @archipelago/web test:int` |
  ```

  and after the row `| Prisma client | pnpm --filter @archipelago/api prisma:generate |`:

  ```markdown
  | Web Prisma client (before web typecheck, test, build) | `pnpm --filter @archipelago/web prisma:generate` |
  ```

- **P4** — `apps/web/docs/web-patterns.md` §2: replace the two bullets
  "- no session cookie on a `(protected)` route → redirect to login;" and
  "- session cookie on a login/registration route → redirect into the app." with:

  ```markdown
  - no session cookie on a page outside the public allowlist (`PUBLIC_PATHS` in
    `features/auth/constants.ts`: `/`, `/login`, `/register`) → redirect to `/<locale>/login`;
    everything else is protected, so a new public page adds itself to the list;
  - session cookie on `/login` or `/register` (`AUTH_PATHS`) → redirect to `/<locale>/dashboard`.

  The session redirects live in `redirectBySession(request, locale)`
  (`features/auth/utils/redirect-by-session.ts`, exported from `@/features/auth`); `proxy.ts`
  only runs the locale redirect and then calls it. Proxy logic goes into feature utils, not into
  `proxy.ts`.
  ```

## For the human

- **Look at (v2):** `apps/web/src/features/auth/utils/redirect-by-session.ts`,
  `features/auth/index.ts` and the `proxy.ts` diff. The move matches your comment: `proxy.ts` only
  imports and calls the function.
- **Still decide (F2):** does web-patterns §8's `types.ts` rule apply to `lib/` modules? If yes,
  record it in §8 at acceptance and move the types in a follow-up.
- **F4** is closed as accepted. The spec and plan D4 wording ("stops the server") still differs
  from the 500 behavior; correct it when these artifacts are next revised.
- **Residual risks (unchanged):** Safari may drop a `Secure`/`__Host-` cookie on
  `http://localhost` (A3, not tested). Production migration for `bff` (as `bff_user`) is
  deployment work. Expired `bff.session` rows are never cleaned up (out of scope).
  `pnpm dev`/`next start` need `apps/web/.env` and the generated client (`prisma:generate`). Turbo
  wires no generate task, and there is no CI workflow yet.
- **Follow-ups:** the first story that renders session data checks its RSC payload for
  credentials (AC-2 note). `origin_not_allowed` becomes an `errors.<code>` string when a UI first
  shows it. `/<locale>/login`, `/register` and `/dashboard` return 404 until US-01-01/03-web and
  US-00-04-web. A co-located `redirect-by-session.spec.ts` is optional (F8).
- **Not run:** api e2e (web story). The bad-`APP_ORIGIN` start-up was not re-run (file unchanged,
  F4 accepted). Real browser cookie behavior was not exercised; cookies were checked through the
  `cookies()` jar fake and `NextResponse` headers.
