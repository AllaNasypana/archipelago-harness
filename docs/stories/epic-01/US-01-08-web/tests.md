---
artifact_type: test_report
story: US-01-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-23T11:26:40Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
feedback:
  - {
      at: 2026-11-23T11:18:21Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-08-web/implementation.md,
      version: 1,
    }
  - {
      at: 2026-11-23T11:25:32Z,
      from: REVIEW,
      key: test_gap,
      path: docs/stories/epic-01/US-01-08-web/review.md,
      version: 1,
    }
---

# US-01-08-web — Test report

Paths relative to `apps/web/`. ADR-004 does not apply: no shared vectors (plan D5). The Next.js
APIs under test (`useRouter().refresh`, `next/navigation` mocks, route handlers) follow the
plan's D1 doc paths; no new Next.js file convention is used by the tests.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1 | `src/lib/api/get-account.spec.ts` (modified) | returns exactly `{ fullName, email, emailVerified }`, drops extras; `email` missing/null/number/object → unexpected; emailVerified type rows | unit |
| AC-1 | `src/features/auth/utils/require-account.spec.ts` (modified) | ok result returns `email` for verified true/false | unit |
| AC-1, AC-4 | `src/features/auth/components/account-email.spec.tsx` | Verified / Unverified / `null` in en and uk; icon `aria-hidden`; no button/hint/status when Verified; `h2` id + `tabindex=-1` in all states; `break-all`; text not in icon | component |
| AC-1 | `src/app/[locale]/(protected)/account/page.spec.tsx` | h1 + subtitle en/uk, `AccountEmail` props, null account, `requireAccount(locale)`, redirect propagates, no markup before verdict, metadata, `notFound` | component |
| AC-2, AC-3 | `src/features/auth/components/resend-verification.spec.tsx` | idle, request body en/uk, pending en/uk (aria-busy/disabled, spinner, focus, classes; "Loading…" in the accessible name, no aria-label), double press, 204 countdown + constant aria-label (en/uk), press while waiting, enabled after 60 s, 429 + Retry-After (en/uk), 429 without usable Retry-After, unexpected failures (4 kinds), toast replaced, 401 session codes → redirect, 401 other code → unexpected, 409 → refresh + info toast | component |
| AC-2, AC-3, AC-6 | `src/features/auth/hooks/use-resend-verification.spec.tsx` | 409 order focus → refresh → info toast (en/uk), info toast not dismissed on unmount, lock kept after 409 and session end, lock released after unexpected / 429, previous toast cleared, own toast dismissed on unmount, `isSent` false after 429 following a 204 wait, `hintId` | unit (hook) |
| AC-2, AC-3 | `src/features/auth/utils/resend-outcome.spec.ts` | `toResendOutcome` by code only; Retry-After table; `toResendToast` tone and en/uk text, no digit, null for sent/session_ended | unit |
| AC-2 | `src/components/ui/error-toast.spec.tsx` (modified) | `info` tone border/surface/icon; destructive and warning unchanged; shown via `showErrorToast` | component |
| AC-2 | `src/styles/theme.spec.ts` (modified) | `foreground` on `info-soft` ≥ 4.5; `info` on `info-soft` ≥ 3 | unit |
| AC-5 | `src/features/auth/components/unverified-banner.spec.tsx` (modified) | Go to Account link en/uk, `href`, `link` class, after the text, × kept, no request | component |
| AC-5 | `src/features/auth/utils/verify-email-view.spec.ts` (modified) | expired/invalid × signed-in unverified → `account`; missing token → `invalid`/`account`; others unchanged | unit |
| AC-5 | `src/features/auth/components/verify-email.spec.tsx` (modified) | signed-in unverified expired/invalid/missing token → one link Go to Account `/en/account`; uk `/uk/account`; signed-out keeps Go to Login | component |
| AC-6 | `src/features/auth/utils/parse-resend-verification-body.spec.ts` | en/uk kept; 12 other inputs → en; no other key survives | unit |
| AC-6 | `src/lib/api/request-verification-email.spec.ts` | token failures without fetch; URL/method/headers/body/cache/signal; X-Client-Ip; each status; timeout/network; no console | unit |
| AC-6 | `src/app/api/account/verification-email/route.spec.ts` | 403 origin; forwarding (token, body rebuilt, X-Forwarded-For rightmost, browser X-Client-Ip dropped); 204/409/429+Retry-After/other → 500; 401 session_missing / no row / NestJS 401 codes with `endSession`; `endSession` throwing; no log/credential leak | route handler |
| AC-6 | `src/app/api/account/verification-email/route.int-spec.ts` | real `bff` schema: stored token sent, 204 leaves row and cookie; NestJS 401 deletes row + clears cookie; lapsed row; no cookie; 409/429 keep session; renewal then resend with renewed token; no credential in output | integration |
| AC-1…AC-5 | `src/features/i18n/utils/messages.spec.ts` (existing, unchanged) | en/uk parity for the 18 new keys | unit |
| — | `src/lib/auth/server-only.spec.ts` (existing, unchanged) | covers the new `lib/api` adapter file | unit |

