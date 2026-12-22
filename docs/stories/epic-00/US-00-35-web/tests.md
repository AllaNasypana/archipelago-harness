---
artifact_type: test_report
story: US-00-35-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T11:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/plan.md, version: 1 }
---

# US-00-35-web — Test report

## Tests

Paths under `apps/web/`. New cases use request origin `http://localhost:3000` and
`APP_ORIGIN` stubbed to `https://app.example.test`; each asserts the full origin of `location`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/app/api/auth/google/callback/route.int-spec.ts` | `describe` "… on a request origin other than APP_ORIGIN (US-00-35 AC-1)": 3 success cases (new account, known account, Session Expired `returnTo`) | int (new) |
| AC-1 | same | 7 failures: no flow cookie, `error` param, missing code, state off by one, api 500, session not established, api 429 (`rate-limited`); all assert 302, both headers | int (new) |
| AC-2 | `src/app/api/auth/google/start/route.spec.ts` | cannot start (Login; Session Expired with reason and `returnTo`) → exact `location` on `APP_ORIGIN`, 302, both headers | unit (new) |
| AC-2 | same | flow begins → `location` exactly `GOOGLE_URL` | unit (new, green on entry: guard) |
| AC-3 | `src/app/api/session/clear/route.int-spec.ts` | no cookie → Login; accepted → Dashboard (uk); account 500 → Dashboard; `session_invalid` + `returnTo` → Session Expired; each exact `location`, 307 | int (new) |
| AC-4 | the three specs, existing cases | unchanged expectations; setup only (below) | update |
| AC-5 | `src/lib/auth/app-origin.spec.ts` | `appUrl`: keeps origin/path/query; reads env per call; empty `APP_ORIGIN` throws `/APP_ORIGIN/` | unit (new) |

Setup changes to existing specs (C1; no expected value changed):

- `session/clear/route.int-spec.ts`: `origin = process.env.APP_ORIGIN as string`; `afterEach` adds `vi.unstubAllEnvs()` — `update`.
- `google/start/route.spec.ts`: `beforeEach` stubs `APP_ORIGIN=http://localhost:3000`; `afterEach` adds `vi.unstubAllEnvs()` — `update`.
- `callback/route.int-spec.ts`, `app-origin.spec.ts`: new blocks only.

## Stubs

- `src/lib/auth/app-origin.ts`: `export function appUrl(path: string): URL` throws `not implemented`. IMPLEMENTATION fills it and removes the stub comment.

## Red run

- `pnpm exec vitest run src/lib/auth/app-origin.spec.ts src/app/api/auth/google/start/route.spec.ts` → exit 1, 5 failed.
  - `appUrl` ×3: first two throw at the stub call (`not implemented`); the empty-env case fails at `toThrow(/APP_ORIGIN/)` (got `not implemented`).
  - start ×2 (cannot start): `location` `http://localhost:3000/…` → expected `https://app.example.test/…`.
- `pnpm --filter @archipelago/web test:int src/app/api/session/clear src/app/api/auth/google/callback` → exit 1, 14 failed, 94 existing passed.
  - clear ×4: `location` `http://localhost:3000/…` → expected `https://app.example.test/…`.
  - callback ×10: `url.origin` `http://localhost:3000` → expected `https://app.example.test`.
- Lint: no warning on the changed files; `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Green on entry

- Start "flow begins → `location` exactly `GOOGLE_URL`": passes now because that branch is unchanged. It guards that the success branch never goes through `appUrl` (AC-2).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-1…3 | `pnpm db:up`; `pnpm --filter @archipelago/web build`; in `apps/web` run `next start` on :3000 with `apps/web/.env` and `APP_ORIGIN=https://app.example.test` | server starts | — |
| AC-3 | `curl -s -o /dev/null -D - http://localhost:3000/api/session/clear` (no cookie) | `307`, `location: https://app.example.test/en/login` | status line and `location` |
| AC-1 | `curl -s -o /dev/null -D - http://localhost:3000/api/auth/google/callback` (no flow cookie) | `302`, `location: https://app.example.test/en/login?google-error=failed`, `cache-control: no-store`, `referrer-policy: no-referrer` | status line, the three headers |
| AC-2 | with valid `GOOGLE_*` env: `pnpm db:down`, then `curl -s -o /dev/null -D - 'http://localhost:3000/api/auth/google/start?from=login&locale=en'`; then `pnpm db:up` | `302`, `location: https://app.example.test/en/login?google-error=failed` | status line and `location` |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/lib/auth/app-origin.spec.ts` | `475cefdbca92fd3c79113209d2f14c7c31659ab7c7c984f6f9246a76e72cc395` |
| `apps/web/src/app/api/auth/google/start/route.spec.ts` | `ff0678b4ec9cb229d4171758d00ffd0f3540a118d5345dfaf85d90287cf67ef7` |
| `apps/web/src/app/api/session/clear/route.int-spec.ts` | `12cf204d32b14d42b8c57f7b1874fc2910861d948edcb4b55efe7707189503fc` |
| `apps/web/src/app/api/auth/google/callback/route.int-spec.ts` | `63217109fb6e0c7564c554d164261390c7083a6ec01b70273f9ab74f3cffe467` |
