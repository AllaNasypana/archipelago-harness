---
artifact_type: implementation_plan
story: US-04-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-25-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
---

# US-04-25-web — Plan

## Approach

The link of "View all in Contributions" is built by `contributionListHref` (the filter bar's own
builder) from `{ to, projectId, goalId }`, so it equals the href a filter change would push and
needs no new parser (spec R4). The Goal's Project id is already on the server in `requireGoal`;
the gate passes it as one prop to the view, which passes it to the hook, which uses it only for
`href`. The hook's reads stay `{ goalId, to }` (AC-6, D-04-26). A `null` Goal read gives
`projectId: null`, so the link drops `projectId` (AC-5, C1). Everything the list shows (narrowed
Goal options, "(archived)", Clear, refresh) is the delivered filter bar reading the URL; this
story adds tests for it, no code. No new file, class, string or dependency.

## Changes

All paths under `apps/web/src/features/contributions/`. Order: util → hook → view → gate.

| #   | File (create / modify)                                             | What and why                                                                                                                                                                                                                                                                              | AC               |
| --- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | modify `utils/goal-contributions-href.ts`                          | `goalContributionsHref(locale: Locale, goalId: string, projectId: string \| null, today: string): string` returns `contributionListHref(locale, { to: today, projectId: projectId ?? undefined, goalId })`. Imports from `./contribution-filters`. Doc comment cites D-04-04, D-04-42, C1 | AC-1, AC-5       |
| 2   | modify `hooks/use-goal-contributions.ts`                           | `useGoalContributions(goalId: string, projectId: string \| null, today: string \| null): GoalContributionsState`. `projectId` only goes to `goalContributionsHref(locale, goalId, projectId, today)`; `filters` for both reads stay `{ goalId, to }`. Update doc comment                  | AC-1, AC-5, AC-6 |
| 3   | modify `components/goal-contributions/goal-contributions-view.tsx` | new required prop `projectId: string \| null` (props type + destructure), passed to the hook as `(goalId, projectId, today)`                                                                                                                                                              | AC-1, AC-5       |
| 4   | modify `components/goal-contributions/goal-contributions-gate.tsx` | pass `projectId={goal?.project.id ?? null}` to `GoalContributionsView`; no new read                                                                                                                                                                                                       | AC-1, AC-4, AC-5 |

Tests (written by TEST_FIRST, listed in the matrix): rows marked `update` change an existing
expectation; `add` rows are new cases in an existing file. No new test file.

## Impact

- Only caller of `goalContributionsHref` is the hook; only caller of the hook is the view; only
  caller of the view is the gate (grep over `src/`). `features/goals` is untouched (D-04-29),
  `index.ts`, `server.ts`, `types.ts` unchanged.
- Existing specs that need a **changed expectation** are `update` rows in the matrix (href form,
  `(GOAL, PROJECT, TODAY)` call). Existing specs that need only **new setup** (the new `projectId`
  prop on `GoalContributionsView` renders at view spec l. 53 and l. 220; the hook `setup` call at
  hook spec l. 60) are setup-only changes, listed here and in the matrix rows of their files.
- Unchanged behavior: the section's reads and query keys (`{ goalId, to }`), list reads, filter
  schema, filter bar, BFF routes, `en`/`uk` messages.
- A `?goalId=…` URL without `projectId` still shows Project "All" (D-04-42); not touched.
- Spec F1 (non-blocking, two string positionals): kept the spec order
  `(goalId, projectId, today)`; the view spec's exact `toHaveBeenCalledExactlyOnceWith(GOAL,
PROJECT, TODAY)` catches a swap, and distinct fixture ids make the href spec catch it too.
- Spec Open point (section total key differs from the list's): accepted, no change.
- Design drift (README / mockup draw the old link): not edited by stories.

## Patterns

| §   | Topic                     | How the plan follows it (Changes #)                                                                                                                                                                                                              |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 04  | url-filters               | The link is built with `contributionListHref` (fixed key order `from, to, projectId, goalId`, empty dropped), no second `URLSearchParams` builder: #1. No derive/rewrite of the URL in the list                                                  |
| 08  | file-roles                | href is a pure util (#1), derivation in the hook (#2), render in the view (#3), server reads in the gate (#4); no type outside `types.ts`, no logic in a UI file; no import past a feature `index.ts` (all in-feature relative imports as today) |
| 10  | localization              | No new string; reuses `contributions.goalSection.viewAll` and `contributions.list.filters.projectArchived` (`en`, `uk`): none                                                                                                                    |
| 12  | tests                     | Co-located `*.spec.ts(x)`, queried by role/accessible name, real UUID fixtures; changed expectations are `update` rows; AC-3 refresh/Back rests on a stated reason                                                                               |
| —   | web-patterns / module-map | Stays in `features/contributions`; `features/contributions` already imports `@/features/goals`, the reverse never (D-04-29): #4                                                                                                                  |

Searched: `grep` for `URLSearchParams` and `/contributions?` in `src/` finds no other link
builder for the list to repeat; `contributionListHref` is the one home.

## Migration

None (no Prisma/`bff` change).

## Decisions

No new library, pattern or Next.js API. The list keeps reading the URL through the existing
`useSearchParams` (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`,
as the spec cites); the link stays the existing `GuardedLink`. Choice: reuse `contributionListHref`
over a hand-built query (one order, one empty-value rule, round-trip testable). Choice: `projectId`
as a hook argument over putting the Project id into `GoalContributionsState`, since the href is
the only consumer and `types.ts` stays unchanged. No ADR needed.

