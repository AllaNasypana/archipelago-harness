---
artifact_type: specification
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:07:02Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/clarification.md, version: 1 }
risk: high
---

# US-00-06-web — Server-only auth entry for proxy and route handlers

## Summary

Features `auth` and `i18n` each get a second public entry, `server.ts`, that re-exports only
server-safe (server or pure) code. `src/proxy.ts` and the BFF route handlers import through it,
so `next build` no longer pulls `session-channel.ts` (`BroadcastChannel`) into the Proxy bundle,
and a Vitest scan fails when a `server.ts` reaches client code again. Import paths only: no
behavior, UI, copy, NestJS, cookie or session change (D-01-35, NFR-001, C1–C4).

## Acceptance criteria

- **AC-1** Given `pnpm --filter @archipelago/web build`, then its output contains no warning
  mentioning `BroadcastChannel` or the Edge Runtime; evidence is the recorded build output at
  IMPLEMENTATION and REVIEW. _(D-01-35, epic-review F5, C4)_
- **AC-2** Given `src/proxy.ts` and every `src/app/api/**/route.ts`, then each import of a
  feature is `@/features/<feature>/server`, never `@/features/<feature>` or a deeper path; a
  Vitest test fails otherwise. _(D-01-35, C1, C2)_
- **AC-3** Given every `src/features/*/server.ts`, then a Vitest scan of its transitive import
  graph fails when it reaches a file whose first statement is `'use client'` or a file under a
  feature's `components/` or `hooks/`; it finds at least the `auth` and `i18n` entries. _(C3)_
- **AC-4** Given a fixture entry that reaches a `'use client'` file, a `components/` file and a
  `hooks/` file, then the same scan reports each of the three (the guard proves it catches a
  client import). _(C3, clarification Spec checklist)_
- **AC-5** Given the existing proxy redirects (web-patterns §2) and the auth route handlers, then
  they behave as before: the tests under **Regression** pass with no edit. _(D-01-35, NFR-001,
  story AC-3)_

Story AC-1 → AC-1; story AC-2 → AC-2, AC-3, AC-4; story AC-3 → AC-5.

## Out of scope

- Pages, layouts and components: they keep `@/features/auth` / `@/features/i18n` (`index.ts`)
  (context R5, R8).
- `session-channel.ts`, the hooks that use it, `redirectBySession` logic, route-handler behavior,
  NestJS calls, cookies (clarification Out of scope; R3, R7). NFR-001 is unaffected: no credential moves.
- An ESLint import rule, a CI build-log check, new dependencies (C3, C4).
- `requireAccount`: used only by pages, stays in `index.ts` only.
- `i18n/index.ts`: unchanged (pages, components and `components/ui` still use all of it).
- ADR-001 D2 (route handlers with NestJS mocked, pure functions): no new handler or pure
  function; the existing specs stay the proof (AC-5).

## Design — web

### Route

No route added or changed. `src/proxy.ts` and 9 handlers change one import line each (below).
Proxy runs on Node.js; the warning is Turbopack's Edge check (context R1;
`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` §Runtime).

### Components — public entries

| File | Exports |
| --- | --- |
| `features/auth/server.ts` (new) | `redirectBySession`; `parseConfirmPasswordResetBody`, `parsePasswordResetBody`, `parseRegisterBody`, `parseResendVerificationBody`, `parseSignInBody`, `parseVerifyEmailBody`; `googleStartQuerySchema`; `googleFailurePath`, `googleSuccessPath`; `internalReturnPath`; `sessionExpiredPath` |
| `features/auth/index.ts` | drops the 12 names above (outside `features/auth` only proxy / handlers use them; web-patterns §8 "index.ts exports only what other modules use"); keeps the 16 components and `requireAccount` |
| `features/i18n/server.ts` (new) | `defaultLocale`, `LOCALE_COOKIE`, `locales`; `isLocale`, `localeFromCookie`, `swapLocale`; `type Locale` |
| `features/i18n/index.ts` | unchanged |

Neither `server.ts` starts with `import 'server-only'`. `server.ts` means "safe in a server
bundle: no client code", not "secret, server-only". `i18n/server.ts` is reached from auth
utils that client hooks also import (`recovery-destination` ← `use-sign-in-form`,
`forgot-password-schema` ← `use-forgot-password-form`, `internal-return-path` ←
`use-session-ended-redirect`); `server-only` there would fail the client build
(`next/dist/build/webpack-config.js` ~l.1138 errors on `server-only` in client layers).
`server-only` is for modules holding secrets (`01-app/01-getting-started/05-server-and-client-components.md`
§Preventing environment poisoning); these entries re-export pure code. One rule for both
entries keeps the §8 promotion to one line.

### Import changes

