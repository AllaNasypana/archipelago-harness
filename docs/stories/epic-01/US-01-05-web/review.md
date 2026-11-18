---
artifact_type: review
story: US-01-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-18T13:41:19Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/tests.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-05-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2f4ec3030619 }
---

# US-01-05-web — Review

Diff: `git diff b468d17` plus the untracked files of the story (22 tracked files changed, 17 new
source/test files). `README.md` is not part of the story and was not reviewed. The whole diff was
reviewed again, not only the re-entry changes.

## Verdict

PASS — every check passes, every AC is covered by a passing test, the blocking findings F1 and F2
of v1 are resolved, and no blocking finding remains.

## Checks

Run from the repo root, 2026-11-18, with the local PostgreSQL up and the dev servers on :3000/:3001.

| Command                                                  | Exit    | Result                                                                                                                                                                                                                              |
| -------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                             | 0       | postgres + mailpit healthy                                                                                                                                                                                                          |
| `pnpm --filter @archipelago/api prisma:generate`         | 0       | ok                                                                                                                                                                                                                                  |
| `pnpm --filter @archipelago/web prisma:generate`         | 0       | ok (plan Checks)                                                                                                                                                                                                                    |
| `pnpm turbo run lint typecheck test build --force`       | 0       | 12/12 tasks. api lint 0 warnings/0 errors; web lint no output. api test 33 files / 411 tests. web test 87 files / 976 tests. web build ok: `ƒ /api/auth/sign-out`, `◐ /en/login`, `◐ /uk/login`. Still 2 Turbopack Edge warnings (F3, deferred D9) |
| `pnpm --filter @archipelago/web test:int`                | 0       | 5 files, 114 tests (sign-out route int-spec and AC-3 lock tests included)                                                                                                                                                           |
| `pnpm --filter @archipelago/api test:e2e`                | not run | Web story; the NestJS contract is unchanged                                                                                                                                                                                          |
| `shasum -a 256 -c` over the 18 `tests.md` v3 hashes      | 0       | 18/18 OK (incl. `app-shell-messages.spec.ts`)                                                                                                                                                                                       |
| Running dev server (:3000), `curl -X POST /api/auth/sign-out` | —   | Same Origin, no cookie → `204`; no Origin → `403`                                                                                                                                                                                   |
| Manual browser check (plan Checks)                       | not run | Needs a signed-in browser with two tabs; pending focus and cross-tab landing in a real browser remain unverified (non-blocking per plan)                                                                                             |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                   | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `profile-menu.spec.tsx` (slot only action, divider order, Tab, Escape, `fullName` null); `log-out-button.spec.tsx` (en/uk name, hidden icon, classes, Enter/Space); `shell-profile.spec.tsx`; `(protected)/layout.spec.tsx` (fallback); `app-shell-messages.spec.ts` | yes     |
| AC-2 | `route.int-spec.ts` (row deleted, cookie cleared, one NestJS call with the row's token, 204, no credential in the response); `sign-out.spec.ts`; `session.spec.ts`; `use-log-out.spec.tsx` (post → close → replace, en/uk); `signed-out-path.spec.ts`                  | yes     |
| AC-3 | `session.int-spec.ts`: logout waits for the in-flight renewal and returns `REFRESH-NEW`; a later renewal returns `null` without `renew`; `getLiveAccessToken` → `session_expired`; lapsed row deleted                                                                  | yes     |
| AC-4 | `route.int-spec.ts` (NestJS 400/500/timeout/network → 204; no/malformed cookie → 204, no call; storage failure → 500 `unexpected`, cookie cleared; foreign/missing Origin → 403); `sign-out.spec.ts`; `session.spec.ts`; `use-log-out.spec.tsx` (5xx → signed out)   | yes     |
| AC-5 | `log-out-button.spec.tsx` + `use-log-out.spec.tsx`: `aria-disabled` + `aria-busy` (awaited, D8), label and focus kept, one fetch for a double click or Enter, one toast per failure, lock released, dismissed on unmount; `isMutating() === 1` pins `useMutation`    | yes     |
| AC-6 | `use-signed-out-listener.spec.tsx`; `(protected)`, `(onboarding)` and `(auth)` layout specs. Lost-message fallback: existing `use-session-ended-redirect.spec.tsx` and `session/clear` int-spec (plan matrix)                                                         | yes     |
| AC-7 | `login-query-schema.spec.ts`; `signed-out-notice.spec.tsx`; `login/page.spec.tsx` (unawaited promise in Suspense, placement, no `recovery`); `theme.spec.ts` pair `foreground`/`success-soft`                                                                          | yes     |

## Findings

v1 findings first, then new ones. No new blocking finding.

| #   | Severity     | Part        | File:line                                                                   | Finding                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                    |
| --- | ------------ | ----------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| F1  | ~~Blocking~~ | Readability | `apps/web/src/features/auth/types.ts:15`                                    | **Resolved.** `LogOutOutcome` now lives in `features/auth/types.ts` next to `SignInOutcome`; `use-log-out.ts:8` imports it type-only (plan row 2a, web-patterns §8).                                                                                                                                                                                             | —                                                                                      |
| F2  | ~~Blocking~~ | Correctness | `apps/web/src/features/auth/hooks/use-log-out.ts:28-57`                     | **Resolved.** The hook uses `useMutation({ mutationFn: postSignOut })` with the synchronous `isLocked` ref, no `useState`, and `isPending = mutation.isPending \|\| mutation.data === 'signed-out'`, the same shape as `use-sign-in-form.ts` (plan D8, web-patterns §6, §10a). `postSignOut` never rejects, so `mutateAsync` cannot leave the lock set on a throw. A new test pins the mutation (`isMutating() === 1`). `QueryProvider` wraps `app/[locale]/layout.tsx`, so the button has a client in every route that renders it. | —                                                                                      |
| F3  | Non-blocking | Framework   | `apps/web/src/proxy.ts:2` → `features/auth/index.ts`                        | **Still open, deferred by D9 (human-approved plan v2).** `pnpm build` still prints 2 Turbopack warnings "A Node.js API is used (BroadcastChannel …) … Edge Runtime" for `use-signed-out-listener.ts:13` and `use-log-out.ts:23`, via the barrel imported by `proxy.ts`. Both uses are guarded and run only in an effect or handler. Proxy runs on Node.js by default (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`, "Runtime"). | Follow-up story (plan Open points).                                                    |
| F4  | Non-blocking | Scope       | `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts`               | **Resolved.** Listed in plan v2 Impact and in `tests.md` v3, hash verified.                                                                                                                                                                                                                                                                                      | —                                                                                      |
| F5  | Non-blocking | Readability | `signed-out-notice.tsx:8`, `use-signed-out-notice.ts:7`, `login/page.tsx:7` | Unchanged by plan v2 (would touch session-expired files outside scope). `Promise<Record<string, string \| string[] \| undefined>>` repeats across `apps/web/src`.                                                                                                                                                                                                 | Optional later cleanup (plan Open points).                                             |
| F6  | Non-blocking | Correctness | `apps/web/src/features/auth/components/log-out-button.tsx:16-18`            | `aria-disabled` + `aria-disabled:opacity-50` instead of the spec's `disabled`; sanctioned by plan D3 and asserted by tests.                                                                                                                                                                                                                                      | None; promote P5.                                                                      |
| F7  | Non-blocking | Readability | `apps/web/src/components/layout/profile-menu.tsx:60`                        | Divider is a bare decorative `<div>`; unchanged by plan v2 (decorative, hash-locked order test).                                                                                                                                                                                                                                                                | Optional.                                                                              |
| F8  | Non-blocking | Correctness | `apps/web/src/features/auth/hooks/use-log-out.ts:56`                        | New with D8: `aria-disabled`/`aria-busy` render one macrotask after the click, since TanStack notifies observers later. Duplicate requests are still impossible (the ref lock is synchronous, and tests assert one fetch for double click and Enter). Accepted in D8.                                                                                            | None.                                                                                  |

Checked with no finding (whole diff, again):

- **Boundaries:** `lib/api/sign-out.ts` and `lib/auth/session.ts` start with `import 'server-only'`; only `bff.session` is touched. No `'use client'` file imports `@/features/auth`. `components/layout/profile-menu.tsx` takes a `ReactNode` slot and imports no feature (web-patterns §8). Every type is in `types.ts` or is a `<Component>Props`.
- **Security:**
  - Route wrapped in `withSameOrigin`; confirmed live (no Origin → `403`).
  - `deleteLockedSession` locks, reads and deletes in one transaction (same lock as `withLockedSession`), so a renewal in flight finishes first and the rotated token is revoked (AC-3).
  - `signOutSession` clears the cookie in `finally` on every path; a storage error answers `500 unexpected` without calling NestJS.
  - NestJS is called only after the commit, without `Authorization` or `X-Client-Ip`; the response has no body, token or session ID; nothing is logged (AGENTS.md §7). The request body is not read.
- **Contract:** `POST /api/v1/auth/sign-out` with `{ refreshToken }`, typed with `satisfies SignOutData['url']`; every NestJS outcome is ignored, matching US-01-05-api spec AC-1…AC-5. No shared vectors (no field, ADR-004 n/a).
- **Framework:** doc paths exist under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`: `03-file-conventions/route.md`, `04-functions/cookies.md`, `03-file-conventions/page.md`, `03-file-conventions/proxy.md`. `searchParams` is passed unawaited into Suspense (web-patterns §6); Login stays a partial prerender.
- **Styles / i18n:** tokens only, no hex, no `style={{}}`; `en` and `uk` keys added together.

## Promote

Applied verbatim at HUMAN_ACCEPTANCE. v1's P6 is withdrawn: F2 was settled by option (a), D8, so no §6 exception exists.

- **P1** — `apps/web/docs/web-patterns.md` §11, last bullet. Replace "Login renders `<SignInForm />`, never reads `searchParams`, and always opens Dashboard." with: "Login renders `<SignInForm />`, never reads `returnTo`, and always opens Dashboard; it reads only the `signed-out` flag (`loginQuerySchema`, `z.literal('1')` with `.catch`) through a Suspense-wrapped `SignedOutNotice` that unwraps the unawaited `searchParams` (§6). (US-01-05-web, C2)"
- **P2** — `apps/web/docs/web-patterns.md` §11, new bullet after the `withSameOrigin` bullet: "Logout is `POST /api/auth/sign-out` (`withSameOrigin`): `signOutSession()` locks the `bff.session` row (`deleteLockedSession`, the same lock as `withLockedSession`, no expiry filter), reads its refresh token and deletes it in one transaction; the cookie is cleared in a `finally` on every path; only after the commit does `lib/api/sign-out.ts` revoke the token at NestJS. A storage error answers `500 { code: 'unexpected' }` without calling NestJS; every NestJS outcome answers `204`. The client treats `204` and any `5xx` as signed out, and any other status or a network error as a failure (toast, retry allowed). (US-01-05-web, C1, C4, C7)"
- **P3** — `apps/web/docs/web-patterns.md` §11, new bullet after P2: "Cross-tab sign-out: the tab that signs out posts `SIGNED_OUT_MESSAGE` on `BroadcastChannel(SIGNED_OUT_CHANNEL)` (`features/auth/constants.ts`) and replaces itself with `/<locale>/login?signed-out=1` (`signedOutPath`). `(protected)` and `(onboarding)` layouts render `<SignedOutListener />`; auth pages do not listen. A tab that misses the message is refused on its next protected request (`session_missing`). (US-01-05-web, C3)"
- **P4** — `apps/web/docs/web-patterns.md` §7, after "one file per NestJS call using native `fetch` … (no retry, never throws, never logs)": append "An adapter whose outcome no caller branches on (best-effort revoke, `lib/api/sign-out.ts`) returns `Promise<void>` instead of `Result<T>`; it still never throws. (US-01-05-web, C7)"
- **P5** — `apps/web/docs/web-patterns.md` §10a, end of the submit-guard paragraph: "A non-form action button that must keep focus while pending (Log out) uses `aria-disabled="true"` + `aria-busy="true"` with the synchronous `useRef` lock instead of the native `disabled` attribute, styled with `aria-disabled:opacity-50`; its label does not change. The action still runs through `useMutation` (§6); tests await the pending attributes, since TanStack renders them one macrotask after the click. (US-01-05-web D3, D8)"

## For the human

- **To look at in the diff:**
  - `apps/web/src/lib/db/session-repository.ts` `deleteLockedSession` and `apps/web/src/lib/auth/session.ts` `signOutSession` (lock order, `finally`).
  - `apps/web/src/app/api/auth/sign-out/route.ts`.
  - `apps/web/src/features/auth/hooks/use-log-out.ts` (the D8 rework).
- **Residual risks, all accepted in the spec:**
  - When the BFF storage fails, the NestJS session stays valid until its idle/absolute limit.
  - A proxy-generated `5xx` (Caddy 502/504) is read as signed out while the cookie survives, so the tab bounces to Dashboard with no notice.
  - The sending tab also receives its own broadcast (duplicate replace).
- **Unverified:** the plan's manual browser check (pending focus, two tabs in different locales) was run neither in IMPLEMENTATION nor here.
- **Follow-up:** F3 / D9 — a small story to decide how `proxy.ts` reaches `redirectBySession` without pulling client components into the Edge build trace, before more client components join the `features/auth` barrel. Optional: F5 (shared `searchParams` promise type), F7 (semantic divider).
