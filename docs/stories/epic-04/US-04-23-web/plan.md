---
artifact_type: implementation_plan
story: US-04-23-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T15:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
feedback:
  - {
      at: 2026-12-11T14:31:23Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'Owner decision (2026-12-11): in Add Contribution the Goal options show only the Goal name, in every state (spec O1).',
    }
  - {
      at: 2026-12-11T15:02:40Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'In the form for creating a new Contribution, in the Goal select: when Goal names coincide for several Projects, show GOAL NAME - PROJECT NAME (spec O2, replaces O1).',
    }
---

# US-04-23-web — Plan

## Approach

The Project is hook state, not a form field: `useContributionForm` keeps `chosenProjectId`,
derives `projectId` (dropped when the re-read no longer offers it) and narrows the returned
`goals`; the save path is untouched, so the body has no Project key by construction (spec →
Form). The server gate `requireContributionForm` adds the cached `requireAllProjects` read and
returns `projects` reduced by a new pure `offeredProjects`. `ContributionFormView` renders one
extra `Field` + `Select` when `state.projects` is defined (Add without `fixedGoal`); Edit and
Add from Goal Details return no `projects` and render as today. Initial focus needs no code:
`focusFirstField` already takes the first combobox. No component, route, BFF call or dependency
is added. O2 (spec v3) is one label rule in `toGoalOptions`, computed once on the server: a Goal
whose name another offered Goal has is labelled "{goal} — {project}" through the delivered
`goalOption` template, any other Goal by its name.

## Changes

Base is 7009539. The working tree still holds the v2 (O1) edits: `toGoalOptions` without a
template, `goalOption` removed from `en.json`/`uk.json` and from `EXPECTED`. Rows #2, #4, #8 name
what v3 needs from the base; the implementor works from the tree and ends at that state.

| #   | File (create / modify)                                                    | What and why                                                                                                                                                                                                                                                                               | AC     |
| --- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1   | `features/contributions/types.ts` (modify)                                | `GoalOption` = `{id,label,projectId}` (doc states O2); new `ProjectOption {id,name}`; `ContributionFormData` + `projects`; `ContributionFormState` + optional `projects`, `projectId`, `handleProjectChange?(value)`.                                                                      | 1-7    |
| 2   | `.../utils/to-goal-options.ts` (modify)                                   | `toGoalOptions(goals: Goal[], template: string): GoalOption[]`, signature kept. After the archived filter, a Goal sharing its exact `name` with another gets `formatMessage(template, {goal, project})`, else its `name`; add `projectId`. Doc states the rule, cites BR-014, BR-008 (F5). | 1-3    |
| 3   | `.../utils/offered-projects.ts` (create)                                  | `offeredProjects(projects: FilterProject[], goals: GoalOption[]): ProjectOption[]`, order of `projects` (F6).                                                                                                                                                                              | 1      |
| 4   | `.../utils/require-contribution-form.ts` (modify)                         | Add cached `requireAllProjects(locale)` to `Promise.all`; any `null` → `null`; return `projects` via #3; doc names 3 reads; keep `getMessages(locale).contributions.form.goalOption` as #2 template (restore if lost).                                                                     | 1      |
| 5   | `.../components/goal-contributions/goal-contribution-dialog.tsx` (modify) | Fixed-Goal data becomes `{ today, goals: [], projects: [] }`.                                                                                                                                                                                                                              | 6      |
| 6   | `.../hooks/use-contribution-form.ts` (modify)                             | `chosenProjectId`, derived `projectId`, narrowed `goals`, `handleProjectChange`, `handleGoalChange` fills Project, `hasChanges`; Project only without `fixedGoal` (spec, Form). No memo hooks.                                                                                             | 1-5, 7 |
| 7   | `.../components/contribution-form-view/index.tsx` (modify)                | When `state.projects` is defined: `Field` + `Select` before Goal (spec, Components); no new class or `initialFocus`.                                                                                                                                                                       | 1, 6   |
| 8   | `features/i18n/messages/en.json`, `uk.json` (modify)                      | Add `contributions.form.project`, `projectPlaceholder` beside `goalPlaceholder` (spec, Strings); keep `goalOption` (restore if removed).                                                                                                                                                   | 1, 6   |

Also (TEST_FIRST): `contribution-form-strings.spec.ts` `EXPECTED` gains the two keys and keeps
`goalOption`; the v2 case "has no Goal option template" is removed (it contradicts O2).
Not touched: schemas, constants, requests, BFF, Edit hook, `components/ui`, `packages/api-client`,
`apps/api`.

