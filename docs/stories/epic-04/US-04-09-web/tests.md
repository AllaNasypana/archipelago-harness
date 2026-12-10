---
artifact_type: test_report
story: US-04-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T11:14:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T11:09:38Z, from: HUMAN_ACCEPTANCE, comment: 'F5 (b), F7 (b)' }
---

# US-04-09-web — Tests

Paths under `apps/web/src/`; `F/` = `features/contributions/`.
Shared vectors are imported (dist is current).

## Tests

| AC | Test file | Covers | Level |
| --- | --- | --- | --- |
| AC-3/4 | `F/utils/is-date-range-ordered.spec.ts` | `dateRangeVectors`, absent side, equal days | unit |
| AC-5/7e | `F/schemas/contribution-filters-schema.spec.ts` | `deadlineVectors`, UUIDs, repeated, reversed | unit |
| AC-1/2/3/7d | `F/utils/contribution-filters.spec.ts` | href, shown dates, C1, lone date, rejects, Project choice | unit |
| AC-1/7b | `F/utils/to-filter-options.spec.ts` | All first, suffix, narrowing, foreign Goal (no `isKnownOption`, F7) | unit |
| AC-5 | `F/utils/contribution-list-query.spec.ts` (update) | key, prefix, `enabled`, filters to request | unit |
| AC-1/5 | `F/requests/get-contribution-list-page.spec.ts` (update) | new signature, present keys + cursor | unit |
| AC-1/3–7 | `F/hooks/use-contribution-list.spec.tsx` (update) | URL → request/key, dimmed, Back/Forward, reversed | hook |
| AC-1–3/7b–d | `F/hooks/use-contribution-filters.spec.tsx` | one push, `isPending`, draft (C2), options, Select marks | hook |
| AC-1–4/6a/7a–c | `F/components/contribution-filter-bar.spec.tsx` | labels, tab order, C4, busy, options, Unknown, range error, Clear | component |
| AC-7g | `F/components/contribution-filter-{grid,fallback}.spec.tsx` | class contract, slot order, skeletons | component |
| AC-1/2/6c | `F/components/contribution-{filter-gate,clear-focus}.spec.tsx` | reads, today null, redirects, title focus per search | component |
| AC-4/6a/6b | `F/components/contribution-list.spec.tsx` | blocks en/uk, Clear marks `from`, dimmed | component |
| AC-4/6a/6b | `F/components/contribution-list-filtered-empty.spec.tsx` (update, F5) | one block, `kind` `filtered` / `invalidRange`: en/uk copy, Clear href + `scroll={false}`, marks `from`, no Add | component |
| AC-1 | `app/[locale]/(protected)/contributions/(list)/page.spec.tsx` (update) | Suspense, fallback, gate | route |
| AC-7e/f | `app/api/contributions/route.spec.ts`, `route.int-spec.ts` (update) | forwarded, malformed dropped, reversed → 400 | route / int |
| AC-7f | `lib/api/list-contributions.spec.ts` (update) | object arg, present keys, 400 fields | unit |
| AC-2 | `hooks/use-date-picker.spec.tsx`, `components/ui/date-picker.spec.tsx` (update) | C4 mirrors `min`; `align` | unit / component |
| AC-7c | `components/ui/select.spec.tsx` (update) | unknown value shows muted placeholder | component |
| AC-2/6c | `features/goals/utils/require-today.spec.ts` (update) | `requireTodayWeek` | unit |
| AC-6a/6c | `lib/utils/pending-filter-focus.spec.ts`, `hooks/use-{filter-focus,page-title-focus}.spec.tsx`, `components/ui/clear-filters-link.spec.tsx` | moved Goals cases; `[aria-current]`; key retake; `focusControl` | unit / hook / component |
| BR-032 | `features/i18n/messages/contribution-filter-strings.spec.ts` | new en/uk strings, key parity | unit |
| Goals | six Goals specs importing the moved modules (update) | rename only | component / hook |
| AC-7g, AC-1–4 | manual | M1, M2 below | manual |

Moved (old specs removed): `goals/…/pending-goal-filter-focus`, `use-no-goals-yet-focus`, `goal-clear-filters-link` specs. Deleted (F5, folded): `F/components/contribution-list-invalid-range.spec.tsx`.

## Contract choices (plan left open)

