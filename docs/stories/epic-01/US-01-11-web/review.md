---
artifact_type: review
story: US-01-11-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-24T09:18:37Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-11-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bfbd3a4d11a3 }
---

# US-01-11-web — Review

Diff: the working tree against `base_commit` `22b8b10`, plus untracked files. `README.md` is
excluded (the user's own change). Paths below are under `apps/web/`.

## Verdict

PASS. Every check passes, all 7 spec ACs are covered by passing tests, and the 21 test hashes match
`tests.md` v2. There are no blocking findings. Five findings are non-blocking (readability and
hardening).

## Checks

Run from the repo root on 2026-11-24, with local PostgreSQL and Mailpit up. No destructive DB
command was run.

| Command                                                         | Exit | Result                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                    | 0    | containers up                                                                                                                                                                                                                                                                                  |
| `pnpm --filter @archipelago/api prisma:generate`                | 0    | client generated                                                                                                                                                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`                | 0    | client generated                                                                                                                                                                                                                                                                               |
| `pnpm turbo run lint typecheck test build`                      | 0    | 12/12 tasks successful (api and web). api lint: 0 warnings. api test: 66 files, 1200 tests passed. web test: 161 files, 2386 tests passed. web build: both `/api/auth/google/start` and `/callback` are `ƒ` (dynamic), and Login, Register and Session Expired are `◐`. See note 1 |
| `pnpm --filter @archipelago/web test:int`                       | 0    | 11 files, 252 tests passed, including the repository, start and callback int-specs                                                                                                                                                                                                             |
| `git diff --stat HEAD -- apps/api packages/api-client`          | 0    | empty: no contract change (plan Checks 5)                                                                                                                                                                                                                                                      |
| `npx prettier --check` on the story's changed `.ts/.tsx/.json` files | 0    | all formatted                                                                                                                                                                                                                                                                                  |
| `shasum -a 256` on the 21 test files listed in `tests.md`       | —    | all 21 match                                                                                                                                                                                                                                                                                   |
| Manual 360 px check and a real Google round trip (plan Checks 6) | —    | **not run**: the reviewer has no browser or Google client. `implementation.md` also lists them as not run                                                                                                                                                                                      |

Notes:

1. The build prints 2 Turbopack warnings: Edge runtime `BroadcastChannel` in
   `use-signed-out-listener.ts` and `use-log-out.ts`. Both files exist before this story and
   this diff does not touch them.
2. `api test:e2e` was not run. This is a web story and no `apps/api` file changed.

## AC coverage

| AC   | Test (under `src/`)                                                                                                                                                                                                    | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `features/auth/components/google-sign-in.spec.tsx` (order, consent on Register only, links, logo `alt=""`, divider `aria-hidden`, `w-full`/`min-w-0`, en+uk); `login/page.spec.tsx`; `register/page.spec.tsx`; `session-recovery.spec.tsx`. 360 px: class assertions only, the manual check was not run (plan P17) | yes     |
| AC-2 | `google-sign-in.spec.tsx`, `hooks/use-google-sign-in.spec.tsx` (lock, bfcache `pageshow`), `utils/google-start-path.spec.ts`, `schemas/google-start-query-schema.spec.ts`, `lib/auth/google-flow-secrets.spec.ts` (RFC 7636 vector), `lib/auth/google-authorization-url.spec.ts`, `lib/auth/google-config.spec.ts`, `app/api/auth/google/start/route.int-spec.ts`, `start/route.spec.ts` | yes     |
| AC-3 | `utils/google-callback-destination.spec.ts`, `app/api/auth/google/callback/route.int-spec.ts` (session row and cookie, flow row gone, three destinations, exact outgoing body, `X-Client-Ip`, older session replaced) | yes     |
| AC-4 | `callback/route.int-spec.ts` (all failure causes, replayed cookie, two flows), `lib/api/sign-in-with-google.spec.ts`, `lib/auth/google-flow.spec.ts`, `schemas/google-error-query-schema.spec.ts`, `components/google-sign-in-alert.spec.tsx`, `session-recovery.spec.tsx`, `components/ui/error-toast.spec.tsx` | yes     |
| AC-5 | `callback/route.int-spec.ts` (`429` with `Retry-After` gives `rate-limited`, with no wait time), `sign-in-with-google.spec.ts`, `google-sign-in-alert.spec.tsx`                                                       | yes     |
| AC-6 | `callback/route.int-spec.ts` (no secret in `Location`, headers or body; `no-store`, `no-referrer`; only HttpOnly cookies; no console call), `start/route.int-spec.ts` (verifier never in `Location`), `use-google-sign-in.spec.tsx` (no browser storage), `lib/auth/server-only.spec.ts`, `next.config.spec.ts` | yes     |
| AC-7 | `lib/db/google-flow-repository.int-spec.ts` (single take, concurrent take, expiry boundary), `google-flow.spec.ts` (cookie always cleared, `expiresAt <= now`), `start/route.int-spec.ts` (`maxAge: 600`, purge before insert) | yes     |

## Findings

No previous review exists, so there are no earlier findings to re-check.

| #   | Severity     | Part        | File:line                                                                                         | Finding                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                             |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `src/features/auth/utils/google-start-path.ts:4`, `src/features/auth/types.ts:134`                | `GoogleStartPathInput` is a local type in a util, which goes against apps/web/AGENTS.md "Types … live in the feature's `types.ts`". It is also the same shape as the exported `GoogleStartQuery`, and nothing uses `GoogleStartQuery`, so that type is dead. It is non-blocking because HEAD already has unexported helper aliases in utils and hooks (`DismissOutcome`, `FieldErrors`, `Tree`) | Type the `googleStartPath` parameter as `GoogleStartQuery`, and delete the local alias                                                                         |
| F2  | non-blocking | Readability | `src/features/auth/utils/google-callback-destination.ts:6`                                        | `GoogleFlowDestinationInput` is the parameter type of two exported functions, but it is declared in the util and not in `types.ts`                                                                                                                                                            | Move it to `features/auth/types.ts`                                                                                                                             |
| F3  | non-blocking | Readability | `src/features/auth/schemas/google-start-query-schema.ts:24,27`; `utils/google-callback-destination.ts:13,20` | The schema uses `from as GoogleFlowOrigin` and `reason as GoogleFlowReason`, but `z.enum` already infers those literal unions, so the casts are redundant. In the util, `ORIGINS: readonly string[]` with an `as` cast could be a type guard instead                                           | Drop the schema casts. Optionally use a `isGoogleFlowOrigin` guard in place of the cast                                                                         |
| F4  | non-blocking | Security    | `src/app/api/auth/google/start/route.ts:24`                                                       | The `302` to Google carries `state` and `nonce` in `Location` but has no `Cache-Control: no-store` or `Referrer-Policy: no-referrer`. The spec requires both headers on the callback only, and a `302` is not cached without explicit freshness, so the risk is low. Setting them would match the callback | Optional: set the same two headers on every `start` response                                                                                                    |
| F5  | non-blocking | Correctness | `src/app/api/auth/google/start/route.ts:12-15`                                                    | This rejects a `returnTo` that contains `\`, which the plan does not include. `implementation.md` justifies it and a test requires it. `recoveryDestination` applies the same rule on success, so the rule exists in two places                                                                 | Optional: fold the `\` rule into `internalReturnPath` in a later story so one function owns it                                                                  |

Reviewed with no issues found:

- **BFF boundary.** Secrets live only in `bff.google_auth_flow`. The cookie holds only a random id,
  and the row stores its SHA-256. The client props are display data only.
- **`server-only`.** Every new `lib` file begins with `import 'server-only'`. No `'use client'` file
  imports `@/features/auth` (web-patterns §7).
- **Login CSRF.** `isSameState` uses `timingSafeEqual` against a single-use row that is taken with
  one `DELETE … RETURNING`.
- **Session fixation.** The callback goes through `establishSession` → `createSession`, which
  replaces an older row. A failure path writes no session cookie.
- **Flow cookie.** `__Host-`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, and
  `Max-Age` 600 or 0. It is cleared on every callback path.
- **Logging.** Neither handler nor any `lib` file logs. The dev request log ignores the callback
  (`next.config.ts`). Config errors name the variable and never its value.
- **Open redirect.** `returnTo` goes through `internalReturnPath` when stored, and through
  `recoveryDestination` on success. Failure paths are built with `URLSearchParams`, and the
  locale is narrowed.
- **Contract.** The adapter matches `US-01-16-api/spec.md` v4:
  - `POST /api/v1/auth/google/sign-in` (`satisfies SignInWithGoogleData['url']`);
  - the body is rebuilt as `{ code, codeVerifier, nonce, locale, timeZone? }`;
  - errors map as `401 google_sign_in_failed` → `failed` (never a session end, ADR-008),
    `429 rate_limited` → `rate-limited`, and `400`, other statuses, network errors and timeouts →
    `unexpected`;
  - a `200` is shape-checked, including `isNewAccount`.

  The nonce and verifier are 43 base64url characters, which meets the api patterns. ADR-004 does
  not apply, because no rule is mirrored.
- **Migration (AGENTS.md §7).** `20261124110000_google_auth_flow`:
  - it is additive: one `CREATE TABLE "google_auth_flow"` and one `CREATE INDEX`;
  - like `20261113103716_bff_session`, it is not schema-qualified, so the `bff` schema comes from
    the URL;
  - nothing touches `session` or `app`, and `migration_lock.toml` is unchanged;
  - `schema.prisma` matches the spec model.
- **Framework (web).** Each doc the plan cites exists under
  `node_modules/next/dist/docs/01-app/` and was checked:
  - `03-api-reference/03-file-conventions/route.md`, `page.md`;
  - `03-api-reference/04-functions/cookies.md`, `next-response.md`;
  - `01-getting-started/15-route-handlers.md` ("With Cache Components");
  - `01-getting-started/04-linking-and-navigating.md` (`window.history.replaceState`);
  - `03-api-reference/05-config/01-next-config-js/logging.md` (`incomingRequests.ignore`, which
    applies in development only);
  - `03-api-reference/02-components/image.md` (SVG is unoptimized automatically).

  None of them is deprecated.
- **File roles and styles (§8, §9).**
  - Components only render and call one hook.
  - The pages only compose, with `searchParams` unawaited (§6).
  - No raw hex, `style={{}}` or copied class set appears in a component. The brand colours stay
    inside `public/brand/google-g.svg`.
  - `ErrorToast` gets only the `className` merge that the spec allows.
- **Strings.** All five `auth.google.*` keys exist in both `en` and `uk` with the spec text. The
  reused keys are as the spec lists them.
- **Scope.** Only `apps/web` and the story's docs are touched. There is no new dependency.

## Promote

- **P1** — `apps/web/docs/web-patterns.md` §11. In the bullet "GET route handlers change no
  session or account state, with one exception: …", replace "with one exception:" with "with two
  exceptions:". Then append this sentence after the `/api/session/clear` description (after
  "(US-00-04-web, US-01-15-web)"):
  "`GET /api/auth/google/callback` is the second exception: Google returns with a top-level cross-site GET (ADR-002 §2), so `withSameOrigin` cannot apply. It is defended by a constant-time `state` check against a single-use `bff.google_auth_flow` row, which `takeGoogleFlow` deletes and reads in one `DELETE … RETURNING`, behind the `__Host-google-flow` cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age` 600, cleared on every callback path). `GET /api/auth/google/start` writes only that row and its cookie, purges expired rows first, and changes no session or account state. Every callback response is a `302` with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`, and the handler logs nothing. (US-01-11-web)"
- **P2** — `apps/web/docs/web-patterns.md` §9. Append to the bullet "Navigation that looks like a
  button is a link, …":
  "Exception: a control that starts a GET with side effects (the Google start route writes a row and sets a cookie) is a `<button type="button">` that calls `window.location.assign(...)`, never a `Link` or `ButtonLink`, so it is never prefetched or navigated client-side. (US-01-11-web)"
- **P3** — `apps/web/docs/web-patterns.md` §7. Append to the "Error toasts" bullet:
  "A message for an outcome that arrives with a redirect (e.g. `?google-error=failed`) is not a toast. It is an inline dismissible alert above the control it concerns: `<div role="alert">` wrapping `ErrorToast` with `className="w-full"`, read from the unawaited `searchParams` in a Suspense-wrapped component. Its hook removes only its own query param with `window.history.replaceState` and keeps the others, and dismissing it moves focus to the related control. (US-01-11-web)"

## For the human

- **Not verified by any run:**
  - the 360 px layout in `en` and `uk` (only class assertions cover it);
  - a bfcache restore in a real browser;
  - a real Google round trip.

  Run `next dev` with a configured Google client before accepting the story.
- **New required env.** `GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI` must be added to every
  developer's `apps/web/.env`. Without them, `next dev` and `next start` fail at start through
  `instrumentation.ts`. CI and `next build` are not affected.
- **Migration.** `20261124110000_google_auth_flow` was written by hand, not with `--create-only`,
  and was checked with `prisma migrate diff` (`implementation.md`). It is additive and touches
  `bff` only. AGENTS.md §7 still asks for a separate migration review before it is merged and
  deployed.
- **Spec-review F8, production access log.** `docs/runbooks/` is empty, so there is no file to
  promote into. Carry this note to the deployment or infra story: "The reverse proxy (Caddy) access
  log must not record the query string of `/api/auth/google/callback`, because it holds the Google
  `code` and `state` (NFR-004, epic §7.13)."
- **Accepted residual risks (owner, spec review):**
  - `start` is unthrottled, and expired rows are purged only on the next `start` (F7);
  - a `200` that cannot become a BFF session leaves the account created, so a retry opens
    Dashboard instead of Welcome (spec Open point 3).
- **F1–F3 cleanup.** They can be fixed now or in the next story that touches `features/auth`.
  They are small and change no behaviour.
