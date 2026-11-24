---
artifact_type: implementation_report
story: US-01-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-24T09:25:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bfbd3a4d11a3 }
---

# US-01-11-web — Implementation

Result: `PASS`. Re-verified against tests.md v2: 21 SHA-256 hashes match the files; no implementation
code changed since v1 (the two specs fixed by TEST_FIRST now pass). No test file was edited.

## Changes (paths under `apps/web/`)

| Plan row | File                                                                                                                                                | Change                                                                                                                                                                                                                  | AC                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1        | `src/features/i18n/messages/en.json`, `uk.json`                                                                                                     | `auth.google.{continue, redirecting, or, consentBefore, failed}`                                                                                                                                                        | AC-1, AC-2, AC-4       |
| 4, 5     | `src/features/auth/schemas/google-start-query-schema.ts`, `google-error-query-schema.ts`                                                            | Stubs filled; `.catch` per field; `reason`/`returnTo` dropped unless `session-expired`; `timeZone` bound counted in UTF-16 units via `refine` (Zod `.max` counts code points and failed the emoji vector)               | AC-2, AC-4, AC-5       |
| 6, 7     | `src/features/auth/utils/google-start-path.ts`, `google-callback-destination.ts`                                                                    | Pure path builders; safe fallbacks `en` / `login`; success uses `recoveryDestination`                                                                                                                                   | AC-2, AC-3, AC-4, AC-5 |
| 8, 9     | `src/features/auth/hooks/use-google-sign-in.ts`, `use-google-sign-in-alert.ts`                                                                      | `useRef` lock, `pageshow` reset; alert removes only `google-error` with `history.replaceState`, `dismiss` focuses `#google-sign-in-button`                                                                              | AC-2, AC-4, AC-5       |
| 10       | `src/components/ui/error-toast.tsx`                                                                                                                 | `className` merged last with `cn()`                                                                                                                                                                                     | AC-4, AC-5             |
| 11, 12   | `components/new-tab-link.tsx` (new), `terms-consent.tsx`                                                                                            | `NewTabLink` moved out unchanged                                                                                                                                                                                        | AC-1                   |
| 13       | `public/brand/google-g.svg`                                                                                                                         | Official four-colour "G"                                                                                                                                                                                                | AC-1                   |
| 14-18    | `components/google-button.tsx`, `google-consent.tsx`, `or-divider.tsx`, `google-sign-in.tsx`, `google-sign-in-alert.tsx`                            | Button, consent line, divider, wrapper with `<fieldset disabled min-w-0>`, inline alert                                                                                                                                 | AC-1, AC-2, AC-4, AC-5 |
| 19-22    | `session-recovery.tsx`, `index.ts`, `login/page.tsx`, `register/page.tsx`                                                                           | Wiring; Register takes unawaited `searchParams`                                                                                                                                                                         | AC-1, AC-2, AC-4       |
| 23-25    | `prisma/schema.prisma`, `prisma/migrations/20261124110000_google_auth_flow/migration.sql`, regenerated client                                       | `GoogleAuthFlow` model, additive migration (one `CREATE TABLE`, one `CREATE INDEX`, `bff` only). Hand-written in `migrate dev` format; `prisma migrate diff --from-config-datasource --to-schema` reports no difference | AC-2, AC-7             |
| 26       | `src/lib/db/google-flow-repository.ts`                                                                                                              | `insert`, `deleteMany expiresAt <= now`, `delete` by id with `P2025` → `null`                                                                                                                                           | AC-7                   |
| 27-32    | `src/lib/auth/constants.ts`, `google-flow-cookie.ts`, `google-flow-secrets.ts`, `google-config.ts`, `google-authorization-url.ts`, `google-flow.ts` | Cookie, secrets (`randomBytes(32)`, PKCE S256, `timingSafeEqual`), config, URL, `beginGoogleFlow` / `takeGoogleFlow` (request data read before clock and randomness)                                                    | AC-2, AC-4, AC-6, AC-7 |
| 33       | `src/lib/api/sign-in-with-google.ts`                                                                                                                | Adapter per the spec mapping table                                                                                                                                                                                      | AC-3, AC-4, AC-5       |
| 34, 35   | `src/instrumentation.ts`, `.env.example`                                                                                                            | Fail-fast `parseGoogleConfig`; placeholders only (`.env` not touched)                                                                                                                                                   | AC-2                   |
| 36, 37   | `src/app/api/auth/google/start/route.ts`, `callback/route.ts`                                                                                       | Routes per the spec; callback logs nothing, every response `302` with `Cache-Control: no-store`, `Referrer-Policy: no-referrer`                                                                                         | AC-2-AC-7              |
| 38       | `next.config.ts`                                                                                                                                    | `logging.incomingRequests.ignore` for the callback                                                                                                                                                                      | AC-6                   |

## Deviations from the plan

- `start/route.ts` also rejects a `returnTo` containing `\`. `internalReturnPath` resolves `/en\evil`
  to `/en/evil`; the unit test requires it to be dropped and `recoveryDestination` already applies
  the same rule.
- `use-google-sign-in-alert.ts` reads the current URL from `document.URL`, not `window.location`.
  Same value in a browser; it is not affected by a stubbed `window.location`.
- Migration SQL was written by hand (no `--create-only` shadow DB run), then checked with `migrate diff`.

## Green run

Environment: local PostgreSQL up; only the additive `bff` migration applied (`prisma migrate deploy`; test DB via the int global setup). No reset or destructive command.

| Command (from `apps/web` or `--filter @archipelago/web`) | Exit | Result                                                                                                                 |
| -------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------- |
| `prisma:generate`                                        | 0    | Client generated                                                                                                       |
| `lint`                                                   | 0    | clean                                                                                                                  |
| `typecheck`                                              | 0    | clean                                                                                                                  |
| `test`                                                   | 0    | 161 files, 2386 tests passed                                                                                           |
| `test:int`                                               | 0    | 11 files, 252 tests passed (incl. repository, start, callback)                                                         |
| `build`                                                  | 0    | `/api/auth/google/start` and `/callback` are `ƒ` (dynamic, not prerendered); Login, Register, Session Expired stay `◐` |
| `git diff --stat packages/api-client apps/api`           | 0    | empty                                                                                                                  |

## Notes for review

- Not run: manual 360 px check in `next dev` (en/uk) and a real Google round trip.
- Unverified: the Caddy access-log note (spec-review F8) has no runbook yet; promote at HUMAN_ACCEPTANCE.
- Developers must add `GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI` to their git-ignored `apps/web/.env`, or `next dev` / `next start` fail at start.
- `prettier --check` reports 4 older spec files not touched by this story (`app-sidebar`, `nav-drawer`, `set-sidebar-cookie`, `locale`).
- Promotions listed in plan "Promote at HUMAN_ACCEPTANCE" still apply.
