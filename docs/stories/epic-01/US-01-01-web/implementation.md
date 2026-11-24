---
artifact_type: implementation_report
story: US-01-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-14T18:20:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: ba721481b907 }
---

# US-01-01-web — Implementation

Paths are under `apps/web/src/` unless noted. All stubs from `tests.md` are replaced; no test file
was edited (SHA-256 of all 20 files re-checked against `tests.md`: all equal).

## Changes

| Plan row | File | Change | AC |
| -------- | ---- | ------ | -- |
| 1, 2 | `features/i18n/messages/en.json`, `uk.json` | `auth.signIn` (14 keys) and `errors` (4 keys), spec "Strings" verbatim | AC-1, AC-3, AC-4, AC-6 |
| 3, 4 | `features/i18n/utils/format-message.ts`, `features/i18n/index.ts` | `{name}` substitution; exported | AC-4 |
| 5 | `types/bff-error.ts` | final (type-only); `.gitkeep` removed | AC-3, AC-4, AC-6, AC-7 |
| 6 | `features/auth/types.ts` | `SignInValues`, `SignInFailure`, `SignInOutcome`, `SignInNotice` (`SignInFailure` moved out of `sign-in-failure.ts`) | AC-3, AC-4, AC-6 |
| 7 | `features/auth/schemas/sign-in-schema.ts` | Zod schema with api codes as messages; the length check is a `refine` (see Deviations) | AC-6, AC-7 |
| 8-11 | `features/auth/utils/parse-sign-in-body.ts`, `parse-retry-after.ts`, `remaining-seconds.ts`, `sign-in-failure.ts` | pure helpers, mapping by `code` | AC-3, AC-4, AC-6, AC-7 |
| 12 | `features/auth/hooks/use-retry-countdown.ts` | deadline-based countdown, interval cleared at 0 and on unmount | AC-4 |
| 13 | `features/auth/hooks/use-sign-in-form.ts` | RHF + `zodResolver`, `useMutation`, ref lock (D7), loading through success (D6), F3 notice model | AC-2, AC-3, AC-4, AC-6 |
| 14, 15 | `features/auth/components/sign-in-alert.tsx`, `sign-in-form.tsx` | UI only | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 |
| 16 | `features/auth/index.ts` | `+ SignInForm`, `+ parseSignInBody` | AC-1, AC-7 |
| 17, 18 | `providers/query-provider.tsx`, `app/[locale]/layout.tsx` | `QueryProvider` inside `I18nProvider`; `.gitkeep` removed | AC-2 |
| 19 | `app/[locale]/(auth)/login/page.tsx` | composition + `generateMetadata` | AC-1 |
| 20, 21 | `lib/utils/parse-origin.ts`, `lib/auth/app-origin.ts` | shared origin rule; `parseAppOrigin` delegates (messages unchanged) | AC-2 |
| 22-26 | `lib/api/config.ts`, `types.ts`, `client-ip.ts`, `errors.ts`, `sign-in.ts` | server-only BFF adapters; native `fetch`, type-only `@archipelago/api-client` | AC-2, AC-3, AC-4, AC-6, AC-7 |
| 27 | `lib/auth/access-token.ts` | `subjectOf` | AC-2, AC-6 |
| 28 | `app/api/auth/sign-in/route.ts` | `withSameOrigin` handler per spec "Handler steps"; no `console` | AC-2..AC-7 |
| 29 | `instrumentation.ts` | validates `API_BASE_URL` at start | AC-2 |
| 30 | `vitest.config.integration.ts` | already changed by TEST_FIRST | AC-2, AC-7 |
| 31 | `apps/web/.env.example` | `API_BASE_URL` with comment | AC-2 |
| 32 | `apps/web/.env` (git-ignored, local) | `API_BASE_URL` line appended (value not printed) | - |
| - | `lib/auth/same-origin.ts` | see Deviations | AC-7 |

## Deviations from the plan

1. **`withSameOrigin` signature** (`lib/auth/same-origin.ts`): `context` made optional
   (`(request, context?: Context)`). The pre-written `route.int-spec.ts` calls `POST(request)` with
   one argument, while Next's route validator requires the handler to accept `(request, context)`.
   An optional parameter satisfies both; behavior is unchanged and `same-origin.spec.ts` stays green.
2. **Length check is a `refine`, not `.max(1024)`** (row 7): Zod 4.6.7's `max` counts code points,
   so the shared vector "513 key emoji = 1026 UTF-16 units" was accepted. The api counts UTF-16
   units (spec "Form"), so `fitsUtf16Limit` (`value.length <= 1024`) with message `max_length`
   keeps both sides on the same vectors (ADR-004). Plan row 7 text should be updated.
3. **`useRetryCountdown` keeps `now` as `Date | null`**: a `useState(() => new Date())`
   initializer broke `next build` prerender of `/[locale]/login` (`blocking-prerender-current-time`).
   `now` is now set only in `start` and in the interval.
4. **Page props**: `page.tsx` types `params` as `{ params: Promise<{ locale: string }> }`
   instead of the generated `PageProps<'/[locale]/login'>`, because the pre-written `page.spec.tsx`
   calls the page without `searchParams`.
5. `onSubmit` takes an optional event, calls `preventDefault`, and builds `form.handleSubmit(...)`
   inside the handler (the React Compiler lint forbids passing a ref-reading handler during render).
   Behavior is as planned (D7).
6. Prettier reformatted the long `@/features/i18n` import in `[locale]/layout.tsx` while
   running (3 other pre-existing files it touched were restored with `git checkout`).

## Green run

| Command (repo root unless noted) | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | ok |
| `pnpm --filter @archipelago/web lint` | 0 | no findings |
| `pnpm --filter @archipelago/web typecheck` | 0 | ok |
| `pnpm --filter @archipelago/web test` | 0 | 42 files, 417 tests passed |
| `pnpm --filter @archipelago/web test:int` (DB up) | 0 | 3 files, 57 tests passed |
| `pnpm --filter @archipelago/web build` | 0 | `/[locale]/login` prerendered, `/api/auth/sign-in` dynamic |
| `grep -rnE "console\.\|NEXT_PUBLIC_API" lib/api app/api/auth` | 1 | no hit |
| `grep -rn 'type="email"' features/auth` | 1 | no hit |

**Proxy-bundle check (F1, D3)** on the build after the change:
`registerClientReference` 5, `SignInForm` 2 (both inside the client-reference stub message),
`react-hook-form` 0, `@tanstack` 0, **`zod` 383**. Pass condition met. The pre-change baseline
build was **not** run (the tree already contained TEST_FIRST stubs); the plan's planning-time
baseline had no `zod`. The zod hits come from `parseSignInBody` reached through
`features/auth/index.ts`, which `proxy.ts` imports. Not a boundary breach (proxy is server code),
but it is new bundle weight for the owner.

## Notes for review

- **Not done (manual):** AC-5 at 360 px in `en`/`uk` and the end-to-end DevTools sign-in against a
  running api (plan Checks 6). jsdom and stubs cannot cover them.
- `apps/web/.env` is local and git-ignored; it now has `API_BASE_URL`. Deployment must set it
  (spec Open point 1).
- Component and hook specs, run for the first time against real code, all passed unmodified; no
  `test_gap`.
- No timeout on the NestJS call and no BFF log line (plan "Owner points").
