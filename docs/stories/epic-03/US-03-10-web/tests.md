---
artifact_type: test_report
story: US-03-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T11:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
---

# US-03-10-web — Tests

Paths under `apps/web/src/features/`. Vitest + Testing Library, `en` and `uk` via `it.each`.

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| AC-1 | projects/components/project-goals-gate.spec.tsx | reads `view: 'all'` once, `GoalTable inProject showArchivedBadge`, API order; archived Project same | unit |
| AC-1, 4, 6 | goals/components/goal-table.spec.tsx (`GoalTable inProject`) | four headers, no Project/Actions/View/Edit, Name links, Archived badge beside own Status, muted line `lg:hidden`, hide classes, `border-t` wrapper (no card), Tab stops, `wrap-anywhere`, `formatPercent` | component |
| AC-2 | projects/utils/create-goal-href.spec.ts | `en`/`uk`, encoded id | unit |
| AC-2, 4, 6 | projects/components/project-goals-section.spec.tsx | region named by `goals-title`, outline Create Goal href, none when `canCreate` false, `block` layout without header action | component |
| AC-2, 3 | projects/components/project-goals-empty.spec.tsx | Active: invitation + primary Create Goal; archived: text, no action; inline (no card, no heading); `en`/`uk` | component |
| AC-2, 5 | projects/components/project-details.spec.tsx | loading fallback: details rendered, section title, 4-column skeleton, Create Goal Active only; gate gets `locale`, `projectId`, `isArchived` | component |
| AC-3 | projects/components/project-goals-gate.spec.tsx | `[]` → `block` section + `ProjectGoalsEmpty` with `isArchived` | unit |
| AC-4, 5 | goals/components/goal-table-fallback.spec.tsx (`inProject`) | named by `goals-title`, four headers, 3 rows x 4 cells, hide classes, `lg:hidden` line, busy, no card, sr-only status | component |
| AC-5 | goals/utils/preload-goals.spec.ts (node) | starts the read, returns `undefined`; `requireGoals` makes no 2nd call; failed read does not throw | unit |
| AC-5 | projects/components/project-details-gate.spec.tsx | `preloadGoals({ view: 'all', projectId })` done before the Project read; kept on redirect | unit |
| AC-5 | projects/components/project-goals-gate.spec.tsx | `null` → `table` section + `GoalListError inline`; Create Goal kept on Active only; redirect propagates | unit |
| AC-5 | goals/components/goal-list-error.spec.tsx (`inline`) | no card, no heading, title/text/Try again, retry once; `en`/`uk` | component |
| AC-6 | projects/components/project-details.spec.tsx | `goalsEmptyActiveText`, `goalsEmptyArchivedText` in both locales, `goalsEmptyText` gone | unit |
| AC-6 | manual (below) | 320 px pass | manual |

`project-details.spec.tsx` also lost its "empty Goals card" test (`goalsEmpty`, `goalsText`) and the
`/create goal/i` word from the "no extra controls" list (Create Goal now exists in the fallback;
that test mocks the gate as `null`, so it stays green). Existing i18n key-parity specs cover the
same key set (not re-written).

### Manual check

| AC | Steps | Evidence | Status |
| --- | --- | --- | --- |
| AC-6 | Browser at 320 px, `en` then `uk`: Project Details of an Active Project with Goals (one archived), an Active Project without Goals, a forced Goals read failure, an archived Project. Check no horizontal page scroll, Name wraps, Status/Progress sit under the Name, header Create Goal wraps | screenshots per state and locale | not met |

## Stubs

Created only so the specs resolve; IMPLEMENTATION fills them (each throws `not implemented`):

- `goals/utils/preload-goals.ts` — `preloadGoals(filters): void`.
- `projects/utils/create-goal-href.ts` — `createGoalHref(locale, projectId): string`.
- `projects/components/project-goals-section.tsx`, `project-goals-empty.tsx`, `project-goals-gate.tsx`
  with the planned props.

No stub for the new optional props (`inProject`, `inline`) nor for `goals/index.ts` exports: the
specs fail on missing behavior, and `tsc` reports those missing props and exports until
IMPLEMENTATION adds them (plan rows 4-8, 14).

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/projects src/features/goals` — exit 1;
59 failed, 2796 passed (every failure is new; all pre-existing tests pass). Reasons by file:

- create-goal-href.spec (3), preload-goals.spec (3): stub throws `not implemented`.
- project-goals-section.spec (7), project-goals-empty.spec (5), project-goals-gate.spec (8): stubs throw.
- goal-table.spec `inProject` (16): the `inProject` prop is ignored (six headers, Project/Actions cells, `filters` undefined).
- goal-table-fallback.spec `inProject` (5): six columns, not named by `goals-title`, card surface.
- goal-list-error.spec `inline` (2): renders the card and an `h2`.
- project-details-gate.spec (2): `preloadGoals` is never called.
- project-details.spec (8): no Goals fallback, no Create Goal link, gate not rendered, new keys absent.

`tsc --noEmit` is red only on the missing props/exports above; eslint: 0 errors (stub `_`-prefixed params warn).

## Green on entry

None.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/features/goals/components/goal-table.spec.tsx | fc73713fdc6c19e5f170e40a065d5e0486b5f724fb9d3b365f281db7140bc219 |
| apps/web/src/features/goals/components/goal-table-fallback.spec.tsx | 911ae947ff2151148de62cf64cddd16da70b89e3687dcf0feed113dbb46f65ef |
| apps/web/src/features/goals/components/goal-list-error.spec.tsx | 20d603cf5b8dc3171967529166b1eef3a4ab1deb60c08a680b782c805f254914 |
| apps/web/src/features/goals/utils/preload-goals.spec.ts | 87083746c1ba1f4d1988748c95bd25c40e518ce534891fcfb3d397aabc18f4db |
| apps/web/src/features/projects/utils/create-goal-href.spec.ts | e7ef3b211193b80c9a38e6365f351fcc849e3df4d630f74260418a88c6389b98 |
| apps/web/src/features/projects/components/project-goals-section.spec.tsx | 33985ca6f2fc3c1e428d648957673b6c7d7142ac4d2fc57fc78bf6eb5ce615f5 |
| apps/web/src/features/projects/components/project-goals-empty.spec.tsx | 5d29995c1504250d8fe8115a4a1208596de4c2e185b778eca2818d45f7c97111 |
| apps/web/src/features/projects/components/project-goals-gate.spec.tsx | caa13de2c73d55978eedd9d9601bca32cf36736850833b2c2df4aff1c4aac329 |
| apps/web/src/features/projects/components/project-details-gate.spec.tsx | 760ad9c6997ec33b88ccfdf3f10b6b92de705fe87d890e07b529214dc0614773 |
| apps/web/src/features/projects/components/project-details.spec.tsx | 16a32e3491fbe167f46fa979659c302ae8b9a14a75f445f291cefa9afc2f2834 |
