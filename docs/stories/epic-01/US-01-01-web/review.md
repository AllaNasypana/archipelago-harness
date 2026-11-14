---
artifact_type: review
story: US-01-01-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T16:54:46Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: ba721481b907 }
---

# US-01-01-web — Review

Diff reviewed: `git diff 3c82d73` plus untracked files under `apps/web`. `README.md` and
`docs/stories/epic-01/backlog.md` were already modified before this story, so they are not part of
this review. No file outside `apps/web` and this story's folder changed.

## Verdict

PASS. All checks pass, every AC has a passing test or a stated manual reason, and no finding is
blocking.

## Checks

Run from the repo root on 2026-11-14 with the DB up (`archipelago-postgres-1`, `archipelago-mailpit-1`).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` (plan Checks 1) | 0 | generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. Every api and web task was a cache miss and ran; only the `shared` and `api-client` tasks were cache hits. web: 42 files, **417 tests passed**. api: 27 files, 344 passed. The web build lists `/[locale]/login` as partial prerender (`/en/login`, `/uk/login`) and `/api/auth/sign-in` as dynamic. |
| `pnpm --filter @archipelago/web test:int` (plan Checks 2) | 0 | 3 files, **57 tests passed** (`route.int-spec.ts` plus the existing session tests), against `archipelago_bff_test` |
| `pnpm --filter @archipelago/api test:e2e` | — | not run: this is a web story with no api change |
| Proxy-bundle loop (plan Checks 3) on the fresh build | 0 | `registerClientReference` 5, `SignInForm` 2 (both inside the client-reference stub), `react-hook-form` 0, `@tanstack` 0, **`zod` 383**. The pass condition holds; see finding 1. |
| `grep -rlE "API_BASE_URL\|accessToken\|refreshToken\|localhost:3001" apps/web/.next/static` | 1 | no hit: nothing server-only is in the client bundle |
| `grep -rnE "console\.\|NEXT_PUBLIC_" lib/api app/api/auth features/auth` (plan Checks 4) | 1 | no hit |
| `grep -rn 'type="email"' features/auth` (plan Checks 5) | 1 | no hit (S4) |
| `shasum -a 256 -c` over the 20 test files in `tests.md` | 0 | all 20 OK, so no test was edited after TEST_FIRST |
| Cited Next docs exist in `apps/web/node_modules/next/dist/docs/` | — | all 10 paths from the spec and plan exist |
| Manual: 360 px in `en`/`uk`; end-to-end DevTools sign-in (plan Checks 6) | — | **not run.** The reviewer cannot use a browser here, and the implementor did not run them either. They are left to the human (see "For the human"). |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `login/page.spec.tsx` (h1, subtitle, tab title in en/uk, `notFound`); `sign-in-form.spec.tsx` "SignInForm content (AC-1)" (5 tests) | yes |
| AC-2 | `sign-in-form.spec.tsx` "SignInForm submit (AC-2)"; `use-sign-in-form.spec.tsx` D7 guard; `route.int-spec.ts` "success" (204, row, cookie, 30-day cap, URL, body); `lib/api/sign-in.spec.ts`; `access-token.spec.ts`; `config.spec.ts`; `query-provider.spec.tsx`; `layout.spec.tsx` | yes |
| AC-3 | `sign-in-form.spec.tsx` "invalid credentials (AC-3)" in en/uk; `route.int-spec.ts` 401 with no row and no cookie; `errors.spec.ts`; `sign-in-failure.spec.ts` | yes |
| AC-4 | `sign-in-form.spec.tsx` "rate limit (AC-4)" (countdown, F3 constant announced text with no digit, no submit during the wait, empty at 0, fallback, uk); `use-retry-countdown.spec.ts`; `remaining-seconds.spec.ts`; `parse-retry-after.spec.ts`; `format-message.spec.ts`; `route.int-spec.ts` 429 with and without `Retry-After` | yes |
| AC-5 | `sign-in-form.spec.tsx` "layout (AC-5)" (no `w-[Npx]`, `w-full`, `flex-wrap`). jsdom cannot measure overflow, which is the stated reason for the manual check (AGENTS.md §8.7). The manual check itself is outstanding. | yes (manual check outstanding) |
| AC-6 a | `sign-in-schema.spec.ts` iterates every vector of `signInEmailVectors` and `signInPasswordVectors`, imported from `@archipelago/shared/validation-vectors` (ADR-004); `sign-in-form.spec.tsx` blank email and 1025-character password | yes |
| AC-6 b | `sign-in-form.spec.tsx` api field errors; `route.int-spec.ts` 400 pass-through | yes |
| AC-6 c | `sign-in-form.spec.tsx` 500 and network error; `route.int-spec.ts` 8 cases with no row and no cookie | yes |
| AC-7 a | `route.int-spec.ts` "request guard (AC-7a)" | yes |
| AC-7 b | `client-ip.spec.ts`; `route.int-spec.ts` "X-Client-Ip (AC-7b)" | yes |
| AC-7 c | `parse-sign-in-body.spec.ts`; `route.int-spec.ts` "request body (AC-7c)" | yes |
| AC-7 d | `route.int-spec.ts` "nothing sensitive reaches the browser (AC-7d)" covers 204/400/401/403/429/500; `server-only.spec.ts` now scans `lib/api` | yes |

**Human decision F3 (screen-reader text without a number):** implemented as in the plan.
`noticeOf` sets `announcedText` to `rateLimitedWaitUnknown`, and the live sentence is
`aria-hidden`. A test asserts it.

**Contract vs `dependency_spec`:** `POST /api/v1/auth/sign-in` sends a `{email,password}` body
and an optional `X-Client-Ip` that the BFF sets itself and never copies from the browser. It
handles `401 invalid_credentials` and `429 { code: 'rate_limited' }` with an integer
`Retry-After`, and passes `Retry-After` through verbatim. The request and response types are
type-only imports from `@archipelago/api-client`. All of this matches US-01-12-api "Client-IP
header" and the 429 section.

**Deviations from the plan.** All are justified and none is blocking.

- **D2** `refine` replaces `.max(1024)`. Confirmed:
  `z.string().max(1024).safeParse('🔑'.repeat(513))` succeeds although `.length` is 1026, so
  Zod 4.6.7 counts code points.
- **D1** `withSameOrigin` takes an optional `context`. Behavior is unchanged.
- **D3** The countdown starts with `now: null`, because of the build-time prerender.
- **D4** The page props are written out by hand instead of using `PageProps<…>`.
- **D5** `onSubmit` builds `handleSubmit` inside the handler.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | non-blocking | Scope / bundle | `apps/web/src/features/auth/index.ts:3` | `parseSignInBody` is exported through the barrel that `proxy.ts` imports, so Zod now ships in the proxy chunk (383 hits; the baseline had 0). The proxy runs on every page request. This is not a boundary breach: the proxy is server code, and the plan (D3) and spec (Open point 5) accepted it as owner-visible weight. | Later: let the route import the parser from a server-only entry, or move it to `lib/api`, so the proxy graph stays Zod-free. Owner decision. |
| 2 | non-blocking | Readability / a11y | `apps/web/src/features/auth/components/sign-in-form.tsx:44,49` | Both links lack `focus-ring`. The spec's Accessibility section says "Focus is visible (`focus-ring`)", and `utilities.css` gives that utility to every interactive element. The browser's default focus outline (colored by `outline-ring/50`) still shows, so WCAG 2.4.7 is met. | Add `focus-ring` to both `Link` class lists. |
| 3 | non-blocking | Readability (§8) | `apps/web/src/features/auth/hooks/use-sign-in-form.ts:32-60` | `noticeOf` is a pure view-model function inside the hook file. Per §8, pure helpers live in `utils/` and are tested without rendering. Today it is covered only through the component tests. | Move it to `features/auth/utils/sign-in-notice.ts` when the file is next touched. |
| 4 | non-blocking | Readability (naming) | `apps/web/src/features/auth/components/sign-in-alert.tsx:11` | The props are an inline literal `{ notice: SignInNotice \| null }`. The convention, and `field.tsx`, use a named `<Component>Props`. | `type SignInAlertProps = { notice: SignInNotice \| null };` |
| 5 | non-blocking | Readability | `apps/web/src/features/auth/utils/sign-in-failure.ts:25-26` | The `_status` parameter is unused. It exists only because the pre-written spec calls the function with it, since the mapping goes by `code`. | Drop it together with a test update in a later story, or leave it. |
| 6 | non-blocking | Plan text | `docs/stories/epic-01/US-01-01-web/plan.md` row 7 | The plan still says `.max(1024)`. The code correctly uses a UTF-16 `refine` (implementation deviation 2). | No code change. Promote P6 records the rule. |

No blocking findings:

- **Security:** origin check first; body rebuilt; no tokens, user id or `sessionExpiresAt` in any response; no logging; `server-only` on every `lib/api` and `lib/auth` file; session via the existing `createSession` (30-day cap, fixation replacement, cookie only after insert); `API_BASE_URL` not `NEXT_PUBLIC_`; no secrets in `.env.example`.
- **Styles:** no raw hex, no `style={{}}`, no copied class sets.
- **File roles:** UI files hold no state or effects; types are in `types.ts` or `src/types/bff-error.ts` (two users).

## Promote

Each item is inserted verbatim into `apps/web/docs/web-patterns.md` at HUMAN_ACCEPTANCE.

- **P1** — §5 "`use(Context)` and Providers", append bullet:
  `- The TanStack \`QueryClient\` Provider is \`src/providers/query-provider.tsx\` (\`useState(() => new QueryClient())\`, no default options, so mutations do not retry), mounted in \`[locale]/layout.tsx\` inside \`I18nProvider\`. (US-01-01-web)`
