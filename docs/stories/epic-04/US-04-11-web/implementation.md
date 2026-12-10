---
artifact_type: implementation_report
story: US-04-11-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-10T15:49:55Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/spec.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-11-web/plan.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/tests.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T15:48:40Z, from: REVIEW, key: implementation_issues }
---

# US-04-11-web — Implementation

## Feedback addressed

| Finding | Change |
| --- | --- |
| F4 (`goal-contributions-skeleton.tsx:7,20,23`) | Date and Duration bars now `w-3/4 sm:w-20` / `w-2/3 sm:w-16` (plan #14, §9 percentage widths below `sm`); the copied `ROW_WIDTHS` is gone; the Note bar takes `sm:`-only widths from a local `NOTE_WIDTHS` (`sm:w-48`, `sm:w-64`, `sm:w-40`), which also keys the rows uniquely. No test changed. |
| F2 (non-blocking) | Unchanged: M1 needs a browser; the human makes it at HUMAN_ACCEPTANCE. |

## Changes

Paths under `apps/web/src/`. All plan stubs are filled; none remain.

| File | Change | AC |
| --- | --- | --- |
| lib/api/list-contributions.ts | `listContributionPage(query, limit = PAGE_SIZE)` | 7 |
| features/contributions/utils/to-latest-contributions.ts | four fields, page order | 7 |
| features/contributions/utils/goal-contributions-href.ts | `/<locale>/contributions?goalId&to` via `URLSearchParams`, no `from` | 2 |
| features/contributions/requests/get-latest-contributions.ts | one `fetch`, items shape-checked, 401 ended → `session_ended`, else `failed` | 1, 4, 6 |
| features/contributions/utils/latest-contributions-query.ts | key `['contributions','latest',filters]`; `failed` is data, `session_ended` throws | 4, 6 |
| features/contributions/hooks/use-goal-contributions.ts | two `useQuery` (`enabled: today !== null`); precedence error → empty → populated → loading; retry per spec | 1, 3–6 |
| features/contributions/components/goal-contributions-frame.tsx | `card section-card`, `h2#contributions-title` | 1, 5 |
| styles/components.css | new `.section-card` (`flex flex-col gap-4 p-6`) after `.card`, by `.form-card` | 5 |
| components/ui/details-skeleton.tsx | cards use `card section-card` (F1) | 5 |
| …/goal-contribution-table.tsx | Date `th` with `block whitespace-nowrap` span (no nowrap on `th`); Note line `data-table-meta line-clamp-2 sm:hidden` (plan 13); no actions | 1 |
| …/goal-contributions-skeleton.tsx | frame, one line, three skeleton rows: Date `w-3/4 sm:w-20`, Duration `w-2/3 sm:w-16` (percentages below `sm`, §9), Note `cn('skeleton h-4', width)` from a local `NOTE_WIDTHS` (`sm:` only; cell hidden below `sm`); `sr-only` status | 5 |
| …/goal-contributions-view.tsx | picks body by `state.view`; line, table (omitted when no entries), `GuardedLink` | 1–5 |
| …/goal-contributions-gate.tsx, goal-contributions.tsx | server gate with `requireToday`; `Suspense` + skeleton | 2, 4, 5 |
| …/contribution-list-error.tsx | optional `inline` | 4 |
| features/contributions/index.ts, server.ts | export `GoalContributions`; `toLatestContributions` | 7 |
| features/goals/utils/require-today.ts | `preloadToday` (`void readToday()`) | 5 |
| features/goals/components/goal-details-gate.tsx, goal-details.tsx | `contributions` slot; `preloadToday()` before `requireGoal`; built-in empty section removed | 1, 3–5 |
| features/goals/components/goal-details-fallback.tsx | third card (already present) | 5 |
| app/[locale]/(protected)/goals/[id]/page.tsx | passes `<GoalContributions params />` | 1 |
| app/api/contributions/latest/route.ts | `GET`: `goalId`/`to` only, `limit=5`, `{ items }`, `no-store`, `bffErrorResponse` | 7 |
| features/i18n/messages/en.json, uk.json | `contributions.goalSection.{totalTime,count,viewAll}` | 1, 2 |

`constants.ts` and `types.ts` were written by TEST_FIRST (only reformatted by Prettier).

## Deviations from the plan

- The hook uses `to: today ?? ''` for both reads' filters (disabled while `today` is null), one shared `filters` object, instead of `to: undefined` for the total.
- `goalContributionsHref` builds the query with `URLSearchParams` directly, not `contributionListHref`, whose fixed key order (`to` before `goalId`) breaks the spec's order.
- Retry `isPending` counts only reads that failed and are fetching, so a slow first read of the other query does not show Try again busy.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web prisma:generate` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 3 warnings, all in files not touched (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web test` | exit 0, 512 files, 8874 passed, 0 failed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `pnpm format:check` | exit 0 |
| `grep -rn "features/contributions" apps/web/src/features/goals` | no output (no cycle) |

Not run: web `test:int` (no story test at that level); manual check M1 (no browser available; stays `not met`, the human makes it at HUMAN_ACCEPTANCE).

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| features/contributions/components/goal-contributions-view.spec.tsx | added `vi.mock('next/navigation', …useRouter)` | `GuardedLink` (spec Design → Link) calls `useRouter`, which throws outside an App Router; same setup as `goal-details.spec.tsx`. No expectation changed. |

## Notes for review

- Round 3 after REVIEW F4: only `goal-contributions-skeleton.tsx` changed; checks re-run below.
- `node scripts/pattern-check.mjs e24705e` prints two §9 lines, left: `hidden px-4 py-3|py-4 sm:table-cell` (table and skeleton cells). Covered by 09-styles "Column widths, paddings and hide classes stay in the table's JSX" (US-03-04-web), as REVIEW accepted.
- Next.js docs relied on as in plan (route handler `GET(request: NextRequest)`, `useRouter().refresh`, `Link`); no new Next.js API.
