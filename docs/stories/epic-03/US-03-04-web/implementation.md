---
artifact_type: implementation_report
story: US-03-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T16:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/tests.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T16:10:10Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-03T16:39:01Z, from: REVIEW, key: specification_gap }
---

# US-03-04-web — Implementation

Paths under `apps/web/src/`. Plan rows 1-17 all done; all tests green.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/list-goals.ts` | `listGoals()` replaces stub; no filter params, cursor only, `isGoalBody`, repeated cursor guard | 1,5,6 |
| `features/goals/utils/require-goals.ts` | `cache(listGoals)`, `redirectIfSessionEnded`, else `null` | 5,6 |
| `styles/components.css` | `.data-table-*` (card, table, head, row, skeleton-row, meta, tags, actions), `.progress-bar-sm` | 1,3,4 |
| `components/ui/progress-bar.tsx` | `size?`, `className?` via `cn` | 3 |
| `features/projects/components/project-table-{frame,,-fallback}.tsx` | Switch to shared classes incl. `data-table-actions` (R1); no visual change | F1 |
| `features/goals/components/goal-table-frame.tsx` (new) | Card/table/header shared by table and fallback | 2,3 |
| `features/goals/components/goal-table.tsx`, `goal-table-fallback.tsx` | Table per spec; skeleton; row actions in `data-table-actions` (R1) | 1-5 |
| `features/goals/components/goal-list-{empty,error,gate,create-action}.tsx` | States and gate; error text reuses `goals.details.loadError.text` (F10) | 1,4,5,6 |
| `app/[locale]/(protected)/goals/page.tsx` | Real page, `PageProps<'/[locale]/goals'>` restored | 1,5 |
| `features/i18n/messages/{en,uk}.json` | `goals.list.*` (no `loadError.text`) | 1-5 |

## Deviations from the plan

None. `features/goals/index.ts` already had the exports.

## Green run

| Command | Result |
| --- | --- |
| `pnpm test` (apps/web) | exit 0: 330 files, 5228 tests passed |
| `pnpm lint` | exit 0, 2 pre-existing warnings (not in this story) |
| `pnpm typecheck` | exit 0 |
| `pnpm build` | exit 0 |
| `prettier --check` on changed web files | clean |

## Feedback addressed

REVIEW R1 (`specification_gap`): added `.data-table-actions` (`flex justify-end gap-1`) to `components.css`; both tables' row-actions `span` use it. The two new R1 tests pass. F2, F3, F5 are non-blocking and left as is.

## Test repairs

None.

## Notes for review

- Manual check (320 px layout, Tab pass in three browsers, AC 2,3) stays `not met`: US-03-13-ops (D-03-02).
- Promote `data-table-*` into `apps/web/docs/patterns/09-styles.md` at acceptance (plan Impact).
