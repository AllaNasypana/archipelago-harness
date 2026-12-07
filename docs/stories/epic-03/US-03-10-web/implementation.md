---
artifact_type: implementation_report
story: US-03-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-04T10:12:05Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-04T10:05:21Z, from: HUMAN_ACCEPTANCE, comment: "Create Goal from an Active Project's Details shows the 'Select a project' placeholder instead of the Project; find the cause in the form, fix it, add a CreateGoalForm test (incl. server render) and a /goals/create?projectId= page test" }
---

# US-03-10-web — Implementation

Paths under `apps/web/src/features/` unless stated.

## Feedback addressed

| Comment | Cause | Change |
| --- | --- | --- |
| Project select shows the placeholder although the back link names the Project | **1 (the reported one).** Next.js keeps the `/goals/create` page across a search-param change: one state key for every `?projectId=` (`next/dist/client/components/layout-router.js`, comment at `activeStateKey`; `02-guides/preserving-ui-state.md`). A page opened earlier (Goals → Create Goal) is reused; the server gate re-renders the back link, but `useForm` read `defaultValues` (`projectId: ''`) at first mount, so the select stays on the placeholder. **2.** The server HTML marked no option `selected`, so before hydration the browser showed the first enabled Project, not the chosen one | 1: `CreateGoalForm` keyed by the opening Project in `create-goal-gate.tsx`, so a new `projectId` starts a new form. 2: `GoalFields` passes `defaultValue` (opening Project, else `''`) to the select, so the server HTML selects it; RHF then sees a `defaultSelected` option and keeps the value at hydration |
| Test: CreateGoalForm with `initialProjectId`, incl. server render | — | `create-goal-form.spec.tsx`: `renderToString` → server HTML selects the second Project (not the browser's first-enabled pick) / the placeholder → `hydrateRoot` keeps it, no console error. Red before fix 2 |
| Test: the `/goals/create?projectId=…` page | — | `app/[locale]/(protected)/goals/create/page.spec.tsx`: the page's Suspense child (the gate, real form, Active Projects mocked) rendered (a) on the client, (b) to server HTML, (c) first without, then with `?projectId=` in the same root (the kept page). (b) and (c) red before the fixes, green after |

## Changes

| File | Change | AC |
| --- | --- | --- |
| goals/constants.ts | `PROJECT_GOALS_TITLE_ID = 'goals-title'` | AC-4 |
| goals/utils/require-goals.ts | `readGoals` exported | AC-5 |
| goals/utils/preload-goals.ts | `void readGoals(...)`, shares the `React.cache` call with `requireGoals` | AC-5 |
| goals/components/goal-table-frame.tsx | `inProject`: `border-t`, named by `goals-title`, no Project/Actions `th` | AC-1, 4 |
| goals/components/goal-table.tsx | `inProject` (props union with `filters`); no Project/Actions cells; muted line `lg:hidden` | AC-1, 4, 6 |
| goals/components/goal-table-fallback.tsx | `inProject`: four cells, muted skeleton line `lg:hidden` | AC-5 |
| goals/components/goal-list-error.tsx | `inline` passed to `StateBlock` | AC-5 |
| goals/index.ts | exports `GoalTable`, `GoalListError`, `requireGoals`, `preloadGoals`, `PROJECT_GOALS_TITLE_ID` | all |
| projects/utils/create-goal-href.ts | stub filled | AC-2 |
| projects/components/project-goals-section.tsx | `card data-table-card` + header (title, outline Create Goal) / `card p-6` title only | AC-2, 4, 6 |
| projects/components/project-goals-empty.tsx | inline `StateBlock`, per-state text, primary Create Goal when Active | AC-2, 3 |
| projects/components/project-goals-gate.tsx | `requireGoals(locale, { view: 'all', projectId })`; empty / inline error / table | AC-1..5 |
| projects/components/project-details.tsx | Goals card → `<Suspense>` around `ProjectGoalsGate` | AC-5 |
| projects/components/project-details-gate.tsx | `preloadGoals` before `requireProject` | AC-5 |
| i18n/messages/en.json, uk.json | `goalsEmptyActiveText`, `goalsEmptyArchivedText`; `goalsEmptyText` removed | AC-3, 6 |
| goals/components/create-goal-gate.tsx | `key={initialProjectId ?? ''}` on `CreateGoalForm` | AC-2 (target page) |
| goals/components/create-goal-form.tsx | passes `initialId` in the `project` prop | AC-2 |
| goals/components/goal-fields.tsx | select variant `initialId?`; `defaultValue={initialId ?? ''}` on `Select` | AC-2 |
| goals/components/create-goal-form.spec.tsx | + server-render/hydration cases (new tests) | AC-2 |
| app/[locale]/(protected)/goals/create/page.spec.tsx | + three page cases (new tests); mocks `next/navigation`, `require-active-projects` | AC-2 |

## Deviations from the plan

- `table` section uses the existing `card data-table-card`, which already carries `overflow-hidden p-0`.
- `GoalTable` hides the actions cell by `filters` presence (TypeScript does not narrow the destructured union); `inProject` and `filters` are exclusive by type.
- Round 2: `create-goal-gate.tsx`, `create-goal-form.tsx`, `goal-fields.tsx` and two spec files are outside plan → Changes; they come from the acceptance comment (the Create Goal target of AC-2 did not preselect).

## Green run

| Command | Result |
| --- | --- |
| new tests before the fixes | 4 failed (2 form SSR, 2 page: server HTML, kept page) |
| `pnpm --filter @archipelago/web test` | exit 0; 387 files, 6615 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 3 pre-existing warnings (files outside the story) |
| `prettier --check` on the round-2 files | clean |

`pnpm build` not rerun this round (round 1: exit 0).

## Test repairs

None. Existing test expectations unchanged; round 2 only adds tests.

## Notes for review

- Manual check AC-6 (320 px, `en`/`uk`) still `not met`: no browser for this stage.
- Manual repro of the fix for the human: Goals → Create Goal, leave without changes → an Active Project's Details → Create Goal: the Project is selected; reload the page: the same Project shows before and after hydration.
- A draft on `/goals/create` is not lost silently: leaving it already asks (leave guard), and only a new `projectId` changes the key.
- `preloadGoals` also fires for an id that later `notFound()`s (accepted, spec Open points).