- `useContributionFilters({ week, projects, goals })` → `filters, shown, rangeError, isPending, rootRef, clearHref, projectOptions, goalOptions, handleDatePick, handleSelect`. Bar props `{ week, projects, goals }`. Option text `{ all, archived }`. Query order `from, to, projectId, goalId`.
- Seam: a mocked `push` returning a pending promise keeps `isPending` true until it settles, so the transition callback returns the push result. `data-align` proves `align`. Bar root = its first element.
- Mocks follow the Next docs `use-router.md`, `use-search-params.md`, `link.md`.
- F5: `ContributionListFilteredEmpty({ locale, kind: 'filtered' | 'invalidRange' })` in `contribution-list-filtered-empty.tsx`, as `GoalListFilteredEmpty`; `filtered` = `emptyFiltered` copy, `invalidRange` = `invalidRange` copy (spec → Strings). `contribution-list-invalid-range.spec.tsx` is deleted, every case kept under `kind="invalidRange"`.

## Stubs

None this round. IMPLEMENTATION (F5) adds `kind` to `ContributionListFilteredEmpty`, deletes `contribution-list-invalid-range.tsx` and points `contribution-list.tsx` at the one block; (F7) deletes `isKnownOption` from `F/utils/to-filter-options.ts`.

## Red run

Round 2 (production code exists). `pnpm --filter @archipelago/web test`: 476 files, 8386 tests, 3 red, all in `contribution-list-filtered-empty.spec.tsx`, each at its first heading query (no `kind`: the filtered copy renders):

- `shows the invalidRange copy in en …` → no heading "Choose a valid date range".
- `shows the invalidRange copy in uk …` → no heading "Виберіть правильний діапазон дат".
- `offers no Add Contribution action and is not the filtered block for an invalid range` → no heading "Choose a valid date range".

`lint`: 0 errors, 3 warnings, none in this story's files. `typecheck`: 4 errors, all `kind` not in `ContributionListFilteredEmpty`'s props (that spec). F7 removes a `describe` (3 cases); nothing red follows from it.

## Green on entry

- `contribution-list-filtered-empty.spec.tsx`, `kind="filtered"` cases (copy en/uk, From focus, no Add) and the `invalidRange` From-focus case: the current block already renders that copy and Clear for any props.
- Every other story spec: unchanged, green (round 1 implemented).

## Manual checks (not met, no hash)