- **P2** — §7 "Error format: BFF → browser", replace the bullet starting "`401` → session ended" with:
  `- Only \`code: 'session_invalid'\` means "session ended": clear client state and redirect to login. A \`401\` with another code (e.g. \`invalid_credentials\`) is an ordinary failure. The client maps BFF failures by \`code\`, never by status. Unknown errors → generic \`errors.unexpected\`, details only in server logs (without tokens or personal data). (ADR-008, US-01-01-web)`
- **P3** — §7, append bullets:
  `- \`lib/api\` layout (US-01-01-web): \`config.ts\` (\`parseApiBaseUrl(env)\`, server-only \`API_BASE_URL\`, validated in \`instrumentation.ts\`), one file per NestJS call using native \`fetch\` with type-only imports from \`@archipelago/api-client\` (no retry, never throws, never logs), and \`errors.ts\` as the one mapper: \`apiFailure(response, { expected: [[status, code]…], fields })\` → \`ApiFailure\`, \`bffErrorResponse(failure)\`, \`unexpectedFailure\`. \`Result<T>\` and \`ApiFailure\` live in \`lib/api/types.ts\`; \`BffError\` lives in \`src/types/bff-error.ts\`.`
  `- A NestJS \`429 rate_limited\` becomes BFF \`429 { code: 'rate_limited' }\` with \`Retry-After\` copied verbatim when NestJS sent one (\`ApiFailure.retryAfter\`).`
  `- Form mutations: the \`mutationFn\` returns failures as values (\`{ ok: false, … }\`) and never rejects; the hook then calls \`setError(field, { type: 'server', message: code })\` per field error and shows a form-level alert for a \`code\` without fields.`
