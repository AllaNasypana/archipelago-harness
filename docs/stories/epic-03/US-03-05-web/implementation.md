---
artifact_type: implementation_report
story: US-03-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T18:02:16Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T18:01:06Z, from: REVIEW, key: implementation_issues }
---

Paths under `apps/web/src/`; `G` = `features/goals`.

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 (§9) | New `components/ui/pill-link-skeleton-row.tsx` (`PillLinkSkeletonRow`: the three `skeleton h-8 … rounded-full` spans, `aria-hidden`), with its spec; `G/components/goal-filter-fallback.tsx` and `projects/components/project-status-filter-fallback.tsx` render it instead of their copies. Separate file, not inside `pill-link.tsx`, because that file is `'use client'` and the fallbacks are server-safe |
| F2 (§8) | `PendingFocus` moved to `G/types.ts` as `GoalFilterFocusTarget`; `G/utils/pending-goal-filter-focus.ts` imports it |
| F3–F6 | Non-blocking; left as they are (F3 is a test expectation, not repairable here) |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `G/constants.ts`, `G/types.ts`, `G/index.ts` | `GOAL_VIEWS`, `GOAL_STATUS_FILTERS`, `GOAL_PRIORITY_FILTERS`; types and exports (types, index came from TEST_FIRST) | 2-4 |
| `G/schemas/goal-list-filter-schema.ts` | Real Zod schema, every field `.catch`, `projectId` `z.uuid()` lower-cased | 3,4 |
| `G/utils/{normalize-goal-filters,goal-list-href,goal-list-empty-kind,pending-goal-filter-focus}.ts` | stubs replaced by pure helpers and the focus mark | 1,2,4,5 |
| `G/utils/{require-all-projects,require-has-any-goal,require-goal-list-filters,require-no-goals-yet}.ts` | stubs replaced; `cache` reads, redirect on `session_*` | 1,4,5 |
| `G/utils/require-goals.ts` | `requireGoals(locale, filters)`; `cache` on primitives `(view,status,projectId,priority)` | 2,5 |
| `lib/api/list-goals.ts` | `listGoals(query)` builds params from known keys, `P1-P3` mapping, cursor kept; new `hasAnyGoal()` (`view=all&limit=1`) | 2,5 |
| `components/ui/pill-link.tsx`; `projects/components/project-status-filter.tsx` | `PillLink` (pill classes moved); Projects pills use it | 1 |
| `components/ui/pill-link-skeleton-row.tsx` (+ spec); `projects/components/project-status-filter-fallback.tsx` | `PillLinkSkeletonRow`, shared by both filter fallbacks (F1) | 5 |
| `components/ui/select.tsx` | `plainEmpty` prop: the `has-[option[value=""]:checked]` mute applies only without it | 1 |
| `G/hooks/use-goal-filters.ts` | URL filters, pills, ids (`useId`), `rootRef`, `clearHref`, `handleSelect` (mark, then `startTransition(router.push(href, { scroll: false }))`), `handlePillNavigate`, focus effect keyed on href | 1-4 |
| `G/components/goal-filter-bar.tsx` | nav of pills, three labelled `plainEmpty` selects, Clear ghost link with `X` | 1,4 |
| `G/components/{goal-filter-fallback,goal-filter-gate,goal-list-filtered-empty}.tsx` | stubs replaced | 5 |
| `G/components/goal-list-gate.tsx`, `goal-list-create-action.tsx` | `{ locale, searchParams }`; state table of spec; Create hidden only on "No goals yet" | 2,4,5 |
| `G/components/goal-table.tsx` | `showArchivedBadge`: badge in `.data-table-tags` | 5 |
| `features/i18n/messages/{en,uk}.json` | `goals.list` filter, view, empty keys | 1,5 |
| `app/[locale]/(protected)/goals/page.tsx` | `searchParams` unawaited to three Suspense parts | 2,3 |

## Deviations from the plan

- **PillLink `onNavigate`** is wired to `onClick` guarded by `isModifiedClick` (as `GuardedLink`), not to `Link`'s `onNavigate`: Next's `Link` returns before `onNavigate` when there is no App Router context (`next/dist/client/app-dir/link.js`, `if (!router) return`), so the test "calls onNavigate when the link is followed" could not pass. Prop name kept.
- **`GoalTable` `showArchivedBadge`** is optional (default `false`) so existing `GoalTable` renders in `goal-table.spec.tsx` typecheck unchanged.
- Priority `1`-`3` → `P1`-`P3` mapping is in `listGoals` (tests.md "Plan-vs-spec choice"); `requireGoals` passes the URL values.
- No `useCallback`/`useMemo` (pattern 01).

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0, 346 files, 5477 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 2 warnings in files this story does not touch (`priority-field.tsx`, `edit-project.spec.tsx`) |
| `pnpm format:check` | exit 0 |
| `pnpm --filter @archipelago/web build` | not rerun this round (round 1: exit 0); REVIEW runs it |

Manual checks M1 (keyboard focus in Chrome, Safari, Firefox; Back/Forward) and M2 (320 px screenshots) are **not met**: no browser in this environment. REVIEW lists them under "Before accepting".

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `G/utils/require-goals.spec.ts` | "shares one adapter call" now calls `requireGoals('en', DEFAULT)` twice instead of `requireGoals('en')` | the call had no `filters` argument: type error and a destructuring crash; the expectation (one read) is unchanged |
| `G/components/goal-list-gate.spec.tsx` | `beforeEach` adds `filtersRead.mockReset()`; `element.props` cast to `{ showArchivedBadge: boolean }` | the `uk` case counted calls of earlier tests (mock teardown); `ReactElement.props` is `unknown` (typecheck) |
| `ui/select.spec.tsx`, `G/components/goal-filter-bar.spec.tsx` | "not muted" asserts the `has-[option[value=""]:checked]:text-muted-foreground` variant instead of the substring `text-muted-foreground` | `fieldSurface` always has `placeholder:text-muted-foreground`, so the substring never goes away; same intent, a selector that the spec does not fix |

## Notes for review

- Filter row Suspense (F7): `GoalFilterGate` reads Projects and, with no filters, the default Goals read, both shared with the list gate through `cache`. Whether its fallback flashes on every change is only visible in a browser; check it with M1.
- A modified click on a pill sets no mark (`isModifiedClick`); a plain click on the current pill sets none either.
- Unused dependency check: no new package, no api, BFF or `docs/` change.
