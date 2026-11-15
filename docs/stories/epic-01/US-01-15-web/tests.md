---
artifact_type: tests
story: US-01-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-15T18:56:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 67528c7c4569 }
feedback:
  - {
      at: 2026-11-15T18:54:15Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-15-web/implementation.md,
      version: 1,
    }
---

# US-01-15-web — Tests (TEST_FIRST)

Paths are relative to `apps/web/src`. AC IDs are spec AC IDs (plan matrix). No Next.js API is used
in the tests beyond `NextRequest`/`NextResponse` header behavior of `NextResponse.next({ request })`
(`x-middleware-request-*`, `x-middleware-override-headers`), which the plan cites from
`proxy.md` "Setting Headers". ADR-004: no vectors (plan D10).

Contract assumption (plan D3): `renewSessionCredentials` returns `{ ok: true, data: credentials }`
for both the renewer and the waiter, `F` for a renewal failure, `null` for a missing/ended row.

## Tests

| AC   | Test file                                      | Test name (abridged)                                                                        | Level       |
| ---- | ---------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------- |
| AC-1 | `lib/auth/renewal.spec.ts` (new)               | `needsRenewal` null / 30 000 / 29 999 / 30 001 / 0 / past / 15 min                          | unit        |
| AC-1 | `lib/api/live-access-token.spec.ts` (new)      | fresh → no renewal; stale or null → one renewal with `refreshSession`; new token returned   | unit        |
| AC-1 | `lib/api/get-account.spec.ts`                  | Bearer is the one live token after renewal; `session_*`/`unexpected` pass through, no fetch | unit        |
| AC-1 | `lib/api/refresh-session.spec.ts` (new)        | request shape (POST, body, no-store, signal, no client ip); 200 → Date expiry               | unit        |
| AC-1 | `app/api/session/clear/route.int-spec.ts`      | renews (10 s ahead, null expiry) → account with new Bearer; row pair + expiry; `expires_at` unchanged | integration |
| AC-2 | `lib/api/refresh-session.spec.ts`              | 401 `session_invalid` / `session_expired` returned as is                                    | unit        |
| AC-2 | `lib/api/get-account.spec.ts`                  | both 401 codes after renewal: one fetch, one token call                                     | unit        |
| AC-2 | `lib/api/session-failure-response.spec.ts` (new) | both codes → row delete + `Max-Age=0` cookie + `401 { code }`; others end nothing         | unit        |
| AC-2 | `app/api/session/clear/route.int-spec.ts`      | refresh 401 (both codes) → row deleted, cookie cleared, no `/account`; no second refresh    | integration |
| AC-3 | `lib/api/refresh-session.spec.ts`              | 400, 500, 503, bad body, non-date, network error, `TimeoutError` → `unexpected`; timeout 5000 | unit      |
| AC-3 | `lib/api/get-account.spec.ts`, `sign-in.spec.ts` | `AbortSignal.timeout(5000)` signal in init; `TimeoutError` → `unexpected`                 | unit        |
| AC-3 | `lib/api/live-access-token.spec.ts`            | rejected renewal (DB/lock timeout) → `unexpected`; failures passed through                  | unit        |
| AC-3 | `features/auth/utils/require-account.spec.ts`  | `unexpected`, other 401, 429 → `null`, no redirect                                          | unit        |
| AC-3 | `app/api/session/clear/route.int-spec.ts`      | refresh/account 500, network, timeout, other 401 → dashboard, row identical, no cookie      | integration |
| AC-3 | `lib/auth/session.int-spec.ts`                 | failed `renew` saves nothing (row identical)                                                | integration |
| AC-4 | `lib/auth/session.spec.ts`                     | lookup `absent` / `ended` (empty, malformed, no row, `expires_at == now`) / `active` (−1 ms) | unit       |
| AC-4 | `lib/auth/session.int-spec.ts`                 | same lookup states against the database                                                     | integration |
| AC-4 | `lib/api/live-access-token.spec.ts`            | `absent` → `session_missing`; `ended` → `session_expired`; no renewal                       | unit        |
| AC-4 | `features/auth/utils/session-expired-path.spec.ts` (new) | reason mapping, encoding, `returnTo` omitted for null, both locales               | unit        |
| AC-4 | `features/auth/utils/internal-return-path.spec.ts` (new) | 4 accepted, 14 rejected (incl. encoded dot-segment, backslash, control chars)     | unit        |
| AC-4 | `features/auth/utils/require-account.spec.ts`  | three codes → clear URL with and without `&returnTo=`; maps by code                         | unit        |
| AC-4 | `features/auth/utils/redirect-by-session.spec.ts` (new) | `x-return-to` forwarded, browser value overwritten, redirects unchanged            | unit        |
| AC-4 | `app/api/session/clear/route.int-spec.ts`      | no cookie → login; expired / unknown / malformed / empty cookie → expired; reasons; locale; `returnTo` kept or dropped | integration |
| AC-5 | `features/auth/hooks/use-session-ended-redirect.spec.tsx` (new) | both codes → `replace` with reason + `returnTo`; `session_missing` → login; else `false` | hook |
| AC-5 | `lib/api/session-failure-response.spec.ts`     | `session_missing` → `401`, cookie cleared, no row delete                                     | unit        |
| AC-6 | `lib/auth/session.int-spec.ts`                 | two concurrent renewals: one `renew`, both get new token, row pair/expiry, `expires_at` same | integration |
| AC-6 | `lib/auth/session.int-spec.ts`                 | deleted row / `expires_at <= now` / no or bad cookie → `null`, no `renew`, no write          | integration |
| AC-6 | `lib/api/live-access-token.spec.ts`            | renewal `null` → `session_expired`                                                          | unit        |
| AC-6 | `lib/db/session-repository.int-spec.ts` (new)  | `lockSessionRow` under `search_path = public`; second lock waits for first commit (event order) | integration |
| AC-6 | `lib/auth/session.spec.ts`                     | renew with no/malformed cookie → `null`, no lock, no `renew`                                | unit        |
| AC-7 | `lib/auth/session.spec.ts`                     | `Max-Age` = deadline seconds + 604 800 (1 d, 10 d, 31 d capped, 1 s); `accessTokenExpiresAt` passed to `insertSession`; `< 1 s` guard | unit |
| AC-7 | `lib/auth/session.int-spec.ts`                 | stores expiry; nullable column; seven columns; renewal leaves `expires_at` and cookie alone  | integration |
| AC-7 | `app/api/auth/sign-in/route.int-spec.ts`       | stored expiry equals NestJS value; cookie `Max-Age` cap + 7 d; non-date expiry → 500, nothing written | integration |
| AC-7 | `lib/api/refresh-session.spec.ts`              | unparsable `accessTokenExpiresAt` → `unexpected`                                            | unit        |