- **P4** — §10 "Localization", append bullet under **Messages**:
  `- Placeholders \`{name}\` are filled with \`formatMessage(template, values)\` from \`@/features/i18n\` (\`String(value)\`, no \`Intl\`, no plurals); \`uk\` texts avoid plural forms (e.g. "{seconds} с"). (US-01-01-web)`
- **P5** — §10a "Form primitives", append:
  `The submit guard is a \`useRef\` flag set synchronously in the handler (plus "waiting" and "succeeded" states); the button stays \`isLoading\` from submit until the route changes after success (\`formState.isSubmitting || mutation.data?.ok === true\`). A live countdown inside the \`role="alert"\` region is \`aria-hidden\`; the announced text is a constant sentence with no changing number, so it is read once. (US-01-01-web, F3)`
- **P6** — §10a, append:
  `Zod messages are the api's field error codes (\`is_string\`, \`is_not_empty\`, \`max_length\`), never Zod's English text, so \`errors.<code>\` is the one lookup for client and api errors; an unknown code shows \`errors.unexpected\`. A length bound mirrored from \`@MaxUtf16Length\` uses \`.refine((v) => v.length <= N, 'max_length')\`, because Zod 4's \`.max\` counts code points, not UTF-16 units. (US-01-01-web)`
- **P7** — §11 "BFF session and state-changing route handlers", append bullet:
  `- A BFF call to NestJS sends \`X-Client-Ip\` built from the rightmost \`X-Forwarded-For\` entry (\`clientIpFrom\` in \`lib/api/client-ip.ts\`), omitted when absent; a browser-sent \`X-Client-Ip\` is never forwarded, and the outgoing body is rebuilt from schema-parsed fields, never the raw body. (US-01-01-web, D-01-16)`
- **P8** — §12 "Tests", in the `server-only` bullet replace "every `lib/auth` and `lib/db` file" with "every `lib/auth`, `lib/db` and `lib/api` file".

## For the human

- **Run the two manual checks before accepting:**
  - AC-5 at 360 px in `en` and `uk`, with the rate-limited notice visible.
  - One end-to-end sign-in against a running api (`pnpm db:up`, api `dev`, web `dev`). DevTools
    should show only the `__Host-session` cookie (HttpOnly) and a `204` with no body.

  Neither the implementor nor the reviewer ran them.
- **Where to look in the diff:**
  - `app/api/auth/sign-in/route.ts` (28 lines; the whole BFF boundary)
  - `lib/api/errors.ts` (the one mapper)
  - `features/auth/hooks/use-sign-in-form.ts` (the guard, focus handling, the F3 notice)
  - `lib/auth/same-origin.ts` (`context` is now optional; a type-only change)
- **Residual risks and owner follow-ups:**
  - Zod is now in the proxy bundle (finding 1).
  - There is no timeout on the NestJS call (spec Open point 3).
  - BFF logging still needs an ADR before it starts (S2, ADR-007).
  - Caddy must remain the single `X-Forwarded-For` hop (Open point 4).
  - Deployment must set `API_BASE_URL` (Open point 1). `apps/web/.env` was updated locally.
- **Expected until later stories:**
  - `/<locale>/dashboard` renders the 404 until US-00-04-web.
  - "Forgot Password?" is redirected back to `/login` until US-01-09-web.
- **Optional quick fixes** (non-blocking): findings 2–4.
