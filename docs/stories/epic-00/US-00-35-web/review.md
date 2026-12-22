---
artifact_type: review
story: US-00-35-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T09:28:15Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-35-web — Review

## Verdict

PASS — every check passes, each AC has a passing test that asserts the full `location` origin,
and the diff is exactly the plan's one helper and three one-line swaps; no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 608 files / 11059 tests, api 154 files / 3528 tests; no lint warning in the 8 diff files |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files, 361 tests |
| `pnpm --filter @archipelago/web test:int src/app/api/session/clear src/app/api/auth/google/callback` | 0 | 2 files, 108 tests (the story's int specs ran) |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (plan Checks, §12) | 0 | 21 files, 361 tests |
| `node scripts/pattern-check.mjs 49a3a34` | 0 | 0 lines (§8, §9, comment width) |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines |
| `git status --porcelain` after the checks | — | no tracked file changed by a check (only the story's files and the pre-existing workflow/epic-06 changes) |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `callback/route.int-spec.ts` → "… on a request origin other than APP_ORIGIN (US-00-35 AC-1)": 3 success + 7 failure cases (no flow, `error`, missing code, bad state, api 500, session not established, api 429); each asserts 302, `no-store`, `no-referrer`, `origin === https://app.example.test`, path + query | yes |
| AC-2 | `start/route.spec.ts` → "… (US-00-35 AC-2)": two cannot-start cases with exact `location` on `APP_ORIGIN` + 302 + both headers; flow begins → exactly `GOOGLE_URL` | yes |
| AC-3 | `session/clear/route.int-spec.ts` → "… (US-00-35 AC-3)": Login, Dashboard (uk), outage → Dashboard, Session Expired with `reason` + `returnTo`; exact `location`, 307 | yes |
| AC-4 | existing cases of the three specs, expectations unchanged; setup per C1 only (clear: `origin = process.env.APP_ORIGIN`; start: `vi.stubEnv('APP_ORIGIN', 'http://localhost:3000')`) | yes |
| AC-5 | `lib/auth/app-origin.spec.ts` → `appUrl`: keeps origin/path/query; reads env per call; empty `APP_ORIGIN` throws `/APP_ORIGIN/` | yes |

Test repairs: the SHA-256 of all four test files equals `tests.md` → Test file hashes;
`implementation.md` lists none and none was made. The setup lines changed in the two existing
specs are the ones C1 and `tests.md` name; no expected path, query, status or header moved. The
new callback block's env stub is undone by the file's top-level `afterEach` (`unstubAllEnvs`,
line 124).

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Security | `apps/web/src/lib/auth/app-origin.ts:9` | `appUrl(path)` accepts any string, so an absolute or protocol-relative value (`//host`) would replace the origin. Unchanged from the old `request.url` base; every caller passes a path from `googleSuccessPath`, `googleFailurePath`, `sessionExpiredPath` or a `/<locale>/…` literal, and `returnTo` passes `internalReturnPath`. | None needed now; a future caller must pass only such built paths (P1 says so). |

Boundaries: only `lib/auth` (server-only, `import 'server-only'` first, `server-only.spec.ts`
green) and three `app/api` handlers; no NestJS call, cookie, session row or log changed; the
callback still logs nothing (NFR-004, existing secrecy case green). Framework: only
`NextResponse.redirect(url, status)` with an absolute `URL`
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-response.md`
§`redirect()`); the three doc paths the plan cites exist. Scope: 8 files, all in `apps/web`,
all in the plan; no remaining `request.url` redirect base in `apps/web/src` non-test code.
Readability: one-line helper with a one-line doc comment, three one-line swaps; no string, so
§10 has nothing to check.

## Promote

- **P1** — `apps/web/docs/patterns/11-bff-session.md`, after the bullet on redirects that carry
  one-time flow values (line 35). Insert:

  ```markdown
  - A route handler builds an absolute redirect on `appUrl(path)` (`lib/auth/app-origin.ts`,
    `APP_ORIGIN`), never on `request.url`: behind the reverse proxy `next start` reports its own
    host and port. `path` is a relative `/<locale>/…` path from an existing builder, never a raw
    query value. (US-00-35-web, D-06-21)
  ```

  Index: no new line; row 11 ("adds or changes a BFF route handler") already sends such a story
  there.

Module map: no change (no feature, module or workflow added or changed).

## For the human

- Deferred to the epic's verification pass: 3 check(s), `tests.md` → Deferred manual checks
  (plus its `next start` setup row).
- Look at: the three route diffs (one line each) and `appUrl` in `lib/auth/app-origin.ts`.
- Residual risk: the fix is read from the Next.js source and proven with a request origin that
  differs from `APP_ORIGIN`, not behind Caddy; the check behind the real reverse proxy belongs to
  the first production deployment (spec Out of scope, C2). Story Notes require acceptance before
  that deployment.
- Out of scope and unchanged: `src/proxy.ts` and `redirect-by-session.ts` redirects (D-06-21),
  reported unaffected by the story; not re-verified here.