Fixture-only edits (plan Impact; `email` added so `Account` fixtures stay type-correct, no new
assertion): `welcome/page.spec.tsx`, `dashboard/page.spec.tsx`, `shell-profile.spec.tsx`,
`unverified-banner-gate.spec.tsx`, `read-verify-viewer.spec.ts`.

Existing assertions changed on purpose (plan Impact; each is an AC of this story): the
`get-account.spec.ts` "never the email" test, `require-account.spec.ts` ok-result test,
`verify-email-view.spec.ts` signed-in-unverified rows, `verify-email.spec.tsx` missing-token and
expired/invalid signed-in-unverified rows, `unverified-banner.spec.tsx` "no links" assertion
(the banner now has exactly one link).

## Stubs

Files created only so the tests compile and fail on behavior; IMPLEMENTATION replaces them in
place. Each throws `not implemented`:

- `src/lib/api/request-verification-email.ts`
- `src/features/auth/utils/parse-resend-verification-body.ts`
- `src/features/auth/utils/resend-outcome.ts` (local `ResendOutcome` type; move it to `types.ts` per plan row 3)
- `src/features/auth/hooks/use-resend-verification.ts`
- `src/features/auth/components/resend-verification.tsx`
- `src/features/auth/components/account-email.tsx`
- `src/app/[locale]/(protected)/account/page.tsx`
- `src/app/api/account/verification-email/route.ts`

Not stubbed (pure constants/types/barrel): `ACCOUNT_EMAIL_HEADING_ID` and `RESEND_COOLDOWN_SECONDS`
(tests use the literal `account-email-heading` and 60), `ResendOutcome` in `types.ts`, the
`AccountEmail` / `parseResendVerificationBody` barrel exports (the page spec mocks
`@/features/auth`), the `account` strings, the `info` tone, `Account` type and `email` in
`getAccount`/`requireAccount`. `pnpm typecheck` is therefore red until IMPLEMENTATION (spec files
use the planned `Account`, `info` tone and `account` messages).

## Red run

`pnpm --filter @archipelago/web test` (equivalently `pnpm exec vitest run`) in `apps/web`:
exit 1, `Test Files 14 failed | 115 passed (129)`, `Tests 185 failed | 1575 passed (1760)`
(the 185 are the new/changed tests; the other 1575 are the unchanged existing suite plus the
Green-on-entry rows below). Failure reasons by file:

| Test file | Failed | Reason |
| --------- | ------ | ------ |
| `lib/api/request-verification-email.spec.ts` | 24 | `Error: not implemented` (stub) |
| `features/auth/utils/parse-resend-verification-body.spec.ts` | 15 | `not implemented` |
| `features/auth/utils/resend-outcome.spec.ts` | 26 | `not implemented` |
| `features/auth/hooks/use-resend-verification.spec.tsx` | 13 | `not implemented` |
| `features/auth/components/resend-verification.spec.tsx` | 28 | `not implemented` |
| `features/auth/components/account-email.spec.tsx` | 13 | `not implemented` |
| `app/[locale]/(protected)/account/page.spec.tsx` | 12 | `not implemented` (stub page/metadata); redirect and `notFound` cases get `not implemented` instead of the expected error |
| `app/api/account/verification-email/route.spec.ts` | 30 | `not implemented` |
| `lib/api/get-account.spec.ts` | 6 | 200 still returns two fields (no `email`); a 200 without a string `email` is still ok |
| `features/auth/utils/require-account.spec.ts` | 2 | result lacks `email` |
| `features/auth/utils/verify-email-view.spec.ts` | 3 | action is `continue`, expected `account` |
| `features/auth/components/verify-email.spec.tsx` | 5 | no "Go to Account" link (still Continue to App) |
| `features/auth/components/unverified-banner.spec.tsx` | 5 | banner has no link |
| `components/ui/error-toast.spec.tsx` | 3 | `info` tone has no `border-info` / `bg-info-soft` / `text-info` |

