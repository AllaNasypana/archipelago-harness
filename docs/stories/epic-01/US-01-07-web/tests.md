---
artifact_type: test_report
story: US-01-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-22T21:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
feedback:
  - { path: docs/stories/epic-01/US-01-07-web/implementation.md, version: 1 }
---

# US-01-07-web: Tests (TEST_FIRST)

Paths under `apps/web/src/`. No validation rule is mirrored (plan), so no ADR-004 vector set. The
Next.js helpers used (`cookies()` mocked through `next/headers`, Route Handler `POST` called
directly) follow the plan's cited docs; no `proxy.ts` matcher test is needed.

## Tests

| AC               | Test file                                                                                                   | Test name (summary)                                                                                                                                                                                                                                                                                                                                                                                                   | Level             |
| ---------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| AC-1, AC-2, AC-3 | `features/auth/utils/is-unverified-banner-shown.spec.ts` (new)                                              | unverified + not dismissed shows; dismissed hides; Verified and `null` hide either way                                                                                                                                                                                                                                                                                                                                | unit              |
| AC-1, AC-2, AC-3 | `features/auth/components/unverified-banner-gate.spec.tsx` (new)                                            | banner element with no props (en, uk); cookie `1` hides; cookie `0`/empty/`true` shows; Verified and `null` hide with or without cookie; redirect propagates                                                                                                                                                                                                                                                          | component (async) |
| AC-1, AC-4       | `features/auth/components/unverified-banner.spec.tsx` (new)                                                 | en/uk region named by h2, text, one button, no link; icons `aria-hidden`; `focus-ring`; no alert/status                                                                                                                                                                                                                                                                                                               | component         |
| AC-2             | same                                                                                                        | hides before the request answers, one POST without body; stays gone on `204`; stays gone on re-render; double click one request                                                                                                                                                                                                                                                                                       | component         |
| AC-4             | same                                                                                                        | one Tab reaches the button; Enter and Space dismiss; focus moves to the `h1` (keyboard and click)                                                                                                                                                                                                                                                                                                                     | component         |
| AC-7             | same                                                                                                        | `500`/`403`/network error/other-code `401` restore banner + `errors.unexpected` toast (en, uk) + focus on button + retry; `session_missing` to `/en/login`; `session_expired` to Session Expired; no restore, no toast                                                                                                                                                                                                | component         |
| AC-2, AC-7       | `features/auth/hooks/use-unverified-banner.spec.tsx` (new)                                                  | dismissed before fetch resolves; `204`; mutation; double call one fetch; lock kept after `204` and session-ended; `500`/`403`/`200`/`404`/other `401`/unreadable `401`/empty `401`/throw to failed; never rejects; retry; previous toast dismissed; dismissed on unmount; `401` codes redirect                                                                                                                        | hook              |
| AC-1, AC-3, AC-4 | `app/[locale]/(protected)/dashboard/page.spec.tsx` (extended)                                               | gate once with the locale, last child after the subtitle; `h1` `tabIndex: -1`; page has no branch on the account; existing cases kept (fixtures gain `emailVerified`)                                                                                                                                                                                                                                                 | page              |
| AC-1, AC-3       | `features/auth/utils/require-account.spec.ts` (extended)                                                    | returns `{ fullName, emailVerified }` for `true` and `false`; rest unchanged                                                                                                                                                                                                                                                                                                                                          | unit              |
| AC-2, AC-5, AC-6 | `lib/auth/unverified-banner-cookie.spec.ts` (new)                                                           | set: value `1`, attributes, no `maxAge`/`expires`, `Secure` in production; clear: present writes `maxAge: 0` with every attribute, absent writes nothing; `isBannerDismissed` only for `1`                                                                                                                                                                                                                            | unit              |
| AC-5, AC-6       | `lib/auth/session.spec.ts` (extended)                                                                       | `createSession` `[sessionSet, bannerClear]`, nothing on insert reject or refused deadline; `endSession` `[bannerClear, sessionClear]`, nothing on delete reject; `signOutSession` both on success, repository reject, no cookie; `getSessionState` absent/ended (malformed, no row, `expiresAt === now`)/active, string only, no write                                                                                | unit              |
| AC-5, AC-6       | `lib/auth/session.int-spec.ts` (extended)                                                                   | real DB: the three lifecycle functions with and without the dismissal cookie (exact sequences); `getSessionState` absent / active / lapsed / deleted / unknown hash, no write and no row change                                                                                                                                                                                                                       | integration       |
| AC-6, AC-7       | `app/api/auth/dismiss-unverified-banner/route.spec.ts` (new)                                                | `403` for missing/`null`/foreign Origin, nothing set; `401 session_missing` (with and without dismissal cookie); `401 session_expired` for no row, lapsed row, malformed cookie, with `deleteSessionByHash` and clears; `204` empty body, exactly one write without `maxAge`, row and session cookie untouched, body ignored; lookup or delete rejects to `500 unexpected`; no `console.*`, no credential in the body | route handler     |
| AC-6             | `lib/api/errors.spec.ts` (extended)                                                                         | `sessionMissingFailure`, `sessionExpiredFailure` equal `{ ok: false, status: 401, error: { code } }`                                                                                                                                                                                                                                                                                                                  | unit              |
| AC-4             | `styles/theme.spec.ts` (extended)                                                                           | `foreground` on `primary-soft` at least 4.5:1                                                                                                                                                                                                                                                                                                                                                                         | unit              |
| AC-6             | `lib/api/live-access-token.spec.ts`, `lib/auth/server-only.spec.ts`, `features/i18n/utils/messages.spec.ts` | existing, unchanged (plan matrix); the `server-only` scan picks up the new file; the parity spec covers the three keys once IMPLEMENTATION adds them, the banner spec reads the exact en and uk texts                                                                                                                                                                                                                 | unit              |

