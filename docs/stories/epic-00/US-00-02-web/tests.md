---
artifact_type: test_report
story: US-00-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-13T12:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-02-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-web/plan.md, version: 1 }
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

# US-00-02-web — Tests (TEST_FIRST)

Paths are under `apps/web/`. "int" = `pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`,
`apps/web/.env`, the Prisma client and the `bff` migration, all IMPLEMENTATION work). Next.js
proxy test helpers (`next/experimental/testing/server`) are the ones the existing `src/proxy.spec.ts`
already uses; the proxy contract is `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1a | `src/lib/auth/session-id.spec.ts` | 43-char base64url id; 1000 unique; SHA-256 vector; well-formed check (43 ok; 42, 44, `+`, `/`, `=`, empty, non-ASCII, newline rejected) | unit |
| AC-1a | `src/lib/auth/session-cookie.spec.ts` | exact options, no `domain`, `secure` under every NODE_ENV; `setSessionCookie` | unit |
| AC-1a | `src/lib/auth/session.spec.ts` | `createSession`: Max-Age 864000 / cap 2592000 / floor 1; row stores hash, never raw id; incoming cookie never reused, its hash replaced; malformed/no cookie → no replaced hash | unit |
| AC-1a | `src/lib/auth/session.int-spec.ts` | row under SHA-256 of cookie, raw id nowhere; capped deadline + user; prior row replaced; exactly 6 columns | int |
| AC-1b | `src/lib/auth/session.spec.ts` | 999 ms / now / past reject, no insert, no cookie (with a succeeding control call); 1000 ms accepted | unit |
| AC-1b | `src/lib/auth/session.int-spec.ts` | rejected deadline keeps the old row | int |
| AC-1c | `src/lib/auth/session.int-spec.ts` | credentials replaced, other columns and cookie unchanged; no/malformed/unknown cookie and expired row → `false`, rows unchanged | int |
| AC-1c | `src/lib/auth/session.spec.ts` | malformed cookie → `false`, no repository call | unit |
| AC-2 | `src/lib/auth/session.spec.ts` | view keys exactly `expiresAt`, `userId`; credentials absent from `Set-Cookie` writes | unit |
| AC-2 | `src/lib/auth/server-only.spec.ts` | every non-spec `lib/auth` and `lib/db` file starts with `import 'server-only'` (non-empty list) | unit (static scan) |
| AC-2 | `src/app/api/session/clear/route.int-spec.ts` | empty body; no credential or hash in headers or cookie writes (valid and stale) | int |
| AC-3a | `src/lib/auth/session.spec.ts` | missing/empty/42/44/bad-char cookie → `null`, no DB query; expired (`now` = deadline, past) → `null` | unit |
| AC-3a | `src/lib/auth/session.int-spec.ts` | unknown, deleted → `null`; deadline − 1 ms → view; `now` = deadline → `null` | int |
| AC-3b | `src/lib/auth/session-cookie.spec.ts` | `clearSessionCookie` full attribute set, `maxAge: 0` | unit |
| AC-3b | `src/lib/auth/session.spec.ts` | `endSession` with malformed cookie: no delete, cookie cleared | unit |
| AC-3b | `src/lib/auth/session.int-spec.ts` | row deleted + clearing cookie; no/malformed/unknown cookie → resolves, cleared, other rows intact | int |
| AC-3c | `src/lib/auth/session.spec.ts` | repository rejects → `getSession`, `getSessionCredentials`, `requireSession` reject; no cookie write, no redirect | unit |
| AC-3d | `src/app/api/session/clear/route.int-spec.ts` | stale/unknown → row deleted, cleared, 307 `/<locale>/login`; valid → 307 dashboard, row kept, no `set`; missing/`fr`/`UK`/`//evil.com` → `/en` | int |
| AC-3d | `src/lib/auth/session.spec.ts` | `requireSession('uk')` redirects to `/api/session/clear?locale=uk`; valid → view, no redirect | unit |
| AC-4 | `src/lib/auth/same-origin.spec.ts` | POST/PUT/PATCH/DELETE × (no Origin, `null`, foreign, port, scheme, trailing slash) → 403 `origin_not_allowed`, handler not called; exact origin → handler runs | unit |
| AC-4 | `src/lib/auth/app-origin.spec.ts` | accepts http/https origins; rejects missing, empty, no scheme, ftp, trailing `/`, path, query, non-URL; message names `APP_ORIGIN`, never the value | unit |
| AC-1 | `src/lib/db/database-config.spec.ts` | accepts `bff_user` + `schema=bff`; rejects missing, invalid, other user, `schema=app`, no schema, never echoing password/host; `pgSettings` | unit |
| AC-5 | `src/features/auth/utils/session-paths.spec.ts` | `isPublicPath` / `isAuthPath` tables | unit |
| AC-5 | `src/proxy.spec.ts` (added `proxy session redirects`; existing cases unchanged) | protected + no cookie → 307 login (`/en`, `/uk`, query dropped); `/login`, `/register` + cookie → 307 dashboard; protected + cookie passes; public passes; locale redirect first; wrong-name cookie = no session | unit |
| — | `src/test/test-database-url.spec.ts` | test-database guard (copy of the api cases for `archipelago_bff_test`) | unit |

## Stubs

Created only so tests compile; IMPLEMENTATION fills or replaces them (each throws `not implemented`
unless noted). None of them imports `server-only` yet (the AC-2 scan must fail until it does).

