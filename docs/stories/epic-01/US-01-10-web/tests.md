---
artifact_type: test_report
story: US-01-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-23T17:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 56491240d762 }
feedback: # only after a re-entry; not an input, never checked for staleness
  - {
      at: 2026-11-23T17:52:50Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-10-web/implementation.md,
      version: 1,
    }
---

# US-01-10-web — Tests (TEST_FIRST)

Paths are under `apps/web/`. Every vector rule iterates `@archipelago/shared/validation-vectors`
(ADR-004); no case is copied. Toast specs dismiss all toasts in `afterEach` (web-patterns §12).
Token and password strings in route and adapter specs carry `SECRET`.

## Tests

| AC               | Test file                                                           | Test name (summary)                                                                                                                                                                                                                                                                     | Level         |
| ---------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| AC-1, AC-6       | `src/features/auth/schemas/confirm-password-reset-schema.spec.ts`   | Form and body schema: every `passwordVectors` / `passwordConfirmationVectors` accept and reject, combined errors, `is_string`, untrimmed output; body `token` 1 / 1024 / 512 emoji / `' a '` accepted, `''` / 1025 / 512 emoji + `a` / number / missing rejected, unknown keys stripped | unit          |
| AC-1             | `src/features/auth/schemas/register-schema.spec.ts` (unchanged)     | Regression guard for the moved rules; passes now and must stay green                                                                                                                                                                                                                    | unit          |
| AC-1             | `src/features/auth/components/reset-password.spec.tsx`              | Form content (en / uk), tab order, checklist describes New password, Show/Hide, rows turn met, empty submit, mismatch, edit clears only that field, server `fieldErrors` under both fields with focus                                                                                   | component     |
| AC-1, AC-2, AC-4 | `src/features/auth/hooks/use-reset-password-form.spec.tsx`          | Posted body, mismatch text, server field errors as text, checklist state                                                                                                                                                                                                                | component     |
| AC-2             | `src/features/auth/utils/password-updated-path.spec.ts`             | `en` / `uk` → `/<locale>/login?password-updated=1`                                                                                                                                                                                                                                      | unit          |
| AC-2             | `src/features/auth/schemas/login-query-schema.spec.ts`              | `password-updated`: only `'1'` kept; both flags kept                                                                                                                                                                                                                                    | unit          |
| AC-2             | `src/features/auth/components/login-notice.spec.tsx`                | `password-updated=1` en / uk status with hidden icon; both flags → one status with the password-updated text; `0` / repeated → nothing (signed-out cases unchanged)                                                                                                                     | component     |
| AC-2             | `src/features/auth/hooks/use-reset-password-form.spec.tsx`          | `204` → `router.replace('/en/login?password-updated=1')` once, stays loading, no second request; failures never navigate                                                                                                                                                                | component     |
| AC-2             | `src/app/[locale]/(auth)/login/page.spec.tsx`                       | Existing assertions now against `LoginNotice` (unawaited promise, `Suspense` null fallback, order)                                                                                                                                                                                      | unit          |
| AC-2, AC-7       | `src/app/api/auth/password-reset/confirm/route.spec.ts`             | `204` → session ended once; refresh token revoked after it (call order); `null` / throw → no revoke, `204`; failures touch nothing                                                                                                                                                      | route handler |
| AC-7             | `src/app/api/auth/password-reset/confirm/route.int-spec.ts`         | Real `bff.session`: row 0 when the revoke runs, body `{ refreshToken }`, cookies cleared, `204`; revoke `500` / timeout / network → `204`; no cookie; `deleteLockedSession` fails; refused confirm leaves row and cookie                                                                | integration   |
| AC-3             | `src/features/auth/utils/confirm-password-reset-outcome.spec.ts`    | Code → kind mapping, `field_errors` keeps two keys, malformed / unknown / non-object → `unexpected`                                                                                                                                                                                     | unit          |
| AC-3             | `src/features/auth/schemas/token-query-schema.spec.ts` (renamed)    | Existing verify-email token cases under the new name                                                                                                                                                                                                                                    | unit          |
| AC-3             | `src/features/auth/components/reset-password.spec.tsx`              | `422` expired / invalid → view, heading focus, `replaceState`, links, hidden icons; no / empty / repeated token → invalid view at once, no `fetch`, focus stays on `body`; uk expired view                                                                                              | component     |
| AC-3             | `src/features/auth/hooks/use-reset-password-form.spec.tsx`          | `onLinkFailure('link_expired' \| 'link_invalid')`, no toast                                                                                                                                                                                                                             | component     |
| AC-4             | `src/features/auth/hooks/use-reset-password-form.spec.tsx`          | Three synchronous submits → one `fetch`; `500` / unknown code / non-JSON / rejection → one destructive toast, lock released, retry sends; earlier toast dismissed before the next                                                                                                       | component     |
| AC-4             | `src/features/auth/components/reset-password.spec.tsx`              | Pending request: "Updating…", button disabled, fields visible, one request; errors → toast, values kept, focus on New password, retry                                                                                                                                                   | component     |
| AC-5             | `next.config.spec.ts`                                               | `Referrer-Policy: no-referrer` rule for `/:locale/reset-password`, verify-email rule kept                                                                                                                                                                                               | unit          |
| AC-5             | `src/features/auth/utils/session-paths.spec.ts`                     | Public at exactly `/reset-password`, not an auth path                                                                                                                                                                                                                                   | unit          |
| AC-5             | `src/features/auth/utils/redirect-by-session.spec.ts`               | Pass-through with and without cookie, `x-return-to` forwarded                                                                                                                                                                                                                           | unit          |
| AC-5             | `src/proxy.spec.ts`                                                 | Pass-through with and without cookie in en / uk; locale-less path gets `/en` with the query kept                                                                                                                                                                                        | unit          |
| AC-5             | `src/app/[locale]/(public)/reset-password/page.spec.tsx`            | Titles en / uk, `fr` → `notFound`, `Suspense` with `p role="status"` fallback `common.loading`, same unawaited `query`                                                                                                                                                                  | unit          |
| AC-6             | `src/features/auth/utils/parse-confirm-password-reset-body.spec.ts` | D3 precedence: rebuilt body, no trimming, bad token → `link_invalid` even with bad passwords, non-object → `validation_failed`, first code per field, mismatch                                                                                                                          | unit          |
| AC-6             | `src/lib/api/confirm-password-reset.spec.ts`                        | URL, `POST`, JSON, exactly three fields, `no-store`, `AbortSignal.timeout(5000)`, no `X-Client-Ip`; full mapping table; never throws, one call, no log                                                                                                                                  | unit          |
| AC-6             | `src/app/api/auth/password-reset/confirm/route.spec.ts`             | Origin guard; unreadable / non-object → `400`; bad token → `422 link_invalid` with no call; password errors → `400` `fieldErrors`; only three fields forwarded; failures passed through; no token or password in answer or logs                                                         | route handler |

