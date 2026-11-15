---
artifact_type: review
story: US-01-04-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T20:56:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
---

# US-01-04-web — Review

Diff: working tree against base `c441c2a` plus untracked files under `apps/web`. `README.md` is
an unrelated change and was ignored.

## Verdict

PASS — all checks pass (web build exit 0, route is Partial Prerender), every AC has a passing
test, test hashes match `tests.md`, and no finding is blocking.

## Checks

| Command                                                                             | Exit | Result                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                        | 0    | postgres + mailpit healthy (no reset)                                                                                                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate`                                    | 0    | Prisma Client 7.10.1 generated                                                                                                                                                                        |
| `pnpm --filter @archipelago/web prisma:generate`                                    | 0    | Prisma Client 7.10.1 generated                                                                                                                                                                        |
| `pnpm turbo run lint typecheck test build`                                          | 0    | 12/12 tasks (8 cache hits). api: 32 files / 399 tests; web: 80 files / 895 tests passed                                                                                                               |
| `pnpm --filter @archipelago/web build` (run directly, uncached)                     | 0    | Compiled; `/[locale]/session-expired`, `/en/session-expired`, `/uk/session-expired` are `◐` Partial Prerender: `searchParams` is read inside `<Suspense>` (plan Check 5)                              |
| `npx prettier --check` on every changed/new `apps/web` file and `US-01-04-web/*.md` | 0    | all formatted                                                                                                                                                                                         |
| `npx prettier --check apps/web/src/features apps/web/src/app` (wider)               | 1    | 4 files not formatted, none touched by this story (`app-shell/actions/set-sidebar-cookie.spec.ts`, `i18n/utils/locale.spec.ts`, `app/[locale]/page.tsx`, `app/[locale]/page.spec.tsx`) — pre-existing |
| `shasum -a 256` of the 10 test files listed in `tests.md`                           | 0    | all 10 match                                                                                                                                                                                          |
| `pnpm --filter @archipelago/api test:e2e`                                           | —    | not run: web story, no api change                                                                                                                                                                     |
| `pnpm --filter @archipelago/web test:int`                                           | —    | not run: no `lib/` or `app/api` file in the diff (plan Checks)                                                                                                                                        |

Test stderr carries React `act(...)` warnings from `sign-in-form.spec.tsx` (Link state updates);
they do not fail tests.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                    | Passing |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `session-expired-query-schema.spec.ts` (reason/returnTo fallbacks); `session-recovery.spec.tsx` "reason text" (en/uk × expired/replaced/missing/unknown/array); `locale-toggle.spec.tsx` keeps query; `session-expired/page.spec.tsx` h1 + title en/uk, `notFound`; messages parity     | yes     |
| AC-2 | `session-recovery.spec.tsx` "initial state" (one button, no link, no Google; reveal by click and Enter; Email focused; no register line); `sign-in-form.spec.tsx` recovery prop; page spec (Lock `aria-hidden` before h1, outside Suspense)                                             | yes     |
| AC-3 | `recovery-destination.spec.ts` accept table; `use-sign-in-form.spec.tsx` recovery destinations + Login regression; `session-recovery.spec.tsx` `/uk/goals?x=1` → `/en/goals?x=1`; `login/page.spec.tsx` no `recovery`, `searchParams` never read                                        | yes     |
| AC-4 | `recovery-destination.spec.ts` 24 reject vectors + `uk` dashboard; `use-sign-in-form.spec.tsx` rejected returnTo; `session-recovery.spec.tsx` `//evil.example` → `/en/dashboard`                                                                                                        | yes     |
| AC-5 | `session-recovery.spec.tsx` "submit lock" (Signing In… disabled, one request, stays loading after 204); `use-sign-in-form.spec.tsx` two synchronous submits → one fetch; errors/toasts/429 by existing `sign-in-form.spec.tsx` (shared hook path, AGENTS.md §8.7 reason stated in plan) | yes     |
| AC-6 | `session-paths.spec.ts` `/session-expired` public + auth; `redirect-by-session.spec.ts` cookie → 307 `/en/dashboard` (query dropped), `uk`, cookieless pass-through                                                                                                                     | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                                           | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                          | Fix                                                                                                                           |
| --- | ------------ | ----------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/web/src/features/auth/hooks/use-sign-in-form.ts:59-64`                        | The mount-focus effect suppresses `react-hooks/exhaustive-deps`. That suppression is on the React Compiler's default bail-out list (`babel-plugin-react-compiler@1.0.0` `DEFAULT_ESLINT_SUPPRESSIONS`). Probed: no regression today — the hook was already skipped at base `c441c2a` for its `try/finally` (`BuildHIR::lowerStatement`), but it is now a second, avoidable reason (web-patterns §1, ADR-003). `isRecovery` exists only for this. | List the deps `[isRecovery, form]` (both stable for the mount, so behaviour is unchanged) and drop the disable comment.       |
| F2  | non-blocking | Readability | `session-expired/page.tsx:8`, `session-recovery.tsx:9`, `use-session-recovery.ts:6` | The shape `Promise<Record<string, string \| string[] \| undefined>>` is written out three times.                                                                                                                                                                                                                                                                                                                                                 | One `SessionExpiredQuery` type in `features/auth/types.ts` (web-patterns §8), or `SessionRecoveryProps['query']` in the hook. |
| F3  | non-blocking | Correctness | `apps/web/src/features/auth/utils/recovery-destination.ts:24`                       | Only one trailing `/` is stripped (as the spec says), so `/en/login//` is not seen as a redirect chain and is navigated to. Harmless: the proxy sends a signed-in user from an auth path to Dashboard anyway; no external target is reachable.                                                                                                                                                                                                   | None required; mention if the redirect-chain rule is revisited.                                                               |
| F4  | non-blocking | Tests       | `apps/web/src/features/auth/components/sign-in-form.spec.tsx` (new `describe`)      | New tests emit React `act(...)` warnings in stderr (Link updates).                                                                                                                                                                                                                                                                                                                                                                               | Optional: wrap the render / wait as `session-recovery.spec.tsx` now does.                                                     |

Checked without findings:

- **Spec/plan conformance:** every file in plan rows 1–13 is present and matches; "Not changed"
  files untouched; no stubs left (`not implemented` absent). Option A backslash rule implemented
  as planned.
- **Boundaries:** no BFF route, no NestJS call, no `lib/` or DB change; client files import feature
  files by relative path; `page.tsx` imports only via `@/features/auth` / `@/features/i18n`
  `index.ts`. File roles (§8): page = await params + static markup; component = one hook +
  `useI18n` + `<Component>Props`; state/effects in hooks; util pure; `SignInRecovery` in
  `types.ts`.
- **Security:** `returnTo` is validated by `internalReturnPath` + raw-`\` reject + redirect-chain
  check before `router.replace` (use-router.md untrusted-URL warning); never sent to the BFF;
  `/session-expired` in `AUTH_PATHS` keeps signed-in users out; no token, session ID or secret in
  client code or logs.
- **Contract:** sign-in BFF call unchanged; `dependency_spec` (US-01-04-api) not touched; no new
  mirrored rule, so no ADR-004 vector set needed.
- **Framework:** cited docs exist under `apps/web/node_modules/next/dist/docs/01-app/`
  (`03-api-reference/03-file-conventions/page.md`, `01-getting-started/08-caching.md` "Working
  with runtime APIs", `03-api-reference/04-functions/{generate-metadata,use-search-params,use-router}.md`);
  `searchParams` is used as a promise (the synchronous form is the deprecated one). Build confirms
  the Suspense placement.
- **Styles/i18n:** tile classes are one-off (only use; spec Design and §9 last row); tokens only,
  no raw hex, no `style={{}}`; five `auth.sessionExpired.*` keys in `en` and `uk`, texts as spec.

## Promote

- `P1` — `apps/web/docs/web-patterns.md` §2, after the `PUBLIC_PATHS` / `AUTH_PATHS` description —
  "`/session-expired` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session
  cookie, and a request with one is sent to Dashboard with the query dropped. Every route into
  Session Expired must end the session (delete the cookie) first, or the user bounces to
  Dashboard. (US-01-04-web, C4, D-01-26)"
- `P2` — `apps/web/docs/web-patterns.md` §11, new bullet — "A post-sign-in return target is
  honoured only on Session Expired: `<SignInForm recovery={{ returnTo }} />` navigates to
  `recoveryDestination(returnTo, locale)` (internal path under a locale, no `\`, not an auth page,
  no nested `returnTo`; locale replaced by the current one; else Dashboard). Login renders
  `<SignInForm />`, never reads `searchParams`, and always opens Dashboard. (US-01-04-web,
  LOGIN-02, D-01-26)"
- `P3` — `apps/web/docs/web-patterns.md` §6, new bullet after "Components that call
  `useSearchParams` sit inside `<Suspense>`" — "A page that needs `searchParams` in a Client
  Component passes the unawaited promise into a `<Suspense>`-wrapped component that unwraps it with
  `use()` and parses it with a Zod schema using `.catch` (e.g. `session-expired/page.tsx`); the
  page itself never awaits it, so the static shell prerenders. (US-01-04-web)"

## For the human

- Look at `features/auth/utils/recovery-destination.ts` (the open-redirect guard) and its 31-row
  spec; the Option A backslash rule means a raw `\` anywhere (also in the query) opens Dashboard.
- `/en/../uk/goals` is accepted (dot segments that stay under a locale), as the plan flagged.
- Residual risk (plan Impact): any future route that redirects to Session Expired without ending
  the session first will bounce to Dashboard — relevant for US-01-11-web, which must also carry
  `returnTo` through the Google flow.
- `useSignInForm` is not optimized by the React Compiler (pre-existing `try/finally`, plus F1).
  Not a correctness issue; worth a follow-up if render cost matters.
- Four pre-existing files outside this story fail `prettier --check` (Checks table).