Existing tests changed as the plan's Impact table names (`session.spec.ts`, `session.int-spec.ts`,
`get-account.spec.ts`, `require-account.spec.ts`, clear-route int spec, sign-in route int spec).
`replaceSessionCredentials` cases were removed with the function.

## Stubs

Created only so imports resolve. Each throws `not implemented`; IMPLEMENTATION fills them.

- `lib/auth/renewal.ts` (`RENEW_BEFORE_MS`, `needsRenewal`)
- `lib/auth/types.ts` (appended `RenewedCredentials`, `SessionLookup` types only)
- `lib/auth/session.ts` (appended `renewSessionCredentials`; existing behavior untouched)
- `lib/db/session-repository.ts` (appended `lockSessionRow`, `withLockedSession`; untouched otherwise)
- `lib/utils/session-ended.ts` (`SESSION_ENDED_CODES`, `SESSION_MISSING_CODE`, `isSessionEndedCode`)
- `lib/api/refresh-session.ts`, `lib/api/live-access-token.ts`, `lib/api/session-failure-response.ts`
- `features/auth/utils/internal-return-path.ts`, `features/auth/utils/session-expired-path.ts`
- `features/auth/hooks/use-session-ended-redirect.ts`

Not stubbed (left to IMPLEMENTATION): the Prisma column and migration, `NewSession` /
`SessionCredentials` field changes, `SessionRow.accessTokenExpiresAt`. `pnpm typecheck` therefore
reports 3 errors in tests until those types exist (`clear/route.int-spec.ts` seed with
`accessTokenExpiresAt`; `session.spec.ts` reading `.state` of the old return type). New int tests
that need the column (and `session-repository.int-spec.ts`) seed with raw SQL or avoid the column
where possible so only the new-column tests depend on the migration.

## Red run

Environment: `pnpm db:up` (containers already running), `apps/web/.env` present, Prisma client generated.

- `pnpm --filter @archipelago/web test` → exit 1. 106 failed, 709 passed (815). 12 files fail.
  - `not implemented` (stubs): renewal, refresh-session, live-access-token, session-failure-response, internal-return-path, session-expired-path, use-session-ended-redirect, two `session.spec.ts` renew cases.
  - Behavior missing in existing code: `session.spec.ts` (Max-Age without grace, no `SessionLookup`, no `accessTokenExpiresAt` in the stored row), `get-account.spec.ts` (still reads `getSessionCredentials`, no timeout signal, no 401 `session_expired`), `sign-in.spec.ts` (no `AbortSignal.timeout`), `require-account.spec.ts` (no redirect for `session_expired`/`session_missing`, no `returnTo`), `redirect-by-session.spec.ts` (no `x-return-to` header).
