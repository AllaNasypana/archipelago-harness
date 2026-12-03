---
artifact_type: test_report
story: US-03-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T18:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
---

Paths are under `apps/web/src/`; `G` = `features/goals`. Specs sit beside their file.

## Tests

| AC | Test file | Test name (group) | Level |
| --- | --- | --- | --- |
| 3,4 | `G/schemas/goal-list-filter-schema.spec.ts` (new) | defaults, valid combo, invalid view/status/priority/projectId, UUID case, repeated key, unknown keys, never throws | unit |
| 4 | `G/utils/normalize-goal-filters.spec.ts` (new) | match, upper-case match returns option id, no match drops only projectId, `null` projects | unit |
| 2,4 | `G/utils/goal-list-href.spec.ts` (new) | default path, each key, view omitted for active, key order, `hasGoalFilters` branches | unit |
| 5 | `G/utils/goal-list-empty-kind.spec.ts` (new) | archived alone / filtered / default table | unit |
| 1 | `G/utils/pending-goal-filter-focus.spec.ts` (new) | mark/take, other href clears, overwrite | unit |
| 2,5 | `lib/api/list-goals.spec.ts` (changed) | `listGoals filters` (view, status, projectId, priority 1-3 to P1-P3, all four, unknown key, cursor kept); `hasAnyGoal` (`view=all&limit=1`, true/false, token failure, 401, 500/400/malformed, never throws/logs); old cases now call `listGoals({ view: 'active' })` and expect `?view=active` | unit (node) |
| 2,5 | `G/utils/require-goals.spec.ts` (changed) | filters reach `listGoals`; one read for equal filters; separate reads per differing view/status/priority/projectId; old cases kept | unit (node) |
| 1,4 | `G/utils/require-all-projects.spec.ts` (new) | `'all'` requested, API order with `archived`, `null` on failure, one read, redirect | unit (node) |
| 5 | `G/utils/require-has-any-goal.spec.ts` (new) | true/false/`null`, redirect, one read | unit (node) |
| 2-4 | `G/utils/require-goal-list-filters.spec.ts` (new) | parse+normalize, failed Projects drops projectId, invalid values, redirect | unit (node) |
| 5 | `G/utils/require-no-goals-yet.spec.ts` (new) | filtered: no read; rows: no `hasAnyGoal`; empty+none true; empty+some false; failures `null`; redirect | unit (node) |
| 1-4 | `G/hooks/use-goal-filters.spec.tsx` (new) | pills from URL, hrefs keep filters, `push(href, { scroll: false })` once, `""` removes, invalid ignored with no push, `clearHref` table, mark rules, ids per instance | hook |
| 1,3,4 | `G/components/goal-filter-bar.spec.tsx` (new) | nav name, `aria-current`, labelled selects (en/uk), options incl. "(archived)", "All ..." not muted, push on change, Clear href; **two-instance** `<Activity mode="hidden">` block: names within B, mark focuses B's select / pill, other href or no mark focuses nothing | component |
| 5 | `G/components/goal-filter-gate.spec.tsx` (new) | bar with options; `null` only on `true`; failed Projects gives `[]`; redirect | component |
| 5 | `G/components/goal-filter-fallback.spec.tsx` (new)| `aria-hidden` skeletons, no link/button/select/text | component |
| 5 | `G/components/goal-list-filtered-empty.spec.tsx` (new) | archived/filtered copy en+uk, Clear only with `clearHref` | component |
| 2,4,5 | `G/components/goal-list-gate.spec.tsx` (rewritten)| reads, badge flag only `view=all`, Goals/Projects failure, archived alone, every filtered kind, default empty none/some/second-read failure, no second read with rows, redirects | component |
| 5 | `G/components/goal-list-create-action.spec.tsx` (rewritten) | hidden only on `true`; shown for false/null/filtered; redirect | component |
| 5 | `G/components/goal-table.spec.tsx` (added block) | badge with flag + archived (en/uk), Status/Progress/Project mark kept, none without flag or on Active | component |
| 1 | `ui/pill-link.spec.tsx` (new) | link, `aria-current` only if selected, fill+weight, data attrs, `onNavigate` | component |
| 1 | `ui/select.spec.tsx` (added) | default mutes on `""`; `plainEmpty` does not | component |
| 1 | `P/components/project-status-filter.spec.tsx` | regression, unchanged: existing spec already asserts pills, `aria-current`, hrefs, labels | component |
| 2,3,5 | `app/[locale]/(protected)/goals/page.spec.tsx` (changed) | `searchParams` passed unawaited to the three parts, filter gate in its own Suspense with `GoalFilterFallback` between header and list; goals.list key parity incl. new keys | component |
| 1,5 | `features/i18n/utils/messages.spec.ts` | existing parity check; new keys required via the page spec list | unit |
| 1 (M1) | manual | **M1** not met. Chrome, Safari, Firefox: Tab to each select, change it with the keyboard, focus stays on it; same for a pill (Enter); Back / Forward steps through filters. Evidence: one note per browser (O-1) | manual |
| 5 (M2) | manual | **M2** not met. `/goals` at 320 px in Filtered, All, Archived-empty, filtered-empty: no horizontal scroll (NFR-006). Evidence: one screenshot per state | manual |