## Impact

- **Fixture shape only** (the type now requires `projectId` / `projects`; no expectation change):
  `src/test/contribution-form-harness.tsx` (`FORM` Goals gain `projectId`, plus `projects`; `L`
  gains `project` and a `projectField` helper), `src/test/goal-contribution-harness.tsx` if it
  builds `ContributionFormData`, `contribution-add-action/index.spec.tsx`,
  `contribution-list-empty-gate/index.spec.tsx`, `contribution-form-gate/index.spec.tsx` (`data`),
  `add-contribution/index.spec.tsx`, `use-contribution-form-saved.spec.tsx`, and the
  `reread({ today, goals })` calls of `hooks/use-contribution-form.spec.tsx` (their `projects` are
  the Projects of the `goals` they pass, D-04-33). The refused-Goal re-read case ("drops the
  refused Goal …") drops the filled Project with the Goal (AC-5, spec Open points).
- **Expectations that change** (`update` rows): initial focus, Tab order, Ctrl/Cmd+Enter loop,
  `toGoalOptions` results, `requireContributionForm` results.
- **O2 label:** unique names show the name, same-named ones "{goal} — {project}". The base and
  the v2 tree differ, so TEST_FIRST sets every Goal-label expectation to O2: fixtures with unique
  names read the name (e.g. "Run"), not "Run — Health Plan" (`contribution-form/index.spec.tsx`,
  `require-contribution-form.spec.ts`, harness `FORM`, `contribution-add-action/` and
  `contribution-list-empty-gate/` specs, `offered-projects.spec.ts`). The label is fixed per
  dialog data: it does not change when a Project is chosen. Edit and Add from Goal Details do not
  use `toGoalOptions` and keep name + Project name.
- Unchanged: Add from Goal Details, Edit, save body, FR-049 toasts, first failing field,
  double-submit lock. A failed Projects read now also yields `null` (A1), hiding Add as a failed
  Goals read does.
- Spec-review notes: F3 → AC-4's "Goal stays" branch is unreachable by dialog clicks, so it is
  proven at hook level only. F4 → 320 px has a manual row. F5, F6 → #2, #3. F8 → `goalOption` is
  identical in `en` and `uk`, so the locale test mocks `getMessages` (matrix AC-1). F1, F2, F7
  (O2 absent from decisions, README, mockup 06; search by Project name; exact equality and the
  em dash) are owner items for HUMAN_ACCEPTANCE and the backlog, not code.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                    |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | `projectId` and the narrowed `goals` are derived in render, no `useMemo`/`useCallback`: #6.                                                                            |
| 08  | File roles           | Types in `types.ts` (#1), one pure util per file (#2, #3), server read in `utils/` (#4), state in the hook (#6), UI renders (#7); no import past a feature `index.ts`. |
| 09  | Styles               | No new class set; the trigger reuses `fieldSurface` + `field-focus` through `Select`: #7.                                                                              |
| 09a | Interactive elements | Shared `Select`, `Field`; Enter opens the list, Ctrl/Cmd+Enter saves via `handleFormEnterKeyDown`: #7.                                                                 |
| 10  | Localization         | Two new keys in `en` and `uk` and in `EXPECTED`; `goalOption` kept; names are user content, untranslated: #4, #8.                                                      |
| 10a | Form primitives      | An edited field loses its error (`clearErrors('goalId')` on Goal clear); optional field has no marker; submit lock unchanged: #6, #7.                                  |
| 12  | Tests                | Pure fns, hook via harness, dialog by role/name; Dialog checks (initial focus, Tab wrap) re-asserted; no test loosened: matrix.                                        |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

- No library, route, Next.js API, config flag or ADR is added or needed; no Next.js doc is cited
  because none is used.
- Project kept out of react-hook-form (spec → Form): a form field would enter the body, schema
  and focus maps and need vectors (ADR-004) for a value that is never sent.
- `offeredProjects` is a separate util, not a change to `to-filter-options.ts` `toProjectOptions`,
  whose output feeds the filter bar (different shape and an "All" option).
- O2 equality is exact string equality of the stored name (spec Data, ADR-015 "Stored name"); the
  web never folds names. The collision count is over offered Goals only, one pass with a `Map`.
- Nothing to promote (spec Open points).

## AC → test matrix

Paths are under `apps/web/src/features/contributions/` unless full. `update` = expectation changes.

| AC  | Level     | Test file                                                                                                  | Cases                                                                                                                        |
| --- | --------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | unit      | `utils/offered-projects.spec.ts` (create)                                                                  | read order kept; no offered Goal dropped; archived dropped; empty goals; one Project once; `{id,name}` only                  |
| 1   | unit      | `update` `utils/to-goal-options.spec.ts`                                                                   | every option has `projectId`; unique name → name; archived dropped; order kept                                               |
| 1   | unit      | same                                                                                                       | two same-named Goals → both "{goal} — {project}" with the given template; same-named Goal of an archived Project → no suffix |
| 1   | unit      | same                                                                                                       | names differing only in case → no suffix                                                                                     |
| 1   | unit      | `update` `utils/require-contribution-form.spec.ts`                                                         | `projects` in result; Projects `null` → `null`; redirect propagates; Projects order; unoffered absent                        |
| 1   | unit      | same                                                                                                       | template from `getMessages(locale)`: mock gives a distinct one per locale (F8); collision uses it                            |
| 1   | component | `update` `components/contribution-form/index.spec.tsx`                                                     | Project above Goal, placeholder, none chosen; read order; Goal list all, unique names as the name; focus on Project          |
| 1   | component | same                                                                                                       | O2: two "Run" Goals → "Run — Health Plan", "Run — Work", also after a Project is chosen                                      |
| 1   | unit      | `contribution-form-gate/index.spec.tsx`, `contribution-add-action/`, `contribution-list-empty-gate/` specs | fixture shape only; `null` read still hides Add                                                                              |
| 2   | component | same `index.spec.tsx`                                                                                      | choose Project: Goal list narrowed, order kept; same-named pair narrowed to one, still suffixed                              |
| 3   | component | same                                                                                                       | choose Goal first: Project shown, trigger shows the label (suffixed if same-named), list narrowed                            |
| 4   | component | same                                                                                                       | other Project: Goal cleared, error removed, list narrowed; no "All projects", no clear control                               |
| 4   | unit      | `hooks/use-contribution-form.spec.tsx`                                                                     | own Project keeps Goal and error (hook level only, F3); other Project clears both                                            |
| 5   | unit      | `update` `hooks/use-contribution-form.spec.tsx`                                                            | refused, re-read drops Project: none chosen, all Goals, error stays; re-read keeps it: narrowed; fixed mode: no Project      |
| 6   | unit      | `update` `features/i18n/messages/contribution-form-strings.spec.ts`                                        | two keys, en and uk; `goalOption` kept; v2 "no template" case removed                                                        |
| 6   | component | `update` `contribution-form/index.spec.tsx`                                                                | label and placeholder per locale; no asterisk, "(optional)", `required`; search above 8 options                              |
| 6   | component | same                                                                                                       | Enter opens list, no save; Ctrl/Cmd+Enter saves; Tab: Close, Project, Goal, Date, Hours, Minutes, Note, Cancel, Add          |
| 6   | manual    | `tests.md` row (re-run: US-04-26-ops)                                                                      | 320 px, long names incl. a suffixed label: no horizontal scroll. Evidence: screenshot (F4)                                   |
| 7   | component | same `contribution-form/index.spec.tsx`                                                                    | only Project chosen: Esc, outside click, close ask Stay/Discard; Cancel none; nothing chosen closes                          |
| 7   | component | same, `sentBody`                                                                                           | body `{ goalId, date, durationMinutes, note, requestId }`; no Goal: `goal_required` under Goal; first-failing order          |
| 7   | component | `goal-contributions/goal-contribution-dialog.spec.tsx`, `hooks/use-contribution-form-fixed.spec.tsx`       | regression: fixed-Goal and Edit show no Project                                                                              |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `format:check`;
run `pnpm --filter @archipelago/web prisma:generate` first):

- `pnpm --filter @archipelago/web test -- features/contributions features/i18n`
- Read lint warnings for the changed files, not only the exit code.
- Manual 320 px row (matrix AC-6) listed under "Before accepting" if not made.

## Feedback addressed

- Owner comment 15:02 (O2): Approach; Changes #1, #2, #4, #8 (template returns); Impact "O2 label";
  matrix rows for `to-goal-options`, `require-contribution-form` (F8), same-name cases, strings.
  Replaces the v2 answer to O1.
