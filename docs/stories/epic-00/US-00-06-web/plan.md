---
artifact_type: implementation_plan
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:13:52Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/spec-review.md, version: 1 }
risk: high
---

# US-00-06-web — Implementation plan

## Approach

Add two re-export-only entries, `features/i18n/server.ts` and `features/auth/server.ts` (spec
"Components — public entries"), then change one import line in `proxy.ts`, the 9 route
handlers and the 9 auth files reached from `auth/server.ts` (spec "Import changes"). No function
body changes, so AC-5 holds by construction and the existing specs prove it. One Vitest spec
holds a small regex-based import-graph scanner (model `src/lib/auth/server-only.spec.ts`, no new
dependency) that enforces AC-2 (import paths) and AC-3 (no client file reachable), with a fixture
proving it catches all three client kinds (AC-4). This is the smallest diff that removes the
`session-channel.ts` hop (epic-review F5) from the Proxy bundle.

## Changes

Order: i18n entry → auth internals → auth entry → auth barrel → proxy → route handlers.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/web/src/features/i18n/server.ts` (create) | Re-exports exactly the names of spec table row `i18n/server.ts` from `./constants`, `./utils/locale`, `./types` (type-only). No `'server-only'` (spec). | AC-3 |
| 2 | `apps/web/src/features/auth/types.ts`, `utils/google-callback-destination.ts`, `utils/recovery-destination.ts`, `utils/internal-return-path.ts`, `utils/parse-resend-verification-body.ts`, `utils/session-expired-path.ts`, `schemas/google-start-query-schema.ts`, `schemas/forgot-password-schema.ts`, `schemas/resend-verification-body-schema.ts` (modify) | `@/features/i18n` → `@/features/i18n/server`, specifier only; named imports unchanged (all are in #1's export list, verified). | AC-3 |
| 3 | `apps/web/src/features/auth/server.ts` (create) | Re-exports the 12 names of spec row `auth/server.ts` from their current `utils/` / `schemas/` files (same source paths as today's `index.ts`). No `'server-only'`. | AC-2, AC-3 |
| 4 | `apps/web/src/features/auth/index.ts` (modify) | Remove the 12 re-exports moved to #3; keep the 16 components and `requireAccount`. Only `proxy.ts` and the 9 handlers use them outside `auth` (verified by grep). | AC-2 |
| 5 | `apps/web/src/proxy.ts` (modify) | `@/features/auth` → `@/features/auth/server`; `@/features/i18n` → `@/features/i18n/server`. Logic untouched. | AC-1, AC-2, AC-5 |
| 6 | `apps/web/src/app/api/auth/{google/start, google/callback, verify-email, register, password-reset, password-reset/confirm, sign-in}/route.ts`, `app/api/account/verification-email/route.ts`, `app/api/session/clear/route.ts` (modify) | `@/features/auth` → `@/features/auth/server`; in `google/callback` and `session/clear` also `@/features/i18n` → `@/features/i18n/server`. | AC-2, AC-5 |

No `export *` in either entry: explicit names keep the public surface reviewable (§8 "index.ts
exports only what other modules use").

## Impact

- Must not change: proxy redirects (§2), every route handler's responses, cookies and NestJS
  calls (§11), NFR-001. Only module specifiers change.
- `features/i18n/index.ts` unchanged; pages, layouts, components and `components/ui` keep the
  barrels (spec Out of scope). Auth files not reached from `auth/server.ts`
  (`require-account.ts`, `signed-out-path.ts`, `password-updated-path.ts`, hooks, components)
  keep `@/features/i18n`.
- The 5 page/layout specs mocking `@/features/auth` supply only components and `requireAccount`
  (re-checked: `welcome/page`, `(protected)/layout`, `(onboarding)/layout`, `dashboard/page`,
  `account/page`), so trimming `index.ts` breaks none. No spec mocks `@/features/i18n`.
- Fixture files under `src/test/fixtures/` are covered by `tsconfig.json` `include` and ESLint
  (they must typecheck and lint) but not by the Vitest `include` (`*.spec.*` only) and are not
  reachable from `app/`, so `next build` ignores them.
- Promotion at HUMAN_ACCEPTANCE (spec "Promote", with review F1 applied): word the §8 rule as
  "`proxy.ts`, `app/api` route handlers and files reached from a `server.ts` import a feature
  through its `server.ts`", and also amend the existing `index.ts` tree comment in
  `08-file-roles.md`. F2: AC-1 stays as the approved spec words it; the evidence records the full warning
  count and every line naming `BroadcastChannel` or the Edge Runtime (expected: none). F3: the `server-only` decision cites the Next docs section (Decisions D3).

## Migration

None (no `bff` schema change).

## Decisions

| # | Decision | Choice and why |
| --- | --- | --- |
| D1 | Entry shape | Second public entry `server.ts` per feature (clarification C1, spec). Features are outside `app/`, so `server.ts` is no Next.js file convention (`01-app/01-getting-started/02-project-structure.md`). |
| D2 | Why the warning disappears | Proxy runs on Node.js and cannot set `runtime`; the warning is Turbopack's Edge check on the Proxy graph (`01-app/03-api-reference/03-file-conventions/proxy.md` §Runtime). Removing the `index.ts` hop removes `session-channel.ts` from that graph. |
| D3 | No `import 'server-only'` in either entry | `i18n/server.ts` is reached from auth utils that client hooks import; `server-only` errors in client modules (`01-app/01-getting-started/05-server-and-client-components.md` §Preventing environment poisoning). The scan (AC-3) is the guard instead. |
| D4 | Scanner | Regex over comment-stripped source, no TypeScript compiler API or new dependency (root AGENTS.md §5); the helpers live in the spec file like `server-only.spec.ts`. |
| D5 | Scanner signature (review F4) | `clientFilesReachedFrom(root: string, entry: string): { file: string; chain: string[] }[]` — `root` is the directory `@/` maps to (`src` for real entries); relative specifiers resolve from the importing file; bare packages and non-TS files are leaves; an unresolvable `@/` or relative specifier throws. Helpers: `importSpecifiers(source: string): string[]`, `resolveSpecifier(root, fromFile, specifier): string | null`, `isClientFile(file: string): boolean` (spec "Scan" table rules). Fixture imports are relative only. |
| D6 | Test environment | `// @vitest-environment node` first line, as the precedent. |

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | build output (manual, recorded) | — (`pnpm --filter @archipelago/web build`) | warning count recorded; no line naming `BroadcastChannel` or the Edge Runtime |
| AC-2 | unit (static scan) | `apps/web/src/features/server-entries.spec.ts` | `proxy.ts` uses only `@/features/<x>/server`; each `app/api/**/route.ts` likewise (one `it.each` row per file); list of route files non-empty; a bare `@/features/auth` or deep `@/features/auth/utils/…` specifier fails (via the same matcher on a literal) |
| AC-3 | unit (static scan) | same file | discovered entries include `auth` and `i18n`; per entry: zero client files reached; type-only and multi-line `export … from` are followed; `en.json` is a leaf; unresolvable specifier throws |
| AC-4 | unit (static scan) | same file + fixture `apps/web/src/test/fixtures/server-entry/features/demo/{server.ts, utils/widget.ts, components/panel.tsx, hooks/use-panel.ts}` | scanning the fixture root reports exactly `utils/widget.ts` (`'use client'`), `components/panel.tsx`, `hooks/use-panel.ts`, each with its chain from `server.ts`; `"use client"` with double quotes and after a leading comment is detected (in `isClientFile` cases) |
| AC-5 | unit + route handler (existing, unedited) | spec "Regression" list: `src/proxy.spec.ts`, `features/auth/utils/redirect-by-session.spec.ts`, the 5 `route.spec.ts`, specs of the 9 re-pointed auth files, the 5 page/layout specs | all pass with no diff to those files |
| AC-5 | integration (existing, unedited) | the 7 `route.int-spec.ts` of spec "Regression" | all pass with no diff (needs `pnpm db:up`) |

Expected TEST_FIRST state: AC-2 rows fail (imports still point to the barrels), AC-3 fails on
"entries include `auth` and `i18n`" (no `server.ts` yet); AC-4 passes already (the scanner lives
in the spec) and is recorded as such; AC-5 is green before and after.

## Checks

From the repository root, beyond lint / typecheck / test of `@archipelago/web`:

- `pnpm --filter @archipelago/web prisma:generate` before typecheck, test and build.
- `pnpm --filter @archipelago/web build` — AC-1 evidence: grep the output for `BroadcastChannel`
  and `Edge Runtime`; record the warning count.
- `pnpm db:up` then `pnpm --filter @archipelago/web test:int` — AC-5 integration.
- `git diff --stat 0867d14 -- 'apps/web/**/*.spec.ts' 'apps/web/**/*.spec.tsx' 'apps/web/**/*.int-spec.ts'`
  shows only the new `server-entries.spec.ts` (AC-5 "no edit").
- `pnpm format:check`.