`pnpm exec vitest run --config ./vitest.config.integration.ts src/app/api/account` (local test
database `archipelago_bff_test`, session seeding works): exit 1, 8 of 8 failed, all
`not implemented` thrown by the route stub. The dev database `archipelago` was not touched.

`pnpm exec eslint` on the changed files: 0 errors (12 `no-unused-vars` warnings on stub
parameters, removed with the stubs).

## Green on entry

Tests in the changed or new files that pass before any production change; each is intended:

- `theme.spec.ts` pairs `foreground`/`info-soft` and `info`/`info-soft`: the tokens already exist
  (plan row 20: token values unchanged); the rows pin their contrast.
- `error-toast.spec.tsx` "keeps the destructive and warning icons and colours unchanged": guards
  the tone-map refactor (plan row 11).
- `verify-email.spec.tsx` uk signed-out invalid → Go to Login: unchanged behavior, pinned.
- Fixture-only specs listed above (`welcome`, `dashboard`, `shell-profile`, `unverified-banner-gate`,
  `read-verify-viewer`, `is-unverified-banner-shown`) and the unchanged rows of the modified files.

## Re-entry v2 (IMPLEMENTATION `test_gap`)

Two test defects named by `implementation.md` v1, fixed without weakening any assertion; no
production file touched, no other test changed.

- `resend-verification.spec.tsx`: `toastRegion` / `toastText` take the locale and name the region
  with `getMessages(locale).toast.region` (`Сповіщення` in uk), as `unverified-banner.spec.tsx`
  already does. The "counts down from Retry-After after a 429 … in %s" rows pass `locale`, so the
  uk row now looks for the uk warning text inside the uk region; the en assertions are unchanged.
- `unverified-banner.spec.tsx`: plan row 14 / spec AC-5 put the Go to Account link under the text,
  before the × button, so it is the first tab stop. "reaches the dismiss button with one Tab" is
  replaced by "reaches the Account link with the first Tab and the dismiss button with the second"
  (it now also pins the new tab order). "dismisses with Enter/Space" and "moves focus to the page
  heading after dismiss" tab twice and assert the dismiss button has focus before pressing the
  key, so they still prove the keyboard path through the ×, not a link activation.

Run: `pnpm --filter @archipelago/web test` → exit 0, `Test Files 129 passed (129)`,
`Tests 1760 passed (1760)`. `pnpm exec eslint` and `prettier --check` on the two files: clean.

## Green on entry (v2)

Every test is green: production code exists. The four fixed tests and the uk 429 row pass because
the implemented banner and resend button already behave as the spec says; their earlier failures
were the test defects above, not missing behavior.

## Re-entry v3 (REVIEW `test_gap`, F1)

Review F1: `resend-verification.tsx` sets `aria-label` while **pending** (implementation deviation
D-a), so the `sr-only` "Loading…" never reaches the accessible name. The spec says `aria-label` is
`resend.label` only while waiting (Form → Label) and "Loading…" is read (Accessibility). D-a was
forced by the pending tests looking the button up by its exact name. Only
`resend-verification.spec.tsx` changed; no production file touched, no other test changed.

- "is aria-disabled and busy … keeps label and focus" is now `it.each` en/uk; the button is captured
  before the click instead of re-queried by its exact name; the sr-only text is checked per locale
  (`Loading…` / `Завантаження…`). Every earlier assertion is kept.
- New "reads "Loading…" as part of the accessible name and sets no aria-label while pending in
  en/uk" (AC-2): while `aria-busy`, no `aria-label`; accessible name is the label followed by the
  locale's loading text; a role query by the loading text finds the same button.
- "sends one request for a second click and for Enter while pending" captures the button before
  the first click (the pending name now contains "Loading…").
- "aria-label only while waiting" is already pinned: idle and after-60 s rows assert no
  `aria-label`, the 204 countdown rows assert `aria-label` = `resend.label`.

Red run: `pnpm --filter @archipelago/web test` → exit 1, `Test Files 1 failed | 128 passed (129)`,
`Tests 2 failed | 1761 passed (1763)`. Failing: the two new "reads "Loading…" … in en/uk" rows,
`expect(element).not.toHaveAttribute("aria-label")` — the component still sets it while pending
(the behavior F1 names). Probe: with `isPending ||` removed from the `aria-label` condition the file
runs 31/31 green; the production file was restored byte-identical (SHA-256 `a0e870b8…` before and
after). `eslint` and `prettier --check` on the spec: clean.

