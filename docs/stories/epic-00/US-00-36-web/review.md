---
artifact_type: review
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:25:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-36-web — Review

## Verdict

PASS — all checks pass, every AC has a passing test, the diff is exactly plan Changes #1–#5, and nothing blocks.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web lint: 3 warnings, all in files outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs efe9846` | 0 | nothing found |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | use-plan-form, use-contribution-form, use-update-progress-form specs: offline describes (toast / in-dialog banner, pending false, second submit sends) | yes |
| AC-2 | use-plan-form (`handleCancel`), use-contribution-form "asks before any exit but Cancel…", use-update-progress-form "keeps the guard armed…" | yes |
| AC-3 | the same three files: `writeCalls` unchanged after `goOnline()` + flush; second submit sends | yes |
| AC-4 | use-project-state (Archive, Restore), use-goal-state (`it.each` archive/complete, restore/reopen), use-restore-contribution-state (goal, project), use-log-out | yes |
| AC-5 | query-provider "runs mutations at once offline…" + existing query-defaults case; use-plan-form online save; four existing online-failure re-read specs kept (spec → Tests) | yes |
| AC-1…AC-4 (real browser) | deferred manual rows, `tests.md` | deferred |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Correctness | `features/projects/hooks/use-project-state.ts:124` | The offline guard sits in `if (!reached)` without naming `unexpected`, unlike the other three hooks; equivalent today, since `ProjectTransitionOutcome` is `done \| session_ended \| unexpected` (`projects/types.ts:44`). A new outcome kind would also skip the re-read offline | None now; name `unexpected` if the outcome union grows |

Test repairs: every test file matches its SHA-256 in `tests.md` (10/10); `implementation.md` lists none. The removed lines in the specs are only the render helpers' new optional `defaultOptions` argument (TEST_FIRST, `tests.md` → Stubs).

Boundaries, security: no BFF route, session, cookie, token or request file changes; `navigator.onLine` is read only in handlers (`run`, `onSettled`; pattern 13); nothing logged. Framework: no Next.js API added; `router.refresh()` only skipped (`next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` exists). Mechanism matches spec: `networkMode: 'always'` on mutations, queries untouched (D-03-42). Strings: none added. Scope: only `apps/web/src` files of the plan and tests.

## Promote

- **P1** — `apps/web/docs/patterns/05-context.md`, the `QueryProvider` line (line 10, "mutations unchanged, so they do not retry"): replace with "`QUERY_DEFAULTS` sets queries `retry: false`, `refetchOnWindowFocus: false` (D-03-42) and mutations `networkMode: 'always'`: a mutation is never paused offline, it fails at once through its request's failure value and is never sent later (D-06-26, ADR-016 §6). A test of a mutation hook offline builds its client with `QUERY_DEFAULTS`." No new index entry.
- **P2** — `apps/web/docs/patterns/13-browser-navigation.md`, the section on page-own `router.refresh()`: add "A hook that re-reads the page with `router.refresh()` after a failed call skips that re-read while `navigator.onLine` is `false` (read in the handler) and shows its failure on the page as it is: offline, `router.refresh()` becomes a full page load (US-00-36-web)." No new index entry.
- Test support `apps/web/src/test/offline.ts` (`goOffline`, `goOnline`, `resetOnline`, `networkDown`, `writeCalls`, `flush`): optional line in `12-tests.md` — "An offline hook test uses `src/test/offline.ts` and `QUERY_DEFAULTS`." Owner's choice.
- Module map: none (no module, contract or feature added).

## For the human

- Deferred to the epic's verification pass: 4 check(s), `tests.md` → Deferred manual checks.
- Look at: `providers/query-provider/index.tsx` (the one-key default that reaches all 20 `useMutation` hooks, sign-in/register/reset included) and the four inline guards.
- Residual risk (spec Open points, pre-existing): offline, `usePageReread` still re-reads on window focus/visibility with no online check; with no hold left its `router.refresh()` becomes a full page load (e.g. after a failed Log out or row Restore). Candidate follow-up story.
- A network failure while `navigator.onLine` stays `true` (flaky link) keeps today's re-read; unchanged by design.
- Plan Impact F4: record the owner's option (a) (skip the re-read offline) as an epic decision, if not yet done.
