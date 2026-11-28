---
artifact_type: review
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:12:45Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/implementation.md, version: 1 }
verdict: PASS
---

## Verdict

PASS — every check passes, every AC has a passing test, the diff matches spec and plan; the
manual checks M1–M3 have no evidence yet and go to the human (non-blocking, see "For the human").

## Checks

| Command                                          | Exit | Result                                                                                            |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                                                                |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                         |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                         |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 1505 passed, web 3820 passed (259 files); web lint 0 errors, 2 existing warnings |
| `pnpm --filter @archipelago/web test:int`        | 0    | 12 files, 257 passed                                                                              |

Test hashes: all four test files match `tests.md`; `implementation.md` → Test repairs: none. Consistent.

## AC coverage

| AC   | Test                                                                                                                                                                                                | Passing                                                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| AC-1 | `require-project.spec.ts` "calls forbidden(), not notFound(), for 403", "checks the session before forbidden()"; `access-denied-page.spec.tsx` 403 block en/uk; `forbidden.spec.tsx` `.page-column` | yes (in-app render: manual M1, not made)                                 |
| AC-2 | `access-denied-page.spec.tsx` no Project data/header/back link/button en/uk; `forbidden.spec.tsx` one link, no button, one heading; `{ code }` only: existing `get-project.spec.ts`                 | yes                                                                      |
| AC-3 | `require-project.spec.ts` 404/400 → `NEXT_NOT_FOUND`, `forbidden()` not called; code not status; `project-not-found.spec.tsx` new sentence en/uk                                                    | yes                                                                      |
| AC-4 | `access-denied-page.spec.tsx` document title en/uk, strings from messages; `messages.spec.ts` parity                                                                                                | yes (override of `generateMetadata` in a real page: manual M2, not made) |
| AC-5 | `access-denied-page.spec.tsx` Tab focuses the Dashboard link                                                                                                                                        | yes (360 px and visible ring: manual M3, not made)                       |

## Findings

| #   | Severity     | Part        | File:line                                                       | Finding                                                                                                                                                                                | Fix                                                                                                        |
| --- | ------------ | ----------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `tests.md` M1–M3                                                | Manual checks not made (no evidence). Unit tests mock `forbidden()`; only M1 proves the interrupt reaches `(protected)/forbidden.tsx` under `cacheComponents` from inside `<Suspense>` | Human makes M1–M3 before accepting (below)                                                                 |
| F2  | non-blocking | Readability | `apps/web/docs/patterns/06-suspense.md:73-74`                   | Rewrapped bullet leaves a dangling short line "streaming. A page" before "column shared…"                                                                                              | Reflow the bullet to the usual width                                                                       |
| F3  | non-blocking | Readability | `apps/web/src/features/projects/utils/require-project.ts:13`    | Doc comment is 108 chars, over the 100-column width the rest of the file keeps; "a redirect or `notFound()` or `forbidden()`" reads awkwardly                                          | e.g. "…`null` when it could not be read; otherwise redirects, `notFound()` or `forbidden()`." on two lines |
| F4  | non-blocking | Readability | `apps/web/src/components/layout/access-denied-page.spec.tsx:60` | `as unknown as { accessDenied: … }` cast is unneeded: `getMessages(locale).accessDenied` is typed (the component reads it without a cast)                                              | Drop the cast in a later touch; test-only                                                                  |

Boundaries/security: no new BFF route or client fetch; `requireProject` stays `server-only`; the
block receives no Project data (only `{ code }` reaches the helper, ADR-011 item 2); the session
check still runs before the split; nothing logged. Framework: `forbidden()`, `forbidden.tsx` and
`experimental.authInterrupts` exist in `node_modules/next/dist/docs/01-app/03-api-reference/`
(`04-functions/forbidden.md`, `03-file-conventions/forbidden.md`,
`05-config/01-next-config-js/authInterrupts.md`); neither gate wraps `requireProject` in
`try/catch` (forbidden.md "Good to know"). Patterns: 08 (`AccessDeniedPage` in `components/layout`,
boundary is composition only), 09 (existing `bg-warning-soft text-warning` tokens, no raw values),
10 (`accessDenied.*` in en and uk, reuses `notFound.goToDashboard`), 01 (no memo), 12 (role/name
queries) — followed. Scope: web layer only.

## Promote

None. The rule this story settles (403 → `forbidden()` + `(protected)/forbidden.tsx`; 404/400 →
`notFound()`) was written into `apps/web/docs/patterns/06-suspense.md` → "Errors and missing
resources" by the story itself (D-02-18).

## For the human

**Before accepting** (manual checks of `tests.md`, no evidence yet):

1. **M1** — `pnpm --filter @archipelago/web dev` (api running), sign in as user A, open
   `/en/projects/<id of user B's Project>` and `/en/projects/<id>/edit`: the Access Denied block
   (lock, `403`, title, sentence, Go to Dashboard) is inside the shell, Projects is active in the
   sidebar, no page header or Project data. Also trigger Archive/Restore while the Project becomes
   unreadable, if practical, and check the refresh lands on the same block. Note the response
   status (`200` + `noindex` expected). If the block does not render (Next default "Forbidden" or
   the error page instead), reject: the plan's fallback (b) applies.
2. **M2** — on both URLs, in `en` and `uk`, `document.title` in the console is
   "Access denied · Archipelago" / "Немає доступу · Archipelago", not "Project · Archipelago".
3. **M3** — at 360 px width: no horizontal scroll; Tab shows a visible focus ring on Go to
   Dashboard; Enter opens `/<locale>/dashboard`.

Also: `/en/projects/<unknown uuid>` and `/en/projects/not-a-uuid` still show "Project not found"
with "Check the link, or open it from your Projects."

Residual risks: `experimental.authInterrupts` is an experimental flag (decided, Q1 a). No root
`forbidden.tsx` exists, so a future `forbidden()` call outside `(protected)` would show Next's
default page — fine today (no such call). Follow-up: F2–F4 are cosmetic and can ride with the
next touch of those files.