| File | From → to |
| --- | --- |
| `src/proxy.ts` | `@/features/auth` → `@/features/auth/server`; `@/features/i18n` → `@/features/i18n/server` |
| `app/api/auth/{google/start, google/callback, verify-email, register, password-reset, password-reset/confirm, sign-in}/route.ts`, `app/api/account/verification-email/route.ts`, `app/api/session/clear/route.ts` | `@/features/auth` → `@/features/auth/server` |
| `app/api/auth/google/callback/route.ts`, `app/api/session/clear/route.ts` | `@/features/i18n` → `@/features/i18n/server` |
| auth files reached from `auth/server.ts`: `types.ts`, `utils/google-callback-destination.ts`, `utils/recovery-destination.ts`, `utils/internal-return-path.ts`, `utils/parse-resend-verification-body.ts`, `utils/session-expired-path.ts`, `schemas/google-start-query-schema.ts`, `schemas/forgot-password-schema.ts`, `schemas/resend-verification-body-schema.ts` | `@/features/i18n` → `@/features/i18n/server` (C2) |

The 9 auth files are the full list found by a trial scan of the graph from the `auth/server.ts`
exports (32 files reached, none client today apart from the i18n `index.ts` hop). Other auth
files keep `@/features/i18n`.

### Scan (AC-2–AC-4) — one spec, `node` environment

Location: `src/features/server-entries.spec.ts` (model: `src/lib/auth/server-only.spec.ts`).

| Part | Rule |
| --- | --- |
| Entry discovery | every `src/features/*/server.ts`; assert the list contains `auth` and `i18n` |
| Import statements | static `import … from '…'`, side-effect `import '…'`, `export … from '…'`, multi-line, **type-only included** (one parse rule, matches C2/C3 "whole graph") |
| Followed | `@/…` (→ `src/…`) and relative specifiers; bare packages (`next/server`, `zod`) are leaves |
| Resolution | exact file, then `.ts`, `.tsx`, `/index.ts`, `/index.tsx`; a non-TS file (`en.json`) is a leaf; an unresolvable `@/` or relative specifier fails the test |
| Client file | first statement (comments and blank lines skipped) is `'use client'` or `"use client"`, or path matches `/features/<x>/components/` or `/features/<x>/hooks/` |
| Report | per entry, each client file with the import chain that reached it |
| AC-2 part | `src/proxy.ts` and every `src/app/api/**/route.ts`: every `@/features/…` specifier matches `^@/features/[^/]+/server$` |
| AC-4 fixture | `src/test/fixtures/server-entry/features/demo/` (outside the discovery glob): `server.ts` → `utils/widget.ts` (`'use client'`), `components/panel.tsx`, `hooks/use-panel.ts`; valid TS (typechecked, linted); the scanner runs on that root and must report all three |

The scanner functions live in the spec file (as in `server-only.spec.ts`); no new dependency.

### Regression (AC-5) — run, do not edit

Unit (`pnpm --filter @archipelago/web test`): `src/proxy.spec.ts`,
`features/auth/utils/redirect-by-session.spec.ts`, `route.spec.ts` of `account/verification-email`,
`auth/google/start`, `auth/password-reset`, `auth/password-reset/confirm`, `auth/verify-email`;
the specs of the 9 re-pointed auth files and the 5 page/layout specs that mock `@/features/auth`.
Integration (`pnpm --filter @archipelago/web test:int`, needs `pnpm db:up`): `route.int-spec.ts`
of `account/verification-email`, `auth/google/callback`, `auth/google/start`,
`auth/password-reset/confirm`, `auth/register`, `auth/sign-in`, `session/clear`. None mocks
`@/features/auth` or `@/features/i18n` (context R8; checked again), so no mock path changes.

### AC-1 evidence

`pnpm --filter @archipelago/web prisma:generate` then `pnpm --filter @archipelago/web build`;
record the line count of warnings and that none names `BroadcastChannel` / Edge Runtime.

### Form, UI states, Design, Strings, Accessibility

None: no UI, no form, no new string, no mockup (context R4).

### BFF and data

No route handler, NestJS call, error mapping, cookie or session effect changes (R3); web-patterns
§11 rules stay as they are.

### Promote at HUMAN_ACCEPTANCE (proposed text)

| Where | Change |
| --- | --- |
| `apps/web/docs/patterns/08-file-roles.md` tree | `server.ts  # server-safe public API (no components/hooks/'use client'): the import path for proxy.ts, app/api route handlers and other features' server code` |
| same, bullets | "A feature used by `proxy.ts` or route handlers adds `server.ts`, re-exporting only server or pure code; pages and components keep `index.ts`. `src/features/server-entries.spec.ts` fails if a `server.ts` reaches client code. Not marked `server-only`. (US-00-06-web)" |
| `apps/web/AGENTS.md` l.61 | "…import a feature only through its `index.ts` (`proxy.ts` and `app/api` route handlers: its `server.ts`)." |
| `apps/web/docs/web-patterns.md` row 8 | "imports go through `index.ts` (`server.ts` for proxy and route handlers)" |
| `apps/web/docs/patterns/02-proxy.md` l.15 | "exported from `@/features/auth/server`" |

## Open points

- Trimming `auth/index.ts` is safe for the page specs that `vi.mock('@/features/auth', …)`: their
  factories supply components and `requireAccount` only (R8).
- If a future pure file inside `auth` is reached from `server.ts` and imports `@/features/i18n`,
  the scan names it; the fix is the same one-line re-point.
