---
artifact_type: review
story: US-01-07-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-22T21:27:16Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-07-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
---

# US-01-07-web: Review

Diff reviewed: `git diff bdfa978` plus untracked files, limited to `apps/web/src` and this story's
folder. `README.md` is a pre-existing out-of-scope change and was ignored.

## Verdict

PASS — every check passes (including `build`), all 7 ACs are covered by passing tests, all 14
test-file hashes match `tests.md` v2, and no finding is blocking.

## Checks

Run from the repository root, 2026-11-22, DB up.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (plan → Checks) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; every `@archipelago/web` task was a cache miss (fresh run); api tasks were cache hits (api unchanged). web test: 121 files, 1582 passed; api test: 48 files, 725 passed. web build: OK, `/[locale]/dashboard` and `/api/auth/dismiss-unverified-banner` dynamic (`ƒ`); 2 Turbopack warnings about `BroadcastChannel` in `use-signed-out-listener.ts` (US-01-05-web code, not this story) |
| `pnpm --filter @archipelago/web test:int` | 0 | 6 files, 157 passed (`session.int-spec.ts` with the new cases; sign-in, register, sign-out, session-clear route int-specs unchanged) |
| `pnpm --filter @archipelago/api test:e2e` | not run | web-only story, no api change |
| Test file SHA-256 vs `tests.md` | — | 14/14 match |
| Next.js doc paths cited by plan P6/P7 | — | all 4 exist under `apps/web/node_modules/next/dist/docs/`; `cookies().has` is documented; nothing used is deprecated (only sync `cookies()` access is, and the code awaits it) |

**Human action:** this run built into `apps/web/.next`. If `next dev` was serving from it on
`:3000`, stop it, run `rm -rf apps/web/.next`, then start dev again.

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `unverified-banner.spec.tsx` (en/uk region named by `h2`, text, one button, no link, icons `aria-hidden`); `unverified-banner-gate.spec.tsx` (Unverified + no cookie → banner with no props); `is-unverified-banner-shown.spec.ts`; `require-account.spec.ts` (`emailVerified` returned); `dashboard/page.spec.tsx` (gate last, with locale) | yes |
| AC-2 | `unverified-banner.spec.tsx` (hidden before `fetch` resolves, one POST without body, stays hidden on `204` and on rerender); `use-unverified-banner.spec.tsx` (optimistic order, lock); `unverified-banner-gate.spec.tsx` (cookie `1` hides); `unverified-banner-cookie.spec.ts` (no `maxAge`/`expires`). Back/Forward Activity part: framework behavior, plan P7 (stated reason) | yes |
| AC-3 | `unverified-banner-gate.spec.tsx` (Verified, `null` → nothing, with or without cookie); `is-unverified-banner-shown.spec.ts`; `dashboard/page.spec.tsx` (no branch in page) | yes |
| AC-4 | `unverified-banner.spec.tsx` (Tab reaches button, Enter, Space, focus to `h1`, `focus-ring` class, accessible name en/uk, no alert/status); `dashboard/page.spec.tsx` (`h1 tabIndex=-1`); `theme.spec.ts` (`foreground` on `primary-soft` ≥ 4.5). 360 px and rendered ring: markup only (stated reason, jsdom) | yes |
| AC-5 | `session.spec.ts` (`createSession` → `[sessionSet, bannerClear]`; `endSession` / `signOutSession` → `[bannerClear, sessionClear]`, incl. repository reject); `session.int-spec.ts` (real DB, with and without the cookie); `unverified-banner-cookie.spec.ts` (clear only when present) | yes |
| AC-6 | `dismiss-unverified-banner/route.spec.ts` (403 ×3 sets nothing; `401 session_missing`; `401 session_expired` for no row / lapsed / malformed with both cookies cleared; `204` exactly one write with attributes; body ignored; `500 unexpected` on lookup or delete reject; no `console.*`); `errors.spec.ts`; `live-access-token.spec.ts` unchanged | yes |
| AC-7 | `unverified-banner.spec.tsx` and `use-unverified-banner.spec.tsx` (`500`/`403`/`200`/`404`/network/other-code or unreadable `401` → restore + `errors.unexpected` toast en/uk + focus on button + retry; `session_missing` → `/en/login`; `session_expired` → Session Expired; no restore, no toast) | yes |

