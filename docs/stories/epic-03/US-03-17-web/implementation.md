---
artifact_type: implementation_report
story: US-03-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-07T15:11:47Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-17-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-17-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
feedback:
  - { at: 2026-12-07T15:10:50Z, from: REVIEW, key: implementation_issues }
---

# US-03-17-web — Implementation

## Feedback addressed

| Finding | Change |
| --- | --- |
| F5 (named type in a utils file, §8) | `features/projects/utils/parse-project-list-query.ts`: `ParsedProjectListQuery` removed; the union is inlined as the return type, as plan #12 wrote it and as `parseGoalListQuery` does. It had no other user. |

Paths under `apps/web/src/`. Plan # in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `types/load-more.ts` | `LoadMoreState`, `LoadMoreFocusPlan` [1] | 2 |
| `lib/utils/projects-query-key.ts`, `is-load-more-control.ts` | new [2, 5]; `PROJECTS_QUERY_KEY` leaves `features/projects/constants.ts` [3] | 2, 6 |
| `lib/utils/session-clear-path.ts`, `focus-row-link.ts`, `hooks/use-session-clear-redirect.ts` (+ specs) | moved (plain `mv`) from `features/goals`, only the import changed [4, 6] | 4 |
| `hooks/use-load-more-focus.ts` | focus plan extracted from `useGoalList` [7] | 2 |
| `features/goals/hooks/use-goal-list.ts`, `types.ts`, `components/goal-list.tsx` | use the shared hook, `LoadMoreState`, `LoadMore`; behavior unchanged [8, 9, 21] | — |
| `components/ui/load-more.tsx` | shared control, reads `common.loadMore`; ignores a click while `pending`/`blocked` [20] | 2, 4 |
| `features/projects/utils/{to-project-list-item,parse-project-list-query,project-list-query}.ts` | new [11-13] | 1-3, 7 |
| `features/projects/requests/get-project-list-page.ts` | new, never rejects [15] | 2, 4, 5 |
| `features/projects/hooks/use-project-list.ts`, `use-project-list-create-visibility.ts` | new [16, 17] | 1-6 |
| `features/projects/hooks/use-{create,edit}-project-form.ts`, `use-project-state.ts` | import `PROJECTS_QUERY_KEY` from `lib/utils` [18] | 6 |
| `features/goals/hooks/use-create-goal-form.ts` | `onSettled` also invalidates `PROJECTS_QUERY_KEY` [19] | 6 |
| `features/projects/components/project-table-frame.tsx`, `project-table.tsx`, `project-list-error.tsx` | `dimmed`; `ProjectListItem` rows; required `retry` [22-24] | 1, 3, 5, 6 |
| `features/projects/components/project-list.tsx`, `project-list-create-action.tsx` | new client list; client create action [25, 26] | 1-6 |
| `features/projects/index.ts`, `server.ts` | `ProjectList` in, `ProjectListGate` out; `parseProjectListQuery`, `toProjectListItem` [28, 29] | 7 |
| `features/i18n/messages/{en,uk}.json` | `common.loadMore.{label,retry}`, `projects.list.loadMore.failed`; `goals.list.loadMore.label` removed [30] | 2, 4 |
| `lib/api/list-projects.ts` | `listProjectPage` (`limit=50`, field `cursor`); `readPage` takes `fields`, `limit` [14] | 1, 2, 7 |
| `app/api/projects/route.ts` | `GET` [33] | 7 |
| `app/[locale]/(protected)/projects/(list)/page.tsx`, `layout.tsx` | page moved and cut to the filter; new layout [31, 32] | 3, 5 |

Deleted with their code [27, 21]: `project-list-gate`, `require-projects`, `require-goal-counts`, `goal-list-load-more` (+ specs), `projects/page.spec.tsx`, `projects/page.tsx` (replaced by `(list)/`). All TEST_FIRST stubs are replaced.

## Deviations from the plan

- `LoadMore` ignores a click in `pending`/`blocked` itself (`onClick` unset): its spec requires it, and `Button keepFocus` only sets `aria-disabled`. The hooks still guard.
- `LoadMoreFocusPlan` is in `types/load-more.ts` beside `LoadMoreState` (type of the shared hook).
- Files moved with plain `mv`, not `git mv` (Git writes are barred); Git sees delete + add.

## Green run

Round 2 (after F5), exit 0: `pnpm --filter @archipelago/web lint` (0 errors, the same 3 warnings), `typecheck`, `pnpm exec vitest run` in `apps/web` (409 files, 7037 passed), `pnpm format:check` (root). Round 1, all in `apps/web`, exit 0:

- `pnpm exec vitest run`: 409 files, 7037 passed, 0 failed.
- `pnpm lint`: 0 errors, 3 warnings, none in files of this story.
- `pnpm typecheck`: clean. `pnpm build`: ok. `pnpm format:check` (root): clean.
- `pnpm --filter @archipelago/web test:int` (DB up): 15 files, 287 passed; same with `API_BASE_URL=http://localhost:3999`.

## Test repairs

- `features/projects/components/project-list.spec.tsx`: reformatted by `prettier --write` (I ran it over every changed file, test files included). Formatting only, no expectation changed; its hash in `tests.md` no longer matches. All other test hashes match.

## Notes for review

- Manual checks of `tests.md` (AC-2 keyboard in Chrome/Safari/Firefox; AC-3 status change, 320 px) are `not met`: no browser here. They are for HUMAN_ACCEPTANCE.
- `use-project-list` repeats about 25 lines of `use-goal-list` (view / Load More state), by plan Decisions; the focus plan is shared.
- Pattern self-check (re-run after F5: no exported type left in the story's `utils/`, `lib/utils`, `hooks`): no type outside `types.ts`/`types/`, no import past `index.ts`/`server.ts`, `LoadMore` classes exist once, no manual memoization, `window.location.replace` only in the session-clear hook.
