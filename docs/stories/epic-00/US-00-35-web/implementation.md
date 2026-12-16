---
artifact_type: implementation_report
story: US-00-35-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T11:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/tests.md, version: 1 }
---

# US-00-35-web — Implementation report

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/auth/app-origin.ts` | `appUrl(path)` = `new URL(path, parseAppOrigin(process.env))`; stub removed; `server-only` still first | AC-5, AC-1…3 |
| `app/api/auth/google/callback/route.ts` | `redirectTo` builds `appUrl(path)` | AC-1, AC-4 |
| `app/api/auth/google/start/route.ts` | failure branch `redirectTo(appUrl(failure))`; success branch unchanged | AC-2, AC-4 |
| `app/api/session/clear/route.ts` | `redirectTo` builds `appUrl(path)`; status 307 kept | AC-3, AC-4 |

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web` → exit 0; 5 tasks successful;
  608 files, 11059 tests passed, 0 failed; no lint warning.
- `pnpm --filter @archipelago/web test:int src/app/api/session/clear src/app/api/auth/google/callback`
  → exit 0; 2 files, 108 tests passed (the 14 red cases are green).
- `node scripts/pattern-check.mjs --gate` → 0 lines to fix. Prettier: files unchanged.
- Not run: the deferred manual check (`tests.md` → Deferred manual checks, epic verification pass).

## Test repairs

None. Test files were not touched.

## Notes for review

- `request` is still used in all three handlers (query, headers, cookies).
- A missing `APP_ORIGIN` makes `appUrl` throw (Next.js 500); not caught, as the spec's Open points say.