Plan-vs-spec choice: spec says `requireGoals` maps priority `1`-`3` to `P1`-`P3`, plan row 7 puts the mapping in `listGoals`. The tests map in `listGoals` (api wire) and only check in `requireGoals` that `view`, `status`, `projectId` arrive and that priorities form separate reads, so either owner passes the `requireGoals` spec.

## Stubs

Created only so tests compile; IMPLEMENTATION fills them (each throws `not implemented`):

- `G/schemas/goal-list-filter-schema.ts` (object with `parse`; real one is the Zod schema)
- `G/utils/{normalize-goal-filters,goal-list-href,goal-list-empty-kind,pending-goal-filter-focus,require-all-projects,require-has-any-goal,require-goal-list-filters,require-no-goals-yet}.ts`
- `G/hooks/use-goal-filters.ts`
- `G/components/{goal-filter-bar,goal-filter-fallback,goal-filter-gate,goal-list-filtered-empty}.tsx`
- `ui/pill-link.tsx`
- `G/types.ts`: added `GoalView`, `GoalListFilters`, `ViewPill`, `ProjectFilterOption`, `GoalFilterControl` (final per plan row 2)
- `G/index.ts`: exports `GoalFilterGate`, `GoalFilterFallback` (final per plan row 25)

Not stubbed (tests fail on missing behavior): `listGoals` query / `hasAnyGoal` (`lib/api/list-goals.ts`), `requireGoals`, `GoalListGate`, `GoalListCreateAction`, `GoalTable`, `Select` `plainEmpty`, goals page, `en`/`uk` keys, `constants.ts`. Type errors on these (`plainEmpty`, new props, `listGoals(query)`) are expected until IMPLEMENTATION; vitest does not typecheck.

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole web unit suite), exit 1: 252 failed, 5224 passed (22 files failed; all 22 are story files). Every failure is behavior missing, none is an import or setup error.

- 15 new or rewritten files: stub `not implemented` for every test of schema (40), normalize (7), href (17), empty-kind (9), pending focus (4), require-all-projects (9), require-has-any-goal (7), require-goal-list-filters (11), require-no-goals-yet (11), use-goal-filters (31), goal-filter-bar (34), goal-filter-fallback (2), goal-filter-gate (5), goal-list-filtered-empty (7), pill-link (5).
- `list-goals.spec.ts` (20): `?view=...` / filter params not sent (`expected '' to be '?view=active'`); `hasAnyGoal is not a function` (8).
- `require-goals.spec.ts` (5): filters not passed to `listGoals`; differing filters not separate reads.
- `goal-list-gate.spec.tsx` (17): `requireGoalListFilters` not called, no `showArchivedBadge`, no `GoalListFilteredEmpty`, no second read, Projects failure not an Error block.
- `goal-list-create-action.spec.tsx` (4): `requireNoGoalsYet` not used (empty read hides Create; filters not read).
- `goal-table.spec.tsx` (2): archived badge text not found (en, uk).
- `select.spec.tsx` (1): `plainEmpty` still has `text-muted-foreground`.
- `page.spec.tsx` (4): `searchParams` not passed (undefined), no `GoalFilterGate` boundary, new `goals.list` keys missing.

## Green on entry

Existing behavior these tests also pin; they must stay green:

- `require-goals.spec.ts`: ok/empty/redirect/null cases and "shares one read for equal filters" (cache on arguments already holds).
- `goal-list-gate.spec.tsx`: Goals read failed → Error, no second read when rows or failure, redirect.
- `goal-list-create-action.spec.tsx`: Create shown for filtered, failed check, width classes.
- `select.spec.tsx`: default mutes on `""` (guards the default of `plainEmpty`).
- `page.spec.tsx`: header, tab title, list Suspense, `notFound`, no inline h1.
- `list-goals.spec.ts`: existing page, error and logging cases (now called with `{ view: 'active' }`).

