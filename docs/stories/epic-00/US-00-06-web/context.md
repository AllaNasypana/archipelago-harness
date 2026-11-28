---
artifact_type: context
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T10:49:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 59e668675e37 }
  - { path: apps/web/docs/web-patterns.md, commit: 59e668675e37 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
---

# US-00-06-web — Context

## Story in one line

Give `src/proxy.ts` and the BFF route handlers a way to import the server-side parts of feature
`auth` (session redirect, body parsers, path helpers) without loading the feature's client
components and hooks, so `next build` stops warning about `BroadcastChannel` and a test fails if
client code creeps back in. Pure refactor of import paths: no behavior, UI, copy, NestJS or
session change (D-01-35, NFR-001).

Not binding here: epic-02 `decisions.md` D-02-01…04 (none names this story or feature `auth`);
D-01-37 (Suspense session reads) is its own story; no other ADR applies — no API, ID, date,
error-format, session-generation or name rule changes. No design correction or mockup (no UI).

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-001 — Credential isolation

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

### docs/epics/EPIC-02_Projects_Management.md

#### Carried over from EPIC-01 — D-01-35

> | D-01-35 | `proxy.ts` and the BFF route handlers get an auth entry point that pulls no client code (removes the two `BroadcastChannel` build warnings). |

### docs/stories/epic-01/decisions.md

#### D-01-35 — Decision

> - **Decision:** Carried to a small web story in the receiving epic. `apps/web/src/proxy.ts` and the BFF route handlers import the `@/features/auth` barrel, which also re-exports client components; `next build` therefore prints 2 Turbopack warnings about `BroadcastChannel` in the Edge Runtime (`use-signed-out-listener.ts`, `use-log-out.ts`). Proxy runs on Node.js and the build passes, so EPIC-01 accepts the warning. The receiving story gives `proxy.ts` and the route handlers an entry point that pulls no client code, before more client components join the barrel; how is settled at its SPECIFICATION / PLANNING.

### docs/stories/epic-01/epic-review.md

#### F5 — where the warnings come from now

> | F5  | Non-blocking | Carry-over | D-01-35 ↔ `apps/web/src/features/auth/utils/session-channel.ts:6`, `:24` | The 2 build warnings come from `session-channel.ts`. D-01-35 names `use-signed-out-listener.ts:13` and `use-log-out.ts:23`, where they used to come from. The trace is `proxy.ts` [Middleware] / `register/route.ts` / `google/callback/route.ts` → `features/auth/index.ts` → client components → `session-channel.ts`. | Human: no action needed. The EPIC-02 story that receives D-01-35 should start from `session-channel.ts` and the barrel. |

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — pure functions

> - pure functions and Zod schemas (valid and invalid cases, boundaries);

#### Decision 2 — route handlers

> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Auth barrel: 16 client components + server/pure exports (`redirectBySession`, `requireAccount`, `parse*Body`, `googleStartQuerySchema`, `googleFailurePath`, `googleSuccessPath`, `internalReturnPath`, `sessionExpiredPath`) | `apps/web/src/features/auth/index.ts` | the file to split / complement |
| Proxy: imports `redirectBySession` from `@/features/auth` and `isLocale`, `LOCALE_COOKIE`, `localeFromCookie` from `@/features/i18n` | `apps/web/src/proxy.ts` | change the auth import only (see Q2 for i18n) |
| Route handlers importing `@/features/auth` (9) | `app/api/auth/{google/start, google/callback, verify-email, register, password-reset, password-reset/confirm, sign-in}/route.ts`, `app/api/account/verification-email/route.ts`, `app/api/session/clear/route.ts` | change the import only; `sign-out` and `dismiss-unverified-banner` do not import the feature |
| Warning source: `new BroadcastChannel(...)` | `features/auth/utils/session-channel.ts` (used by hooks `use-log-out`, `use-signed-out-listener`, `use-email-verified-refresh`, `use-verify-email`) | stays as is; only its reachability from proxy/handlers changes |
| i18n barrel re-exports client code (`I18nProvider`, `LocaleToggle`, `useI18n`, all `'use client'`) | `apps/web/src/features/i18n/index.ts` | value-imported by auth's server utils (`internal-return-path`, `google-callback-destination`, `google-start-query-schema`) and by `proxy.ts` — see Q2 |
| Static source-scan test precedent (reads files, asserts on their first statement) | `apps/web/src/lib/auth/server-only.spec.ts` | model for the AC-2 check |
| `server-only` package `0.0.1`; Vitest aliases it to an empty module | `apps/web/package.json`, `vitest.config.ts`, `src/test/server-only.ts` | available for marking the entry |
| AC-3 regression tests (must pass unchanged) | `src/proxy.spec.ts`, `features/auth/utils/redirect-by-session.spec.ts`, route `route.spec.ts` (account/verification-email, google/start, password-reset, password-reset/confirm, verify-email), `route.int-spec.ts` (account/verification-email, google/callback, google/start, password-reset/confirm, register, sign-in, session/clear — need `pnpm db:up`) | run, do not edit |
| Lint config: `eslint-config-next` only, no import-restriction rule | `apps/web/eslint.config.mjs` | an ESLint rule would be a config change (Q3) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does Proxy run in the Edge Runtime? | No: Proxy defaults to Node.js and cannot set `runtime`; the warning is Turbopack's Edge check, the build passes | `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` §Runtime; D-01-35 |
| R2 | Which file actually triggers the warnings? | `session-channel.ts`, reached through the barrel's client components; story AC-1 still names the two hooks (see Drift) | epic-review F5 |
| R3 | Does any NestJS call, OpenAPI contract, BFF response, cookie or session lifecycle change? | No; import paths only | story Notes; D-01-35 |
| R4 | Any UI, `en`/`uk` messages, mockups, a11y? | None | story; design README has no entry |
| R5 | Do pages (`app/[locale]/**`) move to the new entry? | Not required: AC-2 names only `proxy.ts` and route handlers; pages render auth client components and keep `index.ts` | story AC-2 |
| R6 | Where does a settled rule go? | web-patterns §8 (file roles) and `apps/web/AGENTS.md` feature-imports line, at HUMAN_ACCEPTANCE | story Notes; root AGENTS.md §8 Promoting agreements |
| R7 | Are proxy redirects themselves changing? | No; §2 rules and `redirectBySession` logic stay; AC-3 proves it with existing tests | story AC-3; web-patterns §2 |
| R8 | Does re-pointing the proxy / route-handler imports force an AC-3 test edit? | No: no `proxy.spec.ts`, `redirect-by-session.spec.ts` or `app/api/**` spec mocks `@/features/auth`. Five page/layout specs do (`vi.mock('@/features/auth', …)`: `(onboarding)/layout`, `welcome/page`, `(protected)/layout`, `dashboard/page`, `account/page`), so any option that moves pages' imports would break AC-3 | `grep -rn "vi.mock('@/features/auth" apps/web/src` |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** `apps/web/AGENTS.md` and web-patterns §8 say `app/`, `proxy.ts` and other features
  import a feature **only through its `index.ts`**. Do you approve an exception to that rule — a
  second, server-only public entry for `proxy.ts` and route handlers? (Its exact shape is settled
  at SPECIFICATION / PLANNING; the options below frame the choice.)
  - (a) **Recommended:** a second public entry `features/<feature>/server.ts` exporting only
    server/pure code (no `components/`, no `hooks/`, no `'use client'` module); `proxy.ts` and
    `app/api/**` route handlers import `@/features/auth/server`; pages keep `index.ts`. The §8
    rule becomes "through `index.ts`, or `server.ts` for `proxy.ts` and route handlers".
  - (b) Move the client exports to `features/auth/client.ts`, leaving `index.ts` server-safe;
    every page importing a component changes its import (11 page/layout files), and five page
    specs that mock `@/features/auth` would need edits, against AC-3 (R8).
  - (c) Keep one `index.ts` but drop client re-exports from it — not viable, pages need them.
- **Why it matters:** sets the rule other features (projects, goals…) follow for their route
  handlers, and how many files the story touches. Whether the entry also starts with
  `import 'server-only'` is left to PLANNING (it must be checked to resolve inside the Proxy
  bundle; Next docs `01-getting-started/05-server-and-client-components.md` §Preventing
  environment poisoning).
- **Recommended:** (a) — smallest diff, pages untouched, a clear one-line rule for §8.

### Q2 [dependencies] — blocking

- **Question:** auth's server utils (`internalReturnPath`, `googleSuccessPath`/`googleFailurePath`,
  `googleStartQuerySchema`) and `proxy.ts` itself value-import `@/features/i18n`, whose `index.ts`
  re-exports `'use client'` modules. A check that the auth server entry "pulls no client code"
  (AC-2) fails through this path today. Does the story also give `i18n` a server entry?
  - (a) **Recommended:** yes — `features/i18n/server.ts` (same shape as Q1), used by auth's
    server files and `proxy.ts`; the AC-2 check covers the whole transitive import graph.
  - (b) No — the check covers only files inside `features/auth`; i18n stays a known gap (it
    causes no warning today).
