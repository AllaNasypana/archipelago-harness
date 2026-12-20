---
artifact_type: review
story: US-06-22-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T14:07:16Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
---

# US-06-22-web — Review

## Verdict

PASS — checks pass (web tests also run uncached), every AC has a passing test, F1 and F2 are resolved; two non-blocking findings (F3, F4) left over from the F1 move go to the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web lint 0 errors, 3 warnings, none in a story file (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm turbo run test --filter=@archipelago/web --force` (uncached, for the flaky run `implementation.md` → Green run reports) | 0 | 712 files passed, no `FAIL` |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `node scripts/pattern-check.mjs f329dd9` | 0 | nothing found (23 files, 40 checked for width) |
| Test hashes vs `tests.md` | — | 15/16 same; `mark-active-queries.spec.ts` differs: listed under Test repairs, typed `queryKey` only, 2 tests (3 + 1 cases) unchanged — technical. Added, not in `tests.md`: `lib/utils/parse-affected-weeks.spec.ts` (F1 util; no existing expectation changed) |
| Next.js docs (`route.md`, `dynamic-routes.md` in `03-file-conventions/`) | — | exist; `GET` with awaited `params` as documented |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `project-archive-impact-lines.spec.ts`, `archive-project-dialog.spec.tsx` (order, en/uk, plurals 1/3/5), `messages.spec.ts` | yes |
| AC-2 | same files: `goalCount` 0, no weeks | yes |
| AC-3 | `archive-project-dialog.spec.tsx` loading, `aria-disabled`, reopen; `use-impact-read.spec.tsx` | yes |
| AC-4 | `archive-project-dialog.spec.tsx` failures + Try again + focus; `get-project-archive-impact.spec.ts` (request, adapter), `route.spec.ts`, `impact-error/index.spec.tsx` | yes |
| AC-5 | `project-state-actions.spec.tsx` (archive POST, failure keeps lines, no re-read after failure), `archive-project-dialog.spec.tsx` | yes |
| AC-6 | `project-state-actions.spec.tsx` Restore cases + no impact read; `goal-table`, `project-goals-gate` specs | yes |
| AC-7 | `use-impact-read.spec.tsx`, `use-page-reread.spec.tsx`, `mark-active-queries.spec.ts`, re-read cases in `archive-goal-dialog`, `complete-goal-dialog`, `project-state-actions` specs | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Patterns §8, Readability | `features/projects/requests/get-project-archive-impact.ts:9` | Week loop repeated in two features | Fixed: both requests call `lib/utils/parse-affected-weeks.ts` |
| F2 | resolved | Readability | `features/projects/utils/project-archive-impact-lines.ts:24` | No-op `formatMessage` around `formatPlural` | Fixed: `formatPlural` directly |
| F3 | non-blocking | Readability | `lib/utils/parse-affected-weeks.spec.ts`, `lib/api/affected-weeks.ts:3` | The F1 move left the US-06-21-web spec `lib/api/affected-weeks.spec.ts` and a line-for-line copy of it in `lib/utils`, and `lib/api/affected-weeks.ts` is now only `server-only` + a re-export of a pure function | Options for the human: (a) keep; (b) later cleanup: move the old spec to `lib/utils`, drop the copy and the shim, point the three `lib/api/get-*-impact.ts` adapters at `lib/utils` (deleting a test is outside the implementor's allowance, so not looped here) |
| F4 | non-blocking | Patterns §8 | `features/projects/types.ts:3` | Type-only import of `AffectedWeek` from the `server-only` `lib/api/affected-weeks` (erased at runtime; `goals/types.ts` already did this before the story; no topic forbids it) while a browser copy exists | Import from `@/lib/utils/parse-affected-weeks`, with F3(b) |

Verified without a finding: BFF route GET with no `withSameOrigin`, `no-store`, `bffErrorResponse` only, no cookie (§7, §11); adapter `server-only`, expected codes per US-06-21-api contract, `satisfies GetProjectArchiveImpactData['url']`; no token or session id reaches the browser; no `Intl` outside `features/i18n` (ADR-020); no week computed in the web (ADR-014); en + uk for every key, plural categories per ADR-020; confirm primary, not destructive (README Actions); no other unfiltered `invalidateQueries`/`refetchQueries` in `src`, so the opt-out holds (AC-7); impact key outside `['projects']` and the Goals List key.

## Promote

- **P1** — `apps/web/docs/patterns/13-browser-navigation.md`, the "Re-read on return" bullet: replace "invalidates every query at once" with "invalidates every query at once, except one with `meta: { pageReread: false }`, which it neither refetches nor marks; a confirmation's impact read (`useImpactRead`, `src/hooks`) sets it with `refetchOnReconnect: false`, so only opening and Try again read it (D-06-33, US-06-22-web)". Index line unchanged.
- **Module map** (`docs/architecture/module-map.md`, web features), full rows:

| `projects` | Projects List page (TanStack `useInfiniteQuery` over BFF `GET /api/projects`: 50 rows with each Goals count read with `GET /goals/counts`, D-03-45; Load More; list and header Create in the `(list)` group layout; Create shown from the list query, no second read; URL filter `status`; ADR-013/019 amendments), Projects pages and forms; Project Details lists the Project's Goals (every archive view, read on the server through `@/features/goals`, its own Suspense, inline Error with Try again) with Create Goal to `/goals/create?projectId=` on an Active Project; the Archive confirmation reads, on every opening, the Goals count and the weeks whose plans will need a review (`useProjectArchiveImpact` on the shared `useImpactRead`) through BFF `GET /api/focus/impact/project-archive/[projectId]` (no `withSameOrigin`, `no-store`, `bffErrorResponse` only; `lib/api/get-project-archive-impact.ts`); a line that does not apply is absent; confirm `aria-disabled` until the read succeeds; the cascade is the api's (US-06-22-web, D45, D-06-33) | delivered | EPIC-02, 03, 06 |

| `goals` | Goals List page (BFF `GET /api/goals`, URL filters `view`/`status`/`projectId`/`priority`), Goal Details page (Archive, Mark as Completed, Restore and Reopen via BFF `POST /api/goals/[id]/archive`, `/restore`, `/complete`, `/reopen`; Update Progress is a local `FormDialog` over the Progress section and the empty history, saving through BFF `PATCH /api/goals/[id]/progress`, then `router.refresh()` and the history invalidated; a `409 stale_write` re-reads the page (`router.refresh()`) and offers Reload Current Progress; `goal_completed` / `goal_archived` / `project_archived`, or a re-read that finds the Goal not updatable, locks the dialog (Close only); its Progress History section is a TanStack paged read of BFF `GET /api/goals/[id]/progress-events`, ADR-019; its Contributions section is a slot from `contributions`, D-04-29), Create Goal page (`/goals/create`, also from a Project via `?projectId=`) and its reusable form (D-01-09), Edit Goal page (`/goals/[id]/edit`, BFF `PATCH /api/goals/[id]`); the Deadline `DatePicker` starts at the api's today (D-04-16, D-04-18); the Archive and Mark as Completed confirmations read, on every opening, the weeks whose plans will need a review (`useGoalImpact` on the shared `useImpactRead`, `src/hooks`: TanStack, `staleTime`/`gcTime` 0, `networkMode: 'always'`, `refetchOnReconnect: false`, `meta: { pageReread: false }` so the page re-read leaves an open confirmation, D-06-33, US-06-22-web) through BFF `GET /api/focus/impact/goal-archive/[goalId]` and `/goal-completion/[goalId]` (no `withSameOrigin`, `no-store`, `bffErrorResponse` only; `lib/api/get-goal-archive-impact.ts`, `get-goal-completion-impact.ts`), name them as `formatCalendarRange` joined by `formatList` and, on completion, the stays line from `staysInCurrentWeek`; confirm `aria-disabled` until the read succeeds, a failed read shows a Banner with Try again, a session end leaves through `useSessionClearRedirect`; the web derives no week (US-06-21-web, D45, D-06-31); later Goals pages | delivered | EPIC-03, 05, 06 |

## For the human

- Look at `use-impact-read.ts` (moved from `useGoalImpact` as is, plus the two D-06-33 options) and `use-page-reread.ts:55` (the predicate): every later confirmation that must keep its state across a re-read opts out by `meta`.
- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- F3/F4: choose keep or a later cleanup (Findings).
- Residual risk: none found in Archive/Restore; the cascade itself is proven by US-06-22-api.