- `src/lib/auth/{session-id,session-cookie,app-origin,same-origin,session}.ts`
- `src/lib/auth/types.ts` (types only, no behavior)
- `src/lib/db/{database-config,prisma,session-repository}.ts` (`prisma.ts` exposes a minimal `PrismaLike` interface; replace with the real `PrismaClient`)
- `src/features/auth/utils/session-paths.ts`, `src/features/auth/index.ts`
- `src/features/auth/constants.ts` (real values; constants only)
- `src/app/api/session/clear/route.ts` (`GET` throws)
- `src/test/test-database-url.ts` (stub; plan row 13)

Test support written for real (not production code; IMPLEMENTATION must not change its behavior):

- `src/test/fake-cookies.ts` (plan row 16, hashed below), `src/test/server-only.ts`, `src/test/test-database.setup.ts`, `src/test/test-database.global-setup.ts`
- `vitest.config.ts` (adds the `server-only` alias, plan row 10), `vitest.config.integration.ts` (plan row 12), `package.json` script `test:int` (plan row 1; the Prisma/pg dependencies of row 1 are left to IMPLEMENTATION)

Not done here (IMPLEMENTATION): Prisma schema, migration, deps, `.env.example`, `proxy.ts`, `instrumentation.ts`, `.gitignore`/eslint changes.

## Red run

`pnpm --filter @archipelago/web test` → exit 1: **Test Files 10 failed | 7 passed; Tests 123 failed | 82 passed** (the passing tests are the existing ones plus the green-on-entry guards below).
Every failure of a new test is `Error: not implemented` (stub) or an assertion on the missing behavior
(`expected 'not implemented' to match /APP_ORIGIN/`, `expected 200 to be 307` in `proxy.spec.ts`,
`expected 'export function …' to be "import 'server-only';"` in `server-only.spec.ts`). No import, syntax or setup error.

Failing groups: `session-id` 13, `session-cookie` 6, `session` 23, `same-origin` 28, `app-origin` 10,
`database-config` 7, `test-database-url` 7, `session-paths` 11, `server-only` 9, `proxy.spec` 6 new.

Int run: `pnpm --filter @archipelago/web test:int` cannot start yet (exit 1): its config calls the
`testDatabaseUrl` stub, and `prisma migrate deploy` needs the Prisma dependency and migration. This
is IMPLEMENTATION work (plan rows 1-4, 12-14), not a test defect. To prove the 26 int tests fail for
the right reason, they were run once with a temporary config (deleted afterwards) that dropped the global
setup and setup files: **26 failed, 0 passed**, all `Error: not implemented` from the `getPrisma` / `createSession` / `GET` stubs.
The int tests were therefore not run against a database.

`pnpm --filter @archipelago/web typecheck` passes (stubs have the planned signatures); `pnpm lint` gives 0 errors and
28 `no-unused-vars` warnings, all on stub parameters.

## Green on entry

Tests that pass now because they pin behavior that already exists and must stay (regression guards, not new behavior):

- `src/lib/auth/server-only.spec.ts` "scans a non-empty list ..." (guards the scan itself).
- `src/proxy.spec.ts`: "passes a protected page through with a session cookie", "passes public /en, /en/login, /en/register through without a session cookie", "keeps the locale redirect first ..." (the current proxy passes these; they fail only if the new redirects over-reach).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/lib/auth/app-origin.spec.ts` | 9e62b573fdb3769569cf6340e3fb934e9d204be18fe7abf276d2071f6102ace7 |
| `apps/web/src/lib/auth/same-origin.spec.ts` | 0c30846a374bba65e14bb3f558dd5b7e136b3f99e5d5671fa81dfe5e128f7880 |
| `apps/web/src/lib/auth/server-only.spec.ts` | bd9ee54cd957774d04310156f97368a3dd8c8d860903269125af019ed4815f17 |
| `apps/web/src/lib/auth/session-cookie.spec.ts` | b402b122fa60bc901f9888b8b01e44f035c3ce5e6e3a0a23adb40d9330f9d58d |
| `apps/web/src/lib/auth/session-id.spec.ts` | 9a92326fc1e575375f6605346f07915c456e2d97d0cb9f1a98bf96a8186b8701 |
| `apps/web/src/lib/auth/session.spec.ts` | 5207906ca70f9959ac21ae1b784172880505f28b6d64d5d8545067613829c8bc |
| `apps/web/src/lib/auth/session.int-spec.ts` | 5ae64d0ec48bd33b4284558038933279880821ebb4d07b52c3035c4dcfdf8dff |
| `apps/web/src/lib/db/database-config.spec.ts` | a1fe49195c92e03bd2ae4848191f5c17decc318ccdee2a552c143b14fd52c883 |
| `apps/web/src/test/test-database-url.spec.ts` | 42883d1fbb62e0ebdf706689ce7ed81ef88370ba2946182b462dff41337ebc32 |
| `apps/web/src/test/fake-cookies.ts` | d64dfc5935b39c1f72457d27802015e270b8f831de5c72d20b1419e35e0a629f |
| `apps/web/src/features/auth/utils/session-paths.spec.ts` | 73eaebf1bc77b30f6581a3f811fe9e6230ae9b892aa99d5fa6f649e5358511a9 |
| `apps/web/src/app/api/session/clear/route.int-spec.ts` | a18fdf76da30f79df785619a75eb0e202ebac89e672da57393f7e493b7d86288 |
| `apps/web/src/proxy.spec.ts` | d0f5a86851bf433e7e25cec7adb9236fd82c946509072cd918fffbbef021403c |