Covered, not re-tested (plan): `src/lib/auth/server-only.spec.ts` scans `lib/api` and picks up the
adapter stub; `utils/messages.spec.ts` checks en / uk key parity once IMPLEMENTATION adds the keys.

## Stubs

Files created only so tests compile and fail with `not implemented`. IMPLEMENTATION fills or
replaces them (plan row in brackets) and deletes any stub that a `git mv` target replaces.

| File                                                                 | Stub                                                                                                                                                                    |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/auth/schemas/confirm-password-reset-schema.ts` [#3]    | Both schemas are `z.custom(...)` that throws on parse                                                                                                                   |
| `src/features/auth/schemas/token-query-schema.ts` [#4]               | Re-export of `verifyEmailQuerySchema` as `tokenQuerySchema`. Delete it, then `git mv verify-email-query-schema.ts token-query-schema.ts`                                |
| `src/features/auth/components/login-notice.tsx` [#18]                | Re-export of `SignedOutNotice` as `LoginNotice`. Delete it, then `git mv signed-out-notice.tsx login-notice.tsx`                                                        |
| `src/features/auth/utils/confirm-password-reset-outcome.ts` [#10]    | Throws                                                                                                                                                                  |
| `src/features/auth/utils/parse-confirm-password-reset-body.ts` [#11] | Throws                                                                                                                                                                  |
| `src/features/auth/utils/password-updated-path.ts` [#12]             | Throws                                                                                                                                                                  |
| `src/features/auth/hooks/use-reset-password-form.ts` [#15]           | Throws. **Signature chosen here:** `useResetPasswordForm({ token, onLinkFailure })` returning `{ register, fieldErrors, passwordChecks, isLoading, onSubmit }`          |
| `src/features/auth/components/reset-password.tsx` [#17]              | `ResetPassword({ query })` throws                                                                                                                                       |
| `src/lib/api/confirm-password-reset.ts` [#26]                        | `confirmPasswordReset` throws; `invalidResetLink` already has its final value                                                                                           |
| `src/app/api/auth/password-reset/confirm/route.ts` [#27]             | `POST` throws (no `withSameOrigin`, so the origin tests are red too)                                                                                                    |
| `src/app/[locale]/(public)/reset-password/page.tsx` [#24]            | `generateMetadata` and the page throw                                                                                                                                   |
| `src/features/auth/types.ts` [#8] (modified)                         | Appended `ConfirmPasswordResetValues`, `ConfirmPasswordResetBody`, `ConfirmPasswordResetFailure`, `ConfirmPasswordResetOutcome`, `ConfirmPasswordResetParse` types only |

Renames done in TEST_FIRST with `git mv` (staged by git, not committed): `verify-email-query-schema.spec.ts`
→ `token-query-schema.spec.ts`, `signed-out-notice.spec.tsx` → `login-notice.spec.tsx` (plan #5, #19).
`login/page.spec.tsx` (#23) is edited. IMPLEMENTATION still has to update `login/page.tsx`,
`use-verify-email.ts`, `index.ts`, `constants.ts`, `login-query-schema.ts`, `next.config.ts` and the
messages.

## Red run

Commands (from the repository root), environment: local, PostgreSQL 18.6 container `archipelago-postgres-1` up,
`pnpm --filter @archipelago/web prisma:generate` done.

- `pnpm --filter @archipelago/web test` (`vitest run`): exit 1, 209 failed, 1951 passed, 2160 total.
  All 209 failures are in the new or changed specs below; no unrelated spec fails, and none fails
  from a syntax, import or setup error.
- `pnpm --filter @archipelago/web test:int`: exit 1, 10 failed (all in `route.int-spec.ts`,
  `Error: not implemented` from the stub `POST`), 165 passed (existing integration specs unchanged).
- `pnpm --filter @archipelago/web lint`: clean. `pnpm --filter @archipelago/web typecheck`: clean.

| Spec                                        | Failed | Reason                                                                                            |
| ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------- |
| `confirm-password-reset-schema.spec.ts`     | 61     | stub schema throws `not implemented`                                                              |
| `confirm-password-reset-outcome.spec.ts`    | 20     | stub throws                                                                                       |
| `parse-confirm-password-reset-body.spec.ts` | 15     | stub throws                                                                                       |
| `password-updated-path.spec.ts`             | 2      | stub throws                                                                                       |
| `confirm-password-reset.spec.ts` (lib/api)  | 24     | stub throws                                                                                       |
| `route.spec.ts` (confirm)                   | 27     | stub `POST` throws                                                                                |
| `route.int-spec.ts` (confirm)               | 10     | stub `POST` throws                                                                                |
| `reset-password.spec.tsx`                   | 21     | stub component throws on render                                                                   |
| `use-reset-password-form.spec.tsx`          | 16     | stub hook throws                                                                                  |
| `(public)/reset-password/page.spec.tsx`     | 6      | stub page and `generateMetadata` throw (the `fr` case expects `NEXT_NOT_FOUND`)                   |
| `login-notice.spec.tsx`                     | 4      | `password-updated` is not rendered (3 status / text cases and the "shows for 1" half of the fold) |
| `login-query-schema.spec.ts`                | 2      | `password-updated` key missing from the schema                                                    |
| `login/page.spec.tsx`                       | 2      | the page still renders `SignedOutNotice`, not `LoginNotice`                                       |
| `redirect-by-session.spec.ts`               | 3      | `/reset-password` is not public: no cookie → redirect to Login                                    |
| `session-paths.spec.ts`                     | 2      | `/reset-password` not in `PUBLIC_PATHS`                                                           |
| `proxy.spec.ts`                             | 3      | same: no-cookie request redirected to `/<locale>/login`                                           |
| `next.config.spec.ts`                       | 1      | no `Referrer-Policy` rule for `/:locale/reset-password`                                           |

Passing on entry by design (not new behavior): the renamed `token-query-schema.spec.ts` (re-export
stub; pure rename, same cases), the signed-out cases of `login-notice.spec.tsx`, the six unchanged
assertions of `login/page.spec.tsx`, and the existing cases of every modified file. Negative
boundaries that hold before the feature exists (for example `password-updated=0` → `undefined`) are
folded into one test with the positive case, so each new test fails.

## Green on entry

Re-entry 2026-11-23T17:52:50Z (`test_gap` from IMPLEMENTATION, `implementation.md` v1). The two
tests `confirmPasswordResetSchema vectors > reports is_string for a missing password and adds no
matches_password (AC-1)` and the same test under `confirmPasswordResetBodySchema vectors` passed
`{ ...base, password: undefined }`, which also omits `passwordConfirmation`; spec.md v3 §Form
(`passwordConfirmationField`: `is_string`) requires `is_string` on that field too, so the expected
`{ password: ['is_string'] }` could not hold. Fixed to `{ ...base, ...valid, password: undefined }`,
matching `register-schema.spec.ts`. No other test changed.

Both fixed tests are green on entry: the production schema (already implemented) reports only
`is_string` on `password` and skips `matches_password` when the password is not a string, as the
spec requires. Re-run: `pnpm --filter @archipelago/web test` exit 0, 148 files, 2160 passed;
`pnpm --filter @archipelago/web lint` exit 0; `pnpm --filter @archipelago/web typecheck` exit 0.
`test:int` not re-run (no integration spec changed).

## Notes for the plan and the next stages (non-blocking)

- Plan matrix AC-1 says an empty submit shows text errors under **both** fields. With both fields
  empty the confirmation equals the password, so only New password fails (as in
  `register-form.spec.tsx`). The spec asserts that: an empty submit fails New password only; the
  mismatch is a separate test.
- The plan does not give the arguments of `useResetPasswordForm`. The tests fix them as
  `{ token, onLinkFailure }` (the same two props `ResetPasswordForm` receives).
- `route.int-spec.ts` mocks `fetch` per URL; the row count is read inside the sign-out mock to prove
  delete-before-revoke.
- Manual checks from the plan (sign in, open a reset link, Login notice instead of Dashboard; `pnpm build`
  prerender; `git grep` for the old names) are not covered by tests and stay for REVIEW.

## Test file hashes

| Test file                                                                    | SHA-256                                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/next.config.spec.ts`                                               | 4136e657944b10eb6ec5c0bcd14eb79f0c5abdac52aa9947e16b8e29de19c8f1 |
| `apps/web/src/app/[locale]/(auth)/login/page.spec.tsx`                       | c9026fadbe0945fd4ee754c8706db9f5501cacf38a7f02c40519ab5a0fca5e94 |
| `apps/web/src/app/[locale]/(public)/reset-password/page.spec.tsx`            | 0f8562ed3fd7279159c7b79e8e7172cfa5c740287d32bb58cf88fd6e87f9b2b6 |
| `apps/web/src/app/api/auth/password-reset/confirm/route.spec.ts`             | 37f3995316cf6a9c556147b28bc830b4c322b2818f9907d5e52b21ac88f16dc3 |
| `apps/web/src/app/api/auth/password-reset/confirm/route.int-spec.ts`         | 484d703ff0e6d2d2e04c7f79b4b94af91faa8cdd6a7da8d3bb94f89d137b56b2 |
| `apps/web/src/features/auth/components/login-notice.spec.tsx`                | 16be21980ee08cd1dd23b5a32dacaf393a39497f30aebaaf81d42df5cc81fff8 |
| `apps/web/src/features/auth/components/reset-password.spec.tsx`              | baae4d8a0c70313c6cd8a3e80951860e82ad77e475c979a9758fd578589dbdf2 |
| `apps/web/src/features/auth/hooks/use-reset-password-form.spec.tsx`          | 0f674ff2935be82811fb1f836ccf74ed23adef23f6b225fca93b85dbd05d344d |
| `apps/web/src/features/auth/schemas/confirm-password-reset-schema.spec.ts`   | 7efa38984d9abc2f1d0c062ea7d3ab5172a974eb01f32b31080a0bb8e0e9e5ca |
| `apps/web/src/features/auth/schemas/login-query-schema.spec.ts`              | 2420a044c1a99c8b3a3262b32239b0d612df2c60f812c83af70d872f8d30234d |
| `apps/web/src/features/auth/schemas/token-query-schema.spec.ts`              | 880f34123e12502d58228ceb7383f4e3233169ec74182dd5e6c9b17b90ad6030 |
| `apps/web/src/features/auth/utils/confirm-password-reset-outcome.spec.ts`    | 961593d9ba32d8b446d876b6e07ec80e11d4b73cfeab653604a9e3e8be2cf345 |
| `apps/web/src/features/auth/utils/parse-confirm-password-reset-body.spec.ts` | 63b65b9335f488de9788596a02ee7175e5a7ff23c6e04d6a4d9989dc5757f944 |
| `apps/web/src/features/auth/utils/password-updated-path.spec.ts`             | c737031c67c437a8bc53b13d74ea08452bfe953e59099dc324baa4e0bfa1241e |
| `apps/web/src/features/auth/utils/redirect-by-session.spec.ts`               | d4e7878d49f173c9015f6ab39649afa5d46bf3d2484ba86aa6962b9e96e013d0 |
| `apps/web/src/features/auth/utils/session-paths.spec.ts`                     | 4db836b11279d31b820b956e9ff3b24acae06f5707d0f8d3a0deb84adcd13fcd |
| `apps/web/src/lib/api/confirm-password-reset.spec.ts`                        | 18e3117e1726160118c25f7c7cca012d66b0a56f43e64d3d941e82a6126ae1b9 |
| `apps/web/src/proxy.spec.ts`                                                 | 601545e04ab13fa6d9de56b8386ea7a1a151ea324d2219b41e62d5641988e9dd |