- **Why it matters:** decides the scope (one or two features) and whether AC-2's check is
  transitive or shallow.
- **Recommended:** (a) — otherwise the next client hook added to i18n can reintroduce the same
  problem in `proxy.ts`, and the check would be weaker than AC-2 reads.

### Q3 [acceptance] — non-blocking

- **Question:** how is AC-2's "a check fails" implemented, and what counts as client code?
- **Why it matters:** decides the test file and whether `eslint.config.mjs` changes.
- **Recommended:** a Vitest static scan next to the entry (pattern of
  `lib/auth/server-only.spec.ts`): follow relative and `@/` imports from each server entry and
  fail on any file whose first statement is `'use client'` or that lives under a feature's
  `components/` or `hooks/`. No new ESLint rule or dependency (root AGENTS.md §5).

### Q4 [acceptance] — non-blocking

- **Question:** AC-1 is about `next build` output, which CI runs but does not fail on warnings.
  Is a recorded `pnpm --filter @archipelago/web build` run (no `BroadcastChannel` / Edge Runtime
  warning) at IMPLEMENTATION and REVIEW enough evidence, with the AC-2 test as the lasting guard?
- **Why it matters:** otherwise a build-log assertion script would be needed (CI/ops change,
  outside the web layer).
- **Recommended:** yes — recorded build output; AC-2 is the regression guard.

## Needs an ADR

None. The entry rule is a web pattern, promoted to web-patterns §8 at HUMAN_ACCEPTANCE (root
AGENTS.md §8 Promoting agreements); no security boundary, module ownership or deployment change.

## Drift

- `story.md` AC-1 names `use-signed-out-listener.ts`, `use-log-out.ts` (copied from D-01-35);
  epic-review F5 found the warnings now come from `session-channel.ts`. AC-1's outcome (no
  `BroadcastChannel` warning) is unchanged; later stages verify against `session-channel.ts`.

## Mockups (web)

None — the story has no UI.
