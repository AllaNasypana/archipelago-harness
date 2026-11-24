---
artifact_type: implementation_report
story: US-01-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-22T20:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-06-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 25 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
feedback:
  - {
      at: 2026-11-22T18:22:49Z,
      from: REVIEW,
      key: implementation_issues,
      path: docs/stories/epic-01/US-01-06-web/review.md,
      version: 1,
    }
  - {
      at: 2026-11-22T19:51:43Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'The email verification page incorrectly displays the verification button and a success message for invalid, expired, or already used tokens, even when the API returns 422; instead, it should display an error message without the verification button.',
    }
---

# US-01-06-web — Implementation report

Result: `BLOCKED` (re-entry 2026-11-22T19:51:43Z). No code changed. All tests of tests.md v2 pass. All paths under `apps/web/`.

## Feedback addressed

### HUMAN_ACCEPTANCE comment 2026-11-22T19:51:43Z

Reproduced end to end in real Chrome (headless, `playwright-core` from the scratchpad, not a repo
dependency) against the running dev servers (web :3000, api :3001, Mailpit). Path: browser →
`app/api/auth/verify-email/route.ts` → `lib/api/verify-email.ts` → NestJS → hook `verifyOutcome`
→ `verifyEmailView`.

| Step                                  | Observed                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| NestJS, unknown token                 | `422 {"code":"verification_link_invalid"}` (ADR-008 `ApiError`, top-level `code`)                              |
| BFF route, same token, same Origin    | `422 {"code":"verification_link_invalid"}`, passed through unchanged                                           |
| Signed out, unknown token             | load: Verify Your Email + Verify Email; click → 422 → **Invalid Verification Link** + Go to Login              |
| Registered (signed in, unverified)    | load: ready; click → 204 → **Email Verified** + Continue to App; URL → `/en/verify-email`                      |
| Same link again, signed in + verified | load: ready; click → 422 → **Email Already Verified** + Continue to App                                        |
| Same link again, signed out           | load: ready; click → 422 → **Invalid Verification Link** + Go to Login                                         |
| Signed out, malformed `?token=abc`    | NestJS `400 validation_failed` → adapter `invalidLink` → BFF 422 → **Invalid Verification Link** + Go to Login |
| Page response header                  | `Referrer-Policy: no-referrer`                                                                                 |

The real 422 shape matches what the adapter, `verifyOutcome` and the tests expect. After any 422
the Verify Email button is gone and exactly one action is shown. So there is no mapping defect
and no wrong test (no `test_gap`). The expired path (`422 verification_link_expired`) was not
reproduced in a browser, because that would mean editing DB rows. It shares the same code path and
is covered only by the adapter and `verifyOutcome` unit tests.

The current build does not show the button or a success message after a 422. A stale tab or an
old bundle could explain the observation. **Ask the human** to hard-reload a fresh link and say
which viewer state they were in (signed out, signed in unverified, signed in verified).

What the human saw follows the approved spec v1:

1. **The Verify Email button for an invalid, expired or used token.** AC-1 shows **Verify Your
   Email** with the Verify Email button for every non-empty token and posts nothing on load
   (EV-AC-04, EV-03, D-01-29). The page cannot know that a token is bad until the user presses
   the button.
2. **The "success" message after a 422.** AC-5 / the `verifyEmailView` table show **Email Already
   Verified** (success icon) when a signed-in, verified viewer gets `422 expired` or `invalid`
   (EV-AC-11, D-01-30).

To meet the comment, AC-1 (validate on load, or no button before a check) and/or AC-5 (no Email
Already Verified after a 422) would have to change. Per the re-entry notes this is a
specification decision, not an implementation fix. Nothing was changed. Returned `BLOCKED` so the
spec can be revisited.

## Re-entry 2026-11-22T18:22:49Z (review.md v1, F1)

`src/app/[locale]/(public)/verify-email/page.tsx` now imports `VerifyEmailFallback` and `VerifyEmailGate` from `@/features/auth` (web-patterns §8) instead of the deep component paths. No other code changed; F2–F6 are left for the human. `page.spec.tsx` mocks the component modules themselves, so the barrel re-exports resolve to the mocks and the spec stays unchanged.