Fixture updates forced by the `requireAccount` type change (plan Impact), values only, no assertion
weakened: `app/[locale]/(onboarding)/welcome/page.spec.tsx` (mock values and `release` type gain
`emailVerified: true`), `features/auth/components/shell-profile.spec.tsx`.

Not covered by an automated test (reason): 360 px no horizontal scroll and the rendered focus ring
(jsdom has no layout; markup and `focus-ring` class asserted); browser-restart cookie lifetime
(absence of `Max-Age`/`Expires` asserted); React `<Activity>` on Back/Forward (framework behavior,
plan P7; the state kept across a re-render is asserted).

## Stubs

Created only so the tests compile; each throws `not implemented` (IMPLEMENTATION replaces them):

| File                                                  | Stub                                                              |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| `lib/auth/unverified-banner-cookie.ts`                | `setBannerDismissed`, `clearBannerDismissed`, `isBannerDismissed` |
| `lib/auth/session.ts`                                 | appended `getSessionState` (the other functions are untouched)    |
| `features/auth/utils/is-unverified-banner-shown.ts`   | `isUnverifiedBannerShown`                                         |
| `features/auth/hooks/use-unverified-banner.ts`        | `useUnverifiedBanner`                                             |
| `features/auth/components/unverified-banner.tsx`      | `UnverifiedBanner`                                                |
| `features/auth/components/unverified-banner-gate.tsx` | `UnverifiedBannerGate`                                            |
| `features/auth/index.ts`                              | one added export line for `UnverifiedBannerGate`                  |
| `app/api/auth/dismiss-unverified-banner/route.ts`     | `POST`                                                            |

No stub for `sessionMissingFailure` / `sessionExpiredFailure` (`lib/api/errors.ts`), the
`requireAccount` return type, or `UNVERIFIED_BANNER_COOKIE`: their tests fail on the missing value
(tests use the literal cookie name `unverified_banner_dismissed`).

## Red run

Commands (from `apps/web`, DB up with `pnpm db:up`, `prisma:generate` done):

- `pnpm test`: exit 1; 10 files failed, 113 tests failed, 1469 passed (121 files). No import, syntax
  or setup error: every failure is `Error: not implemented` from a stub or an assertion on the
  missing behavior.
  - `unverified-banner-cookie.spec.ts` 11/11, `is-unverified-banner-shown.spec.ts` 6/6,
    `use-unverified-banner.spec.tsx` 23/23, `unverified-banner.spec.tsx` 24/24,
    `route.spec.ts` 16/16: `not implemented`.
  - `unverified-banner-gate.spec.tsx` 11/11: `not implemented` (the redirect case fails because
    the stub throws a different error than `NEXT_REDIRECT`).
  - `session.spec.ts` 15 failed: `getSessionState` `not implemented`; `[sessionSet]` or
    `[sessionClear]` written where `[..., bannerClear]` is expected.
  - `errors.spec.ts` 2: `sessionMissingFailure` / `sessionExpiredFailure` are `undefined`.
  - `require-account.spec.ts` 2: result lacks `emailVerified`.
  - `dashboard/page.spec.tsx` 3: gate element absent (2), `tabIndex` missing (1).
- `pnpm test:int`: exit 1; 7 failed, 150 passed (`session.int-spec.ts`): 4 `getSessionState`
  `not implemented`, 3 lifecycle cases where the dismissal clear is missing.
