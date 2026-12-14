---
artifact_type: review
story: US-05-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-14T18:57:01Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-15-web/tests.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-15-web/implementation.md, version: 4 }
verdict: PASS
---

# US-05-15-web — Review

## Verdict

PASS: every check passes, every AC has a passing test, and the owner's round (F8 option (b), F5) is in the diff; F6 and F7 stay as the owner left them.

## Previous findings

| # | Status | How |
| --- | --- | --- |
| F5 | resolved | `@/hooks/use-refresh-transition` sits in the `@/` group in `use-goal-state.ts`, `use-project-state.ts`, `use-progress-reread.ts`, `use-restore-contribution-state.ts` |
| F6 | still open (tooling, owner: not touched) | below |
| F7 | still open (owner: not touched) | below |
| F8 | resolved, option (b) | `page-reread-store.ts:42-51`: `dropPendingMarks()` turns an `isKept` pending mark into a settled one with the same values and drops the others; the next settle drops it (`use-page-reread.ts` cache subscriber), so the kept data stays until that fetch settles (AC-5). Tests: `page-reread-store.spec.ts:135`, `use-paged-list.spec.tsx:378` |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. Web 594 files / 10721 tests passed; api 132 / 3057. Web lint 0 errors, 3 warnings, all on older lines (`priority-field` l.37; `edit-goal.spec` l.44 from 69201588; `edit-project.spec` l.39 from 837936b3) |
| `pnpm --filter @archipelago/web test:int` | 0 | 20 files / 340 tests passed |
| `node scripts/pattern-check.mjs f14f8d6` | 1 | 1 line: `page-reread-listener/index.tsx:5` §8; covered by `08-file-roles.md` l.64-67 ("`index.tsx` is the component"; F6) |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines |
| Test hashes vs `tests.md` | — | all 16 match; no other test file changed; Test repairs: none |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `use-page-reread.spec.tsx` (triggers, joins, unmount, `cancelRefetch: false`), `page-reread-listener/index.spec.tsx`, `query-provider/index.spec.tsx` l.32, `(protected)/layout.spec.tsx` | yes |
| AC-2 | `use-page-reread.spec.tsx` (holds, mutation), `page-reread-store.spec.ts`, `use-reread-hold.spec.tsx`, `use-refresh-transition.spec.tsx`, `dialog-overlay/index.spec.tsx`, `use-leave-guard-state.spec.tsx` | yes |
| AC-3 | `form-focus-key.spec.ts`, `use-remount-focus.spec.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx` | yes |
| AC-4 | `use-background-failure.spec.tsx`, `use-paged-list.spec.tsx`, `use-goal-list-empty-when.spec.tsx`, `use-goal-contributions.spec.tsx`, `use-page-reread.spec.tsx` (marks) | yes |
| AC-5 | the same reader specs (own mutation, error kept over a return, kept rows through a mutation, round 4: mutation during a second return's refetch), `page-reread-store.spec.ts` (kept pending → settled) | yes |
| AC-6 | `use-page-reread.spec.tsx` (remarks once, not while held, not when none ran), `use-leave-guard-state.spec.tsx` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F6 | non-blocking | Patterns tool | `scripts/pattern-check.mjs` §8 | For an `index.tsx` the §8 check compares the component with the file name, so it flags every `components/**/index.tsx` | Tooling follow-up outside this story (owner: not touched) |
| F7 | non-blocking | Readability | `use-page-reread.ts:44-68` | The trigger effect has no dependency list and re-subscribes the four listeners on every render of the leaf; harmless (`phase` is a ref) | Owner: not touched |

## Promote

- `P1`: in `apps/web/docs/patterns/05-context.md`, `QueryClient` bullet (l.10), after "`refetchOnWindowFocus: false`" insert "— except the return/revision re-read of the one `PageRereadListener` in `(protected)/layout.tsx`, which invalidates every query (D-05-18, US-05-15-web)".
- `P2`: in `apps/web/docs/patterns/13-browser-navigation.md`, add a bullet after the table: "Re-read on return: `PageRereadListener` (`components/layout`, in `(protected)/layout.tsx`) invalidates every query at once on `visibilitychange` → visible, window `focus`, `online` and `pageshow` persisted. It runs one `router.refresh()` in a transition once no hold is left: the leave guard armed, a modal open (`DialogOverlay`), a mutation or a page-own refresh pending. A page-own `router.refresh()` runs in `useRefreshTransition` (`src/hooks`), never in a bare `useTransition` / `startTransition`. A new modal renders `DialogOverlay` or calls `useRereadHold(true)`. (D-05-18, D-05-19, US-05-15-web)"
- `P3`: in the same topic, add a bullet: "A TanStack reader that turns a failed refetch into the error block asks `useBackgroundFailure(queryKey, result)` first. A failure of the return re-read keeps the rows or Empty shown; a failure after the tab's own mutation shows the block (D-05-22, US-05-15-web)."
- `P4`: in the index `apps/web/docs/web-patterns.md`, row 13, "Read it when the story…": append "or adds a modal, a page-own refresh or a list reader".
- `P5`: in `docs/architecture/module-map.md`, after the "Shared by every create and edit page form" paragraph, add: "Shared by every `(protected)` page, not a feature: the page re-read on return (`components/layout/page-reread-listener`, `lib/utils/page-reread-store`, `hooks/use-reread-hold`, `use-refresh-transition`, `use-background-failure`; D-05-18, D-05-19, D-05-22). US-05-16-web adds the revision poll to it."

## For the human

- Deferred to the epic's verification pass: 5 check(s), `tests.md` → Deferred manual checks (US-05-20-ops).
- The "Limit of D-05-19" (spec → Open points) is accepted by the owner (round-4 comment); nothing to decide.
- The F8 (b) change in `page-reread-store.ts` `dropPendingMarks()` is the one production change of this round besides the F5 import moves.
- Still worth a look: the module store (`page-reread-store.ts`) is global state. Specs release owners on unmount and the listener drops all marks; a future spec that forgets to release an owner leaks a hold.
- Deviations in `implementation.md` I accepted: `useEditPage` in `src/hooks` (§8: used by 2 features), `isKept` on the mark, the `{...focus}` spread for `react-hooks/refs`, `startReread` in the deps of `use-progress-reread`.
- Security: no BFF route, cookie, session or log change; nothing from AGENTS.md §7 is touched.
