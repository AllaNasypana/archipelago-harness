---
artifact_type: review
story: US-00-37-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-21T23:30:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-37-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-37-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-37-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-37-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
verdict: PASS
---

# US-00-37-web — Review

## Verdict

PASS — every AC is covered by a passing hook or browser test, the diff is one hook plus test
helpers, and no finding is blocking. `pnpm format:check` exits 1 on a gitignored Playwright
by-product outside the diff (F1); the story's files are Prettier-clean.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 1 | only `apps/web/test-results/.last-run.json` (written by `test:browser`, ignored by `apps/web/.gitignore` only); same globs with `!apps/web/test-results/**`: all files pass (F1) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web lint: 3 warnings, none in the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm exec eslint` on the 5 diff files (from `apps/web`) | 0 | no warning; `e2e/` is in the web `tsconfig` (4 files listed by `tsc --listFilesOnly`) |
| `node scripts/pattern-check.mjs ad76d6f` | 0 | nothing found |
| `pnpm --filter @archipelago/web test:browser offline-actions` (plan Checks; `pnpm dev` started and stopped by REVIEW) | 0 | 12 passed (B1 goal, B1 project, B2, B3 × chromium, firefox, webkit) |
| `pnpm --filter @archipelago/web test:browser` (all) | 0 | 18 passed (incl. `no-horizontal-scroll` after the `sign-up.ts` edit) |
| SHA-256 of the 4 test files vs `tests.md` | — | all 4 match; no test repair |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | B1 goal / project (`offline-actions.browser-spec.ts`): offline + focus, no navigation, toast, button enabled; E4 (`use-restore-contribution-state.spec.tsx`) | yes |
| AC-2 | B2: offline + focus, Log out → toast, no navigation, second `POST /api/auth/sign-out`; E4 (`use-log-out.spec.tsx`) | yes |
| AC-3 | B1/B2 reconnect: 6 s, no non-`GET`, no navigation, one soft refresh; `goto` shows Restore / stays on Dashboard | yes |
| AC-4 | U1 ×3, U2, U3, U4 (`use-page-reread.spec.tsx`); B1/B2 exactly one soft refresh | yes |
| AC-5 | E1–E3 unchanged (`use-page-reread.spec.tsx`, restore / log-out hooks, `shell-profile-menu`, `sign-out/route.int-spec.ts`) | yes |
| AC-6 | U5 (re-render inside the `online` dispatch, red before); B3 real reconnect ×3 | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Checks (outside the diff) | `.prettierignore` | `format:check` globs `apps/**/*.json`; Prettier reads only the root ignore files, so every local `test:browser` run leaves `apps/web/test-results/.last-run.json` that fails it. Not in this diff or layer; CI never has the file. Left by US-00-38-ops | ops follow-up: add `apps/web/test-results/` and `apps/web/playwright-report/` to `.prettierignore` |
| F2 | non-blocking | Correctness | `use-page-reread.ts:80-83` | Deviates from spec → Design "Offline rule" (an unused `useSyncExternalStore(subscribeOnline, …)` re-render): `onTrigger` calls `refreshIfFree()` when `startReread()` returns false. Justified in implementation.md (U3 raises no `offline` event, so the snapshot never changes); same gates, and `refreshIfFree` sets `running` before the transition, so a `focus` while `due` cannot add a second refresh (B1–B3 assert exactly one). Spec text is now stale | none; Promote P1 records the code's mechanism |
| F3 | non-blocking | Test design | `offline-actions.browser-spec.ts:23` | The soft-refresh record does not exclude `next-router-prefetch`, which plan → Impact (spec-review F8) said it would. Harmless under `pnpm dev` (the only mode, C2); would over-count under `next start` | add `!('next-router-prefetch' in headers)` if the checks ever run under `next start` |
| F4 | non-blocking | Readability | `use-page-reread.ts:97-99` | The wrappers in the listener effect shadow `onTrigger` / `onVisibility` / `onPageShow` of the hook body | optional rename |

Security: no route, cookie or session code changed; the e2e helper uses same-origin BFF calls from
the signed-in page (`withSameOrigin` passes), logs nothing, writes no table. Concurrency: no write
added; the phase machine (`idle`/`due`/`running`) is unchanged, offline is one more gate read at
call time. Data access: offline the invalidated queries pause (TanStack `networkMode`), one refresh
per reconnect. Patterns: §1 (ref written in an effect, no memo hooks), §8 (hook stays `use-*.ts`,
`network-online.ts` reused), §12 (`signUp` per test, role + name from `en.json`,
`src/test/offline.ts`), §13 (`router.refresh()` only, listeners in an effect with cleanup) hold.
Framework: `01-app/03-api-reference/04-functions/use-router.md` exists; no new Next.js API.

## Promote

- **P1** — `apps/web/docs/patterns/13-browser-navigation.md`, append to the "Re-read on return"
  (`PageRereadListener`) bullet:
  > Offline (`navigator.onLine` false, read at call time) is one more hold on that refresh: the
  > queries are still invalidated, the refresh runs once when `online` or another trigger finds
  > the browser online and no hold left (D-06-40). Its window/document listeners are added once
  > per mount and call the latest handlers through a ref: a listener removed and re-added during
  > a dispatch misses that event. (US-00-37-web)
- **P2** — `apps/web/docs/patterns/12-tests.md`, Browser checks bullet, after the `signUp`
  sentence:
  > Data a check needs is made through same-origin BFF calls from the signed-in page
  > (`page.evaluate(fetch)`: cookie and `Origin` sent by the browser), each status checked, names
  > unique per run; example `e2e/archived-contribution.ts`. Offline: `context.setOffline`, plus
  > the trigger the manual pass raises (a window `focus`). (US-00-37-web)
- **Module map** `docs/architecture/module-map.md` line 81 (shared page re-read): append
  "; offline its refresh waits for the connection (D-06-40, US-00-37-web)".

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks
  (M1, run by US-06-27-ops; OF-4's expected text changes there).
- Look at `use-page-reread.ts` lines 80-111: the listener effect now has `[]` deps and calls
  handlers through `latest`; the ref update runs before it after every render (F2).
- F1: an ops story (or a fix of US-00-38-ops) should add the Playwright output folders to
  `.prettierignore`; until then a local `format:check` after `test:browser` fails.
- Commit trailers (spec → Open points, plan → Impact): `Story: US-00-36-web`,
  `Story: US-05-15-web`, `Story: US-05-16-web`, `Defect: escaped`.
- Residual: the `visibilitychange` skip is fixed by the same stable listeners but not reproduced
  (headless keeps the page visible; spec → Open points). `next start` is covered only by M1.
