---
artifact_type: implementation_report
story: US-05-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-12T16:35:47Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-12T16:27:58Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-12T16:34:18Z, from: REVIEW, key: implementation_issues }
---

# US-05-04-web — Implementation

Result: all stubs filled, plan Changes #1-#25 done; every test and check is green.

## Feedback addressed

| Finding | Change |
|---|---|
| F1 | New flat part `gate/goal-progress-history-table-frame.tsx`: `GoalProgressHistoryTableFrame({ columns, ariaHidden?, children })` renders the `table` (named by `PROGRESS_HISTORY_TITLE_ID`), the `thead` and `<tbody>{children}</tbody>`, as `GoalTableFrame` / `ContributionTableFrame` do. Table and skeleton render only their rows inside it. No test changed. |
| F2 | `lib/api/list-goal-progress-events.ts`: `ProgressEventRow = Omit<GoalProgressEventResponseDto, 'weekStart'>`, type-only import from `@archipelago/api-client`. |

## Changes

Paths under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`.

| # | File | Change | AC |
|---|---|---|---|
| 1-3 | `features/i18n/utils/format-date.ts`, `format-number.ts` | `formatDateTime` (medium date, short time, given zone, plain spaces), `formatSignedPercent` (`exceptZero`); exported already by the stub | 1 |
| 4 | `features/i18n/messages/en.json`, `uk.json` | `common.finalized`, `goals.details.history.*`; `contributions.list.finalized` removed | 1-4, 6 |
| 5-6 | `hooks/use-paged-list.ts` | `totalCount` = last page's, in the rows view, else `null` (`types/paged-list.ts` was done by TEST_FIRST) | 2 |
| 7-8 | `lib/utils/focus-row-link.ts`, `hooks/use-load-more-focus.ts` | first `a`, else `th[scope="row"]`; JSDoc | 2 |
| 9-10 | `styles/components.css`, `contribution-range-total.tsx` | `.split-row`; the range total uses it | 1, 2 |
| 11-13 | `components/ui/lock-badge`, `finalized-badge`, `contribution-row-restriction.tsx` | `LockBadge`, `FinalizedBadge`; the row uses them, look and text unchanged | 3 |
| 14-15 | `features/goals/types.ts`, `constants.ts` | already in place from TEST_FIRST, unchanged | 1-5 |
| 16 | `features/goals/utils/goal-progress-events-query.ts` | read error, key, `infiniteQueryOptions` | 2, 4, 5 |
| 17 | `features/goals/requests/get-goal-progress-events-page.ts` | BFF page read, shape check incl. `totalCount`, never rejects | 2, 4, 5 |
| 18 | `features/goals/hooks/use-goal-progress-history.ts` | `usePagedList` + `countText` via `formatMessage`/`formatInteger` | 1-5 |
| 19-21 | `gate/goal-progress-history-table-frame.tsx`, `-skeleton.tsx`, `-table.tsx`, `goal-progress-history.tsx` | frame (table + head, shared), skeleton (3 rows + sr-only status), table (cells as mockup `historyTable`), card with four views and `LoadMore` | 1-4, 6 |
| 22-23 | `gate/goal-details.tsx`, `goal-details-fallback/index.tsx` | card between Progress and Contributions (`key={goal.id}`); fourth skeleton card | 1 |
| 24 | `lib/api/list-goal-progress-events.ts` | adapter: `limit=10`, encoded id, `weekStart` dropped (row type `Omit` of the generated DTO), `apiFailure` with `cursor` field | 2, 5 |
| 25 | `app/api/goals/[id]/progress-events/route.ts` | `GET`: `parseListCursor`, `no-store`, `bffErrorResponse`, no cookie, no session end | 2, 5 |

Next.js: `route.ts` with `params` as a promise, as the plan cites
(`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`).

## Deviations from the plan

- #16: the query options are typed `PagedListPage<ProgressEvent>` (not `ProgressEventPage`):
  `usePagedList` takes `PagedListPage<T>`, and `select` makes the narrower page type invariant
  (TS2322). `totalCount` stays required at the request (`ProgressEventPage`) and in the shape check.

## Green run

| Command | Result |
|---|---|
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` (lint, typecheck) | exit 0; 3 warnings, none in my files |
| `pnpm turbo run test --filter=@archipelago/web` | exit 0; 9996 passed, 0 failed, 571 files |
| `pnpm --filter @archipelago/web test:int` | 19 files, 324 passed (route int-spec included) |
| `pnpm exec prettier --check` on changed files | clean |
| `node scripts/pattern-check.mjs` / `--width` | width clean; 4 §9 lines (was 8), below |

Every story test passes: formatters, strings, badges, request, query, hook, card, table, skeleton,
fallback, adapter, route and route int.

## Test repairs

None.

## Notes for review

- The 4 §9 lines from `pattern-check` are cell paddings and hide classes of the history table's
  and skeleton's rows, also in the Contributions tables (pattern 09: "stay in the table's JSX").
  Kept by that exception; the header row now has one home (F1).
- `weekStart` is not required by the adapter's shape check (read-and-drop); the api contract is
  unchanged.
- Manual 320 px / keyboard check of `tests.md` stays `not met`: for the human at acceptance (D-05-06).
- `goal-details.tsx` stays a Server Component; the card is its only client island of this story.
