---
artifact_type: implementation_report
story: US-08-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T08:08:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T08:05:03Z, from: REVIEW, key: implementation_issues }
---

# US-08-01-web — Implementation

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 | `R/types.ts`: `UsePastWeeks` is `Pick<PagedList<PastWeek>, 'view' \| 'loadMore' \| 'retry' \| 'rootRef'>` with `weeks` and `firstWeekEnd`; the two unused imports are gone |
| F2 | `src/lib/api/list-past-weeks.ts` imports `isRecord` from `./get-weekly-plan`; its own copy is deleted |
| F3 | `e2e/reflection-overview.browser-spec.ts`: the URL is compared in a `toHaveURL` predicate (Test repairs) |

## Changes

Paths are under `apps/web/`; `R/` = `src/features/reflections/`.

| File | Change | AC |
| --- | --- | --- |
| src/lib/api/list-past-weeks.ts | adapter: `limit=25`, optional cursor, shape check | 1–3, 6 |
| src/app/api/reflections/weeks/route.ts | BFF `GET`, cursor only, `no-store` | 2, 6 |
| R/types.ts, R/constants.ts | row, page, outcome and hook types; query key | 1–3 |
| R/requests/get-past-weeks-page.ts | one BFF read, failure as a value | 2, 5, 6 |
| R/utils/past-weeks-query.ts, reflection-week-href.ts | query options and read error; week href | 2, 4, 6 |
| R/hooks/use-past-weeks.ts | `usePagedList`; `firstWeekEnd` from a non-fetching observer | 1–3, 6 |
| R/components/week-table-frame, week-table-fallback | shared frame; four skeleton rows and status | 5 |
| R/components/reflection-overview/ | overview, table, status badge, empty, load error | 1–5, 7 |
| R/index.ts; R/.gitkeep (deleted) | public API | — |
| src/app/[locale]/(protected)/reflection/page.tsx | header, `Suspense`, metadata | 1, 5 |
| src/types/paged-list.ts, src/hooks/use-paged-list.ts | types only: `TExtra` (plan Decisions 1) | 3 |
| src/hooks/use-retry-button.ts; src/features/analytics/hooks/use-dashboard-retry.ts | focus and pending guard of Try again moved to a shared hook; same return shape | 5, 7 |
| src/features/i18n/messages/en.json, uk.json | `reflections.overview` (written at TEST_FIRST, unchanged) | 1–5 |

All stubs of `tests.md` are replaced.

## Deviations from the plan

- Change 9: `WeekTableFrame` has no `columns` prop; it reads the column names with `useI18n()`,
  because both callers would pass the same object.

## Green run

From the repository root, after the last edit of this round unless a row says otherwise.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0: 778 files, 14377 tests passed; lint 0 errors, 3 warnings, none on a line of this story |
| `pnpm --filter @archipelago/web test:int` | exit 0: 23 files, 383 passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `caffeinate -d -u pnpm exec playwright test reflection-overview no-horizontal-scroll` (in `apps/web`, three browsers, against the running `pnpm dev`) | exit 0: 159 passed |
| the whole browser suite | not run again this round; 294 passed in REVIEW, before these three edits |
| `node scripts/pattern-check.mjs`, and `--gate` | nothing found |
| `pnpm format:check` | passed |

## Test repairs

| File | What changed | Why it is technical |
| --- | --- | --- |
| `apps/web/e2e/reflection-overview.browser-spec.ts:59` | `toHaveURL(new RegExp(…href!…))` → `toHaveURL((url) => url.pathname + url.search === href)` | asked by F3: removes a non-null assertion and hand escaping. The expected value is the same `href`, now compared for the whole path and query |

New SHA-256 of that file: `da248a5b2d04d497eb93062d579529475bb846e0b6bd2bc457680fc4c646a2a5`. The other
11 test files of `tests.md` were not edited.

## Notes for review

- `useRetryButton` changes the delivered Dashboard Try again only in where the code lives;
  `dashboard-load-error.spec.tsx` is unchanged and passes.
- The adapter and the browser request each check the body shape, as the Progress History does.
- No deferred manual check (`tests.md`); no §8 or §9 exception.
- For acceptance: the `reflections` row of module map → Web features (spec.md → Open points).
