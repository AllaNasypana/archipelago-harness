---
artifact_type: review
story: US-01-03-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-19T15:20:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
---

# US-01-03-web — Review

Diff: the working tree against `e0465df`, including untracked files. Paths are relative to
`apps/web/src/` unless they say otherwise. Second review: it answers `implementation.md` v3,
which responds to the v1 findings.

## Verdict

PASS. All checks pass, every AC has a passing test, and the two blocking findings of v1 (F1, F2)
are resolved. F3–F5 are resolved too. F6 and F7 stay open; neither is blocking.

## Checks

Environment: local PostgreSQL + Mailpit up, `apps/web/.env` present. Run from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks successful. api: 41 files and 643 tests passed. web: 103 files and 1291 tests passed. `next build` listed `/[locale]/register`, `/terms`, `/privacy` and `/api/auth/register`. The 2 Turbopack Edge `BroadcastChannel` warnings (F6) and the `act()` stderr in the register-form rate-limit specs are unchanged from v1 |
| `pnpm --filter @archipelago/web test:int` | 0 | 6 files, 147 tests passed |
| SHA-256 of the 21 test files in `tests.md` v2 (`shasum -a 256 -c`) | 0 | 21 of 21 OK |
| New `type`/`interface` declarations in the diff outside `types.ts` | — | Only `<Component>Props` remain: `RegisterPageProps`, `TermsPageProps`, `PrivacyPageProps`, `PasswordChecklistProps`, `RegistrationIncompleteProps`, `NewTabLinkProps`, `TermsConsentProps` |

Not run: a manual browser pass, because this stage has no browser. `pnpm --filter @archipelago/api test:e2e` was not run because this is a web story with no api change.

## AC coverage

