---
artifact_type: test_report
story: US-01-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-22T18:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
feedback:
  - {
      at: 2026-11-22T17:56:27Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-06-web/implementation.md,
      version: 1,
    }
---

# US-01-06-web — Test report

All paths are under `apps/web/`. Spec ACs: AC-1 … AC-7 (story AC mapping in plan "AC → test matrix").

## Feedback addressed

| Blocking finding (IMPLEMENTATION `test_gap`, implementation.md v1)                                                                                             | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verify-email.spec.tsx` `ACCOUNT_LINE.en` (`request a new verification link on your Account page`) does not match the approved `auth.verifyEmail.invalid.text` | Confirmed against spec.md v1 i18n table: `expired.text` = "…You can request a new verification link on your Account page.", `invalid.text` = "…You can request a new one on your Account page." `ACCOUNT_LINE.en` is now `on your Account page`, the common suffix of both, as the uk pattern (`сторінці «Акаунт»`) already was. No other en/uk string contains it, so the `hasAccountLine: false` row (signed-in verified → Email Already Verified) still checks absence. No other test, production code or approved string changed. |

## Tests

| AC             | Test file                                                     | Test name (summary)                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Level         |
| -------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| AC-1           | `src/features/auth/utils/session-paths.spec.ts`               | `/verify-email` public, not an auth path                                                                                                                                                                                                                                                                                                                                                                                                                                          | unit          |
| AC-1           | `src/features/auth/utils/redirect-by-session.spec.ts`         | `/en`, `/uk` `verify-email?token=x` pass through with and without the cookie                                                                                                                                                                                                                                                                                                                                                                                                      | unit          |
| AC-1, AC-2     | `src/features/auth/schemas/verify-email-query-schema.spec.ts` | token kept unchanged (43 chars, 1, 2000, spaces, Unicode); `''`/missing/array/number/null → `undefined`; other keys stripped                                                                                                                                                                                                                                                                                                                                                      | unit          |
| AC-1, 2, 4–6   | `src/features/auth/utils/verify-email-view.spec.ts`           | every row of the view table, missing token × 3 viewers, impossible signed-out+verified input                                                                                                                                                                                                                                                                                                                                                                                      | unit          |
| AC-3–AC-6      | `src/features/auth/utils/verify-outcome.spec.ts`              | 204, both 422 codes, 422 unknown/no body/non-string code/array, 400, 403, 500, 200, 401, non-422 with a 422 code                                                                                                                                                                                                                                                                                                                                                                  | unit          |
| AC-3, AC-7     | `src/features/auth/utils/parse-verify-email-body.spec.ts`     | `{token}` rebuilt, empty token kept, Unicode unchanged, extra keys dropped; null/undefined/array/{}/non-string → `null`                                                                                                                                                                                                                                                                                                                                                           | unit          |
| AC-4, 5, 7     | `src/features/auth/utils/read-verify-viewer.spec.ts`          | ok × `emailVerified` true/false; four failure codes and a throw → signed out; no `redirect`, no `headers`                                                                                                                                                                                                                                                                                                                                                                         | unit          |
| AC-1–AC-7      | `src/features/auth/components/verify-email.spec.tsx`          | ready state, missing token (3 forms × 3 viewers), verifying state, one POST on repeat clicks/Enter/Space, no `mode` (D4), 204 × 3 viewers, both 422 codes × 3 viewers, 6 server-error causes, Try Again (same token, heading stays while pending, lock), refocus on a repeated error, focus only after an answer, `replaceState` once after final results (en/uk) and never after a server error, no external `src`/`href`, every icon `aria-hidden`, no resend control, uk texts | component     |
| AC-1, 4, 5     | `src/features/auth/components/verify-email-gate.spec.tsx`     | gate renders `VerifyEmail` with the same `query` and the viewer (3 viewers)                                                                                                                                                                                                                                                                                                                                                                                                       | component     |
| AC-1           | `src/features/auth/components/verify-email-fallback.spec.tsx` | `role="status"` with the en / uk loading text                                                                                                                                                                                                                                                                                                                                                                                                                                     | component     |
| AC-1, AC-2     | `src/app/[locale]/(public)/verify-email/page.spec.tsx`        | en/uk metadata title, `notFound` for an unknown locale, `Suspense` + `VerifyEmailFallback(locale)` + `VerifyEmailGate` with the same unawaited `searchParams`                                                                                                                                                                                                                                                                                                                     | component     |
| AC-3–AC-7      | `src/app/api/auth/verify-email/route.spec.ts`                 | 403 for foreign/missing/null Origin (adapter not called); malformed JSON/`{}`/non-string/array → 422 invalid (adapter not called); extra keys dropped; 204/422/500 pass-through; no cookie, no token in body, no log                                                                                                                                                                                                                                                              | route handler |
| AC-3–AC-7      | `src/lib/api/verify-email.spec.ts`                            | URL, POST, body `{token}` exactly, no Authorization/cookie/X-Client-Ip, `no-store`, 5000 ms signal; 204, 422×2, 400 `validation_failed` ×3 → 422 invalid, other statuses/rejections → unexpected; no logging, no token in result                                                                                                                                                                                                                                                  | unit          |
| AC-7           | `next.config.spec.ts`                                         | `headers()` has `Referrer-Policy: no-referrer` for `/:locale/verify-email`; existing flags kept                                                                                                                                                                                                                                                                                                                                                                                   | unit          |
| AC-4, AC-5     | `src/lib/api/get-account.spec.ts`                             | 200 → `{ fullName, emailVerified }` (true/false, no email); `emailVerified` missing/null/string/number → unexpected                                                                                                                                                                                                                                                                                                                                                               | unit          |
| regression     | `src/features/auth/utils/require-account.spec.ts`             | fixture gains `emailVerified: true`; `toEqual({ fullName })` unchanged                                                                                                                                                                                                                                                                                                                                                                                                            | unit          |
| all / boundary | `messages.spec.ts`, `server-only.spec.ts` (existing)          | not edited; they cover the new `auth.verifyEmail` keys and `lib/api/verify-email.ts` once IMPLEMENTATION adds them                                                                                                                                                                                                                                                                                                                                                                | unit          |

Not automated (stated reason, plan "AC → test matrix"): real-browser `Origin` behavior under `no-referrer` (D4); jsdom mocks `fetch`. Manual check stays in plan "Checks".

Existing tests changed (plan "Impact", behavior change, not concealment): `get-account.spec.ts` (the "returns only fullName" expectation widens), `require-account.spec.ts` (fixture only; assertions unchanged).

Added to existing spec files: `session-paths.spec.ts`, `redirect-by-session.spec.ts` (new `describe` blocks only).

## Stubs

Files created only so tests compile (`not implemented` throw), to be replaced by IMPLEMENTATION:

- `src/features/auth/schemas/verify-email-query-schema.ts` (`z.custom` that throws)
- `src/features/auth/utils/verify-outcome.ts`, `verify-email-view.ts`, `parse-verify-email-body.ts`, `read-verify-viewer.ts`
- `src/features/auth/components/verify-email.tsx` (exports `VerifyEmailProps`), `verify-email-gate.tsx`, `verify-email-fallback.tsx`
- `src/lib/api/verify-email.ts` (`verifyEmail` throws; `invalidLink` already holds its final value)
- `src/app/api/auth/verify-email/route.ts` (`POST` throws)
- `src/app/[locale]/(public)/verify-email/page.tsx` (`generateMetadata` and default export throw)
- `src/features/auth/types.ts`: the four spec types appended (`VerifyViewer`, `VerifyOutcome`, `VerifyEmailView`, `VerifyEmailAction`); `VerifyEmailQuery` is not added yet.

Config change needed so a test can run (plan row 20, applied now): `vitest.config.ts` `include` gains `'next.config.spec.ts'`.

Not stubbed, left to IMPLEMENTATION: `use-verify-email.ts`, `verify-email-body-schema.ts`, `features/auth/index.ts` exports, `constants.ts` (`PUBLIC_PATHS`), `get-account.ts`, `next.config.ts`, `components.css`, `session-expired/page.tsx`, i18n messages (`auth.verifyEmail`).

Typecheck note: `pnpm exec tsc --noEmit` reports 2 errors until `get-account.ts` is widened (IMPLEMENTATION, plan row 17): `emailVerified` in the `getAccount` mock data in `require-account.spec.ts` and `read-verify-viewer.spec.ts`. Lint (`eslint`) and `prettier` are clean on every touched file.

## Red run

### Re-entry run (v2, 2026-11-22)

Command: `pnpm exec vitest run` in `apps/web`. Exit code: 0. Test files: 115 passed (115). Tests: 1464 passed (1464). The implementation exists, so no test is red; the three fixed tests are listed under Green on entry. `prettier --check` and `eslint` clean on `verify-email.spec.tsx`.

### Initial run (v1)

Command: `pnpm exec vitest run` in `apps/web` (equivalent to `pnpm --filter @archipelago/web test`).
Exit code: 1. Test files: 15 failed, 100 passed (115). Tests: 166 failed, 1298 passed (1464). Every previously existing test outside the changed files still passes.

Failing for the right reason:

- All tests of `verify-outcome`, `verify-email-view`, `parse-verify-email-body`, `read-verify-viewer`, `verify-email-query-schema`, `verify-email.spec.tsx` (42), `verify-email-gate`, `verify-email-fallback`, `page.spec.tsx` (6), `route.spec.ts` (15) and `lib/api/verify-email.spec.ts` (23): `Error: not implemented` from the stub.
- `next.config.spec.ts` "sets Referrer-Policy …": `expected [] to deep equally contain …` (no `headers()` yet).
- `get-account.spec.ts` (6 tests): the result lacks `emailVerified` / a 200 without a boolean `emailVerified` is accepted.
- `session-paths.spec.ts` "/verify-email is public: true" and `redirect-by-session.spec.ts` "passes /en|uk/verify-email?token=x through with cookie=false": `/verify-email` is not in `PUBLIC_PATHS` yet (without the cookie the proxy redirects to login).

## Green on entry

Re-entry v2 — the three tests the `test_gap` named pass now because the implementation already renders the approved `expired.text` / `invalid.text`; they failed before only because of the wrong pattern:

- `verify-email.spec.tsx` "shows Invalid with Continue to App for a signed-in unverified visitor (AC-2)"
- `verify-email.spec.tsx` "VerifyEmail expired and invalid (AC-5) › invalid › signed out (AC-5)"
- `verify-email.spec.tsx` "VerifyEmail expired and invalid (AC-5) › invalid › signed in unverified (AC-5)"

All other tests are unchanged and pass against the implementation (implementation.md v1).

Initial run (v1) — pass now, kept as regression guards, each with the reason:

- `lib/api/verify-email.spec.ts` "exports invalidLink …": the stub already holds the final constant.
- `next.config.spec.ts` "keeps the existing flags": `reactCompiler` and `cacheComponents` are already set.
- `session-paths.spec.ts`: `/verify-email/x` not public, `/Verify-Email` not public, `/verify-email` not an auth path (existing behavior that must stay).
- `redirect-by-session.spec.ts`: `/en|uk/verify-email?token=x` with the cookie (an unlisted path with a cookie already passes through; it must stay a pass-through after the path becomes public).
- `require-account.spec.ts` (11): fixture-only change, behavior already returns `{ fullName }`.
- The first nine `get-account.spec.ts` tests and the other existing cases.

## Test file hashes

| Test file                                                              | SHA-256                                                          |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/next.config.spec.ts`                                         | 7bc04253874ea3a6dca9981d51707b149a8c5715497e946f9c5456015256f9e2 |
| `apps/web/src/app/[locale]/(public)/verify-email/page.spec.tsx`        | 6b763c3f025516df81176dda4965c071731177de6bf3410ccda510bb4255fe05 |
| `apps/web/src/app/api/auth/verify-email/route.spec.ts`                 | 9735b2e3f6592a747f580accfa85ff969ecc5f7c16075b35dc46d07b1b084f75 |
| `apps/web/src/features/auth/components/verify-email-fallback.spec.tsx` | f3006a7853f229d3e16779eec12232375d47bbbce7fc810b0ff084cacf28695a |
| `apps/web/src/features/auth/components/verify-email-gate.spec.tsx`     | b4b7acd2b600653e0bf1cd0604e96f98a3ce03300aa0510f6cf5afae59ca93a3 |
| `apps/web/src/features/auth/components/verify-email.spec.tsx`          | 7d68733a9863a76fb7c6643dfa514f7dd647fcc3ed2a78eea514b6045f499474 |
| `apps/web/src/features/auth/schemas/verify-email-query-schema.spec.ts` | 06686de07768c8fd28743967f93271cccc974b955f22f21786d1b6c2fcf7da2f |
| `apps/web/src/features/auth/utils/parse-verify-email-body.spec.ts`     | 10466deff21563976b80b907cdce49dd26806f51c51bbf72af191bf6a0a3029f |
| `apps/web/src/features/auth/utils/read-verify-viewer.spec.ts`          | 7d51018b6a34d7e1a2fdb6e88ba8d7cd6e886e57490d714205199afda69fadf4 |
| `apps/web/src/features/auth/utils/redirect-by-session.spec.ts`         | 7af08a00187d5ac1fadda982a7e6a5eb938f38c225fab411895de92e75bbfb88 |
| `apps/web/src/features/auth/utils/require-account.spec.ts`             | dd7e46eca337c233b76e70bb9d49d8f0c665ed9b16db870034a973a5c094d5cc |
| `apps/web/src/features/auth/utils/session-paths.spec.ts`               | e79ac81ed5fccb217c75270cbc545f6a79c4d07cd1ba8187ea227b7ef1c270e7 |
| `apps/web/src/features/auth/utils/verify-email-view.spec.ts`           | 01e94726cd8025801c9749cef2040b91aa0813713665f1295946bdce2db33252 |
| `apps/web/src/features/auth/utils/verify-outcome.spec.ts`              | a86525d954a766e352d2f66d20f802ac026831f939ad91d4a3b5652c7a13e1e3 |
| `apps/web/src/lib/api/get-account.spec.ts`                             | 286ea7e0a7922e2d725955758621738f5ac17e614db9d0de68645928bec26c8f |
| `apps/web/src/lib/api/verify-email.spec.ts`                            | c1ee2248764e14a63942e514e4b9bfe7c9f730e9ec7d812d279a55fa166912ab |
