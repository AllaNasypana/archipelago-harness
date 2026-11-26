---
artifact_type: review
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:19:14Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/implementation.md, version: 1 }
verdict: PASS
---

## Verdict

PASS — every check passes, every AC is covered, the build no longer warns, and the diff changes only import specifiers plus two re-export entries, as the spec and plan say.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build --force` | 0 | 12/12 tasks, 0 cached; web 167 test files passed (`server-entries.spec.ts` 26 tests), api 66 passed |
| web build output (inside turbo) | 0 | 94 lines; 0 lines matching `warn`, `BroadcastChannel` or `Edge Runtime`; `ƒ Proxy (Middleware)` built (AC-1) |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests passed |
| `git diff --stat 0867d14` on `*.spec.ts`, `*.spec.tsx`, `*.int-spec.ts` | 0 | empty: no tracked spec edited (AC-5) |
| SHA-256 of the 5 TEST_FIRST files | — | all equal `tests.md`; no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | recorded web build (row above): no `BroadcastChannel` / Edge Runtime warning | yes |
| AC-2 | `server-entries.spec.ts` › "proxy and route handlers import features through server.ts": `proxy.ts` + one row per `app/api/**/route.ts`, non-empty list, matcher accept/reject cases | yes |
| AC-3 | same file › "discovers the auth and i18n entries", per-entry "reaches no client file", scanner cases (type-only, side-effect, multi-line, leaves, unresolvable throws) | yes |
| AC-4 | same file › fixture reports `utils/widget.ts`, `components/panel.tsx`, `hooks/use-panel.ts` with chains; double-quoted `"use client"` after a comment via an intermediate file | yes |
| AC-5 | existing `proxy.spec.ts`, `redirect-by-session.spec.ts`, 5 `route.spec.ts`, specs of the re-pointed auth files, 5 page/layout specs (unit) and 7 `route.int-spec.ts` (int), all unedited | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | Non-blocking | Correctness | `apps/web/src/features/server-entries.spec.ts:20` | `stripComments` removes `/* … */` without regard to strings; a string such as `'src/**/*.ts'` in a scanned file could swallow the imports after it and hide a client file (false negative). No scanned file has one today. | If it ever bites, skip string literals before stripping, or strip block comments only at line start. |
| F2 | Non-blocking | Readability | `apps/web/src/features/server-entries.spec.ts:99` | `tempRoot` leaves `server-entry-*` dirs in the OS temp dir on every run. | Remove them in `afterAll` (`rmSync(root, { recursive: true })`). |
| F3 | Non-blocking | Patterns | `apps/web/docs/patterns/02-proxy.md:15`, `08-file-roles.md:8`, `apps/web/AGENTS.md:61` | The diff deliberately departs from "import a feature only through its `index.ts`" (approved C1, spec "Promote"); the rule text and 02-proxy §"exported from `@/features/auth`" are stale until promotion. | Apply P1–P4 at HUMAN_ACCEPTANCE. |

Boundaries and security: no route handler body, cookie, session, NestJS call or `bff` access changed; nothing new is logged; NFR-001 unaffected. Neither `server.ts` is marked `server-only`, per spec/plan D3 (cited doc `05-server-and-client-components.md` §Preventing environment poisoning exists, l.528). Framework: `server.ts` sits outside `app/`, so it is no Next.js convention (`02-project-structure.md`); Proxy runtime claim checked in `03-file-conventions/proxy.md` §Runtime (l.253). Scope: only `apps/web` files the plan lists, plus the TEST_FIRST spec and fixtures.

## Promote

- `P1` — `apps/web/docs/patterns/08-file-roles.md`, tree, replace the `index.ts` line and add one below it:
  `├── index.ts            # public API for app/ pages, layouts and components`
  `├── server.ts           # server-safe public API (no components/, hooks/, 'use client'): the import path for proxy.ts, app/api route handlers and files reached from a server.ts`
- `P2` — same file, after the bullet "`index.ts` exports only what other modules use…", add:
  "A feature used by `proxy.ts` or `app/api` route handlers adds `server.ts`, re-exporting only server or pure code; `proxy.ts`, route handlers and any file reached from a `server.ts` import a feature through its `server.ts`; pages and components keep `index.ts`. `src/features/server-entries.spec.ts` fails if a `server.ts` reaches client code. Not marked `server-only` (pure code also bundled for the client). (US-00-06-web)"
- `P3` — `apps/web/docs/web-patterns.md` row 8 "In one line": "…UI files only render; imports go through `index.ts` (`server.ts` for `proxy.ts` and route handlers)".
- `P4` — `apps/web/docs/patterns/02-proxy.md` l.15: "exported from `@/features/auth`" → "exported from `@/features/auth/server`".
- `P5` — `apps/web/AGENTS.md` l.61, last sentence: "`app/`, `proxy.ts` and other features import a feature only through its `index.ts` (`proxy.ts`, `app/api` route handlers and files reached from a `server.ts`: its `server.ts`)."

## For the human

- Look at `apps/web/src/features/auth/server.ts`, `features/i18n/server.ts` and the trimmed `features/auth/index.ts`; the rest of the diff is one-line specifier changes.
- The scan follows static `import`/`export … from` only; a dynamic `import()` in a server entry's graph is not checked (outside spec scope).
- `server.ts` means "no client code", not "secret": a future secret-holding module must still start with `import 'server-only'` and live in `lib/` (web AGENTS.md).
- The projects feature (EPIC-02) should add its own `server.ts` when its route handlers need feature code; the scan picks it up automatically.
