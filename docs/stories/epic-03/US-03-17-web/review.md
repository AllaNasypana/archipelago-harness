---
artifact_type: review
story: US-03-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-07T15:13:29Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-17-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-17-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-17-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
verdict: PASS
---

# US-03-17-web — Review

## Verdict

PASS — every check is green, each AC has a passing test, the diff follows spec v3 and plan v1, and the one blocking finding of v1 (F5) is resolved. Two manual checks are left for HUMAN_ACCEPTANCE.

## Checks

Base `2c0112f`, run from the repository root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (8 replayed from Turborepo cache for identical inputs); web 409 files / 7037 tests; api 102 files / 2088 tests; web lint 0 errors, 3 warnings, all in files this story did not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 15 files / 287 tests |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (plan → Checks) | 0 | 15 files / 287 tests |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 (first 50, count, control only when more) | `use-project-list.spec.tsx`, `project-list.spec.tsx`, `list-projects.spec.ts` (`limit=50`), `route.spec.ts` (GET order and counts) | yes |
| AC-2 (append, pending, blocked, focus) | `use-project-list.spec.tsx`, `components/ui/load-more.spec.tsx`, `hooks/use-load-more-focus.spec.tsx`. Keyboard in real browsers is a manual check | yes (automated) |
| AC-3 (restart per status, dimmed rows, placeholder never Empty) | `use-project-list.spec.tsx` (archived→active, active→archived, all→active, cached empty), `project-list-query.spec.ts` (no cursor in key), `project-table.spec.tsx` (dimmed), `(list)/layout.spec.tsx` | yes |
| AC-4 (Load More failure, `session_*` redirect) | `use-project-list.spec.tsx`, `get-project-list-page.spec.ts`, `load-more.spec.tsx`, `route.spec.ts`, `route.int-spec.ts` (no `endSession`, no `Set-Cookie`) | yes |
| AC-5 (states kept, header Create, 320 px, `en`/`uk`) | `use-project-list-create-visibility.spec.tsx`, `project-list-create-action.spec.tsx`, `project-list-error.spec.tsx`, `project-list.spec.tsx`, `(list)/page.spec.tsx` (key parity). 320 px is a manual check | yes (automated) |
| AC-6 (invalidation, failed refetch → Error) | `use-create-goal-form.spec.tsx` (`['projects']`, not on `session_ended`), project hook specs (`['projects']` prefix), `use-project-list.spec.tsx` (failed refetch → `error`) | yes |
| AC-7 (BFF `GET`) | `route.spec.ts`, `route.int-spec.ts`, `parse-project-list-query.spec.ts`, `to-project-list-item.spec.ts` | yes |