## Changes

| File                                                                                                       | Change                                                                                  | AC      |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------- |
| `src/features/auth/types.ts`                                                                               | stub comment removed; `VerifyEmailQuery` added                                          | AC-1–6  |
| `src/features/auth/constants.ts`                                                                           | `/verify-email` in `PUBLIC_PATHS` only                                                  | AC-1    |
| `src/features/auth/schemas/verify-email-query-schema.ts`                                                   | real schema (stub replaced)                                                             | AC-1, 2 |
| `src/features/auth/schemas/verify-email-body-schema.ts`                                                    | new, `{ token: string }`                                                                | AC-3    |
| `src/features/auth/utils/{parse-verify-email-body,verify-outcome,verify-email-view,read-verify-viewer}.ts` | stubs replaced                                                                          | AC-2–7  |
| `src/features/auth/hooks/use-verify-email.ts`                                                              | new: `use(query)`, `useMutation`, ref lock, answer state, heading focus, `replaceState` | AC-3–7  |
| `src/features/auth/components/verify-email{,-gate,-fallback}.tsx`                                          | stubs replaced                                                                          | AC-1–7  |
| `src/features/auth/index.ts`                                                                               | exports gate, fallback, `parseVerifyEmailBody`                                          | n/a     |
| `src/app/[locale]/(public)/verify-email/page.tsx`                                                          | real page (stub replaced)                                                               | AC-1, 2 |
| `src/app/api/auth/verify-email/route.ts`                                                                   | real route (stub replaced)                                                              | AC-3–7  |
| `src/lib/api/verify-email.ts`                                                                              | adapter (stub replaced); 400 `validation_failed` → `invalidLink`                        | AC-3–7  |
| `src/lib/api/get-account.ts`                                                                               | returns `{ fullName, emailVerified }`; guard `isAccountBody`                            | AC-4, 5 |
| `next.config.ts`                                                                                           | `headers()` with `Referrer-Policy: no-referrer`                                         | AC-7    |
| `src/styles/components.css`, `session-expired/page.tsx`                                                    | `.status-icon`; Session Expired uses it                                                 | §9      |
| `src/features/i18n/messages/{en,uk}.json`                                                                  | `auth.verifyEmail` (all spec keys)                                                      | all     |
| `src/styles/theme.spec.ts`                                                                                 | comment only (D7); no assertion changed                                                 | AC-7    |

`requireAccount` is unchanged and still returns `{ fullName }` only (checked, plan row 18).
`grep requireAccount` on the new page, route, viewer and gate finds nothing.

## Deviations from the plan

None in code. Plan row 20 (`vitest.config.ts`) was already applied by TEST_FIRST.

## Verification against tests.md v2

- The 16 test file hashes in tests.md v2 all match (`shasum -a 256 -c`: 16 OK). No test file was edited.
- The earlier `test_gap` is closed: `ACCOUNT_LINE.en` is now `on your Account page`, which matches both approved strings.

## Green run (`apps/web`)

- `pnpm --filter @archipelago/web lint`: exit 0.
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `pnpm --filter @archipelago/web test`: exit 0. 115 files, 1464 tests passed.
- `pnpm --filter @archipelago/web build`: exit 0.
- Database already up (Docker: `archipelago-postgres-1`). `pnpm --filter @archipelago/web test:int`: exit 0. 6 files, 147 tests passed.

All of the above re-run after the F1 fix, and again at the 2026-11-22T19:51:43Z re-entry (same results, no code changed).

- Real-browser checks of plan "Checks" 4, run at the re-entry: a same-origin POST passes the Origin check under `no-referrer`, the page carries `Referrer-Policy: no-referrer`, and the URL becomes `/en/verify-email` after 204 and 422 (table above).

## Notes for review

- Non-blocking: while a POST is pending, the Suspense fallback "Loading…" can briefly render next to "Verifying…" (seen in a 50 ms snapshot). It is transient and not what the comment describes.
- D1 and D2 as planned: the view comes from hook state, not `mutation.data`; focus keyed on `answer`.
- `postVerifyEmail` passes no `mode` to `fetch` (D4); the lock is released only on `server_error`.
- Spec strings are copied exactly.