Risks for IMPLEMENTATION: `pill-link.spec` "calls onNavigate" and the `Activity` focus specs have not run green, so jsdom behavior of `Link` without an app router (click) and of effects in a hidden `Activity` is unproven; a technical fix to those tests must be recorded.

## Test file hashes

| Test file (`G` = `features/goals`, `ui` = `components/ui`) | SHA-256 |
| --- | --- |
| `app/[locale]/(protected)/goals/page.spec.tsx` | `65a5eaf4026d9442a301c5c2158a17b60c03f6afa9222c38c2c98a9618e8d72c` |
| `ui/select.spec.tsx` | `ba424a9085c049ba981826bc6c4b4626c5b6082080ee1e9ec75b41789a1ed286` |
| `G/components/goal-list-create-action.spec.tsx` | `b4836cec2c04e2a7343b05c30e500a8a37f0967e2d993b6adb055831308fd89c` |
| `G/components/goal-list-gate.spec.tsx` | `7778cc4e8a643064761f3e00e956e68007cf94bfeb8b9cf33da2e0e9eb18bf00` |
| `G/components/goal-table.spec.tsx` | `e945cf14cec5c1e8008a4fb145a7c403889b2c96615b3139da91062538405abb` |
| `G/utils/require-goals.spec.ts` | `8d595c7d237938c7cccc6972c352131e7c459192095baf1e145c6d6ab733fefe` |
| `lib/api/list-goals.spec.ts` | `d280e0f390d44a60f1c12b682e4d5f3ef6aa4975ac12be0e8fe682d09534006d` |
| `ui/pill-link.spec.tsx` | `1e5bf2ee9f4d5cde81fbaa009a79bcb02602c1c8ca4a1fcdd1fb02dae536049b` |
| `G/components/goal-filter-bar.spec.tsx` | `4a0890fd514be198cb355cda26988774a7f258aad16f0cd0c03bddaf400f5ed1` |
| `G/components/goal-filter-fallback.spec.tsx` | `23972b09bce1d413916da43cbaa4be37e6a186f45f942c01d5682eb4e4d274df` |
| `G/components/goal-filter-gate.spec.tsx` | `ffbd5ca78cec314c8f379bc77fa5e3d3d3411986ef7597d98551c28d6373fc7a` |
| `G/components/goal-list-filtered-empty.spec.tsx` | `f85bb81e899f7887f7625aeafc7032eb80afc50c755b1d4715788d88e821bd95` |
| `G/hooks/use-goal-filters.spec.tsx` | `fa621b08daf8e85bc95dacbb75e0dc65ff4a225f72ca1e2192f91163066700ab` |
| `G/schemas/goal-list-filter-schema.spec.ts` | `c636681164fa43698e49f287a386ca4428f0ec9e9136333f8a707b9237cbdd47` |
| `G/utils/goal-list-empty-kind.spec.ts` | `8648cb2c5b2fabe316c412925add9e50b7f75bed99bf92a566289145e67f36fa` |
| `G/utils/goal-list-href.spec.ts` | `26d7316a01111b1d96dc74155ca99ebfc41f323a0ba060b2d29c1ef8e6262f8e` |
| `G/utils/normalize-goal-filters.spec.ts` | `685e47a515c95069bc17f5b5204c0d124557c4ad59ee27be935498d7d776b03b` |
| `G/utils/pending-goal-filter-focus.spec.ts` | `25f1a98792022c269cc040ef023f976c4c324a53441968617ca8e4c94979a001` |
| `G/utils/require-all-projects.spec.ts` | `8e2caefffdf3885352e14dde9916f5e0b7e0de0a5382313409ec4bfe96a829c9` |
| `G/utils/require-goal-list-filters.spec.ts` | `25953250d469ac59ab050c671d7c8f87e790c23fec053ca9953fa118f01f031e` |
| `G/utils/require-has-any-goal.spec.ts` | `fd09b6258f662af8e8d84bbda5236f679b68f2efffa8dcad19c63ec85dc99540` |
| `G/utils/require-no-goals-yet.spec.ts` | `96d0c7f0164f02358a74430e3a0848389d10193832af4c5820982f27c04f93ab` |