Test repairs: 18 of 19 test files match their SHA-256 in `tests.md`. `project-list.spec.tsx` differs, listed under `implementation.md` → Test repairs as a `prettier --write` reflow; v1 read it whole and accepted it. It still has 13 tests, no `.only`/`.skip`/`.todo`. The three moved specs (`session-clear-path`, `focus-row-link`, `use-session-clear-redirect`) are byte-identical to their base versions. Every modified spec is listed in `tests.md`; deleted specs are the ones the plan names (#21, #27, #31).

## Findings

Previous version: **F5 resolved** — `features/projects/utils/parse-project-list-query.ts` exports no type; the return union is inline as plan #12 wrote it.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `features/projects/hooks/use-project-list.ts:41-71` | `view`, `loadMoreState`, `onActivate`, `onRetry` repeat `useGoalList` almost line for line; only the empty rule differs (plan → Decisions). A fix to one list can miss the other | Later: a shared list-state helper taking the empty rule, when a third paged list (EPIC-04) arrives |
| F2 | non-blocking | Readability | `components/ui/load-more.tsx:9`, `project-list.tsx:12`, `project-list-create-action.tsx:9`, `project-list-error.tsx:8` | Props typed inline, not as `<Component>Props`; `GoalList`/`GoalListError` do the same | Optional: name them when next touched |
| F3 | non-blocking | Correctness | `features/projects/components/project-list.tsx:21-27` | During a status change the dimmed placeholder rows render with the new status's `showArchivedBadge` and Edit query (All→Active briefly hides badges); rows are `aria-busy` and replaced on arrival; `GoalList` behaves the same | None required |
| F4 | non-blocking | Manual | `tests.md` → Manual checks | AC-2 keyboard (Chrome, Safari, Firefox) and AC-3/AC-5 status change and 320 px have no evidence (`not met`) | HUMAN_ACCEPTANCE: see For the human |

Boundaries and security, no finding:

- BFF `GET` uses `bffErrorResponse`, never `sessionFailureResponse`: no `endSession`, no cookie (patterns 07, 11; int spec asserts no `Set-Cookie`).
- `limit` fixed server-side; query rebuilt from parsed values; empty or repeated `cursor` → `400` with no NestJS call.
- Response holds row fields only, `no-store`; no token, session id or log.
- `lib/api` stays `server-only`; the client calls only same-origin `/api/projects`; `server.ts` exports pure utils.
- No raw colours (`opacity-60` as `GoalTableFrame`); both message files carry the new keys.
- Cited Next.js docs exist: `03-file-conventions/route.md`, `route-groups.md`, `layout.md`, `02-guides/preserving-ui-state.md`.
- `ProjectListReadError` exported from `utils/` follows the `GoalListReadError` precedent named by the spec.

Scope: `apps/web` only; every changed file is in plan → Changes.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md` → bullet "A BFF `GET` read (a TanStack list page)…": replace "(`useSessionClearRedirect`, moves to `src/hooks` with its second feature)" with "(`useSessionClearRedirect`, `src/hooks/use-session-clear-redirect.ts`; `sessionClearPath` in `lib/utils`) (US-03-17-web)".
- **P2** — `apps/web/docs/patterns/09a-interactive-elements.md` → bullet "Load More (D-03-44)": append "It is one component, `LoadMore` (`components/ui/load-more.tsx`: `state`, `onActivate`, the list's own `failed` line; label and Try again from `common.loadMore`). The focus after the last page comes from `useLoadMoreFocus` (`src/hooks`) and is never copied per list. (US-03-17-web)".
- **P3** — `apps/web/docs/patterns/04-url-filters.md` → bullet "A paged list (ADR-013)…": append "A page part that depends on the list's rows, such as a header action, observes the same `infiniteQueryOptions` with `enabled: false` and `keepPreviousData`. It makes no second read, and placeholder data never decides emptiness. (US-03-17-web, D-03-45)".
- **P4** — stale examples: in `04-url-filters.md` → bullet "A list read on the server…", drop "(`projects/page.tsx`)"; in `06-suspense.md` → Errors, replace "(e.g. `ProjectListGate` → `ProjectListError`)" with "(e.g. `ProjectDetailsGate` → `ProjectLoadError`)".
- **Module map** — `docs/architecture/module-map.md`, row `projects`, full row:
  `| \`projects\` | Projects List page (TanStack \`useInfiniteQuery\` over BFF \`GET /api/projects\`: 50 rows with each Goals count read with \`GET /goals/counts\`, D-03-45; Load More; list and header Create in the \`(list)\` group layout; Create shown from the list query, no second read; URL filter \`status\`; ADR-013/019 amendments), Projects pages and forms; Project Details lists the Project's Goals (every archive view, read on the server through \`@/features/goals\`, its own Suspense, inline Error with Try again) with Create Goal to \`/goals/create?projectId=\` on an Active Project | delivered | EPIC-02, 03 |`

## For the human

**Before accepting** (manual checks of `tests.md` without evidence):

1. **AC-2 keyboard.** Seed 55+ Projects. In Chrome, Safari (Option+Tab) and Firefox: Tab to Load more, press Enter, then Space on the next load; focus stays on the button with the ring visible; after the last page the focus is on the first new row's name link. Record browser, version, result per step.
2. **AC-3 / AC-5 status change.** Throttle the network, switch Active→Archived: previous rows stay dimmed, no skeleton; when the previous status was empty, the skeleton shows, never "No projects yet"; header Create stays shown during the change; at 320 px with Load More and its failure line, nothing scrolls sideways. Capture a recording or screenshots.

What to look at: `use-project-list-create-visibility.ts` (disabled second observer, D-03-45); `(list)/layout.tsx` (header now in the layout); the Goals code moved into `src/hooks`, `lib/utils`, `components/ui` (Goals specs green).

Residual risks: F3 (brief mismatched badge on dimmed rows); F1 (duplicated list-state logic). Follow-up: share the list-state derivation when EPIC-04 adds the third paged list.