- M1 AC-7g: `/en` and `/uk` at 320 px, each state (default, filtered, range error, Only To, empty filtered, invalid-range, both calendars): no horizontal page scroll, filters full width, To calendar at its right edge. Evidence: a screenshot per state.
- M2 AC-1–4: keyboard pass in Chrome, Safari, Firefox over the bar, both calendars, Clear and the blocks (Clear focuses From; Back moves none). Evidence: the keyboard-pass record.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| app/[locale]/(protected)/contributions/(list)/page.spec.tsx | 5b1c0f107fd293188b590e9c930cc464bd61f20eb5ca0a4f1640d4de4ad2c248 |
| app/api/contributions/route.int-spec.ts | 06721fe9e9454c989b96ddb898a62def6f14a438422fa567b0be05e4c94f19ff |
| app/api/contributions/route.spec.ts | 6529ae3479d3a3ffee9636d3b6addfbbe3f68b33d4bbd5cdd11273c87099f6e0 |
| components/ui/clear-filters-link.spec.tsx | 8045fb547b244e4057fb175489a6c2b03247021f248ef382d41931cb278cd410 |
| components/ui/date-picker.spec.tsx | 75e2bc403db14b1ee7c59557e40466d213be6204369a625fd61e32c06ac97c7b |
| components/ui/select.spec.tsx | 510ad5c0db3335a358f98dbeea578436f1c7d2e15f9ae894b12dfce6ba5a56c4 |
| features/contributions/components/contribution-clear-focus.spec.tsx | 5f876c8d284971888b6e7b62c2d34b3f419cf5aaf9030471783dea1eb84dc922 |
| features/contributions/components/contribution-filter-bar.spec.tsx | ea37a79b72308b6036f75fb7922c9dc417feb85e7e673150df97744b74cfb1af |
| features/contributions/components/contribution-filter-fallback.spec.tsx | 218a55e654df701314de775c42cb656dba6fa48e73ce5a4a4fd1a77f0bb1efba |
| features/contributions/components/contribution-filter-gate.spec.tsx | a8d7efda12b2320da897cb183e802c436474dee25cc413b92aeffd1fec6fe040 |
| features/contributions/components/contribution-filter-grid.spec.tsx | 7c2885cc5899a6565b6f59bf06da17274ca7c6ce170a75bbf4cfb4edf803fb4e |
| features/contributions/components/contribution-list-filtered-empty.spec.tsx | 65615d7b7293b7ead0f0f0bcba63bad12c5363e2ef6180d359affd0ecf5157aa |
| features/contributions/components/contribution-list.spec.tsx | 57e4132a32d6f413ee07ff53b580f590bbf4c2d15e0c57daf98cbe344c9d8151 |
| features/contributions/hooks/use-contribution-filters.spec.tsx | 40c0e282dea8dd9a6310fd1469d51a3fa2ac8a63efa57c63c2fb5fc034f1f06d |
| features/contributions/hooks/use-contribution-list.spec.tsx | e5536bb1ccb8ccb642a33a26563fe0209ff0356c96833c132d227bf993d400cc |
| features/contributions/requests/get-contribution-list-page.spec.ts | 2243803232c6d2dea37fa9f871ffebd88d4f0bab04c65c4344d758a12ec055a6 |
| features/contributions/schemas/contribution-filters-schema.spec.ts | c18504cf9e933058bfab1856a9fb3640f08bd3ffc6760ec2ecfcd12fa9d8c863 |
| features/contributions/utils/contribution-filters.spec.ts | ea83534ab1bc70ddcf8b0bb29f16b4c15d40e059ea5fb8a9fc984545d0462a72 |
| features/contributions/utils/contribution-list-query.spec.ts | 7bd1ebaaf673c57e77bd92c5bd9a01bf8153c498ef83e0f478be81b82b0f7524 |
| features/contributions/utils/is-date-range-ordered.spec.ts | f72419fcfe4c8885d88f85059fce647a6324bab553174c3c5cd1cb8e09e21ae6 |
| features/contributions/utils/to-filter-options.spec.ts | 857d8a8431372afc3281ef379046278f0b54692c88e08bcff49b91dbc5b529d1 |
| features/goals/components/goal-clear-no-goals-yet.spec.tsx | aba17321c0c5b04a3928f002e835b30ed1e4883785ea6430db3341ba17fec573 |
| features/goals/components/goal-filter-bar.spec.tsx | 866161794b16a3ff51f6de10d86ee364938c5883f491f1e4aa731088b4bede0d |
| features/goals/components/goal-list-empty-focus.spec.tsx | a2ef5e67760bfc8f2c9a1934d13cd24c7655717e1e903ffcbab66c6289b89e6e |
| features/goals/components/goal-list-empty.spec.tsx | 7306a2b2167caa1708e7be5244c9272d0157f4a5b4a47e09609084673f2b2fc8 |
| features/goals/components/goal-list-filtered-empty.spec.tsx | 8fad8b047a1a67f7bb4773e0c2fc3e9e25b27667fa9cab77f668749ca208133b |
| features/goals/hooks/use-goal-filters.spec.tsx | ab1baac76f60eac16a9ce0d95284d1faf67821138e2fb5925fc445ac8580a6b6 |
| features/goals/utils/require-today.spec.ts | 9d67e088de0f3930ec68c13eeaf272a45b02c5c2bebf8908fd47838717653796 |
| features/i18n/messages/contribution-filter-strings.spec.ts | 64e199ff0d5b11727425372b07619c5cb0d9983ccf63fa88205a8e777978dc18 |
| hooks/use-date-picker.spec.tsx | 886ac6ca6ece7b41cfc8a3a134561a8a4f4da68171ff9cc1aa55392c6f1e2202 |
| hooks/use-filter-focus.spec.tsx | 9160445e5b8f1bef61402de326f3ad158ad4a34f17c3ae6ffd5b70001f8ec50f |
| hooks/use-page-title-focus.spec.tsx | f67fef664c59314dc9a1bf08021be56b722804dd680e397b7cecea6ffd416902 |
| lib/api/list-contributions.spec.ts | 431298cb93e07bd5275e051ed4337ee3551487fd330c599c351d032ed5386f76 |
| lib/utils/pending-filter-focus.spec.ts | 05deccf639aab2912e619ca5fb1033f44972e7dbd141bb612143d4be39ef2cfc |

## Feedback addressed

- F5 (b): the two block specs are folded into one `kind`-driven spec (above); the 3 `invalidRange` copy cases are red.
- F7 (b): the `isKnownOption` `describe` and import are removed from `to-filter-options.spec.ts`; the helper is left for IMPLEMENTATION to delete.
