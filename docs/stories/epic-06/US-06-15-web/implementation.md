---
artifact_type: implementation_report
story: US-06-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-20T20:21:37Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T20:13:05Z, from: REVIEW, key: changes_required }
  - { at: 2026-12-20T20:20:07Z, from: REVIEW, key: implementation_issues }
---

# US-06-15-web — Implementation

Paths under `apps/web/src/`. "move" = `mv` (no Git write).

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `lib/api/list-eligible-goals.ts` | `EligibleGoal.projectId` from `project.id`; a non-string drops the page | AC-1 |
| `features/onboarding/utils/wizard-project-param.ts` | one `idParam`; `wizardProjectParam`, `wizardGoalParam` | AC-1, 5, 7 |
| `…/utils/wizard-hrefs.ts` | `goal` argument of `projectStepHref`, `welcomeHref` | AC-7 |
| `…/utils/first-goal-title.ts`, `require-wizard-goal.ts`, `constants.ts` | stubs filled (review title; Goal read with Dashboard `replace` rules) | AC-5, 6 |
| `features/focus/utils/is-opening-goal-only.ts` | untouched rule of the wizard form | AC-4 |
| `features/focus/types.ts` | `PlanFormProps`: `WizardPlanProps` (`openingGoal`, `backAction`, `submitLabel`, `noGoalsLeftHint`, `titleId`, `planExistsText`) xor `PlainPlanProps` (`onCancel`) | AC-1–4 |
| `features/focus/hooks/use-plan-form.ts` | opening row, dirty rule, mount focus on its field, `planExistsText`, `onCancel?.()`; `emptyRowOf` (row without `projectId`, also used by `add`) imported from `utils/empty-row-of.ts` | AC-1–4 |
| `features/focus/components/plan-form/` | move of `week-tab-gate/plan-form.tsx` + spec + only-it parts (`plan-form-hint`, `-row`, `plan-notice-line`, `plan-reorder-handle`, `-line`, `plan-status-line`, `plan-total`, `expected-unavailable`); view reads `titleId`, `noGoalsLeftHint`, `backAction`, `submitLabel` | §8, AC-1 |
| `features/focus/components/goal-state-badge/` | move (own folder): imported by `plan-form-row` and `plan-goal-cell` | §8 |
| `week-tab-gate/weekly-plan-create.tsx`, `weekly-plan-edit.tsx`, `plan-goal-cell.tsx` | import paths | — |
| `features/focus/client.ts` (new), `index.ts` | `PlanForm`; `requireEligibleGoals`, `requireWeeklyPlan` | §8 |
| `features/goals/components/edit-goal-form/` | move of `edit-goal-gate/edit-goal-form.tsx` + spec; options `backAction`, `submitLabels`, `onSaved`, `archivedHref` | AC-5, 6 |
| `features/goals/hooks/use-edit-goal-form.ts` | `finish()`: `onSaved` after `updated` or an unchanged submit (no `PATCH`); `archivedHref` | AC-5, 6 |
| `features/goals/client.ts`, `edit-goal-gate/edit-goal.tsx` | export `EditGoalForm`; import path | §8 |
| `features/onboarding/components/wizard-load-error/index.tsx` | `StateBlock` + Try again (`useRetryLoad`) | AC-1, 5 |
| `…/weekly-focus-step-gate/index.tsx`, `weekly-focus-step.tsx` | server gate in spec order; client step (week line, `PlanForm`) | AC-1–4 |
| `…/hooks/use-weekly-focus-step.ts` | `replace` Dashboard on confirmed / plan exists, only while shown (`isShown` via `useMountEffect`) | AC-2, 4 |
| `…/first-goal-step-gate/index.tsx`, `review-goal-step.tsx`, `hooks/use-review-goal-step.ts` | header by mode, reopened step, `markEntryForReload` + push step 3 | AC-5, 6 |
| `…/first-project-step-gate/index.tsx`, `review-project-step.tsx`, `hooks/use-review-project-step.ts`, `create-first-project-link/index.tsx` | carry `goal` | AC-7 |
| `onboarding/index.ts` | `WeeklyFocusStepGate`, `firstGoalTitle`, `WEEKLY_FOCUS_STEP_TITLE_ID` | AC-1 |
| `utils/empty-row-of.ts` (new) | `emptyRowOf` moved out of the hook file (§8) | AC-1 |
| `styles/components.css`, `plan-form-row.tsx`, `plan-review-lines.tsx` | `.warning-icon` holds the warning icon set of the two `.hint-line` icons (§9) | — |
| `contributions/…/day-total-warning.tsx` | notice-line icon uses `notice-line-icon text-warning` (§9) | — |
| `i18n/messages/en.json`, `uk.json` | `onboarding.goal.review*`, `onboarding.weeklyFocus.*` | AC-1, 5 |
| `app/[locale]/(onboarding)/onboarding/weekly-focus/page.tsx`, `goal/page.tsx` | step 3 page; step 2 page drops `h1`, title by `firstGoalTitle` | AC-1, 5 |

## Deviations from the plan

- `goal-state-badge` and `expected-unavailable` also had importers in `plan-form-row`. `goal-state-badge` is shared with `plan-goal-cell`, so it got its own folder; `expected-unavailable` has one importer and moved flat with `plan-form`.
- `plan-form` rows are built by `emptyRowOf` (drops `projectId`), so the existing "appends a row" test keeps its expectation.
- The week line splits `weeklyFocus.week` at `{range}` to wrap the range in its own span (mockup); no new key.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; tests 740 files, 13807 passed, 0 failed (red run was 198).
- `pnpm --filter @archipelago/web test:int`: exit 0; 22 files, 379 passed.
- `pnpm --filter @archipelago/web build` (previous round; this round changed one class and a CSS comment): exit 0 (`focus/client.ts`, `goals/client.ts` reach no `server-only` code; route compiles).
- `node scripts/pattern-check.mjs --gate`: 0 lines (70 files). Lint: 0 errors, 3 warnings, none on a line this story added.

## Test repairs

| File | What | Why technical |
| ---- | ---- | ------------- |
| `focus/components/plan-form/index.spec.tsx`, `goals/components/edit-goal-form/index.spec.tsx`, `focus/components/goal-state-badge/index.spec.tsx` | moved with their component; the self import became `./index` | folder rule §8 (plan #11, #16); no case changed |
| `require-eligible-goals.spec.ts`, `plan-form/index.spec.tsx`, `weekly-plan-{create,edit,guard}.spec.tsx`, `week-tab-gate/index.spec.tsx`, `use-weekly-plan-edit.spec.tsx`, `use-plan-form.spec.tsx` | `projectId: 'project-1'` added to `EligibleGoal` fixtures | setup only (plan → Impact); no expectation touched |

## Notes for review

- Unmount (plan → Impact): `useWeeklyFocusStep` ignores a `201` that lands after the step left; the spec case passes.
- C5 as specified: a refused Goal, once removed, is offered again; no re-read.
- Deferred manual checks stay with `tests.md` (browser Back after Confirm, tab close, 320 px).
- Existing lint warnings (3, older code) are untouched.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `day-total-warning.tsx:15` back to `notice-line-icon text-warning`; `.warning-icon` comment now "The leading warning icon of a .hint-line." (`components.css`). P1 (pattern promotion) is for `HUMAN_ACCEPTANCE`, not done here |
| N1, N2 | non-blocking, left as they are |