- `pnpm --filter @archipelago/web test:int` → exit 1. 47 failed, 50 passed (97). 4 files fail.
  - `session.int-spec.ts`: missing `access_token_expires_at` column (migration absent), old lookup return shape, `renewSessionCredentials` not implemented.
  - `session-repository.int-spec.ts`: `lockSessionRow` not implemented.
  - `sign-in/route.int-spec.ts`: no stored expiry, no cookie grace, non-date expiry still answers 204.
  - `clear/route.int-spec.ts`: redirects go to login/dashboard instead of Session Expired; no refresh call; missing column for seeds with `null` expiry.
- Passing on entry (unchanged behavior, kept as regression guards): existing sign-in route cases, the clear route's "no cookie → login", "valid → dashboard", locale fallback and no-secret-leak cases.

## Green on entry

v1 (first run): none.

v2 re-entry (IMPLEMENTATION `test_gap`): production code is in place, so every test passes on entry.
No test asserts still-missing behavior; the change is a type-only fixture fix.

- `pnpm --filter @archipelago/web typecheck` → exit 0 (was TS2345 in `lib/auth/session.spec.ts`).
- `pnpm --filter @archipelago/web test` → exit 0, 76 files, 815/815 passed.
- `lib/auth/session.spec.ts` › `requireSession` › "resolves to the view without redirecting when the
  session is valid (AC-3d)": green because `requireSession` already resolves a valid row; the
  fixture only lacked the now-required `SessionRow.accessTokenExpiresAt` field.

## Feedback addressed

| Blocking finding (implementation.md v1) | Change |
| --- | --- |
| `session.spec.ts` "resolves to the view … (AC-3d)" fixture lacks `accessTokenExpiresAt` (required `Date \| null` on `SessionRow` per plan.md) → TS2345 in typecheck/build | Added `accessTokenExpiresAt: null` to the `findSessionByHash` mock row. Assertions unchanged. No other test file touched. |

## Test file hashes

| Test file                                                | SHA-256                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `app/api/auth/sign-in/route.int-spec.ts`                 | `e8951199aa231c495385eaf990cf3a90f0de00193dfe67fb97a94deaae557d6f` |
| `app/api/session/clear/route.int-spec.ts`                | `ff90273e846abfc55027919199eba983544d93724c7cf944996b988141bce1e3` |
| `features/auth/utils/require-account.spec.ts`            | `a4047639101bd4889ffcd235b1466becd85131f62c1b624d280ad39f5aa661d4` |
| `lib/api/get-account.spec.ts`                            | `ecd853c822da5c2c6ed6d097adaa51e78aea81c8c28df369c38fb2b4ecceca8b` |
| `lib/api/sign-in.spec.ts`                                | `a00da744fbd00fd3d56469f67313a150f5d7fc3a55acccd9c7f8344e0bfe940b` |
| `lib/auth/session.int-spec.ts`                           | `ad36fe507f30ce11841763652d97e695e5c9841fb02554455de268adcbd925b4` |
| `lib/auth/session.spec.ts`                               | `cda7f81921b43f01383ce7946d76fbc04949e3e2de1fedbbbb8a45322728dac2` |
| `features/auth/hooks/use-session-ended-redirect.spec.tsx` | `24f4763a5b1fe2869ac5f095c5204efa1c7f8f8112eada2e8e7dbd954ab06533` |
| `features/auth/utils/internal-return-path.spec.ts`       | `71166475c776160e228e0bbec4eb8b2534a0da018139ec874463532fd27a12c6` |
| `features/auth/utils/redirect-by-session.spec.ts`        | `0792cd8312a84cdbe954a19e70233a45973936f8d9b088671350fab795f7d27a` |
| `features/auth/utils/session-expired-path.spec.ts`       | `7c7c1a47420de3ec47b6d7ba45c8697ea78fe17b39f0fd0c05310cbc525fad69` |
| `lib/api/live-access-token.spec.ts`                      | `9c9a06d2012aa1140764cbda029804e21a5a68b6de09a2a62c09d506cee2a41f` |
| `lib/api/refresh-session.spec.ts`                        | `cf2ac5c17793a69837046de4395be5e15434c6441f89d0f5679978d780b127ab` |
| `lib/api/session-failure-response.spec.ts`               | `57f5d4fc234cf67b4e6f880b0ef4c054f97e15e734fd2ff398695a6981a78194` |
| `lib/auth/renewal.spec.ts`                               | `a1e1ead77ca842bf2617e0c5e1ef0733f006ccb883a3ed0b9c594d5461e4e2f1` |
| `lib/db/session-repository.int-spec.ts`                  | `69ce6b136205c072ee07feb2aeb6b75340fac9b8687007b0671cfd7d813ba70a` |