## Green on entry (v3)

The en/uk pending-state rows and the double-press row pass on entry: the spinner, `aria-busy`,
`aria-disabled`, focus and the single request already work; only their lookup changed so they
stay valid after the fix.

## Test file hashes

Recorded after the red run; the two files changed in v2 re-hashed after the green run;
`resend-verification.spec.tsx` re-hashed after the v3 red run, all others re-checked unchanged.

| Test file | SHA-256 |
| --------- | ------- |
| `src/app/[locale]/(protected)/account/page.spec.tsx` | `bb068afedff64d13d123909cab17409fdd1880f609c53904e0db39f6d732aac1` |
| `src/app/api/account/verification-email/route.int-spec.ts` | `50b43b8efb2a627426ac8c029f82289b7ec0031a944e592bec0a09b8952359cf` |
| `src/app/api/account/verification-email/route.spec.ts` | `02f39ef5caa716018a6f7b35e8cfb6a5bb7be732131754baaf7e0b01de97d63a` |
| `src/features/auth/components/account-email.spec.tsx` | `240d974ff43c582565e5cd1deb23e4e07d4e33651437f7310bcb41d0ecc8f0ec` |
| `src/features/auth/components/resend-verification.spec.tsx` | `22b02d928d40c131d4f7c750dc874097fbd5f2af40825676d62da5d25d566890` |
| `src/features/auth/hooks/use-resend-verification.spec.tsx` | `6feffa548472378107cff5bd2c8da50afb2297cbef64cbb4a7265fc34d6c5131` |
| `src/features/auth/utils/parse-resend-verification-body.spec.ts` | `5d412046961ed312ee709122e0764d7bc70506a3a05d905d8d4e72ae4932d4b3` |
| `src/features/auth/utils/resend-outcome.spec.ts` | `19e75fa8d2d41764ecdfe796a861e0727265a49b9d5bc31cf306ca9f490273a0` |
| `src/lib/api/request-verification-email.spec.ts` | `0753783386e7f83c557778000372b92d158dff3b4924505d53015aaf71f7a6bd` |
| `src/app/[locale]/(onboarding)/welcome/page.spec.tsx` | `c767b1e573d75df62bce26da78480508ccbd80c1d49768a3dba675a73f2be0d7` |
| `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `11a127008647d7ed9acc2638822c7fc7338a373b5b2195a08bfa69b327918532` |
| `src/components/ui/error-toast.spec.tsx` | `2d0346bf454a5f86d577358d5949189d1fc9260026e5c6a33fa13b2ec1bed8dd` |
| `src/features/auth/components/shell-profile.spec.tsx` | `7e940645b9fb351efc502c303c74dc27401604824631754b6244244a3607f508` |
| `src/features/auth/components/unverified-banner-gate.spec.tsx` | `b5d941985d2759ddc832f7868a863fdbe3477ae458fc0cd5ea4e22c24b8f0076` |
| `src/features/auth/components/unverified-banner.spec.tsx` | `f8744fb502ebb55fded44a31ea1227c24e0904195d323d42933443a1ffb57dfb` |
| `src/features/auth/components/verify-email.spec.tsx` | `0c6c3da9b7ace0c3d38d5f9ac638f5266120031a79a56c1d0cac57e1c4a6496e` |
| `src/features/auth/utils/read-verify-viewer.spec.ts` | `eacf221477b9760b67f9240d4e3dcc2a38be46b5bd6c37718abe28120e32b90c` |
| `src/features/auth/utils/require-account.spec.ts` | `f1f48da593b4da19550072583d4f350cc1c0f19ee8dd7d1ccc247c4d1a1cf340` |
| `src/features/auth/utils/verify-email-view.spec.ts` | `0ad68cc7025c86fc1e63a3488fd418d24ab86c1b53ea87af63a9797850406051` |
| `src/lib/api/get-account.spec.ts` | `8c686f2a052b7e7fbe73e7a0a1aa5ccc0c1154703b5f452764a2407089ab8c71` |
| `src/styles/theme.spec.ts` | `4509dabb68ae7c1db5629c21676dcc95bdb7d7986543ca2b8c1ab4438edc885f` |