## AC → test matrix

Fixtures: real lowercase UUIDs; distinct `GOAL`, `PROJECT`, `TODAY` constants; `en` and `uk`.

| AC   | Test level | Test file                                                                                                                                                                | Cases (incl. boundaries)                                                                                                                                                                                                                                                                         |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | unit       | `update` `utils/goal-contributions-href.spec.ts`                                                                                                                         | exact href `/<locale>/contributions?to=T&projectId=P&goalId=G` for `en` and `uk` (replaces both old cases, new signature and order); round trip: parse the query (`searchParamsRecord` → `contributionFiltersSchema`) and rebuild with `contributionListHref` gives the same href; no `from` key |
| AC-1 | hook       | `update` `hooks/use-goal-contributions.spec.tsx`                                                                                                                         | `setup` gains the `projectId` argument (l. 60); populated `href` is the new form (l. 98, 136)                                                                                                                                                                                                    |
| AC-1 | component  | `update` `components/goal-contributions/goal-contributions-view.spec.tsx`                                                                                                | renders (l. 53, 220) pass `projectId`; "View all" link href is the new form; hook mock called exactly once with `(GOAL, PROJECT, TODAY)` (l. 66); pass-through hrefs at l. 25, 76, 115–120 updated                                                                                               |
| AC-1 | component  | `update` `components/goal-contributions/goal-contributions-gate.spec.tsx`                                                                                                | view mock gains `data-project-id`; Active case: `p-1` (the Goal's `project.id`)                                                                                                                                                                                                                  |
| AC-1 | hook       | `add` `hooks/use-contribution-filters.spec.tsx`                                                                                                                          | case `to=T&projectId=P1&goalId=G1`: `filters` `{ to: T, projectId: P1, goalId: G1 }`; `shown` `{ from: '', to: T }`; goal option values `['', G1, G3]` (P1's Goals only)                                                                                                                         |
| AC-2 | unit       | `add` `utils/contribution-range.spec.ts`                                                                                                                                 | `{ to, projectId, goalId }` gives `{ kind: 'upTo', to }`, equal to the result for `{ to, goalId }`                                                                                                                                                                                               |
| AC-2 | unit       | existing, unchanged: `utils/contribution-list-query.spec.ts`, `get-contribution-list-page.spec.ts`, `contribution-total-query.spec.ts`, `get-contribution-total.spec.ts` | key and request carry `projectId`, `goalId`, `to` (names per spec Tests, AC-2 row); rows = total equality is the api's AND (D-04-06), not tested in web; no new case                                                                                                                             |
| AC-3 | hook       | `add` `hooks/use-contribution-filters.spec.tsx` (same new case)                                                                                                          | `clearHref` is `/en/contributions`; a second render with the same search gives the same state. Stated reason (AGENTS.md §8.7): refresh and Back/Forward have no source but the URL; no manual check                                                                                              |
| AC-4 | hook       | `add` `hooks/use-contribution-filters.spec.tsx`                                                                                                                          | `it.each(['en','uk'])` with `projectId=P2&goalId=G2` (P2 archived): option with value P2 labelled `Old Plan (archived)` / `Old Plan (архівний)`; `filters.projectId` is P2                                                                                                                       |
| AC-4 | component  | `update` `goal-contributions-gate.spec.tsx`                                                                                                                              | archived-Project Goal: view still gets `p-1`                                                                                                                                                                                                                                                     |
| AC-5 | unit       | `update` `utils/goal-contributions-href.spec.ts`                                                                                                                         | `projectId` `null` gives `/en/contributions?to=T&goalId=G` (`to` first, no `projectId`)                                                                                                                                                                                                          |
| AC-5 | hook       | `update` `hooks/use-goal-contributions.spec.tsx`                                                                                                                         | `projectId` `null`: populated `href` is that form; link not hidden                                                                                                                                                                                                                               |
| AC-5 | component  | `update` `goal-contributions-gate.spec.tsx`                                                                                                                              | `requireGoal` returns `null`: view gets `projectId` `null` (`data-project-id` absent/`null` per the mock)                                                                                                                                                                                        |
| AC-5 | hook       | `add` `hooks/use-contribution-filters.spec.tsx`                                                                                                                          | `to=T&goalId=G1`: `filters.projectId` undefined (the bar maps it to the Select value `''`, "All")                                                                                                                                                                                                |
| AC-6 | hook       | `update` `hooks/use-goal-contributions.spec.tsx`                                                                                                                         | with a `projectId` given, the total and latest fetch URLs carry `goalId` and `to` and no `projectId`                                                                                                                                                                                             |

No manual check is planned (spec Tests); real-browser keyboard pass is US-04-26-ops.

## Checks

Baseline plus, from `apps/web`: `pnpm --filter @archipelago/web prisma:generate` first, then
`pnpm turbo run lint typecheck test --filter=@archipelago/web`, `pnpm format:check`, and
`node scripts/pattern-check.mjs --width`. Grep that no other builder of `/contributions?` links
or caller of the three changed signatures remains: `grep -rn "goalContributionsHref\|useGoalContributions(" apps/web/src`.