## Findings

No blocking finding.

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| R1 | non-blocking | Readability | `apps/web/src/features/auth/components/unverified-banner-gate.tsx:10-14` | Props typed inline (`{ locale: Locale }`) instead of a named `<Component>Props` (web-patterns §8 "props types are `<Component>Props`"). `VerifyEmailFallback` has the same inline style, `ShellProfile` uses `ShellProfileProps`. Not blocking: an inline anonymous type is not a named type declared outside `types.ts` (the blocking §8 clause), and the inline style has an existing precedent. | `type UnverifiedBannerGateProps = { locale: Locale };` in a later touch. |
| R2 | non-blocking | Readability | `apps/web/src/lib/auth/unverified-banner-cookie.ts:4-8` | `interface BannerCookieStore` although it is not meant to be extended (§8 "`type` by default"); it mirrors the `CookieStore` interface of `session-cookie.ts`, as the plan asked. | Optional: `type`; no change needed now. |
| R3 | non-blocking | Correctness (a11y) | `apps/web/src/app/[locale]/(protected)/dashboard/page.tsx:17` | The `h1` focus outline after dismiss was not checked in a browser (implementation report). With base `outline-ring/50` the browser draws an outline only under `:focus-visible` (keyboard dismiss), which is acceptable; no `focus:outline-none` was added. | Human check in the browser (see below). |
| R4 | non-blocking | Process | `docs/stories/epic-01/US-01-07-web/story.md` | `story.md` v2 keeps `risk: normal`; spec v2 and workflow state are `high` (plan Impact already flags it). | Orchestrator: no action needed beyond awareness; risk never goes down. |

Checked with no finding:

- **Boundaries:** banner decision is a pure util (`is-unverified-banner-shown.ts`); the gate only
  wires (§8); the client component has one hook call plus `useI18n`; the hook holds all state and
  the fetch; no client file imports `@/features/auth`; `lib` imports no feature (cookie owner in
  `lib/auth`); only `UnverifiedBannerGate` added to `index.ts`; no `bff` schema change, no migration,
  no new NestJS call, no new dependency.
- **Security:** route is `withSameOrigin` (CSRF); the dismissal cookie is set only with an `active`
  BFF row; it is `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Max-Age`, `Secure` in production, value
  `1` (no secret, no personal data); `getSessionState()` returns only the state string, never the
  row or a credential (§11); absent/ended sessions answer through `sessionFailureResponse`, which
  runs `endSession()` and clears both cookies; a new session (`createSession`), `endSession` and
  `signOutSession` (`finally`) clear the cookie, so a dismissal never crosses sessions (D-01-31);
  no body read, nothing logged; the client gets no account data (gate passes no props).
- **Tests spot-checked** (beyond `tests.md`): route spec asserts exact `setCalls` with `toEqual`
  (403 → `[]` and no repository call; ended → `deleteSessionByHash` once and
  `[bannerClear, sessionClear]`; `204` → exactly `[bannerSet]` and no `maxAge` key; failures never
  write `'1'`); `session.spec.ts` AC-5 block uses exact sequences; banner spec asserts no `link` and
  both en and uk texts.
- **Contract:** status comes from `GET /api/v1/account` `emailVerified` via the existing
  `getAccount` / request-cached `requireAccount` (US-01-13-api spec); session codes map in one place
  (`sessionMissingFailure` / `sessionExpiredFailure` in `lib/api/errors.ts`, reused by
  `live-access-token.ts` with no behavior change). No mirrored validation rule, so no ADR-004 vectors.
