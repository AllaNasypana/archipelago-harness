---
artifact_type: test_report
story: US-00-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T09:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/plan.md, version: 1 }
---

# US-00-24-web — Tests

Paths are under `apps/web/src/features/goals/`. `next/link` is mocked to a plain anchor (records `scroll`, prevents the jsdom navigation) in the link, bar and filtered-empty specs.

## Tests

| AC         | Test file                                    | Test name                                                                                                                                | Level             |
| ---------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| AC-1       | components/goal-clear-filters-link.spec.tsx  | link with href; `scroll={false}` reaches Link; pointer click and Enter mark `status` once; Meta/Ctrl/Shift/Alt/middle click mark nothing | component (new)   |
| AC-1       | components/goal-filter-bar.spec.tsx          | Clear marks `status` for `/en/goals` and `/uk/goals`; modified click marks nothing                                                       | component, update |
| AC-1, 2    | components/goal-filter-bar.spec.tsx          | after the clear: Status focused, Tab to Project then Priority, no Clear link, no `status`/`alert` role                                   | component, update |
| AC-1       | components/goal-list-filtered-empty.spec.tsx | archived and filtered blocks: plain click marks `status` for `clearHref`; Ctrl click marks nothing                                       | component, update |
| AC-1, 3    | hooks/use-goal-filters.spec.tsx              | marked href renders: Status trigger focused, mark taken; other href (Back): nothing focused, mark gone                                   | hook, update      |
| AC-4, 3    | hooks/use-no-goals-yet-focus.spec.tsx        | mark for `clearHref` focuses `PAGE_TITLE_ID`; no mark, other-href mark (dropped), second mount: nothing                                  | hook (new)        |
| AC-4       | components/goal-list-empty-focus.spec.tsx    | renders nothing; calls the hook with `clearHref`                                                                                         | component (new)   |
| AC-4       | components/goal-list-empty.spec.tsx          | en/uk: a mark for `/<locale>/goals` moves focus to the title; no mark moves nothing                                                      | component, update |
| AC-4       | components/goal-clear-no-goals-yet.spec.tsx  | bar mounted with a filter and a mark, then bar gone + `GoalListEmptyFocus` and clean URL: title focused (F5)                             | component (new)   |
| AC-1, 2, 4 | keyboard pass (US-04-15-ops)                 | real-browser landing and Tab into the list; not a row here, per plan                                                                     | manual, elsewhere |

## Stubs

- `components/goal-clear-filters-link.tsx`: exported `GoalClearFiltersLink`, throws `not implemented`.
- `components/goal-list-empty-focus.tsx`: exported `GoalListEmptyFocus`, throws `not implemented`.
- `hooks/use-no-goals-yet-focus.ts`: exported `useNoGoalsYetFocus`, does nothing.

`goal-list-empty.tsx` (adds `GoalListEmptyFocus`) and the bar and filtered-empty components are not touched.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/goals`: exit 1, 20 failed, 1845 passed (82 files, 7 failed).

- goal-clear-filters-link.spec (9): stub throws `not implemented` (no link yet).
- goal-list-empty-focus.spec (2): stub throws `not implemented`.
- goal-filter-bar.spec (2): plain click marks nothing (`expected null to be 'status'`).
- goal-list-filtered-empty.spec (2): plain click marks nothing.
- use-no-goals-yet-focus.spec (2): title not focused on a mark; a mark for another href is not taken.
- goal-list-empty.spec (2): title not focused (no focus part rendered).
- goal-clear-no-goals-yet.spec (1): title not focused (the hook does not take the mark).

`typecheck` passes; eslint has no new warning.

## Green on entry

The existing mechanism already does these; they pin it for AC-1, 2, 3 and guard the new code:

- `use-goal-filters.spec`, both cases: the `[href]` effect already focuses `[data-filter="status"]` and takes the mark once.
- `goal-filter-bar.spec`, after-the-clear case: the mark and the effect already land on Status; Tab order and the absent live regions hold today.
- Modified-click cases in bar and filtered-empty specs, `use-no-goals-yet-focus` "no mark" and "second mount", `goal-list-empty` "no mark": negative cases that hold while nothing marks or takes.

## Test file hashes

| Test file                                    | SHA-256                                                          |
| -------------------------------------------- | ---------------------------------------------------------------- |
| components/goal-clear-filters-link.spec.tsx  | c498716246b3532507de6be692847897aa323598e4db341aa12dec39ff53f7f4 |
| components/goal-filter-bar.spec.tsx          | 33605ac417b88da79a32c14fe4fd8f9de1ebc9c07eb74d6750449c0ad38aa49c |
| components/goal-list-filtered-empty.spec.tsx | fe524a644c37fbc1e155a3435548b662a83badb14e9f9facb8efe5fc7b08af6d |
| components/goal-list-empty-focus.spec.tsx    | a45b9ee0f9a8a1d377ac95c6d5071ac31f8245a22c9de151833d77459565d343 |
| components/goal-list-empty.spec.tsx          | 35179d2ddf0037cf5c31070173bb4c831145b26f79da400feac1f1d9d1f00201 |
| components/goal-clear-no-goals-yet.spec.tsx  | d0e3f9a5a197f71705679a95457b8023bef3da42c66bedf56f794f80a64f449b |
| hooks/use-goal-filters.spec.tsx              | 644f8f350451e461606c867db4f4de3997144b58b78778bdcd50dba140a42835 |
| hooks/use-no-goals-yet-focus.spec.tsx        | a88e63e30279e196347a86e7428e764690ebe3b2f213ca0b7df4b64f945c4f2a |
