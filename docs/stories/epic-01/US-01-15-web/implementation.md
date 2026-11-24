---
artifact_type: implementation_report
story: US-01-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-15T21:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-15-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 19 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 67528c7c4569 }
feedback:
  - {
      at: 2026-11-15T19:01:31Z,
      from: REVIEW,
      key: implementation_issues,
      path: docs/stories/epic-01/US-01-15-web/review.md,
      version: 1,
    }
---

# US-01-15-web — Implementation

Paths relative to `apps/web/`. Plan row numbers in the first column.

## Changes

| #     | File                                                                      | Change                                                                                                  | AC               |
| ----- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------- |
| 1-3   | `prisma/schema.prisma`, `prisma/migrations/20261115185149_session_access_token_expires_at/migration.sql` | Nullable `access_token_expires_at`; migration created with `--create-only`, reviewed (single `ALTER TABLE "session" ADD COLUMN`), applied locally; client regenerated | AC-1, AC-7 |
| 4-5   | `src/lib/db/database-config.ts`, `src/lib/db/session-repository.ts`       | `BFF_DB_SCHEMA` exported; `accessTokenExpiresAt` on rows; `updateSessionCredentials` removed; `lockSessionRow`, `withLockedSession` (`FOR UPDATE`, `maxWait` 5 s, `timeout` 15 s) | AC-6, AC-7 |
| 6-9   | `src/lib/auth/constants.ts`, `renewal.ts`, `types.ts`, `session.ts`       | `COOKIE_GRACE_SECONDS`; `needsRenewal`; types; `lookupRow` (absent/ended/active); `getSessionCredentials` returns `SessionLookup`; `renewSessionCredentials`; `replaceSessionCredentials` removed; cookie Max-Age plus grace | AC-1, AC-4, AC-6, AC-7 |
| 10    | `src/lib/utils/session-ended.ts`                                          | Shared code constants and `isSessionEndedCode`                                                           | AC-4, AC-5       |
| 11-17 | `src/lib/api/config.ts`, `errors.ts`, `refresh-session.ts`, `live-access-token.ts`, `get-account.ts`, `sign-in.ts`, `session-failure-response.ts` | 5 s timeout; `isSessionEnded`; `refreshSession`; `getLiveAccessToken` (DB failure caught, ends nothing); `getAccount` uses it, one fetch, accepts `session_expired`; sign-in timeout; `sessionFailureResponse` | AC-1-AC-3, AC-5 |
| 18-23 | `src/features/auth/constants.ts`, `utils/internal-return-path.ts`, `utils/session-expired-path.ts`, `hooks/use-session-ended-redirect.ts`, `utils/redirect-by-session.ts`, `utils/require-account.ts` | `RETURN_TO_HEADER`; safe return path (repeats checks on the resolved path); Session Expired path; client hook; proxy forwards `x-return-to` on the request only; `requireAccount` redirects on three codes with `returnTo` | AC-4, AC-5 |
| 24-26 | `src/app/api/auth/sign-in/route.ts`, `src/app/api/session/clear/route.ts`, `src/features/auth/index.ts` | Sign-in stores access expiry (NaN rejected); clear route single `getAccount()` probe; barrel exports `sessionExpiredPath`, `internalReturnPath` | AC-2-AC-4, AC-6, AC-7 |

All TEST_FIRST stubs are replaced. No test file was edited (16 SHA-256 values checked against `tests.md`: all match).

## Deviations from the plan

- Row 12: `isSessionEnded` did not exist yet in `errors.ts`, so it was added rather than modified.
- `withLockedSession`'s `save` takes a named `RenewedRowCredentials` type (same fields as `RenewedCredentials`) so `lib/db` does not import `lib/auth`.
- No other deviation.

### Review v1 fixes (this revision)

- F1 (blocking): `SessionEndedCode` now lives in `src/features/auth/types.ts` as `(typeof SESSION_ENDED_CODES)[number]` (type-only import from `@/lib/utils/session-ended`); `utils/session-expired-path.ts` imports it and its local literal union is gone. No behavior change.
- F2: `refresh-session.ts` guards the `200` body against the generated contract: `RefreshBody = Pick<RefreshSessionResponse, 'accessToken' | 'refreshToken' | 'accessTokenExpiresAt'>` and the field list is typed `(keyof RefreshBody)[]`, so a renamed field fails typecheck. It checks three fields, not four: `RefreshSessionResponse` is `SignInResponseDto`, whose fourth field `sessionExpiresAt` is not used by a refresh (a refresh never changes the row's cap or the cookie `Max-Age`), so it is not required in the body. This is a deviation from plan row 13 ("the four string fields").
- F3: `getLiveAccessToken(now)` passes `now` to `getSessionCredentials(now)`, so row validity and renewal use the same clock. `new Date()` stays after the cookie read: moving it first made the `/[locale]/dashboard` prerender fail (`new Date()` before dynamic data); a comment records this.

## Green run

Re-run after the review v1 fixes (database already migrated; not reset).

| Command                                                  | Exit | Result                                                            |
| -------------------------------------------------------- | ---- | ----------------------------------------------------------------- |
| `pnpm --filter @archipelago/web prisma:generate`         | 0    | Client generated                                                  |
| `pnpm --filter @archipelago/web lint`                    | 0    | No findings                                                       |
| `pnpm --filter @archipelago/web typecheck`               | 0    | No errors                                                         |
| `pnpm --filter @archipelago/web test`                    | 0    | 76 files, 815 tests passed                                        |
| `pnpm --filter @archipelago/web test:int`                | 0    | 4 files, 97 tests passed                                          |
| `pnpm --filter @archipelago/web build`                   | 0    | 17/17 static pages generated (a first build with `new Date()` before the cookie read failed the dashboard prerender; fixed, see F3) |
| `prettier --check` on the four changed files             | 0    | Formatted                                                         |

## Notes for review

- Migration SQL is the single additive column; verify it again per AGENTS.md §7. No drift or reset prompt occurred.
- `git status` shows only intended files; `prettier --write` was run on `src` once by mistake, unrelated files were restored with `git checkout`, and the test hashes were re-verified after.
- The v1 test_gap is resolved by tests.md v2; the build prerender check now passes.
- Render-time `bff.session` write (plan D6) and the F9 transitional deviation are as accepted in the plan.
- Review v1: only `src/features/auth/types.ts`, `utils/session-expired-path.ts`, `src/lib/api/refresh-session.ts` and `src/lib/api/live-access-token.ts` changed; no test file was touched.