- **Plan conformity:** all 15 plan rows implemented; deviations (ref flag instead of a state flag
  for the restore focus because of `react-hooks/set-state-in-effect`; `type="button"`) are
  justified and behavior-neutral. Fixture-only changes to `welcome/page.spec.tsx` and
  `shell-profile.spec.tsx` add `emailVerified`, no assertion weakened; existing exact-write
  assertions pass unchanged (P1).
- **Styles:** classes inline in the one component (§9), only tokens, no raw hex, no `style={{}}`;
  `en` + `uk` for all three keys; failure toast reuses `errors.unexpected`.
- **Scope:** only `apps/web/src` and this story's docs; nothing in `apps/api` or `packages/`.

## Promote

- `P1` — `apps/web/docs/web-patterns.md` §11, the bullet "A protected page's Server Component first
  awaits `requireAccount(locale)`": replace "It returns `{ fullName }` on success" with:
  "It returns `{ fullName, emailVerified }` on success (US-01-07-web)".
- `P2` — `apps/web/docs/web-patterns.md` §11, new bullet after the `requireAccount` bullet:
  "A per-browser-session UI dismissal (the Dashboard Unverified banner) is an `HttpOnly`,
  `SameSite=Lax`, `Path=/` cookie with no `Max-Age` (`Secure` in production), owned by one
  server-only file in `lib/auth` (`unverified-banner-cookie.ts`: `setBannerDismissed`,
  `clearBannerDismissed`, `isBannerDismissed`). It is set only by a `withSameOrigin` POST route that
  first checks `getSessionState()` (`lib/auth/session.ts`: returns `'absent' | 'ended' | 'active'`
  only, never a row or credential; for routes that need no NestJS call) and answers `absent` /
  `ended` through `sessionFailureResponse(sessionMissingFailure | sessionExpiredFailure)`. It is
  cleared, only when the request carries it, by `createSession`, `endSession` and `signOutSession`,
  so it never outlives the BFF session. The page reads it with `cookies()` in a Server Component
  gate; the client component hides itself optimistically and restores on failure. Nothing is stored
  in `bff.session`. (US-01-07-web, D-01-31)"
- `P3` — `apps/web/docs/web-patterns.md` §11, first bullet (session store list): after
  "`getSessionCredentials` (returns `SessionLookup`: `absent` / `ended` / `active`)," insert
  "`getSessionState()` (the same state only, no row or credential, for routes that need no NestJS
  call; US-01-07-web),".
- `P4` — `apps/web/docs/web-patterns.md` §7, the bullet "Authenticated adapters": after
  "`ended` (cookie without a valid row) → `401 session_expired`;" insert: "both are the exported
  `sessionMissingFailure` / `sessionExpiredFailure` of `lib/api/errors.ts`, also used by
  `POST /api/auth/dismiss-unverified-banner` (US-01-07-web);".

## For the human

- **Restart dev:** the required `build` wrote to `apps/web/.next`. Stop `next dev`, run
  `rm -rf apps/web/.next`, then start dev again.
- **Look at:** `apps/web/src/lib/auth/session.ts` (three one-line `clearBannerDismissed` calls and
  `getSessionState`), `apps/web/src/app/api/auth/dismiss-unverified-banner/route.ts`, and
  `apps/web/src/features/auth/hooks/use-unverified-banner.ts` (optimistic hide, lock, restore).
- **Browser check (not automatable in jsdom):** as an Unverified user on `/en/dashboard`: banner
  visible; × hides it at once; reload keeps it hidden; sign out and in again shows it; keyboard
  dismiss moves focus to the heading (check the outline looks acceptable, R3); at 360 px no
  horizontal scroll; Back/Forward after dismiss keeps it hidden (Activity, plan P7).
- **Residual risks:** the dismissal cookie is not tied to a user id; it is safe only because every
  session start and end clears it (covered by unit and integration tests). `Secure` depends on
  `NODE_ENV === 'production'`, like `sidebar_collapsed`.
- **Follow-ups:** US-01-08-web may add the Account link to the banner (C1); R1/R2 can be tidied in
  that story.
