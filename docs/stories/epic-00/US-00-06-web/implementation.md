---
artifact_type: implementation_report
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/tests.md, version: 1 }
---

## Changes

All paths under `apps/web/src/`. Import-specifier changes only; no function body changed.

| File | Change | AC |
| --- | --- | --- |
| `features/i18n/server.ts` (new) | explicit re-exports: `defaultLocale`, `LOCALE_COOKIE`, `locales`, `Locale` (type), `isLocale`, `localeFromCookie`, `swapLocale`; no `server-only` | AC-3 |
| `features/auth/server.ts` (new) | explicit re-exports of the 12 server/pure names (plan #3) | AC-2, AC-3 |
| `features/auth/index.ts` | the 12 re-exports removed; 16 components + `requireAccount` kept | AC-2 |
| 9 auth files (`types.ts`, `utils/{google-callback-destination,recovery-destination,internal-return-path,parse-resend-verification-body,session-expired-path}.ts`, `schemas/{google-start-query,forgot-password,resend-verification-body}-schema.ts`) | `@/features/i18n` -> `@/features/i18n/server` | AC-3 |
| `proxy.ts` | auth and i18n imports -> `/server` | AC-1, AC-2, AC-5 |
| 9 `app/api/**/route.ts` (plan #6) | auth (and i18n in `google/callback`, `session/clear`) imports -> `/server`; `google/start/route.ts` reformatted by Prettier (longer line) | AC-2, AC-5 |

## Deviations from the plan

None.

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web lint` | 0 | clean |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | 167 files, 2450 passed, 0 failed (incl. `server-entries.spec.ts`) |
| `pnpm --filter @archipelago/web test:int` (after `pnpm db:up`) | 0 | 11 files, 252 passed, 0 failed |
| `pnpm --filter @archipelago/web build` | 0 | 93 output lines; 0 lines matching `warn`; 0 lines naming `BroadcastChannel` or `Edge Runtime` (AC-1) |
| `pnpm format:check` | 0 | after Prettier on `google/start/route.ts` |

AC-5: `git diff --stat 0867d14` on `*.spec.ts`, `*.spec.tsx`, `*.int-spec.ts` shows no tracked spec
edited; only the untracked new `server-entries.spec.ts`.

## Test repairs

None.

## Notes for review

- Fixture dir `src/test/fixtures/` and `server-entries.spec.ts` are from TEST_FIRST, untouched.
- Promotion text (spec "Promote", plan Impact F1) is for HUMAN_ACCEPTANCE; no AGENTS.md or pattern file edited here.
- Build log was written to `/tmp/b.log` (scratch, outside the repo).