- `pnpm typecheck`: exit 2 with 8 expected errors, all the missing production types (no
  `emailVerified` on `requireAccount`, no `sessionMissingFailure` / `sessionExpiredFailure`); gone
  once IMPLEMENTATION adds them. `pnpm lint`: 0 errors, 8 warnings (unused stub parameters).

## Re-entry (v2, `test_gap` from IMPLEMENTATION)

Two test defects fixed, no assertion weakened:

- `unverified-banner.spec.tsx` "shows the Ukrainian unexpected text in uk (AC-7)": the toast region
  is now queried by `getMessages('uk').toast.region` (`Сповіщення`) instead of the English
  `Notifications`.
- `session.int-spec.ts` helper `cookieValue()`: reads the value of the `__Host-session` write
  (`setCalls.find` by name) instead of the last write, which is the dismissal clear when one is
  present (AC-5 sequence).

Run with the implementation in place (from repo root, DB up): `pnpm --filter @archipelago/web test`
exit 0, 121 files, 1582 passed; `test:int` exit 0, 6 files, 157 passed; `typecheck` exit 0;
`lint` exit 0.

## Green on entry

Regression guards that pass because today's code already behaves so (the plan requires them to
stay green, P2, P8):

| Test                                                                                                   | Reason                          |
| ------------------------------------------------------------------------------------------------------ | ------------------------------- |
| `session.spec.ts` createSession writes no cookie when the insert rejects                               | existing AC-1b behavior         |
| `session.spec.ts` createSession writes no cookie when the deadline is refused, dismissal present       | existing 1 s rule               |
| `session.spec.ts` endSession writes nothing when the row delete rejects                                | existing order (P8)             |
| `session.int-spec.ts` `createSession` / `endSession` / `signOutSession` without a dismissal cookie (3) | today's writes unchanged (P1)   |
| `dashboard/page.spec.tsx` keeps the banner decision out of the page                                    | the page has no branch today    |
| `theme.spec.ts` `foreground` on `primary-soft`                                                         | tokens already exist (F7 guard) |

## Test file hashes

| Test file                                                               | SHA-256                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/web/src/features/auth/utils/is-unverified-banner-shown.spec.ts`   | `a3c72b68f77865536198411ebe415de17b19c3e27e75ac982736036dbdde9e34` |
| `apps/web/src/lib/auth/unverified-banner-cookie.spec.ts`                | `d4aef88c0361e72275131c76a78864dc9307a891f505d1f6eb66745eaca73730` |
| `apps/web/src/features/auth/components/unverified-banner-gate.spec.tsx` | `fd09d4e042c104e40e891b567bb82a7f0c4db9ecf2d1a9aecbabc3b803782967` |
| `apps/web/src/features/auth/components/unverified-banner.spec.tsx`      | `bf07f4cc25fdbad76739948e099740809593d22ddc87eb90ce9101e307ebc34f` |
| `apps/web/src/features/auth/hooks/use-unverified-banner.spec.tsx`       | `5e643137d11ee96175f07a18039c13cb918218dccad4dd1cb2f8052161473fe0` |
| `apps/web/src/app/api/auth/dismiss-unverified-banner/route.spec.ts`     | `f29acad94fa727d96759215c35bc8ef52d41266b3c4922065f201b2aa7ff57cb` |
| `apps/web/src/lib/auth/session.spec.ts`                                 | `c160849ac4de09cbbc72714e59f4fbb8620d134e1331bc30aa5a0d5e262a26fc` |
| `apps/web/src/lib/auth/session.int-spec.ts`                             | `756b36dfc1b9e582f06f4a5c4b9b308d6a246803170603cbf25aac0cbb3fe3b7` |
| `apps/web/src/lib/api/errors.spec.ts`                                   | `1dd1a12434e750d139cfa21c34e4f00495c2507e24817c1eabe88093abb81da2` |
| `apps/web/src/features/auth/utils/require-account.spec.ts`              | `9880351272302b571e9762f126a9f24b72dcc6db12789530722fd7c807e1f712` |
| `apps/web/src/app/[locale]/(protected)/dashboard/page.spec.tsx`         | `7602daf8b2389c83d3c147e192c12aa6e21befd22e8cfa10d00a551a2144f32b` |
| `apps/web/src/app/[locale]/(onboarding)/welcome/page.spec.tsx`          | `d8048187c46ae230720ecfc7b0ebe4a4724fb4812ea7d06a7abae732326f2351` |
| `apps/web/src/features/auth/components/shell-profile.spec.tsx`          | `67a1ad7e34293eec35eebe7c66d3e9fd22ec19123e30efa2a8243f8be269cefb` |
| `apps/web/src/styles/theme.spec.ts`                                     | `274593fd04b357db9384baff31455b53aabe17327a3c088ee943a451b34c7e24` |
