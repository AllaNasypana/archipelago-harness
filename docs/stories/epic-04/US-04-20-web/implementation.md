---
artifact_type: implementation_report
story: US-04-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T13:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-20-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

## Changes

All paths under `apps/web/src/`. Both stubs from `tests.md` are replaced.

| File                         | Change                                                                                                                                                                                                              | AC               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `lib/api/get-today.ts`       | Server-only adapter `getToday(): Promise<Result<Today>>` over `GET /api/v1/weeks/today` (path `satisfies GetTodayData['url']`); Bearer from `getLiveAccessToken`, `cache: 'no-store'`, timeout; non-200 via `apiFailure` (401 `session_invalid`/`session_expired` kept, rest `unexpected`); 200 accepted only with three `YYYY-MM-DD` strings, returned as a fresh three-field object; template `count-goals.ts` | AC-1, 2, 3, 4    |
| `app/api/weeks/today/route.ts` | `GET()` only: adapter result to `Response.json(data)` with `Cache-Control: no-store`, else `bffErrorResponse`; `catch` gives `unexpected`; no `sessionFailureResponse`, no cookie, no `withSameOrigin`            | AC-1, 3, 4       |

## Deviations from the plan

None.

## Green run

| Command                                        | Exit | Result                              |
| ---------------------------------------------- | ---- | ----------------------------------- |
| `pnpm --filter @archipelago/web lint`          | 0    | 0 errors, 3 warnings (old files)    |
| `pnpm --filter @archipelago/web typecheck`     | 0    | clean                               |
| `pnpm --filter @archipelago/web test`          | 0    | 421 files, 7336 passed, 0 failed    |
| `pnpm --filter @archipelago/web test:int`      | 0    | 16 files, 293 passed, 0 failed      |

The story's three spec files pass, including the guards `lib/auth/server-only.spec.ts` and `features/server-entries.spec.ts`. `apps/web/.env` sets `API_BASE_URL`; DB was up. Prettier was run on the two changed files.

## Test repairs

None. SHA-256 of the three test files equals the hashes in `tests.md`.

## Notes for review

- The 3 lint warnings are in `components/ui/priority-field.tsx`, `goals/components/edit-goal.spec.tsx` and `projects/components/edit-project.spec.tsx`; none is touched by this story.
- Pattern self-check: no new type outside the adapter's exported `Today`, no class sets, no `features/` file, no import past a feature `index.ts`. No manual check in `tests.md`.
- No Next.js API beyond the route-handler `GET` export of `goals/route.ts`; doc path as the spec cites (`01-app/01-getting-started/15-route-handlers.md`).
