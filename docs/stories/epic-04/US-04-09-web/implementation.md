---
artifact_type: implementation_report
story: US-04-09-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-10T11:14:24Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T10:46:08Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-10T11:15:00Z, from: REVIEW, comment: 'F5 (b) and F7 (b), through TEST_FIRST' }
---

# US-04-09-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/contributions/`. Plan item numbers in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/pending-filter-focus.ts` [1] | moved from Goals (`control: string`); old file deleted | AC-6a |
| `hooks/use-filter-focus.ts` [2] | focus effect of `use-goal-filters`; pill via `[aria-current]` | AC-1, AC-6a |
| `hooks/use-page-title-focus.ts` [3] | replaces `use-no-goals-yet-focus`; `useEffect` on `[href, key]` | AC-6c |
| `components/ui/clear-filters-link.tsx` [4] | replaces `GoalClearFiltersLink`, `focusControl` | AC-6a |
| Goals: `use-goal-filters.ts`, `goal-filter-bar.tsx`, `goal-list-filtered-empty.tsx`, `goal-list-empty-focus.tsx`, `types.ts` [5] | use the shared modules; `GoalFilterFocusTarget` removed | AC-6a |
| `components/ui/select.tsx` [6] | non-empty value with no option shows the placeholder, muted by the spread `data-placeholder` | AC-7c |
| `hooks/use-date-picker.ts`, `components/ui/date-picker.tsx`, `date-picker-calendar.tsx` [7] | `latest` (value after `max`) mirrors `earliest`; open on `max`; `align` prop | AC-2 |
| `features/goals/utils/require-today.ts`, `index.ts` [8] | `requireTodayWeek`; `requireToday` now reads through it | AC-2 |
| `F/schemas/contribution-filters-schema.ts` [9] | one Zod schema, `.optional().catch(undefined)`, lower-cased UUIDs | AC-5, AC-7e |
| `F/types.ts` [10] | `ContributionFilters = z.infer<…>`; `ContributionDateDraft`; `FilterProject` re-exports `ProjectFilterOption` | AC-3, AC-5 |
| `types/project.ts`, `goals/types.ts` | `ProjectFilterOption` gets one home in `src/types` (used by goals and contributions, §8); goals re-exports it | AC-1 |
| `goals/utils/require-today.ts`, `F/` hook, bar, `contribution-filters.ts` | the week type is the adapter's `Today` (`lib/api/get-today.ts`), no copy | AC-2 |
| `F/utils/is-date-range-ordered.ts`, `contribution-filters.ts`, `to-filter-options.ts` [11-13] | pure helpers (`isKnownOption` deleted, F7); `contributionFilterParams(filters)` is the one filter → query loop (href and request) | AC-1-4, AC-5, AC-7b-d |
| `F/utils/contribution-list-query.ts`, `F/requests/get-contribution-list-page.ts` [14, 15] | key holds parsed filters; `enabled` only for an ordered range; filters in the request | AC-3, AC-5 |
| `F/hooks/use-contribution-filters.ts` [16] | control `ids`, URL state, draft reset in render, one `router.push` in `useTransition` | AC-1-4, AC-7d |
| `F/hooks/use-contribution-clear-focus.ts` | `useContributionClearFocus(locale)`: search read + `usePageTitleFocus` | AC-6c |
| `F/hooks/use-contribution-list.ts` [17] | parses the URL; `filters`, `hasFilters`, `isRangeInvalid` | AC-3-6 |
| `F/components/contribution-filter-{grid,bar,fallback,gate}.tsx`, `contribution-clear-focus.tsx` [18-22] | bar, its one layout home, fallback, server gate, no-bar focus carrier | AC-1-4, AC-6a, AC-6c, AC-7g |
| `F/components/contribution-list-filtered-empty.tsx`, `contribution-list.tsx`, `contribution-table.tsx` [23-25] | one block with `kind` `filtered` / `invalidRange` (F5); invalid range before `view`; `isDimmed` → table `busy` (new optional prop) | AC-4, AC-6b |
| `F/components/contribution-list-invalid-range.tsx` | deleted, folded into the block above (F5) | AC-4 |
| `F/index.ts`, `F/server.ts` [26] | exports from TEST_FIRST kept | AC-7f |
| `app/[locale]/(protected)/contributions/(list)/page.tsx` [27] | `<Suspense>` + gate, no `searchParams` | AC-1 |
| `lib/api/list-contributions.ts` [28] | `listContributionPage(query)`, present keys only; `fields` = the five keys | AC-7f |
| `app/api/contributions/route.ts` [29] | one `searchParamsRecord` → cursor + schema; reversed pair → `400` `date_range_order`, no NestJS call | AC-7e, AC-7f |
| `features/i18n/messages/en.json`, `uk.json` [30] | spec → Strings, both locales | BR-032 |

Next.js docs followed (plan Decisions): `use-router.md` (`scroll: false`), `use-search-params.md`, `link.md`, `layout.md` → Query params.

## Deviations from the plan

- `useContributionFilters` takes `{ week, projects, goals }` and builds the options itself (TEST_FIRST contract choice, tests.md), not `options`.
- `ContributionTable` gained an optional `busy` prop to carry `isDimmed` (plan #25 "verify it is passed": it was not).
- `requireToday` now delegates to `requireTodayWeek` (one cached read, same behavior).
- `Select` also sets `data-placeholder` for the unknown value, as the spec in `select.spec` expects.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0, 476 files, 8386 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors; 3 warnings, none in files of this story (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `node scripts/pattern-check.mjs a2e100d` | nothing found (40 files) |
| `prettier --check` on changed web files | clean |

Not run this round: `build`, `test:int` (round 2: both exit 0; this round touches only a block component, an unused helper and the typecheck-visible specs) and a browser pass.
Test file SHA-256 hashes of tests.md checked after the work: 35/35 unchanged.

## Test repairs

None.

## Stubs removed

All TEST_FIRST stubs listed in tests.md are replaced (`lib/utils/pending-filter-focus.ts` no longer delegates; the old Goals files are deleted).

## Notes for review

- Manual checks M1 (320 px, every state, `/en` and `/uk`) and M2 (keyboard pass in Chrome, Safari, Firefox) are not made: no real browser here. They stay `not met` for `HUMAN_ACCEPTANCE`.
- `usePageTitleFocus` uses `useEffect` with deps, not `useMountEffect`, as plan Decisions says (the no-bar component stays mounted across pushes).
- The draft reset is a render-time `setDraft(null)`, no effect (§01).
- Side effect named in the spec: Goal and Contribution forms show their placeholder if a value ever leaves the options; their specs pass.
- `FilterProject` stays as a re-export alias in `F/types.ts` because the hashed specs import it from `../types`; it is not a second definition.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F5 (b) | `ContributionListFilteredEmpty({ locale, kind })` renders both blocks; `contribution-list-invalid-range.tsx` deleted; `contribution-list.tsx` passes `kind` |
| F7 (b) | `isKnownOption` deleted from `to-filter-options.ts` (no caller; its spec block was already removed) |
| F6 | non-blocking, unchanged (manual checks M1, M2) |
