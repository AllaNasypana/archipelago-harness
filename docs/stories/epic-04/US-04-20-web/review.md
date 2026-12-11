---
artifact_type: review
story: US-04-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T11:57:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS — every check is green, each AC has a passing test, and the two new files follow the spec, the plan and the `count-goals.ts` / `goals/route.ts` GET templates with no deviation.

## Checks

| Command                                                                                                  | Exit | Result                                                                                                                             |
| -------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                                             | 0    | containers up                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate`                                                         | 0    | generated                                                                                                                          |
| `pnpm --filter @archipelago/web prisma:generate`                                                         | 0    | generated                                                                                                                          |
| `pnpm format:check`                                                                                      | 0    | all files match Prettier                                                                                                           |
| `pnpm turbo run lint typecheck test build`                                                               | 0    | 12/12 tasks; api 2243 tests, web 421 files / 7336 tests passed; web lint 0 errors, 3 warnings (old files the story does not touch) |
| `pnpm --filter @archipelago/web test:int`                                                                | 0    | 16 files, 293 passed                                                                                                               |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (plan → Checks, pattern 12) | 0    | 16 files, 293 passed                                                                                                               |
| `grep -rn "new Date\|Date.now"` on the two new source files (plan → Checks)                              | 1    | no match: no clock in the new code                                                                                                 |

Test repairs: SHA-256 of all three test files equals `tests.md` → Test file hashes; no repair.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                         | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `lib/api/get-today.spec.ts` (answer unchanged; GET, Bearer, `no-store`, timeout, no body; extras dropped; `vi.setSystemTime` 2031 → api dates unchanged, real timers restored); `route.spec.ts` (200, three fields, `no-store`, one call at weeks path); `route.int-spec.ts` (live session → 200, no cookie)                 | yes     |
| AC-2 | `get-today.spec.ts` "takes no argument"; the route calls the same exported `getToday` (route unit and int specs go through it). Page helper out of scope (C1)                                                                                                                                                                | yes     |
| AC-3 | `get-today.spec.ts` (token failures passed through without fetch; api 401 codes unchanged); `route.spec.ts` (`session_missing`, `session_expired`, api 401 pass-through, `deleteSessionByHash` not called, no cookie write); `route.int-spec.ts` (row kept, no `Set-Cookie`, renewal updates row, refused renewal keeps row) | yes     |
| AC-4 | `get-today.spec.ts` (500/403/429/400 → `unexpected`; 13 malformed bodies; non-JSON; network failure and timeout, one call; nothing logged); `route.spec.ts` (no token or NestJS field leaks, malformed/unreadable/timeout → `500 unexpected`, `no-store`)                                                                    | yes     |

## Findings

None.

| Part        | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Correctness | `getToday()` matches spec → Adapter: `satisfies GetTodayData['url']`, `apiFailure` with the two 401 codes, `YYYY-MM-DD` shape check on all three fields, fresh three-field object, `catch` → `unexpectedFailure`. Route matches spec → Route row by row. No stub left                                                                                                                                                                                       |
| Boundaries  | Adapter in `lib/api` with `import 'server-only';` first (guard spec passes); no `features/` import; type-only import from `@archipelago/api-client`; no business rule or date arithmetic in the web (ADR-014 → Web, ADR-017)                                                                                                                                                                                                                                |
| Security    | Token only via `getLiveAccessToken` and only in the outgoing `Authorization` header; response body is the three dates only; no logging; GET has no `withSameOrigin` (pattern 11), no `sessionFailureResponse`, no cookie write; `Cache-Control: no-store` and `fetch` `cache: 'no-store'`; no Workspace id sent (ADR-011)                                                                                                                                   |
| Contract    | Matches US-04-02-api spec: `GET /api/v1/weeks/today`, `200 { today, weekStart, weekEnd }`, `401 session_expired \| session_invalid`, `500 internal_error` → `unexpected`. No vector set (US-04-02-api C3). No regeneration needed                                                                                                                                                                                                                           |
| Patterns    | 06 (no page, nothing to wrap), 07 (errors only through `apiFailure` / `bffErrorResponse`), 08 (`Today` is the adapter's own result type, as `GoalCount` in `count-goals.ts`; route composes only), 11 (GET changes no session state), 12 (no clock; int spec stubs `fetch`, seeds `createSession`, passes with `API_BASE_URL=:3999`). Index topics 02 (proxy matcher excludes `api`) and 10 (no strings) do not apply. Every `plan.md` → Patterns row holds |
| Framework   | Route handler `GET` export only; doc `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` exists                                                                                                                                                                                                                                                                                                                           |
| Readability | 17-line route, 55-line adapter, small named helpers (`isDate`, `toToday`); no duplication beyond the established adapter template; no strings, no styles                                                                                                                                                                                                                                                                                                    |
| Scope       | Only the 2 source + 3 test files of the plan, all in `apps/web`; no module-map or other change                                                                                                                                                                                                                                                                                                                                                              |

## Promote

None. The story reuses the existing `lib/api` adapter and BFF GET handler patterns (topics 07, 11) and adds no feature, so no module-map row (C1).

## For the human

- No manual check in `tests.md`; nothing to do before accepting.
- Look at: `apps/web/src/lib/api/get-today.ts` (body shape check) and `apps/web/src/app/api/weeks/today/route.ts`.
- Residual risk: the adapter checks only the `YYYY-MM-DD` shape, not calendar validity (C3, ADR-006); a malformed-but-shaped date from the api would pass through.
- Follow-ups: US-00-25-web adds `requireToday(locale)` in `features/goals` (`cache(getToday)` + `redirectIfSessionEnded`); US-04-04-web adds the first browser request and query key; when a second feature needs the page helper, it moves to shared code (C1).