The code changes since v1 are type moves, renames and one shared constant. No test changed (hashes
match), and every test passes again. Coverage is the same as v1.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `app/[locale]/(auth)/register/page.spec.tsx`; `register-form.spec.tsx`; `password-checklist.spec.tsx`; `components/ui/field.spec.tsx`; `proxy.spec.ts`; `styles/theme.spec.ts` | yes |
| AC-2 | `register-schema.spec.ts` (shared vector sets); `password-checks.spec.ts`; `parse-register-body.spec.ts`; `register-form.spec.tsx`; `route.int-spec.ts` (400 without calling NestJS) | yes |
| AC-3 | `lib/api/register.spec.ts`; `register-failure.spec.ts`; `register-form.spec.tsx`; `route.int-spec.ts` | yes |
| AC-4 | `lib/api/register.spec.ts`; `browser-time-zone.spec.ts`; `establish-session.spec.ts`; `route.int-spec.ts`; `register-form.spec.tsx`; `use-register-form.spec.tsx` | yes |
| AC-5 | `lib/api/register.spec.ts`; `route.int-spec.ts` (`500 session_not_established`, nothing written); `register-form.spec.tsx`; `use-register-form.spec.tsx` | yes |
| AC-6 | `register-toast.spec.ts`; `use-error-toast.spec.ts`; `register-form.spec.tsx`; `route.int-spec.ts` | yes |
| AC-7 | `(public)/terms/page.spec.tsx`, `privacy/page.spec.tsx`, `(public)/layout.spec.tsx`; `session-paths.spec.ts`; `proxy.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Status / fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking (v1) | Readability (§8 File roles) | `features/auth/utils/parse-register-body.ts` | `RegisterRequest` was declared outside `types.ts` | **resolved**. Now `RegisterRequest = z.output<typeof registerRequestSchema>` in `features/auth/types.ts`, imported type-only |
| F2 | blocking (v1) | Readability (§8 File roles) | `features/auth/utils/register-failure.ts` | The local `FieldErrors` type | **resolved**. Now `RegisterFieldErrors` in `types.ts`, used by `RegisterFailure` and `fieldErrorsOf` |
| F3 | non-blocking (v1) | Readability | `app/[locale]/(public)/terms/page.tsx:3`, `privacy/page.tsx:3` | `LegalPageProps` matched neither page | **resolved**. `TermsPageProps` / `PrivacyPageProps` follow §8 `<Component>Props` and match the existing `LoginPageProps` / `RegisterPageProps`. The implementor did not use `PageProps<>`, and that reason holds: the hashed `terms/page.spec.tsx` calls `generateMetadata`/`TermsPage` with `params` only, and `PageProps` also requires `searchParams`. The review's second option was valid, so this is not a deviation |
| F4 | non-blocking (v1) | Readability | `features/auth/components/terms-consent.tsx:7` | `NewTabLink` had inline anonymous props | **resolved**. Now `NewTabLinkProps` |
| F5 | non-blocking (v1) | Readability (DRY) | `lib/api/register.ts:14`, `app/api/auth/register/route.ts:16` | `session_not_established` appeared twice | **resolved**. `sessionNotEstablished` is exported and the route answers `bffErrorResponse(sessionNotEstablished)`. The response is the same: 500 with no `retryAfter`, and the int-spec passes |
| F6 | non-blocking (pre-existing) | Framework | `features/auth/index.ts` → `log-out-button`, `signed-out-listener` | Edge `BroadcastChannel` build warnings, from US-01-05-web | **still open**. Follow-up outside this story |
| F7 | non-blocking | Scope | `README.md:74` (repo root) | The diff still adds the api-layer `THROTTLE_KEY_SECRET` note. It is outside the web layer and not listed in `implementation.md` | **still open**. The human decides whether it goes in the `feat(web)` commit (see "For the human") |

No new findings. Since v1, the change touches only types, names and one exported constant.
Security, boundaries and contract conclusions from v1 still hold:
- `withSameOrigin` on the route; the body is rebuilt from parsed fields.
- `X-Client-Ip` comes from `clientIpFrom`.
- Tokens stay server-side; the route answers 204 with no body.
- A pre-existing cookie is replaced (D3).
- Nothing is logged; `server-only` is imported in `lib/api/register.ts` and `lib/auth/establish-session.ts`.
- Data access is `bff` only.
- The adapter matches `US-01-03-api/spec.md` v2.
- The shared vectors are imported, not copied (ADR-004).

## Promote

- `P1` — `apps/web/docs/web-patterns.md` §2, second bullet. Replace
  "`PUBLIC_PATHS` in `features/auth/constants.ts`: `/`, `/login`, `/register`" with:
  "`PUBLIC_PATHS` in `features/auth/constants.ts`: `/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`; non-auth public pages live in the `(public)` route group, which renders them in `AuthLayout` and leaves them out of `AUTH_PATHS` (US-01-03-web, D-01-28)"
- `P2` — `apps/web/docs/web-patterns.md` §10a, append to the paragraph that starts "Zod messages are the api's field error codes":
  " Minimum lengths in UTF-16 units use `.refine((v) => v.length >= N, 'min_length')` for the same reason, after `.trim()` when the api trims. A cross-field rule (e.g. `matches_password`) is an object `.refine` with `path` and Zod 4's `when` (run only when both raw values are strings), so it is reported together with the other fields' errors; `.extend` comes before any object refinement. (US-01-03-web)"
- `P3` — `apps/web/docs/web-patterns.md` §7, append to the `lib/api` layout bullet:
  " A BFF code that a form must tell apart from `unexpected` is produced by the adapter, the one mapping place: e.g. `lib/api/register.ts` turns an unreadable `201` into `500 session_not_established`, and adds `fieldErrors: { email: ['email_already_registered'] }` to the `409`. Credentials from NestJS become a BFF session only through `establishSession(credentials)` (`lib/auth/establish-session.ts`, server-only, returns `boolean`, never throws or logs); each route maps `false` to its own code. (US-01-03-web)"
- `P4` — `apps/web/docs/web-patterns.md` §7, append to the "Error toasts" bullet:
  " Form hooks get this lifecycle from `useErrorToast()` (`features/auth/hooks/use-error-toast.ts`: `show(content)` dismisses the previous id first, `clear()`, dismiss on unmount) instead of their own toast-id ref. (US-01-03-web)"

## For the human

- **Ready for acceptance.** The v1 blockers were type moves into `features/auth/types.ts`. Behavior did not change, and the hashed tests are untouched and pass.
- **`README.md` (F7):** the root README still gains a `THROTTLE_KEY_SECRET` note for `apps/api/.env`, which looks like a leftover of US-01-03-api. Decide whether it goes in this web commit, a separate commit, or nowhere.
- **Pre-existing debt for later stories:**
  - The Edge `BroadcastChannel` build warnings (F6), through `proxy.ts`/route handlers → `@/features/auth` → client components.
  - `act()` stderr in the rate-limit form specs (sign-in and register).
  - The file-local `FieldErrors` in `sign-in-failure.ts`, which is now inconsistent with `RegisterFieldErrors`.
- **Residual risks (spec Open points, accepted at spec approval):**
  - A NestJS timeout after commit shows `unexpected`, and a retry then shows "already registered".
  - The AC-5 panel disappears on a locale toggle or reload.
  - A replaced session's refresh token is not revoked at NestJS (D3).
- **What to look at in the diff:**
  - `use-register-form.ts`: the submit lock, the focus-then-toast order and the server field errors.
  - `register-form.tsx`: fields registered in tab order (deviation 2).
  - `register-schema.ts`: the `when` guard.
  - `lib/api/register.ts`: the 201 shape check and the 409 `fieldErrors`.
- **Not verified:** a manual browser pass (360 px wrap, real new-tab behavior, screen reader output of the checklist).
